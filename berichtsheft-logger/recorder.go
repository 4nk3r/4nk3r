package main

import (
	"bytes"
	"encoding/base64"
	"encoding/json"
	"net/url"
	"os"
	"regexp"
	"sort"
	"strings"
	"sync"
	"time"
)

func sortStrings(a []string) { sort.Strings(a) }

type H = map[string]any

type recorder struct {
	c     *cdp
	hosts []string
	start time.Time

	mu       sync.Mutex
	f        *os.File
	n        int
	paused   bool
	keepText bool
	requests int
	clicks   int
	logins   int
	last     []H
	open     map[string]H
	others   map[string]bool
	pages    map[string]bool // открытые вкладки, кроме панели
	bodies   sync.WaitGroup
	sessions map[string]string // сессия отладки -> вкладка
	urls     map[string]string // вкладка -> адрес
	expBusy  bool
	expMsg   string
	quiet    bool
	tr       []planDay
	trReady  bool
	trMsg    string
}

var (
	reLoginHost = regexp.MustCompile(`(?i)^(sso|auth|login|idp|id|accounts?)[.-]`)
	reLoginPath = regexp.MustCompile(`(?i)/(login|logout|signin|signout|oauth2?|openid-connect|realms|passwor[dt]|callback)(/|$|\.)`)
)

// scope: "rec" пишем, "login" только считаем, "" чужой сайт.
func (r *recorder) scope(raw string) string {
	u, err := url.Parse(raw)
	if err != nil || u.Scheme != "https" && u.Scheme != "http" {
		return ""
	}
	h := strings.ToLower(u.Hostname())
	for _, a := range r.hosts {
		if h == a || strings.HasSuffix(h, "."+a) {
			if reLoginHost.MatchString(h) || reLoginPath.MatchString(u.Path) {
				return "login"
			}
			return "rec"
		}
	}
	return ""
}

func (r *recorder) clean() cleaner {
	r.mu.Lock()
	defer r.mu.Unlock()
	return cleaner{keepText: r.keepText}
}

func (r *recorder) write(e H) {
	r.mu.Lock()
	defer r.mu.Unlock()
	if r.f == nil {
		return
	}
	r.n++
	e["n"] = r.n
	var b bytes.Buffer
	j := json.NewEncoder(&b)
	j.SetEscapeHTML(false)
	if j.Encode(e) == nil {
		r.f.Write(b.Bytes())
	}
}

func (r *recorder) ms() int64 { return time.Since(r.start).Milliseconds() }

const world = "berichtsheft-logger"

// Клики: только подпись кнопки и имена поля, без содержимого.
const clickJS = `(()=>{const on=(k,e)=>{const t=e.target&&e.target.closest&&e.target.closest(k==='click'?'button,a,input[type=submit],input[type=button],input[type=checkbox],input[type=radio],[role=button]':'input,select,textarea');if(!t||t.type==='password'||typeof __bhlog!=='function')return;
const b=t.matches('button,[role=button],input[type=submit],input[type=button]');
__bhlog(JSON.stringify({kind:k,tag:t.tagName.toLowerCase(),type:t.type||'',id:t.id||'',name:t.getAttribute('name')||'',cls:(t.getAttribute('class')||'').slice(0,120),label:b?(t.innerText||t.value||t.getAttribute('aria-label')||'').trim().slice(0,60):'',href:t.tagName==='A'?t.href:'',at:location.href}))};
addEventListener('click',e=>on('click',e),true);addEventListener('change',e=>on('change',e),true)})()`

func (r *recorder) attach(session string) {
	c := r.c
	c.call(session, "Network.enable", H{"maxPostDataSize": 2 << 20, "maxResourceBufferSize": 20 << 20, "maxTotalBufferSize": 100 << 20})
	c.call(session, "Target.setAutoAttach", H{"autoAttach": true, "waitForDebuggerOnStart": true, "flatten": true})
	c.call(session, "Runtime.enable", nil)
	c.call(session, "Runtime.addBinding", H{"name": "__bhlog", "executionContextName": world})
	c.call(session, "Page.enable", nil)
	c.call(session, "Page.addScriptToEvaluateOnNewDocument", H{"source": clickJS, "worldName": world, "runImmediately": true})
	c.call(session, "Runtime.runIfWaitingForDebugger", nil)
}

func (r *recorder) loop() {
	for {
		select {
		case m := <-r.c.events:
			r.event(m)
		case <-r.c.closed:
			for {
				select {
				case m := <-r.c.events:
					r.event(m)
				default:
					return
				}
			}
		}
	}
}

type response struct {
	Status   int               `json:"status"`
	MimeType string            `json:"mimeType"`
	Headers  map[string]string `json:"headers"`
}

func (r *recorder) event(m message) {
	switch m.Method {
	case "Target.attachedToTarget":
		var p struct {
			SessionID  string `json:"sessionId"`
			TargetInfo struct {
				TargetID string `json:"targetId"`
				Type     string `json:"type"`
				URL      string `json:"url"`
			} `json:"targetInfo"`
		}
		json.Unmarshal(m.Params, &p)
		if p.TargetInfo.Type == "page" {
			r.mu.Lock()
			r.sessions[p.SessionID] = p.TargetInfo.TargetID
			r.urls[p.TargetInfo.TargetID] = p.TargetInfo.URL
			r.mu.Unlock()
		}
		go r.attach(p.SessionID)

	case "Runtime.bindingCalled":
		var p struct{ Name, Payload string }
		json.Unmarshal(m.Params, &p)
		var e map[string]string
		if p.Name != "__bhlog" || json.Unmarshal([]byte(p.Payload), &e) != nil || r.isPaused() || r.scope(e["at"]) != "rec" {
			return
		}
		cl := cleaner{keepText: true}
		out := H{"t": r.ms(), "kind": e["kind"], "page": cl.url(e["at"])}
		for _, k := range []string{"tag", "type", "id", "name", "cls", "label"} {
			if e[k] != "" {
				out[k] = cl.str("", e[k])
			}
		}
		if e["href"] != "" && r.scope(e["href"]) == "rec" {
			out["href"] = cl.url(e["href"])
		}
		r.write(out)
		r.mu.Lock()
		r.clicks++
		r.mu.Unlock()

	case "Network.requestWillBeSent":
		var p struct {
			RequestID   string `json:"requestId"`
			DocumentURL string `json:"documentURL"`
			Type        string `json:"type"`
			Request     struct {
				URL         string            `json:"url"`
				Method      string            `json:"method"`
				Headers     map[string]string `json:"headers"`
				PostData    string            `json:"postData"`
				HasPostData bool              `json:"hasPostData"`
			} `json:"request"`
			Redirect *response `json:"redirectResponse"`
		}
		if json.Unmarshal(m.Params, &p) != nil {
			return
		}
		key := m.Session + "/" + p.RequestID
		if p.Redirect != nil {
			r.finish(m.Session, p.RequestID, p.Redirect, false)
		}
		switch r.scope(p.Request.URL) {
		case "login":
			r.mu.Lock()
			r.logins++
			r.mu.Unlock()
			return
		case "":
			if u, err := url.Parse(p.Request.URL); err == nil && strings.HasPrefix(u.Scheme, "http") && u.Hostname() != "127.0.0.1" {
				r.mu.Lock()
				r.others[u.Hostname()] = true
				r.mu.Unlock()
			}
			return
		}
		if r.isPaused() {
			return
		}
		cl := r.clean()
		e := H{"t": r.ms(), "kind": "request", "method": p.Request.Method, "url": cl.url(p.Request.URL), "type": p.Type, "reqHeaders": cl.headers(p.Request.Headers)}
		if r.scope(p.DocumentURL) == "rec" {
			e["page"] = cl.url(p.DocumentURL)
		}
		ct := ""
		for k, v := range p.Request.Headers {
			if strings.EqualFold(k, "content-type") {
				ct = v
			}
		}
		r.mu.Lock()
		r.open[key] = e
		r.mu.Unlock()
		if p.Request.PostData != "" {
			e["reqBody"] = cl.body(ct, []byte(p.Request.PostData))
		} else if p.Request.HasPostData {
			r.bodies.Add(1)
			go func() {
				defer r.bodies.Done()
				b, err := r.c.call(m.Session, "Network.getRequestPostData", H{"requestId": p.RequestID})
				var d struct{ PostData string }
				if err == nil && json.Unmarshal(b, &d) == nil {
					r.write(H{"t": r.ms(), "kind": "requestBody", "method": p.Request.Method, "url": cl.url(p.Request.URL), "reqBody": cl.body(ct, []byte(d.PostData))})
				}
			}()
		}

	case "Network.responseReceived":
		var p struct {
			RequestID string   `json:"requestId"`
			Response  response `json:"response"`
		}
		if json.Unmarshal(m.Params, &p) != nil {
			return
		}
		cl := r.clean()
		r.mu.Lock()
		if e := r.open[m.Session+"/"+p.RequestID]; e != nil {
			e["status"], e["mime"], e["resHeaders"] = p.Response.Status, p.Response.MimeType, cl.headers(p.Response.Headers)
		}
		r.mu.Unlock()

	case "Network.loadingFinished", "Network.loadingFailed":
		var p struct {
			RequestID string `json:"requestId"`
			ErrorText string `json:"errorText"`
		}
		json.Unmarshal(m.Params, &p)
		if p.ErrorText != "" {
			r.mu.Lock()
			if e := r.open[m.Session+"/"+p.RequestID]; e != nil {
				e["error"] = p.ErrorText
			}
			r.mu.Unlock()
		}
		r.finish(m.Session, p.RequestID, nil, p.ErrorText == "")

	case "Target.targetCreated", "Target.targetInfoChanged":
		var p struct {
			TargetInfo struct {
				TargetID string `json:"targetId"`
				Type     string `json:"type"`
				URL      string `json:"url"`
			} `json:"targetInfo"`
		}
		json.Unmarshal(m.Params, &p)
		if p.TargetInfo.Type == "page" {
			r.mu.Lock()
			r.pages[p.TargetInfo.TargetID] = true
			r.urls[p.TargetInfo.TargetID] = p.TargetInfo.URL
			r.mu.Unlock()
		}
	case "Target.targetDestroyed":
		var p struct{ TargetID string }
		json.Unmarshal(m.Params, &p)
		r.mu.Lock()
		delete(r.pages, p.TargetID)
		delete(r.urls, p.TargetID)
		empty := len(r.pages) == 0
		r.mu.Unlock()
		if empty { // все окна закрыты: не оставлять браузер в фоне
			go r.c.call("", "Browser.close", nil)
		}
	}
}

func (r *recorder) finish(session, id string, redirect *response, body bool) {
	key := session + "/" + id
	r.mu.Lock()
	e := r.open[key]
	delete(r.open, key)
	r.mu.Unlock()
	if e == nil {
		return
	}
	cl := r.clean()
	if redirect != nil {
		e["status"], e["resHeaders"] = redirect.Status, cl.headers(redirect.Headers)
	}
	done := func() {
		e["ms"] = r.ms() - e["t"].(int64)
		r.write(e)
		r.mu.Lock()
		r.requests++
		r.last = append(r.last, H{"method": e["method"], "url": e["url"], "status": e["status"]})
		if len(r.last) > 12 {
			r.last = r.last[1:]
		}
		r.mu.Unlock()
	}
	mime, _ := e["mime"].(string)
	if !body || !(strings.Contains(mime, "json") || strings.Contains(mime, "html")) { // код и картинки не сохраняются
		done()
		return
	}
	r.bodies.Add(1)
	go func() {
		defer r.bodies.Done()
		if b, err := r.c.call(session, "Network.getResponseBody", H{"requestId": id}); err == nil {
			var d struct {
				Body          string `json:"body"`
				Base64Encoded bool   `json:"base64Encoded"`
			}
			json.Unmarshal(b, &d)
			raw := []byte(d.Body)
			if d.Base64Encoded {
				raw, _ = base64.StdEncoding.DecodeString(d.Body)
			}
			e["resBody"] = cl.body(mime, raw)
		} else {
			e["resBody"] = "[тело недоступно]"
		}
		done()
	}()
}

func (r *recorder) isPaused() bool { r.mu.Lock(); defer r.mu.Unlock(); return r.paused }

func (r *recorder) close() {
	r.mu.Lock()
	hosts := []string{}
	for h := range r.others {
		hosts = append(hosts, h)
	}
	sort.Strings(hosts)
	left, requests, clicks, logins := r.open, r.requests, r.clicks, r.logins
	r.open = map[string]H{}
	r.mu.Unlock()
	for _, e := range left {
		e["error"] = "не завершён"
		r.write(e)
	}
	r.write(H{"t": r.ms(), "kind": "end", "requests": requests, "clicks": clicks, "loginRequestsSkipped": logins, "otherHosts": hosts})
	r.mu.Lock()
	if r.f != nil {
		r.f.Close()
		r.f = nil
	}
	r.mu.Unlock()
}
