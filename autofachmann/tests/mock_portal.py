"""Local stand-in for kalender/v2. Only the ids named in the project brief are known facts
(#mainwrapper, #edit_button, activity_edit*, X/1275); everything else is an assumption."""
import json
import threading
from datetime import date
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit

MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August",
          "September", "Oktober", "November", "Dezember"]


class MockPortal:
    def __init__(self, start_month=(2026, 12)):
        self.days, self.requests = {}, []
        self.start_month, self.save_status = start_month, 200
        self.wrong_title = self.submit_on_save = self.release_flag = False
        portal = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass

            def reply(self, body, status=200):
                data = body.encode()
                self.send_response(status)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

            def do_GET(self):
                u = urlsplit(self.path)
                portal.requests.append(("GET", self.path, ""))
                if u.path == "/kalender/v2":
                    m = parse_qs(u.query).get("m")
                    y, mo = map(int, m[0].split("-")) if m else portal.start_month
                    self.reply(portal.calendar(y, mo))
                elif u.path.startswith("/kalender/v2/tag/"):
                    self.reply(portal.day(u.path.rsplit("/", 1)[1]))
                else:
                    self.reply("", 404)

            def do_POST(self):
                body = self.rfile.read(int(self.headers["Content-Length"])).decode()
                portal.requests.append((self.command, self.path, body))
                if self.path == "/api/day" and portal.save_status == 200:
                    d = json.loads(body)
                    portal.days[d["date"]] = {"rows": d["rows"], "status": d["status"],
                                              "state": "Eingereicht" if portal.submit_on_save else "Entwurf"}
                self.reply("{}", portal.save_status)

            do_PUT = do_PATCH = do_POST

        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.url = f"http://127.0.0.1:{self.server.server_port}/kalender/v2"

    def writes(self):
        return [r for r in self.requests if r[0] != "GET"]

    def calendar(self, y, m):
        prev, nxt = ((y - 1, 12) if m == 1 else (y, m - 1)), ((y + 1, 1) if m == 12 else (y, m + 1))
        cells = []
        for d in range(1, 32):
            try:
                iso = date(y, m, d).isoformat()
            except ValueError:
                break
            cells.append(f"<a href='/kalender/v2/tag/{iso}'>{d}</a>")
        return (f"<div id=mainwrapper><h2>{MONTHS[m - 1]} {y}</h2>"
                f"<a class=calendar-prev href='?m={prev[0]}-{prev[1]}'>&lt;</a>"
                f"<a class=calendar-next href='?m={nxt[0]}-{nxt[1]}'>&gt;</a>{' '.join(cells)}</div>")

    def day(self, iso):
        d = self.days.get(iso, {"rows": [], "status": "", "state": "Entwurf", "collapsed": False})
        shown = date.fromisoformat(iso)
        title = "Tag" if self.wrong_title else f"{shown.day}. {MONTHS[shown.month - 1]} {shown.year}"
        base = "" if not self.wrong_title else "<script>history.replaceState(0,'','/kalender/v2/x')</script>"
        chars = sum(len(r["text"]) for r in d["rows"])
        editable = d["state"] == "Entwurf"
        extra = ", released: false, release_date: null" if self.release_flag else ""
        rows = "".join(f"<textarea id=activity_edit_{i} maxlength=255></textarea><input id=duration_edit_{i}>"
                       for i in range(5))
        opts = "".join(f"<option value={v}>{t}</option>" for v, t in [
            ("", "Bitte wählen"), ("half-school", "Berufsschule/Betrieb"), ("full-present", "Betrieb"),
            ("full-school", "Berufsschule"), ("vacation", "Urlaub"), ("sick", "Krank")])
        read = "".join(f"<p>{r['text']} {r['dur']}</p>" for r in d["rows"])
        editor_hidden = "hidden" if d.get("collapsed", True) else ""
        return f"""{base}<div id=mainwrapper><h2>{title}</h2><span>{d['state']}</span> <span>{chars}/1275</span>
        {read}
        {'<button id=edit_button onclick="ed.hidden=false">Bearbeiten</button>' if editable else ''}
        <form id=ed {editor_hidden} onsubmit="return false"><select id=status_edit>{opts}</select>{rows}
        <button type=button id=save>Speichern</button>
        <button type=button id=submit_btn>Speichern und zur Überprüfung einreichen</button></form></div>
        <script>
        const send = (url, extra) => fetch(url, {{method:'POST', body: JSON.stringify({{date:'{iso}',
          status: status_edit.value{extra}, ...extra,
          rows: [0,1,2,3,4].map(i => ({{text: document.getElementById('activity_edit_'+i).value,
            dur: document.getElementById('duration_edit_'+i).value}})).filter(r => r.text)}})}}).catch(() => 0);
        const status_edit = document.getElementById('status_edit'), ed = document.getElementById('ed');
        document.getElementById('save').onclick = () => send('/api/day', {{}});
        document.getElementById('submit_btn').onclick = () => send('/api/day', {{action: 'submit_for_approval'}});
        </script>"""
