package main

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"time"
)

func f(v float64) *float64 { return &v }

func TestReadTransfer(t *testing.T) {
	mk := func(day string) []byte {
		return []byte(`{"format":"berichtsheft-transfer","version":1,"days":[` + day + `]}`)
	}
	ok := `{"date":"2026-12-21","kind":"betrieb","rows":[{"department":"Werkstatt","text":"x","hours":8}]}`
	if d, err := readTransfer(mk(ok), "2026-12-22"); err != nil || len(d) != 1 {
		t.Fatal(err)
	}
	for name, s := range map[string]string{
		"будущее": strings.Replace(ok, "12-21", "12-23", 1), "суббота": strings.Replace(ok, "12-21", "12-19", 1),
		"вид": strings.Replace(ok, `"betrieb"`, `"urlaub"`, 1), "без текста": strings.Replace(ok, `"x"`, `" "`, 1),
		"без часов": strings.Replace(ok, `,"hours":8`, ``, 1), "много часов": strings.Replace(ok, `:8}`, `:17}`, 1), "дважды": ok + "," + ok, "пусто": "",
	} {
		if _, err := readTransfer(mk(s), "2026-12-22"); err == nil {
			t.Error("принято: " + name)
		}
	}
}

func TestClassify(t *testing.T) {
	rows := []exportRow{{"Werkstatt", "Bremsen", f(8)}}
	other := []exportRow{{"Werkstatt", "Anderes", f(8)}}
	codes := map[string]string{"betrieb": "full-present", "schule": "full-school"}
	d := transferDay{Kind: "betrieb", Rows: rows}
	for _, c := range []struct {
		d    transferDay
		w    *weekReport
		want string
	}{
		{d, nil, "missing"}, {d, &weekReport{Approval: "open", Presence: "full-present", IDOK: true}, "new"},
		{d, &weekReport{Approval: "accepted", Presence: "full-present", IDOK: true}, "closed"}, {d, &weekReport{Approval: "submitted", Presence: "full-present", IDOK: true}, "closed"},
		{d, &weekReport{Approval: "draft", Presence: "full-present", IDOK: true, Rows: rows}, "same"}, {d, &weekReport{Approval: "draft", Presence: "full-school", IDOK: true, Rows: rows}, "update"},
		{d, &weekReport{Approval: "draft", Presence: "full-present", IDOK: true, Rows: other}, "conflict"}, {transferDay{Kind: "betrieb", Rows: rows, Prev: other}, &weekReport{Approval: "draft", Presence: "full-present", IDOK: true, Rows: other}, "update"},
		{d, &weekReport{Approval: "open", Presence: "full-sick", IDOK: true}, "absent"}, {d, &weekReport{Approval: "open", Presence: "full-present"}, "format"},
		{transferDay{Kind: "beides", Rows: rows}, &weekReport{Approval: "open", Presence: "full-present", IDOK: true}, "nocode"},
	} {
		if g, _ := classify(c.d, c.w, codes); g != c.want {
			t.Errorf("%+v: %s, нужно %s", c.w, g, c.want)
		}
	}
}

func TestTransferEndToEnd(t *testing.T) {
	bin := os.Getenv("TEST_BROWSER")
	if bin == "" {
		t.Skip("TEST_BROWSER не задан")
	}
	// Прошлая неделя относительно сегодняшнего дня, чтобы даты не были в будущем.
	now := time.Now()
	mon := now.AddDate(0, 0, -7-(int(now.Weekday())+6)%7)
	day := func(i int) string { return mon.AddDate(0, 0, i).Format("2006-01-02") }
	school := mon.AddDate(0, 0, -7).Format("2006-01-02")
	act := func(text any, h any) H {
		return H{"application_id": nil, "classname": `Infinity\Models\Entities\ActivityReports\Activity`, "department": nil, "description": text, "duration": h, "network_id": nil}
	}
	rep := func(date, approval, presence string, acts ...H) H {
		return H{"id": "id-" + date, "_id": "id-" + date, "date": date, "approval": approval, "presence": presence, "activities": acts, "assignments": []any{}}
	}
	var mu sync.Mutex
	store := map[string]H{
		day(0): rep(day(0), "open", "full-present", act(nil, nil), act(nil, nil)), day(1): rep(day(1), "accepted", "full-present", act("Fertig", 8)),
		day(2): rep(day(2), "draft", "full-present", act("Fremder Text", 1.53)), day(3): rep(day(3), "draft", "full-present", act("Bleibt", 3)),
		day(4): rep(day(4), "open", "full-present", act(nil, nil)), school: rep(school, "accepted", "full-school", act("Lernfeld 5", 8)),
	}
	var patches []string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, q *http.Request) {
		mu.Lock()
		defer mu.Unlock()
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		v := q.URL.Query()
		list := func(keep func(time.Time) bool) {
			out := []H{}
			for i := -14; i < 14; i++ {
				d := mon.AddDate(0, 0, i)
				if x := store[d.Format("2006-01-02")]; x != nil && keep(d) {
					out = append(out, x)
				}
			}
			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(H{"activity_reports": out})
		}
		switch {
		case strings.HasPrefix(q.URL.Path, "/auszubildende/kalender/jahr/"):
			if strings.Contains(q.URL.Path, school[:4]) {
				fmt.Fprintf(w, `<a data-presence="Berufsschule" href="/auszubildende/kalender/tag/%s/">1</a>`, school)
			}
		case strings.HasSuffix(q.URL.Path, "/reports/month/"):
			list(func(d time.Time) bool {
				return fmt.Sprint(int(d.Month())) == v.Get("month") && fmt.Sprint(d.Year()) == v.Get("year")
			})
		case strings.HasSuffix(q.URL.Path, "/reports/week/") && q.Method == "GET":
			list(func(d time.Time) bool {
				y, k := d.ISOWeek()
				return fmt.Sprint(k) == v.Get("week") && fmt.Sprint(y) == v.Get("year")
			})
		case strings.HasSuffix(q.URL.Path, "/reports/week/") && q.Method == "PATCH":
			b, _ := io.ReadAll(q.Body)
			patches = append(patches, string(b))
			var body []H
			json.Unmarshal(b, &body)
			for _, x := range body {
				d := x["date"].(string)
				if s := store[d]; s["approval"] != "accepted" && s["id"] == x["activityReportId"] {
					n := H{}
					for k, o := range s {
						n[k] = o
					}
					n["approval"], n["presence"], n["activities"] = x["approval"], x["presence"], x["activities"]
					store[d] = n
				}
			}
			w.Header().Set("Content-Type", "application/json")
			fmt.Fprint(w, `{"reports":{}}`)
		default:
			fmt.Fprint(w, `<div id="root" data-student-id="s1" data-student-start-date="2025-08-01"></div>`)
		}
	}))
	defer srv.Close()
	dir, down := t.TempDir(), t.TempDir()
	panel, done := make(chan string, 1), make(chan error, 1)
	onPanel = func(u string) { panel <- u }
	go func() {
		done <- run(strings.Replace(srv.URL, "127.0.0.1", "portal.localhost", 1)+"/", []string{"localhost"}, bin, dir, down, true)
	}()
	u := <-panel
	type st struct {
		Tr      []planDay
		TrReady bool
		TrMsg   string
		ExpBusy bool
	}
	state := func() (s st) {
		if res, err := http.Get(u + "state"); err == nil {
			json.NewDecoder(res.Body).Decode(&s)
			res.Body.Close()
		}
		return
	}
	wait := func(what string, ok func(st) bool) st {
		for i := 0; i < 200; i++ {
			if s := state(); ok(s) {
				return s
			}
			time.Sleep(100 * time.Millisecond)
		}
		t.Fatalf("%s: %+v", what, state())
		return st{}
	}
	row := func(s string, h float64) []exportRow { return []exportRow{{"Werkstatt", s, &h}} }
	file, _ := json.Marshal(H{"format": "berichtsheft-transfer", "version": 1, "days": []transferDay{
		{Date: day(0), Kind: "betrieb", Rows: []exportRow{{"Werkstatt", "Bremsen \"vorne\" <b>", f(5.5)}, {"Werkstatt", "Ölwechsel", f(2.33)}}},
		{Date: day(1), Kind: "betrieb", Rows: row("Neu", 8)}, {Date: day(2), Kind: "betrieb", Rows: row("Ersatz", 8)},
		{Date: day(4), Kind: "schule", Rows: []exportRow{{"Berufsschule", "Lernfeld 6", f(8)}}}}})
	os.WriteFile(filepath.Join(down, "berichtsheft-transfer-2026.json"), file, 0o600)
	s := wait("проверка", func(s st) bool { return s.TrReady })
	got := ""
	for _, d := range s.Tr {
		got += d.Status + " "
	}
	if got != "new closed conflict new " {
		t.Fatal(got)
	}
	mu.Lock()
	if len(patches) != 0 {
		t.Error("запись до подтверждения")
	}
	mu.Unlock()
	http.Post(u+"apply", "", nil)
	s = wait("запись", func(s st) bool { return !s.TrReady && !s.ExpBusy && strings.Contains(s.TrMsg, "Сохранено") })
	if !strings.Contains(s.TrMsg, "черновиков: 2.") || strings.Contains(s.TrMsg, "отличается") {
		t.Error(s.TrMsg)
	}
	// Заменяем чужой текст по галочке; уже сохранённые дни должны совпасть.
	http.Post(u+"preview", "", nil)
	s = wait("повторная проверка", func(s st) bool { return s.TrReady })
	if s.Tr[0].Status != "same" || s.Tr[2].Status != "conflict" || s.Tr[3].Status != "same" {
		t.Errorf("%+v", s.Tr)
	}
	// Между проверкой и записью день изменили в портале: он должен быть пропущен.
	mu.Lock()
	store[day(2)] = rep(day(2), "draft", "full-present", act("Inzwischen geändert", 2))
	mu.Unlock()
	http.Post(u+"apply?replace="+day(2), "", nil)
	s = wait("гонка", func(s st) bool { return !s.TrReady && !s.ExpBusy })
	if s.Tr[2].Result != "changed" {
		t.Errorf("%+v", s.Tr[2])
	}
	http.Post(u+"preview", "", nil)
	wait("третья проверка", func(s st) bool { return s.TrReady })
	http.Post(u+"apply?replace="+day(2), "", nil)
	s = wait("замена", func(s st) bool { return !s.TrReady && !s.ExpBusy })
	if s.Tr[2].Result != "saved" {
		t.Errorf("%+v %s", s.Tr[2], s.TrMsg)
	}
	http.Post(u+"stop", "", nil)
	if err := <-done; err != nil {
		t.Fatal(err)
	}
	mu.Lock()
	defer mu.Unlock()
	all := js(store)
	for _, x := range []string{"Bremsen \\\"vorne\\\" <b>", `"duration":2.33`, "Ersatz", "Lernfeld 6", "Fertig", "Bleibt"} {
		if !strings.Contains(all, x) {
			t.Errorf("нет %s", x)
		}
	}
	if store[day(4)]["presence"] != "full-school" || store[day(3)]["approval"] != "draft" || store[day(1)]["approval"] != "accepted" || store[day(0)]["approval"] != "draft" {
		t.Error(all)
	}
	if len(patches) != 2 {
		t.Errorf("запросов записи %d", len(patches))
	}
	for _, p := range patches {
		var body []H
		json.Unmarshal([]byte(p), &body)
		if len(body) != 5 {
			t.Error("неделя отправлена не целиком")
		}
		for _, x := range body {
			if a := x["approval"]; a != "draft" && a != "open" && !(a == "accepted" && x["date"] == day(1)) {
				t.Errorf("статус %v", a)
			}
		}
	}
	if l, _ := filepath.Glob(filepath.Join(dir, "berichtsheft-backup-*.json")); len(l) == 0 {
		t.Error("нет копии")
	}
	logs, _ := filepath.Glob(filepath.Join(dir, "*.jsonl"))
	b, _ := os.ReadFile(logs[0])
	if strings.Contains(string(b), "Bremsen \\\"vorne") || strings.Contains(string(b), "Lernfeld 6: ") {
		t.Error("текст записи попал в журнал")
	}
}
