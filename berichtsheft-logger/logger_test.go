package main

import (
	"bufio"
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func js(v any) string {
	var b bytes.Buffer
	e := json.NewEncoder(&b)
	e.SetEscapeHTML(false)
	e.Encode(v)
	return b.String()
}

func TestClean(t *testing.T) {
	c := cleaner{}
	in := `{"id":17,"uuid":"2b1c0a9e-1111-4222-8333-123456789abc","datum":"2026-12-22","dauer":2.5,"status":"draft","taetigkeit":"Bremsen vorne am Golf F-AB 123 erneuert","csrf_token":"abc","user":{"id":5,"name":"Max","role":"azubi"},"items":[{"name":"Max Mustermann","email":"max@firma.de"}],"wort":"ok","telefon":491701234567,"x":"eyJhbGciOi.eyJzdWIi.sig","blob":"QWxhZGRpbjpvcGVuIHNlc2FtZQQWxhZGRpbjpvcGVu","ausbilder":["Erika Muster"],"sender":"Paul","approved_by":"Paula","sonst":"Hanna Beispiel","presence":"Betrieb Schule","frag":"<div><input name='dauer' value='2,5'>Hans Meier</div>"}`
	s := js(c.body("application/json; charset=utf-8", []byte(in)))
	for _, bad := range []string{"Bremsen", "F-AB", "abc\"", "Max", "firma.de", "49170", "eyJ", "QWxh", "Erika", "Hans", "Paul", "Hanna", "azubi\""} {
		if strings.Contains(strings.Replace(s, "123456789abc", "", 1), bad) {
			t.Errorf("утечка %q: %s", bad, s)
		}
	}
	for _, good := range []string{`"id":17`, "2b1c0a9e-1111", "2026-12-22", "2.5", `"draft"`, `"wort":"ok"`, `"presence":"Betrieb Schule"`, "[текст, 39 знаков]", "name=\\\"dauer\\\" value=\\\"2,5\\\"", `"csrf_token"`} {
		if !strings.Contains(s, good) {
			t.Errorf("нет %q: %s", good, s)
		}
	}
	s = js(c.body("application/x-www-form-urlencoded", []byte("report%5B0%5D%5Bdauer%5D=2%2C5&_token=zzz&report%5B0%5D%5Btext%5D=%C3%96lwechsel+bei+Kunde&password=hallo&code=77")))
	if strings.Contains(s, "zzz") || strings.Contains(s, "wechsel") || strings.Contains(s, "hallo") || strings.Contains(s, "77") || !strings.Contains(s, "report[0][dauer]") || !strings.Contains(s, "2,5") {
		t.Error(s)
	}
	s = js(c.body("multipart/form-data; boundary=B", []byte("--B\r\nContent-Disposition: form-data; name=\"dauer\"\r\n\r\n3\r\n--B\r\nContent-Disposition: form-data; name=\"f\"; filename=\"Max.pdf\"\r\nContent-Type: application/pdf\r\n\r\nxx\r\n--B--\r\n")))
	if !strings.Contains(s, `"value":"3"`) || strings.Contains(s, "Max") {
		t.Error(s)
	}
	h := c.html([]byte(`<html><head><title>Max Mustermann</title></head><body><h1>Berichtsheft von Max Mustermann</h1><a href="mailto:max@firma.de">Max</a><form action="/save/5?token=geheim" method="post"><input type="hidden" name="_csrf" value="geheim"><label for="d">Dauer</label><input id="d" name="dauer" value="2,5"><textarea name="text">Ölwechsel gemacht</textarea><select name="ausbilder"><option value="7">Erika Muster</option></select><select name="status"><option value="1" selected>Betrieb</option></select><button type="submit">Speichern</button></form><div data-id="12" data-user="Max Mustermann"></div><script>var u="Max"</script></body></html>`))
	for _, bad := range []string{"Max", "firma", "geheim", "Ölwechsel", "Erika"} {
		if strings.Contains(h, bad) {
			t.Errorf("утечка %q: %s", bad, h)
		}
	}
	for _, good := range []string{`name="dauer" value="2,5"`, "Speichern", ">Betrieb<", `name="_csrf"`, `data-id="12"`, `/save/5?token=`, ">Dauer<", `value="7"`} {
		if !strings.Contains(h, good) {
			t.Errorf("нет %q: %s", good, h)
		}
	}
	if u := c.url("https://a.de/x/max@firma.de/9?code=1&state=2&woche=52"); strings.Contains(u, "max") || strings.Contains(u, "code=1") || !strings.Contains(u, "woche=52") {
		t.Error(u)
	}
	hd := js(c.headers(map[string]string{"Authorization": "Bearer q", "Cookie": "s=1", "X-CSRF-Token": "q1", "Content-Type": "application/json; x=1", "Location": "/a?token=q2"}))
	if strings.Contains(hd, "Bearer") || strings.Contains(hd, "s=1") || strings.Contains(hd, "q1") || strings.Contains(hd, "q2") || !strings.Contains(hd, "x-csrf-token") {
		t.Error(hd)
	}
}

func TestScope(t *testing.T) {
	r := &recorder{hosts: []string{"autofachmann.de", "lernwelt.vogel.de"}}
	for u, want := range map[string]string{
		"https://berichtsheft.autofachmann.de/week/52": "rec", "https://api.lernwelt.vogel.de/x": "rec",
		"https://sso.lernwelt.vogel.de/realms/a": "login", "https://berichtsheft.autofachmann.de/login/?code=1": "login",
		"https://berichtsheft.autofachmann.de/oauth2/x": "login", "https://evil-autofachmann.de/": "", "https://www.google.de/": "", "chrome://newtab/": "",
	} {
		if g := r.scope(u); g != want {
			t.Errorf("%s: %q, нужно %q", u, g, want)
		}
	}
}

// Полный проход: браузер, вход через SSO, страница с формой, JSON и отправка формы.
func TestEndToEnd(t *testing.T) {
	bin := os.Getenv("TEST_BROWSER")
	if bin == "" {
		t.Skip("TEST_BROWSER не задан")
	}
	var base string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, q *http.Request) {
		port := q.Host[strings.LastIndex(q.Host, ":"):]
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		switch {
		case strings.HasPrefix(q.Host, "sso."):
			http.SetCookie(w, &http.Cookie{Name: "SSO", Value: "GEHEIMSSO"})
			if q.Method == "POST" {
				http.Redirect(w, q, "http://portal.localhost"+port+"/login/?code=GEHEIMCODE&state=GEHEIMSTATE", 302)
				return
			}
			fmt.Fprint(w, `<form method="post" action="/realms/x"><input name="username" value="GEHEIMUSER"><input type="password" name="password" value="GEHEIMPASS"></form><script>setTimeout(()=>document.forms[0].submit(),300)</script>`)
		case q.URL.Path == "/":
			if _, err := q.Cookie("sid"); err != nil {
				http.Redirect(w, q, "http://sso.localhost"+port+"/realms/x?client_id=1", 302)
				return
			}
			fmt.Fprint(w, `<h1>Hallo Max Mustermann</h1><form id="f" method="post" action="/save"><input type="hidden" name="_token" value="GEHEIMCSRF"><input name="dauer" value="2,5"><textarea name="taetigkeit">Bremsen am Golf erneuert</textarea><button id="b" name="act" value="draft">Speichern</button></form>
<script>setTimeout(async()=>{await fetch('/api/day/2026-12-22',{headers:{Authorization:'Bearer GEHEIMBEARER'}}).then(r=>r.json());await fetch('/api/day/2026-12-22',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({dauer:3,status:'draft',taetigkeit:'Bremsen am Golf erneuert'})});await fetch('http://fremd.test/x').catch(()=>0);document.getElementById('b').click()},500)</script>`)
		case q.URL.Path == "/login/":
			http.SetCookie(w, &http.Cookie{Name: "sid", Value: "GEHEIMSID", Path: "/"})
			http.Redirect(w, q, "/", 302)
		case q.URL.Path == "/save":
			q.ParseForm()
			http.Redirect(w, q, "/done", 302)
		case q.URL.Path == "/done":
			fmt.Fprint(w, `<p>Gespeichert</p>`)
		case q.URL.Path == "/auszubildende/kalender/woche/":
			fmt.Fprint(w, `<div id="root" data-student-id="abc" data-student-start-date="2025-08-01"></div>`)
		case q.URL.Path == "/auszubildende/api/reports/month/":
			v := q.URL.Query()
			if q.Method != "GET" || v.Get("id") != "abc" {
				w.WriteHeader(403)
				return
			}
			w.Header().Set("Content-Type", "application/json")
			fmt.Fprintf(w, `{"activity_reports":[{"date":"%s-%02s-02","approval":"draft","presence":"full-present","user_id":"GEHEIMID","comments":[{"sender":"GEHEIM"}],"activities":[{"department":"Werkstatt","description":"Eigener Text","duration":1.53},{"department":null,"description":null,"duration":null}]}]}`, v.Get("year"), v.Get("month"))
		default:
			w.Header().Set("Content-Type", "application/json")
			fmt.Fprint(w, `{"datum":"2026-12-22","rows":[{"id":1,"dauer":2.5}],"user":{"name":"Max Mustermann"}}`)
		}
	}))
	defer srv.Close()
	base = strings.Replace(srv.URL, "127.0.0.1", "portal.localhost", 1) + "/"
	dir := t.TempDir()
	panel := make(chan string, 1)
	onPanel = func(u string) { panel <- u }
	done := make(chan error, 1)
	go func() { done <- run(base, []string{"localhost"}, bin, dir, dir, true) }()
	u := <-panel
	read := func() string {
		f, _ := filepath.Glob(filepath.Join(dir, "*.jsonl"))
		if len(f) == 0 {
			return ""
		}
		b, _ := os.ReadFile(f[0])
		return string(b)
	}
	for i := 0; i < 150 && !strings.Contains(read(), "/done\""); i++ {
		time.Sleep(100 * time.Millisecond)
	}
	if res, err := http.Get(u + "stop"); err != nil || res.StatusCode != 405 {
		t.Error("GET stop должен быть запрещён")
	}
	if res, _ := http.Get(u[:strings.Index(u[8:], "/")+8] + "/falsch/state"); res.StatusCode != 404 {
		t.Error("чужой ключ принят")
	}
	http.Post(u+"export?months=2", "", nil)
	var exp []string
	for i := 0; i < 80 && len(exp) == 0; i++ {
		time.Sleep(100 * time.Millisecond)
		exp, _ = filepath.Glob(filepath.Join(dir, "*.json"))
	}
	if len(exp) != 1 {
		res, _ := http.Get(u + "state")
		b, _ := io.ReadAll(res.Body)
		t.Fatalf("нет выгрузки: %s", b)
	}
	time.Sleep(100 * time.Millisecond)
	eb, _ := os.ReadFile(exp[0])
	var ex struct{ Days []exportDay }
	if json.Unmarshal(eb, &ex) != nil || len(ex.Days) != 2 || len(ex.Days[0].Rows) != 1 || *ex.Days[0].Rows[0].Hours != 1.53 || ex.Days[0].Rows[0].Text != "Eigener Text" || strings.Contains(string(eb), "GEHEIM") || strings.Contains(string(eb), "abc") {
		t.Errorf("выгрузка: %s", eb)
	}
	for _, on := range []string{"1", "1", "0"} { // повтор не должен переключать обратно
		res, _ := http.Post(u+"text?on="+on, "", nil)
		var st struct{ Text bool }
		json.NewDecoder(res.Body).Decode(&st)
		if st.Text != (on == "1") {
			t.Error("text?on=" + on)
		}
	}
	http.Post(u+"mark", "text/plain", strings.NewReader("Entwurf gespeichert"))
	http.Post(u+"stop", "", nil)
	select {
	case err := <-done:
		if err != nil {
			t.Fatal(err)
		}
	case <-time.After(25 * time.Second):
		t.Fatal("не завершилось")
	}
	s := read()
	if os.Getenv("SHOW") != "" {
		fmt.Println(s)
	}
	for _, bad := range []string{"GEHEIM", "Mustermann", "Bremsen", "sso.localhost", "Eigener Text"} {
		if strings.Contains(s, bad) {
			t.Errorf("утечка %q", bad)
		}
	}
	for _, good := range []string{`"method":"PUT"`, `"reqBody":{"dauer":3`, `"rows":[{"dauer":2.5,"id":1}]`, `"label":"Speichern"`, `"form":{"_token"`, `"dauer":["2,5"]`, `"act":["draft"]`, `"status":302`, "fremd.test", "Entwurf gespeichert", `"kind":"end"`} {
		if !strings.Contains(s, good) {
			t.Errorf("нет %s", good)
		}
	}
	for sc := bufio.NewScanner(strings.NewReader(s)); sc.Scan(); {
		if !json.Valid(sc.Bytes()) {
			t.Error("не JSON: " + sc.Text())
		}
	}
	if l, _ := filepath.Glob(filepath.Join(os.TempDir(), tmpPrefix+"*")); len(l) > 0 {
		t.Error("профиль не удалён", l)
	}
}

func TestFirstMonth(t *testing.T) {
	now := time.Date(2026, 12, 31, 12, 0, 0, 0, time.UTC)
	for _, c := range []struct {
		m           int
		start, want string
	}{{1, "2025-08-01", "2026-12"}, {3, "2025-08-01", "2026-10"}, {12, "2025-08-01", "2026-01"}, {0, "2025-08-01", "2025-08"}, {12, "2026-09-01", "2026-09"}, {0, "", "2022-12"}, {3, "2027-01-01", "2026-12"}} {
		if g := firstMonth(now, c.m, c.start).Format("2006-01"); g != c.want {
			t.Errorf("%+v: %s", c, g)
		}
	}
}
