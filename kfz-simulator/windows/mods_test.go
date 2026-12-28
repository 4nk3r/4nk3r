package main

import (
	"os"
	"path/filepath"
	"testing"
)

func TestMods(t *testing.T) {
	b := t.TempDir()
	a := neueApp(b)
	L, err := a.Mods()
	if err != nil || len(L) != 2 {
		t.Fatalf("Beispiele: %v %v", L, err)
	}
	for _, n := range []string{"../weg.json", `..\weg.json`, "a/b.json", "x.js", "", ".json", "x.json.exe", "C:x.json"} {
		if _, err := a.Speichern(n, "{}"); err == nil {
			t.Errorf("%q wurde angenommen", n)
		}
	}
	n1, e1 := a.Speichern("mein-mod.json", "1")
	n2, e2 := a.Speichern("mein-mod.json", "2")
	if e1 != nil || e2 != nil || n1 != "mein-mod.json" || n2 != "mein-mod-2.json" {
		t.Fatal(n1, e1, n2, e2)
	}
	if x, _ := os.ReadFile(filepath.Join(a.dir, n1)); string(x) != "1" {
		t.Error("überschrieben")
	}
	os.Remove(filepath.Join(a.dir, "beispiel-tacho.js"))
	neueApp(b)
	if L, _ = a.Mods(); len(L) != 3 {
		t.Errorf("Gelöschtes Beispiel kam zurück: %d", len(L))
	}
	os.WriteFile(filepath.Join(a.dir, "gross.js"), make([]byte, maxMod+1), 0o644)
	os.Mkdir(filepath.Join(a.dir, "ordner.js"), 0o755)
	if L, _ = a.Mods(); len(L) != 3 {
		t.Errorf("zu große Datei oder Ordner gelesen: %d", len(L))
	}
}
