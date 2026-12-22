package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"
)

// Перенос заметок в Berichtsheft. Правила:
//   - сохраняется только черновик, отправка на Freigabe в коде отсутствует;
//   - подтверждённые и отправленные дни не трогаются;
//   - чужой текст заменяется только по отдельной галочке;
//   - неделя перечитывается прямо перед записью и ещё раз после неё;
//   - состояние до записи сохраняется в файл berichtsheft-backup.

type transferDay struct {
	Date   string      `json:"date"`
	Kind   string      `json:"kind"` // betrieb, schule, beides
	Target float64     `json:"target"`
	Rows   []exportRow `json:"rows"`
	Prev   []exportRow `json:"prev"` // что приложение перенесло в прошлый раз
}

type planDay struct {
	transferDay
	Status   string      `json:"status"`
	Existing []exportRow `json:"existing"`
	Presence string      `json:"-"`
	Result   string      `json:"result"`
}

type weekReport struct {
	Date     string      `json:"date"`
	Approval string      `json:"approval"`
	Presence string      `json:"presence"`
	Rows     []exportRow `json:"rows"`
	IDOK     bool        `json:"idok"`
}

const presentCode = "full-present"

var kindLabel = map[string]string{"betrieb": "Betrieb", "schule": "Berufsschule", "beides": "Berufsschule/Betrieb"}

func readTransfer(b []byte, today string) ([]transferDay, error) {
	var f struct {
		Format  string        `json:"format"`
		Version int           `json:"version"`
		Days    []transferDay `json:"days"`
	}
	if json.Unmarshal(b, &f) != nil || f.Format != "berichtsheft-transfer" || f.Version != 1 {
		return nil, errors.New("Это не файл переноса из приложения заметок.")
	}
	if len(f.Days) == 0 || len(f.Days) > 400 {
		return nil, errors.New("В файле нет дней для переноса.")
	}
	seen := map[string]bool{}
	for _, d := range f.Days {
		t, err := time.Parse("2006-01-02", d.Date)
		bad := func(s string) error { return fmt.Errorf("Файл не принят: %s, %s.", d.Date, s) }
		switch {
		case err != nil || seen[d.Date]:
			return nil, bad("неверная дата")
		case d.Date > today:
			return nil, bad("день ещё не наступил")
		case t.Weekday() == time.Saturday || t.Weekday() == time.Sunday:
			return nil, bad("выходной в Berichtsheft не ведётся")
		case kindLabel[d.Kind] == "" || len(d.Rows) == 0 || len(d.Rows) > 20:
			return nil, bad("неверные записи")
		}
		seen[d.Date] = true
		sum := 0.0
		for _, r := range d.Rows {
			if strings.TrimSpace(r.Text) == "" || len(r.Text) > 4000 || r.Hours == nil || !(*r.Hours > 0) {
				return nil, bad("запись без текста или времени")
			}
			sum += *r.Hours
		}
		if sum > 16 {
			return nil, bad("больше 16 часов")
		}
	}
	sort.Slice(f.Days, func(i, j int) bool { return f.Days[i].Date < f.Days[j].Date })
	return f.Days, nil
}

func sameRows(a, b []exportRow, dept bool) bool {
	if len(a) != len(b) {
		return false
	}
	n := func(s string) string { return strings.Join(strings.Fields(s), " ") }
	h := func(p *float64) float64 {
		if p == nil {
			return 0
		}
		return *p
	}
	for i := range a {
		if n(a[i].Text) != n(b[i].Text) || dept && n(a[i].Department) != n(b[i].Department) || math.Abs(h(a[i].Hours)-h(b[i].Hours)) > 0.011 {
			return false
		}
	}
	return true
}

// classify решает, что делать с днём. codes: коды присутствия, найденные в прошлых днях пользователя.
func classify(d transferDay, w *weekReport, codes map[string]string) (status, presence string) {
	presence = codes[d.Kind]
	switch {
	case w == nil:
		return "missing", presence
	case !w.IDOK:
		return "format", presence
	case w.Approval != "open" && w.Approval != "draft":
		return "closed", presence
	case presence == "":
		return "nocode", presence
	}
	known := w.Presence == presentCode
	for _, c := range codes {
		known = known || c == w.Presence
	}
	switch {
	case !known:
		return "absent", presence
	case len(w.Rows) == 0:
		return "new", presence
	case sameRows(d.Rows, w.Rows, true):
		if w.Presence == presence && w.Approval == "draft" {
			return "same", presence
		}
		return "update", presence
	case len(d.Prev) > 0 && sameRows(d.Prev, w.Rows, false):
		return "update", presence
	}
	return "conflict", presence
}

const weekLib = idJS + `
const rowsOf=x=>(x.activities||[]).filter(a=>a.department||a.description||a.duration).map(a=>({department:a.department||'',text:a.description||'',hours:typeof a.duration==='number'?a.duration:null}));
const api='/auszubildende/api/reports/week/?',id=(await own()).studentId;
const get=async()=>{const r=await fetch(api+new URLSearchParams({id,isCalledFromCalendar:'undefined',week:W.week,year:W.year}),{credentials:'same-origin',headers:{Accept:'application/json'}});if(!r.ok)throw Error('http '+r.status);const j=await r.json();if(!Array.isArray(j.activity_reports))throw Error('format');return j.activity_reports};
const brief=x=>({date:x.date,approval:x.approval,presence:x.presence,rows:rowsOf(x),idok:typeof x.id==='string'&&x.id!==''&&x.id===x._id});`

const readWeekJS = `(async()=>{const W=%s;` + weekLib + `return JSON.stringify((await get()).map(brief))})()`

// W: {week,year,days:[{date,presence,rows,expect}]}
const saveWeekJS = `(async()=>{const W=%s;` + weekLib + `
const CLS='Infinity\\Models\\Entities\\ActivityReports\\Activity',J=JSON.stringify,now=await get(),out={done:[],skipped:[],failed:[],touched:[]},before=new Map(now.map(x=>[x.date,J(brief(x))]));
if(!now.every(x=>brief(x).idok))throw Error('format');
const want=new Map();for(const d of W.days){const x=now.find(y=>y.date===d.date);if(x&&(x.approval==='open'||x.approval==='draft')&&J(rowsOf(x))===J(d.expect))want.set(d.date,d);else out.skipped.push(d.date)}
if(!want.size)return J(out);
const body=now.map(x=>{const d=want.get(x.date),acts=d?d.rows.map(r=>({department:r.department||null,description:r.text,duration:r.hours})):x.activities||[];
return{activities:acts.map((a,i)=>({application_id:a.application_id??null,classname:a.classname||CLS,department:a.department??null,description:a.description??null,duration:a.duration??null,idx:i,network_id:a.network_id??null,uuid:x.date+'_activity_item_'+i})),activityReportId:x.id,approval:d?'draft':x.approval,assignments:x.assignments||[],date:x.date,presence:d?d.presence:x.presence}});
if(!body.every(b=>want.has(b.date)?b.approval==='draft':b.approval===now.find(x=>x.date===b.date).approval))throw Error('guard');
const r=await fetch(api+new URLSearchParams({id,isMultiDay:'false'}),{method:'PATCH',credentials:'same-origin',headers:{'Content-Type':'application/json',Accept:'application/json'},body:J(body)});
if(!r.ok)throw Error('http '+r.status);
const n=s=>s.trim().split(/\s+/).join(' ');
for(const x of await get()){const d=want.get(x.date),b=brief(x);if(!d){if(J(b)!==before.get(x.date))out.touched.push(x.date);continue}
const ok=b.approval==='draft'&&b.presence===d.presence&&b.rows.length===d.rows.length&&b.rows.every((a,i)=>n(a.text)===n(d.rows[i].text)&&Math.abs((a.hours||0)-d.rows[i].hours)<.011);(ok?out.done:out.failed).push(x.date);want.delete(x.date)}
out.failed.push(...want.keys());return J(out)})()`

// Коды школьных дней портал нигде не объясняет, поэтому они берутся из прошлых дней самого пользователя:
// страница года даёт подпись дня, месячный запрос даёт его код.
const codesJS = `(async()=>{const labels=%s,years=%s;` + idJS + `const id=(await own()).studentId,out={},seen={};
for(const y of years){const r=await fetch('/auszubildende/kalender/jahr/'+y+'/',{credentials:'same-origin'});if(!r.ok)continue;
const by={};for(const a of new DOMParser().parseFromString(await r.text(),'text/html').querySelectorAll('a[data-presence][href*="/tag/"]')){const d=(a.getAttribute('href').match(/\/tag\/(\d{4}-\d\d-\d\d)/)||[])[1],l=a.dataset.presence;if(d&&labels.includes(l)&&!out[l]&&(!by[l]||d>by[l]))by[l]=d}
for(const l in by){const[Y,M]=by[l].split('-').map(Number),k=Y+'-'+M;if(!seen[k]){const m=await fetch('/auszubildende/api/reports/month/?'+new URLSearchParams({id,month:M,year:Y}),{credentials:'same-origin',headers:{Accept:'application/json'}});if(!m.ok)continue;seen[k]=(await m.json()).activity_reports||[]}
const x=seen[k].find(x=>x.date===by[l]);if(x&&typeof x.presence==='string')out[l]=x.presence}}
return JSON.stringify(out)})()`

func toJS(v any) string { b, _ := json.Marshal(v); return string(b) }

type isoWeek struct {
	Year int `json:"year"`
	Week int `json:"week"`
}

func weekOf(date string) isoWeek {
	t, _ := time.Parse("2006-01-02", date)
	y, w := t.ISOWeek()
	return isoWeek{y, w}
}

func (r *recorder) loadTransfer(b []byte) error {
	days, err := readTransfer(b, time.Now().Format("2006-01-02"))
	r.mu.Lock()
	defer r.mu.Unlock()
	if r.expBusy {
		return errors.New("Программа занята, повторите позже.")
	}
	if err != nil {
		r.trMsg = err.Error()
		return err
	}
	r.tr = nil
	for _, d := range days {
		r.tr = append(r.tr, planDay{transferDay: d})
	}
	r.trReady = false
	r.trMsg = fmt.Sprintf("Файл принят, дней: %d.", len(days))
	return nil
}

func (r *recorder) begin(msg string) bool {
	r.mu.Lock()
	defer r.mu.Unlock()
	if r.expBusy {
		return false
	}
	r.expBusy, r.trMsg = true, msg
	return true
}

func (r *recorder) end(msg string) {
	r.mu.Lock()
	r.expBusy, r.trMsg = false, msg
	r.mu.Unlock()
}

func (r *recorder) say(msg string) { r.mu.Lock(); r.trMsg = msg; r.mu.Unlock() }

func (r *recorder) plan() []planDay {
	r.mu.Lock()
	defer r.mu.Unlock()
	return append([]planDay{}, r.tr...)
}

// preview только читает: показывает, что изменится.
func (r *recorder) preview() {
	if !r.begin("Сверяю с Berichtsheft") {
		return
	}
	days := r.plan()
	session, _ := r.findSession()
	if session == "" {
		r.end("Войдите в Berichtsheft в соседнем окне и нажмите «Проверить».")
		return
	}
	need, kinds := []string{}, map[string]bool{}
	for _, d := range days {
		if d.Kind != "betrieb" && !kinds[d.Kind] {
			kinds[d.Kind] = true
			need = append(need, kindLabel[d.Kind])
		}
	}
	codes := map[string]string{"betrieb": presentCode}
	if len(need) > 0 {
		var got map[string]string
		y := time.Now().Year()
		if err := r.eval(session, fmt.Sprintf(codesJS, toJS(need), toJS([]int{y, y - 1})), &got); err != nil {
			r.end("Не удалось прочитать прошлые школьные дни. Повторите.")
			return
		}
		for k := range kinds {
			if c := got[kindLabel[k]]; c != "" {
				codes[k] = c
			}
		}
	}
	weeks := map[isoWeek]map[string]*weekReport{}
	for i := range days {
		d := &days[i]
		w := weekOf(d.Date)
		if weeks[w] == nil {
			r.say(fmt.Sprintf("Читаю KW %d", w.Week))
			var reps []weekReport
			if err := r.eval(session, fmt.Sprintf(readWeekJS, toJS(w)), &reps); err != nil {
				r.end(fmt.Sprintf("KW %d не прочитана. Проверьте вход и повторите.", w.Week))
				return
			}
			weeks[w] = map[string]*weekReport{}
			for j := range reps {
				weeks[w][reps[j].Date] = &reps[j]
			}
			time.Sleep(exportPause)
		}
		x := weeks[w][d.Date]
		d.Status, d.Presence = classify(d.transferDay, x, codes)
		d.Existing = []exportRow{}
		if x != nil && x.Rows != nil {
			d.Existing = x.Rows
		}
	}
	r.mu.Lock()
	r.tr, r.trReady, r.expBusy = days, true, false
	r.trMsg = "Проверьте список. Ничего ещё не записано."
	r.mu.Unlock()
}

// apply сохраняет черновики. replace: дни, где пользователь разрешил заменить другой текст.
func (r *recorder) apply(dir string, replace map[string]bool) {
	r.mu.Lock()
	ready := r.trReady
	r.mu.Unlock()
	if !ready || !r.begin("Сохраняю черновики") {
		return
	}
	days := r.plan()
	session, _ := r.findSession()
	if session == "" {
		r.end("Войдите в Berichtsheft в соседнем окне и повторите.")
		return
	}
	type job struct {
		Date     string      `json:"date"`
		Presence string      `json:"presence"`
		Rows     []exportRow `json:"rows"`
		Expect   []exportRow `json:"expect"`
	}
	jobs, order, idx, backup := map[isoWeek][]job{}, []isoWeek{}, map[string]int{}, []H{}
	for i, d := range days {
		if d.Status != "new" && d.Status != "update" && !(d.Status == "conflict" && replace[d.Date]) {
			continue
		}
		w := weekOf(d.Date)
		if jobs[w] == nil {
			order = append(order, w)
		}
		jobs[w] = append(jobs[w], job{d.Date, d.Presence, d.Rows, d.Existing})
		idx[d.Date] = i
		backup = append(backup, H{"date": d.Date, "rows": d.Existing})
	}
	if len(order) == 0 {
		r.end("Нет дней для записи.")
		return
	}
	b, _ := json.MarshalIndent(H{"format": "berichtsheft-backup", "created": time.Now().Format(time.RFC3339), "days": backup}, "", " ")
	if os.WriteFile(filepath.Join(dir, "berichtsheft-backup-"+time.Now().Format("2006-01-02_15-04-05")+".json"), b, 0o600) != nil {
		r.end("Копия прежнего состояния не сохранилась, поэтому запись не начата.")
		return
	}
	saved, trouble := 0, ""
	var first, last string
	for _, w := range order {
		r.say(fmt.Sprintf("Сохраняю KW %d", w.Week))
		var res struct{ Done, Skipped, Failed, Touched []string }
		err := r.eval(session, fmt.Sprintf(saveWeekJS, toJS(H{"week": w.Week, "year": w.Year, "days": jobs[w]})), &res)
		mark := func(ds []string, s string) {
			for _, d := range ds {
				if i, ok := idx[d]; ok {
					days[i].Result = s
				}
			}
		}
		if err != nil {
			for _, j := range jobs[w] {
				days[idx[j.Date]].Result = "unknown"
			}
			trouble = fmt.Sprintf("KW %d: ответ не получен, проверьте неделю в Berichtsheft. Дальше не записано.", w.Week)
			break
		}
		mark(res.Done, "saved")
		mark(res.Skipped, "changed")
		mark(res.Failed, "failed")
		saved += len(res.Done)
		for _, d := range res.Done {
			if first == "" || d < first {
				first = d
			}
			if d > last {
				last = d
			}
		}
		if len(res.Failed) > 0 || len(res.Touched) > 0 {
			trouble = fmt.Sprintf("KW %d: после записи содержимое отличается (%s). Проверьте неделю в Berichtsheft. Дальше не записано.", w.Week, strings.Join(append(res.Failed, res.Touched...), ", "))
			break
		}
		time.Sleep(exportPause)
	}
	r.write(H{"t": r.ms(), "kind": "transfer", "saved": saved, "trouble": trouble != ""})
	msg := fmt.Sprintf("Сохранено черновиков: %d.", saved)
	if saved > 0 {
		a, _ := time.Parse("2006-01-02", first[:8]+"01")
		z, _ := time.Parse("2006-01-02", last[:8]+"01")
		if path, _, err := r.readMonths(session, dir, a, z, r.say); err == nil {
			msg += " Для отметки в приложении заметок откройте файл сверки: " + path
			if !r.quiet {
				reveal(path)
			}
		}
	}
	if trouble != "" {
		msg += " " + trouble
	}
	r.mu.Lock()
	r.tr, r.trReady, r.expBusy, r.trMsg = days, false, false, msg
	tabs := r.tabs()
	r.mu.Unlock()
	// Открытая страница хранит старую неделю: её сохранение вернуло бы прежнее содержимое.
	for _, s := range tabs {
		r.c.call(s, "Page.reload", nil)
	}
}

// watch подхватывает файл переноса из папки загрузок.
func (r *recorder) watch(dirs []string, stop <-chan struct{}) {
	last, since := "", r.start.Add(-12*time.Hour)
	wantPreview := false
	for {
		select {
		case <-stop:
			return
		case <-r.c.closed:
			return
		case <-time.After(1500 * time.Millisecond):
		}
		var best string
		var mod time.Time
		for _, d := range dirs {
			l, _ := filepath.Glob(filepath.Join(d, "berichtsheft-transfer*.json"))
			for _, p := range l {
				if st, err := os.Stat(p); err == nil && st.ModTime().After(since) && st.ModTime().After(mod) && st.Size() < 4<<20 {
					best, mod = p, st.ModTime()
				}
			}
		}
		if key := best + mod.String(); best != "" && key != last {
			r.mu.Lock()
			busy := r.expBusy
			r.mu.Unlock()
			if busy {
				continue
			}
			last = key
			if b, err := os.ReadFile(best); err == nil && r.loadTransfer(b) == nil {
				wantPreview = true
			}
		}
		if wantPreview {
			r.mu.Lock()
			in := len(r.tabs()) > 0
			r.mu.Unlock()
			if in {
				wantPreview = false
				r.preview()
			}
		}
	}
}
