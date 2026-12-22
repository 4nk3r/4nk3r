package main

import (
	_ "embed"
	"encoding/json"
	"io"
	"net"
	"net/http"
	"path/filepath"
	"strconv"
)

//go:embed panel.html
var panelHTML []byte

// Панель доступна только этому компьютеру и только по случайному адресу.
func servePanel(r *recorder, key, path, portal string, stop func()) (string, error) {
	l, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		return "", err
	}
	host, base := l.Addr().String(), "/"+key+"/"
	mux := http.NewServeMux()
	mux.HandleFunc(base, func(w http.ResponseWriter, q *http.Request) {
		if q.Host != host {
			http.Error(w, "", http.StatusForbidden)
			return
		}
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Referrer-Policy", "no-referrer")
		act := q.URL.Path[len(base):]
		if act == "" {
			w.Header().Set("Content-Type", "text/html; charset=utf-8")
			w.Header().Set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'")
			w.Write(panelHTML)
			return
		}
		if act != "state" {
			if q.Method != "POST" {
				http.Error(w, "", http.StatusMethodNotAllowed)
				return
			}
			switch act {
			case "pause", "text":
				r.mu.Lock()
				v := q.URL.Query().Get("on") == "1"
				if act == "pause" {
					r.paused = v
				} else {
					r.keepText = v
				}
				r.mu.Unlock()
				r.write(H{"t": r.ms(), "kind": act, "on": v})
			case "mark":
				b := make([]byte, 400)
				n, _ := q.Body.Read(b)
				if n > 0 {
					r.write(H{"t": r.ms(), "kind": "mark", "text": cleaner{keepText: true}.str("", string(b[:n]))})
				}
			case "transfer":
				b, err := io.ReadAll(http.MaxBytesReader(w, q.Body, 4<<20))
				if err != nil {
					http.Error(w, "", http.StatusRequestEntityTooLarge)
					return
				}
				if r.loadTransfer(b) == nil {
					go r.preview()
				}
			case "preview":
				go r.preview()
			case "apply":
				rep := map[string]bool{}
				for _, d := range q.URL.Query()["replace"] {
					rep[d] = true
				}
				go r.apply(filepath.Dir(path), rep)
			case "export":
				months, err := strconv.Atoi(q.URL.Query().Get("months"))
				if err != nil || months < 0 || months > 48 {
					http.Error(w, "", http.StatusBadRequest)
					return
				}
				go r.export(filepath.Dir(path), months)
			case "open":
				go r.openPortal(portal)
			case "stop":
				stop()
			default:
				http.NotFound(w, q)
				return
			}
		}
		r.mu.Lock()
		s := H{"paused": r.paused, "text": r.keepText, "requests": r.requests, "clicks": r.clicks, "logins": r.logins, "last": append([]H{}, r.last...), "file": path, "expBusy": r.expBusy, "expMsg": r.expMsg, "tr": append([]planDay{}, r.tr...), "trReady": r.trReady, "trMsg": r.trMsg}
		r.mu.Unlock()
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(s)
	})
	go http.Serve(l, mux)
	return "http://" + host + base, nil
}
