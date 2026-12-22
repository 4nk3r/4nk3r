package main

// Очистка: всё, что попадает в журнал, проходит через этот файл до записи на диск.

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"mime"
	"mime/multipart"
	"net/url"
	"regexp"
	"strings"
	"unicode/utf8"

	"golang.org/x/net/html"
)

const removed = "[удалено]"

var (
	reSecretKey = regexp.MustCompile(`(?i)(pass(wor[dt])?|pwd|token|secret|session|cookie|jwt|csrf|xsrf|nonce|api_?key|credential|authoriz|^auth$|^_?sid$)`)
	reOAuthKey  = regexp.MustCompile(`(?i)^(code|state|session_state|iss|ticket|assertion)$`)
	rePersonKey = regexp.MustCompile(`(?i)(e-?mail|phone|telefon|mobil|handy|vorname|nachname|(first|last|full|display|user|given|family|sur)_?-?name|benutzername|geburt|birth|adresse|address|stra(ss|ß)e|street|postal|^plz$|^zip$|^(wohn)?ort$|^city$|iban|kunde|kennzeichen|^fin$|^vin$|avatar|signature|unterschrift|photo|foto|(user|student|instructor|sender|target)_?-?id$|^sender$|absender|empf(ae|ä)nger|recipient|_by$|(crea|modi)user$)`)
	rePersonObj = regexp.MustCompile(`(?i)(user|azubi|auszubildend|ausbilder|trainer|lehrer|teacher|person|betrieb$|company|firma|schule$|school$|student|apprentice|owner|author|creator|instructor|profile?$)`)
	reTextKey   = regexp.MustCompile(`(?i)(taetigkeit|tätigkeit|text|beschreibung|description|kommentar|comment|bemerkung|content|activit|notiz|^notes?$|message|nachricht)`)

	reEmail    = regexp.MustCompile(`[\p{L}\d._%+-]+@[\p{L}\d.-]+\.\p{L}{2,}`)
	reJWT      = regexp.MustCompile(`eyJ[\w-]{5,}(\.[\w-]+){1,4}`)
	reFIN      = regexp.MustCompile(`\b[A-HJ-NPR-Z0-9]{17}\b`)
	rePlate    = regexp.MustCompile(`\b[A-ZÄÖÜ]{1,3}-[A-Z]{1,2} ?\d{1,4}[EH]?\b`)
	reUUID     = regexp.MustCompile(`(?i)^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$`)
	reOpaque   = regexp.MustCompile(`^[\w+/=.~-]{32,}$`)
	reNameKey  = regexp.MustCompile(`(?i)^(name|label|title|bezeichnung)$`)
	reEnumKey  = regexp.MustCompile(`(?i)(status|state|type|presence|approval|class|department|abteilung|label)`)
	reFullName = regexp.MustCompile(`^(\p{Lu}[\p{Ll}-]+[, ]+){1,2}\p{Lu}[\p{L}-]+$`)
	rePlain    = regexp.MustCompile(`^[\d.,:/ TZ+-]{0,32}$`) // числа, даты, время
	reIdent    = regexp.MustCompile(`^[\p{L}\d_.:#/-]{1,40}$`)
)

type cleaner struct{ keepText bool }

func (c cleaner) str(key, v string) string {
	if v == "" {
		return v
	}
	if reSecretKey.MatchString(key) || rePersonKey.MatchString(key) {
		return removed
	}
	if t := strings.TrimSpace(v); strings.HasPrefix(t, "<") && strings.Contains(t, ">") {
		return c.html([]byte(v))
	}
	// Два слова с большой буквы: скорее имя. Исключение: поля со статусами и отделами.
	if key != "" && !reEnumKey.MatchString(key) && reFullName.MatchString(v) {
		return removed
	}
	v = reJWT.ReplaceAllString(v, removed)
	v = reEmail.ReplaceAllString(v, removed)
	if rePlain.MatchString(v) || reUUID.MatchString(v) {
		return v
	}
	if reOpaque.MatchString(v) && !strings.Contains(v, removed) {
		return fmt.Sprintf("[скрыто, %d знаков]", len(v))
	}
	n := utf8.RuneCountInString(v)
	v = rePlate.ReplaceAllString(reFIN.ReplaceAllString(v, removed), removed)
	if !c.keepText && (n > 24 && strings.ContainsAny(v, " \n") || reTextKey.MatchString(key) && !reIdent.MatchString(v)) {
		return fmt.Sprintf("[текст, %d знаков]", n)
	}
	if n > 4000 {
		return string([]rune(v)[:4000]) + "…"
	}
	return v
}

// value обходит JSON. person: объект описывает человека или предприятие.
func (c cleaner) value(key string, v any, person bool) any {
	switch x := v.(type) {
	case map[string]any:
		p, near := person || rePersonObj.MatchString(key), false
		for k := range x {
			near = near || rePersonKey.MatchString(k)
		}
		out := make(map[string]any, len(x))
		for k, w := range x {
			// Рядом с почтой или телефоном поле name почти наверняка имя человека.
			out[c.str("", k)] = c.value(k, w, p || near && reNameKey.MatchString(k))
		}
		return out
	case []any:
		n := len(x)
		if n > 60 {
			x = x[:60]
		}
		out := make([]any, 0, len(x)+1)
		for _, w := range x {
			out = append(out, c.value(key, w, person || rePersonObj.MatchString(key)))
		}
		if n > 60 {
			out = append(out, fmt.Sprintf("[ещё %d]", n-60))
		}
		return out
	case string:
		if person && !rePlain.MatchString(x) && !reUUID.MatchString(x) {
			return removed
		}
		return c.str(key, x)
	case json.Number:
		if reSecretKey.MatchString(key) || rePersonKey.MatchString(key) {
			return removed
		}
	}
	return v
}

func (c cleaner) url(raw string) string {
	u, err := url.Parse(raw)
	if err != nil {
		return removed
	}
	if u.Scheme != "" && u.Scheme != "http" && u.Scheme != "https" {
		return u.Scheme + ":" + removed
	}
	parts := strings.Split(u.Path, "/")
	for i, p := range parts {
		parts[i] = c.str("", p)
	}
	out := strings.Join(parts, "/")
	if u.Host != "" {
		out = u.Scheme + "://" + u.Host + out
	}
	if q := u.Query(); len(q) > 0 {
		var a []string
		for k, vs := range q {
			for _, v := range vs {
				if reOAuthKey.MatchString(k) {
					v = removed
				}
				a = append(a, c.str("", k)+"="+c.str(k, v))
			}
		}
		sortStrings(a)
		out += "?" + strings.Join(a, "&")
	}
	return out
}

// Значения заголовков пишутся только из короткого списка безопасных, у остальных остаётся имя.
var safeHeader = map[string]bool{"content-type": true, "accept": true, "content-length": true, "x-requested-with": true, "cache-control": true, "allow": true}

var noiseHeader = map[string]bool{"user-agent": true, "referer": true, "origin": true, "date": true, "server": true, "accept-language": true, "accept-encoding": true, "connection": true, "keep-alive": true, "upgrade-insecure-requests": true, "strict-transport-security": true, "vary": true, "priority": true, "pragma": true, "expires": true}

func (c cleaner) headers(h map[string]string) map[string]string {
	out := map[string]string{}
	for k, v := range h {
		k = strings.ToLower(k)
		switch {
		case strings.HasPrefix(k, "sec-") || noiseHeader[k]:
		case k == "content-type": // граница multipart не нужна
			out[k] = strings.TrimSpace(strings.Split(v, ";")[0])
		case safeHeader[k]:
			out[k] = v
		case k == "location":
			out[k] = c.url(v)
		default:
			out[k] = removed
		}
	}
	return out
}

func (c cleaner) body(ctype string, b []byte) any {
	if len(b) == 0 {
		return nil
	}
	mt, params, _ := mime.ParseMediaType(ctype)
	t := bytes.TrimSpace(b)
	if strings.HasSuffix(mt, "json") || len(t) > 0 && (t[0] == '{' || t[0] == '[') {
		d := json.NewDecoder(bytes.NewReader(t))
		d.UseNumber()
		var v any
		if d.Decode(&v) == nil {
			return c.value("", v, false)
		}
		return fmt.Sprintf("[JSON не разобран, %d байт]", len(b))
	}
	switch {
	case mt == "application/x-www-form-urlencoded":
		q, err := url.ParseQuery(string(t))
		if err != nil {
			break
		}
		out := map[string]any{}
		for k, vs := range q {
			a := []any{}
			for _, v := range vs {
				if reOAuthKey.MatchString(k) {
					v = removed
				}
				a = append(a, c.formValue(k, v))
			}
			out[c.str("", k)] = a
		}
		return map[string]any{"form": out}
	case mt == "multipart/form-data":
		out := []any{}
		r := multipart.NewReader(bytes.NewReader(b), params["boundary"])
		for len(out) < 200 {
			p, err := r.NextPart()
			if err != nil {
				break
			}
			v, _ := io.ReadAll(io.LimitReader(p, 1<<20))
			if p.FileName() != "" {
				out = append(out, map[string]any{"field": p.FormName(), "file": p.Header.Get("Content-Type"), "bytes": len(v)})
			} else {
				out = append(out, map[string]any{"field": p.FormName(), "value": c.formValue(p.FormName(), string(v))})
			}
		}
		return map[string]any{"multipart": out}
	case mt == "text/html" || mt == "application/xhtml+xml":
		return map[string]any{"html": c.html(b)}
	}
	return fmt.Sprintf("[%s, %d байт]", mt, len(b))
}

// Поле формы может само содержать JSON.
func (c cleaner) formValue(k, v string) any {
	t := strings.TrimSpace(v)
	if strings.HasPrefix(t, "{") || strings.HasPrefix(t, "[") {
		d := json.NewDecoder(strings.NewReader(t))
		d.UseNumber()
		var x any
		if d.Decode(&x) == nil {
			return c.value(k, x, false)
		}
	}
	return c.str(k, v)
}

var (
	keepAttr = map[string]bool{"id": true, "class": true, "name": true, "type": true, "for": true, "method": true, "role": true, "maxlength": true, "min": true, "max": true, "step": true, "required": true, "disabled": true, "readonly": true, "checked": true, "selected": true, "multiple": true, "colspan": true, "enctype": true, "hidden": true}
	urlAttr  = map[string]bool{"href": true, "action": true, "formaction": true, "src": true}
	keepTxt  = map[string]bool{"button": true, "label": true, "option": true, "th": true, "legend": true}
	voidTag  = map[string]bool{"area": true, "base": true, "br": true, "col": true, "embed": true, "hr": true, "img": true, "input": true, "link": true, "meta": true, "source": true, "track": true, "wbr": true}
	skipTag  = map[string]bool{"script": true, "style": true, "svg": true, "noscript": true, "head": true, "iframe": true}
)

// html оставляет от страницы каркас: теги, имена полей, подписи кнопок. Видимый текст заменяется длиной.
func (c cleaner) html(b []byte) string {
	root, err := html.Parse(bytes.NewReader(b))
	if err != nil {
		return "[HTML не разобран]"
	}
	var out strings.Builder
	var walk func(n *html.Node, inPerson bool)
	walk = func(n *html.Node, inPerson bool) {
		if out.Len() > 600000 {
			return
		}
		switch n.Type {
		case html.TextNode:
			t := strings.Join(strings.Fields(n.Data), " ")
			if t == "" {
				return
			}
			p := n.Parent
			for p != nil && !keepTxt[p.Data] && (p.Data == "span" || p.Data == "b" || p.Data == "strong" || p.Data == "i") {
				p = p.Parent
			}
			if inPerson && !rePlain.MatchString(t) {
				t = removed
			} else if p != nil && keepTxt[p.Data] || rePlain.MatchString(t) {
				t = cleaner{keepText: true}.str("", t)
				if r := []rune(t); len(r) > 60 {
					t = string(r[:60]) + "…"
				}
			} else if c.keepText {
				t = c.str("", t)
			} else {
				t = fmt.Sprintf("[%d]", utf8.RuneCountInString(t))
			}
			out.WriteString(html.EscapeString(t))
			return
		case html.ElementNode:
			if n.Data == "script" {
				for _, a := range n.Attr {
					if a.Key == "src" {
						fmt.Fprintf(&out, "<script src=\"%s\"></script>\n", html.EscapeString(c.url(a.Val)))
					}
				}
			}
			if skipTag[n.Data] {
				return
			}
			typ, person := "", inPerson
			for _, a := range n.Attr {
				if a.Key == "type" {
					typ = strings.ToLower(a.Val)
				}
				if a.Key == "name" || a.Key == "id" || a.Key == "class" && n.Data != "body" && n.Data != "html" {
					person = person || n.Data == "select" && rePersonObj.MatchString(a.Val)
				}
			}
			name := ""
			for _, a := range n.Attr {
				if a.Key == "name" {
					name = a.Val
				}
			}
			out.WriteString("<" + n.Data)
			for _, a := range n.Attr {
				v, ok := "", false
				switch {
				case keepAttr[a.Key]:
					v, ok = cleaner{keepText: true}.str("", a.Val), true
				case urlAttr[a.Key]:
					v, ok = c.url(a.Val), true
				case a.Key == "value":
					ok = true
					switch {
					case typ == "submit" || typ == "button":
						v = cleaner{keepText: true}.str(name, a.Val)
					case reSecretKey.MatchString(name) || typ == "password" || person && !rePlain.MatchString(a.Val):
						v = removed
					case typ == "hidden" && !rePlain.MatchString(a.Val):
						v = removed
					default:
						v = c.str(name, a.Val)
					}
				case strings.HasPrefix(a.Key, "data-"):
					ok = true
					if s := fmt.Sprint(c.formValue(a.Key[5:], a.Val)); rePlain.MatchString(a.Val) || reIdent.MatchString(a.Val) && s == a.Val {
						v = s
					} else {
						v = removed
					}
				case strings.HasPrefix(a.Key, "on"):
					v, ok = removed, true
				}
				if ok {
					fmt.Fprintf(&out, " %s=\"%s\"", a.Key, html.EscapeString(v))
				}
			}
			out.WriteString(">")
			if voidTag[n.Data] {
				return
			}
			for ch := n.FirstChild; ch != nil; ch = ch.NextSibling {
				walk(ch, person)
			}
			out.WriteString("</" + n.Data + ">")
			if n.Data == "div" || n.Data == "tr" || n.Data == "form" || n.Data == "li" || n.Data == "option" {
				out.WriteString("\n")
			}
			return
		}
		for ch := n.FirstChild; ch != nil; ch = ch.NextSibling {
			walk(ch, inPerson)
		}
	}
	walk(root, false)
	return out.String()
}
