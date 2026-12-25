//go:build !windows

// Nur zum Prüfen unter Linux: liefert dieselben Dateien über denselben Wails-Server an einen Browser. pruef [Adresse]
package main

import (
	"log"
	"net/http"
	"os"

	"github.com/wailsapp/wails/v2/pkg/assetserver"
	opt "github.com/wailsapp/wails/v2/pkg/options/assetserver"
)

// Ohne Fenster gibt es keine Wails-Laufzeit
type leer struct{}

func (leer) DesktopIPC() []byte       { return nil }
func (leer) WebsocketIPC() []byte     { return nil }
func (leer) RuntimeDesktopJS() []byte { return nil }

type meld struct{}

func (meld) Debug(string, ...interface{})     {}
func (meld) Error(f string, a ...interface{}) { log.Printf(f, a...) }

func main() {
	a := "127.0.0.1:8769"
	if len(os.Args) > 1 {
		a = os.Args[1]
	}
	s, err := assetserver.NewAssetServer("{}", opt.Options{Assets: www()}, false, meld{}, leer{})
	if err != nil {
		log.Fatal(err)
	}
	log.Fatal(http.ListenAndServe(a, s))
}
