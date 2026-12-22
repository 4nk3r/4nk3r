package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"time"
)

// Выгрузка: только GET-запросы, из уже открытой вкладки пользователя и только по его собственному id,
// который страница портала сообщает сама. Идентификатор вкладку не покидает.

const exportPause = 500 * time.Millisecond

const idJS = `const own=async()=>{let r=document.getElementById('root');if(!r||!r.dataset.studentId){const a=await fetch('/auszubildende/kalender/woche/',{credentials:'same-origin'});if(!a.ok)throw Error('login');r=new DOMParser().parseFromString(await a.text(),'text/html').getElementById('root')}if(!r||!r.dataset.studentId)throw Error('login');return r.dataset};`

const infoJS = `(async()=>{` + idJS + `const d=await own();return JSON.stringify({start:d.studentStartDate||''})})()`

const monthJS = `(async()=>{` + idJS + `const d=await own();
const r=await fetch('/auszubildende/api/reports/month/?'+new URLSearchParams({id:d.studentId,month:%d,year:%d}),{credentials:'same-origin',headers:{Accept:'application/json'}});
if(!r.ok)throw Error('http '+r.status);const j=await r.json();if(!Array.isArray(j.activity_reports))throw Error('format');
return JSON.stringify(j.activity_reports.map(x=>({date:x.date,approval:x.approval,presence:x.presence,rows:(x.activities||[]).filter(a=>a.department||a.description||a.duration).map(a=>({department:a.department||'',text:a.description||'',hours:typeof a.duration==='number'?a.duration:null}))})))})()`

type exportRow struct {
	Department string   `json:"department"`
	Text       string   `json:"text"`
	Hours      *float64 `json:"hours"`
}

type exportDay struct {
	Date     string      `json:"date"`
	Approval string      `json:"approval"`
	Presence string      `json:"presence"`
	Rows     []exportRow `json:"rows"`
}

func (r *recorder) eval(session, js string, out any) error {
	b, err := r.c.call(session, "Runtime.evaluate", H{"expression": js, "awaitPromise": true, "returnByValue": true})
	if err != nil {
		return err
	}
	var v struct {
		Result struct {
			Value string `json:"value"`
		} `json:"result"`
		Exception *struct {
			Exception struct {
				Description string `json:"description"`
			} `json:"exception"`
		} `json:"exceptionDetails"`
	}
	if err := json.Unmarshal(b, &v); err != nil {
		return err
	}
	if v.Exception != nil {
		return errors.New(v.Exception.Exception.Description)
	}
	return json.Unmarshal([]byte(v.Result.Value), out)
}

// firstMonth: с какого месяца читать. months 0: вся Ausbildung.
func firstMonth(now time.Time, months int, start string) time.Time {
	cur := time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, time.UTC)
	begin := cur.AddDate(-4, 0, 0) // не длиннее четырёх лет
	if s, err := time.Parse("2006-01-02", start); err == nil && s.After(begin) {
		begin = time.Date(s.Year(), s.Month(), 1, 0, 0, 0, 0, time.UTC)
	}
	if months > 0 {
		if m := cur.AddDate(0, 1-months, 0); m.After(begin) {
			return m
		}
	}
	if begin.After(cur) {
		return cur
	}
	return begin
}

// tabs: вкладки портала после входа. Вызывать под r.mu.
func (r *recorder) tabs() []string {
	out := []string{}
	for s, id := range r.sessions {
		if r.scope(r.urls[id]) == "rec" {
			out = append(out, s)
		}
	}
	sort.Strings(out)
	return out
}

func (r *recorder) findSession() (session, start string) {
	r.mu.Lock()
	tabs := r.tabs()
	r.mu.Unlock()
	var info struct{ Start string }
	for _, s := range tabs {
		if r.eval(s, infoJS, &info) == nil {
			return s, info.Start
		}
	}
	return "", ""
}

// readMonths читает месяцы from..to и пишет файл выгрузки.
func (r *recorder) readMonths(session, dir string, from, to time.Time, say func(string)) (string, int, error) {
	now := time.Now()
	days := []exportDay{}
	for m := from; !m.After(to); m = m.AddDate(0, 1, 0) {
		say("Читаю " + m.Format("01.2006"))
		var part []exportDay
		if err := r.eval(session, fmt.Sprintf(monthJS, int(m.Month()), m.Year()), &part); err != nil {
			return "", 0, fmt.Errorf("Не прочитан месяц %s. Файл не создан. Проверьте вход и повторите.", m.Format("01.2006"))
		}
		days = append(days, part...)
		time.Sleep(exportPause)
	}
	sort.SliceStable(days, func(i, j int) bool { return days[i].Date < days[j].Date })
	b, _ := json.MarshalIndent(H{"format": "berichtsheft-export", "version": 1, "created": now.Format(time.RFC3339),
		"from": from.Format("2006-01-02"), "to": to.AddDate(0, 1, -1).Format("2006-01-02"), "days": days}, "", " ")
	path := filepath.Join(dir, "berichtsheft-export-"+now.Format("2006-01-02_15-04-05")+".json")
	if err := os.WriteFile(path, b, 0o600); err != nil {
		return "", 0, errors.New("Не удалось сохранить файл.")
	}
	return path, len(days), nil
}

func (r *recorder) export(dir string, months int) {
	say := func(s string) { r.mu.Lock(); r.expMsg = s; r.mu.Unlock() }
	r.mu.Lock()
	if r.expBusy {
		r.mu.Unlock()
		return
	}
	r.expBusy, r.expMsg = true, "Ищу вкладку Berichtsheft"
	r.mu.Unlock()
	defer func() { r.mu.Lock(); r.expBusy = false; r.mu.Unlock() }()
	session, start := r.findSession()
	if session == "" {
		say("Сначала войдите в Berichtsheft в соседнем окне, затем повторите.")
		return
	}
	r.write(H{"t": r.ms(), "kind": "export", "months": months})
	now := time.Now()
	path, n, err := r.readMonths(session, dir, firstMonth(now, months, start), time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, time.UTC), say)
	if err != nil {
		say(err.Error())
		return
	}
	say(fmt.Sprintf("Готово, дней: %d. Файл: %s", n, path))
	if !r.quiet {
		reveal(path)
	}
}
