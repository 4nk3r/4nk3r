package main

import (
	_ "embed"
	"errors"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"unicode/utf8"
)

// App ist die Verbindung zwischen Menü (mod.js) und Festplatte. Sie kennt nur den Ordner mods, keine Unterordner und keine freien Pfade.
type App struct{ dir string }

// Mod ist eine Datei aus dem Ordner mods
type Mod struct {
	Name string `json:"name"`
	Text string `json:"text"`
}

const maxMod = 4 << 20

var guterName = regexp.MustCompile(`^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,80}\.json$`)

//go:embed beispiele/LIESMICH.txt
var liesmich []byte

//go:embed beispiele/beispiel-golf2-turbo.json
var beispielDaten []byte

//go:embed beispiele/beispiel-tacho.js
var beispielProgramm []byte

func neueApp(base string) *App {
	a := &App{dir: filepath.Join(base, "mods")}
	// Beispiele nur beim allerersten Start: Gelöschtes kommt nicht wieder
	if _, err := os.Stat(a.dir); errors.Is(err, os.ErrNotExist) && os.MkdirAll(a.dir, 0o755) == nil {
		os.WriteFile(filepath.Join(a.dir, "LIESMICH.txt"), liesmich, 0o644)
		os.WriteFile(filepath.Join(a.dir, "beispiel-golf2-turbo.json"), beispielDaten, 0o644)
		os.WriteFile(filepath.Join(a.dir, "beispiel-tacho.js"), beispielProgramm, 0o644)
	}
	return a
}

// Mods liest alle .json und .js im Ordner
func (a *App) Mods() ([]Mod, error) {
	L, err := os.ReadDir(a.dir)
	if errors.Is(err, os.ErrNotExist) {
		return []Mod{}, nil
	}
	if err != nil {
		return nil, err
	}
	R := []Mod{}
	for _, e := range L {
		x := strings.ToLower(filepath.Ext(e.Name()))
		if !e.Type().IsRegular() || x != ".json" && x != ".js" {
			continue
		}
		f, err := os.Open(filepath.Join(a.dir, e.Name()))
		if err != nil {
			continue
		}
		b, err := io.ReadAll(io.LimitReader(f, maxMod+1))
		f.Close()
		if err != nil || len(b) > maxMod || !utf8.Valid(b) {
			continue
		}
		R = append(R, Mod{e.Name(), strings.TrimPrefix(string(b), "\ufeff")})
	}
	sort.Slice(R, func(i, j int) bool { return R[i].Name < R[j].Name })
	return R, nil
}

// Speichern legt einen Daten-Mod ab. Nur .json, nur im Ordner mods; Vorhandenes bekommt eine Nummer statt überschrieben zu werden
func (a *App) Speichern(name, text string) (string, error) {
	if !guterName.MatchString(name) || len(text) > maxMod {
		return "", errors.New("ungültiger Name / недопустимое имя")
	}
	if err := os.MkdirAll(a.dir, 0o755); err != nil {
		return "", err
	}
	stamm := strings.TrimSuffix(name, ".json")
	for i := 1; i < 100; i++ {
		n := name
		if i > 1 {
			n = stamm + "-" + itoa(i) + ".json"
		}
		f, err := os.OpenFile(filepath.Join(a.dir, n), os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0o644)
		if errors.Is(err, os.ErrExist) {
			continue
		}
		if err != nil {
			return "", err
		}
		_, err = f.WriteString(text)
		if e := f.Close(); err == nil {
			err = e
		}
		return n, err
	}
	return "", errors.New("zu viele Dateien / слишком много файлов")
}

func itoa(i int) string {
	if i < 10 {
		return string(rune('0' + i))
	}
	return itoa(i/10) + string(rune('0'+i%10))
}
