//go:build windows

// Hülle für Windows: ein Fenster mit WebView2 (Edge), alle Dateien der Anwendung stecken in der EXE.
package main

import (
	"context"
	"os"
	"path/filepath"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	"github.com/wailsapp/wails/v2/pkg/options/windows"
	"github.com/wailsapp/wails/v2/pkg/runtime"
)

const name = "Kfz-Diagnosesimulator"

func main() {
	// Fester Ort, damit Spielstände bei neuen Versionen und umbenannter EXE erhalten bleiben
	base, err := os.UserCacheDir() // %LOCALAPPDATA%
	if err != nil {
		base = os.TempDir()
	}
	// Notebooks mit zwei Grafikchips: den schnellen nehmen. Ton ohne vorherigen Klick erlauben.
	// Wails leert WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS; build.sh ergänzt dort das Lesen von KFZ_WEBVIEW_ARGS.
	os.Setenv("KFZ_WEBVIEW_ARGS", os.Getenv("KFZ_WEBVIEW_ARGS")+" --force_high_performance_gpu --autoplay-policy=no-user-gesture-required")

	daten := filepath.Join(base, name)
	app := neueApp(daten)
	var ctx context.Context
	m := windows.DefaultMessages()
	m.MissingRequirements = "WebView2"
	m.Webview2NotInstalled = "Нет Microsoft Edge WebView2 / Microsoft Edge WebView2 is missing / fehlt.\n"
	m.InstallationRequired = "Игре нужен Microsoft Edge WebView2. Нажмите OK: он скачается у Microsoft и встанет сам, это около минуты.\n\nThe game needs Microsoft Edge WebView2. Press OK to download and install it from Microsoft, it takes about a minute.\n\nDas Programm braucht Microsoft Edge WebView2. OK lädt es von Microsoft und installiert es, das dauert etwa eine Minute."
	m.UpdateRequired = "WebView2 старый. Нажмите OK, и он обновится.\nWebView2 is too old. Press OK to update it.\nWebView2 ist zu alt. OK: aktualisieren."
	m.FailedToInstall = "Поставить не вышло. / Installation failed. / Installation fehlgeschlagen."
	m.WebView2ProcessCrash = "WebView2 закрылся, запустите игру ещё раз. / WebView2 has closed, please start the game again. / WebView2 wurde beendet, bitte neu starten."

	err = wails.Run(&options.App{
		Title: name, Width: 1280, Height: 800, MinWidth: 480, MinHeight: 400,
		WindowStartState: options.Maximised,
		BackgroundColour: options.NewRGB(7, 41, 79),
		AssetServer:      &assetserver.Options{Assets: www()},
		OnStartup:        func(c context.Context) { ctx = c },
		Bind:             []interface{}{app},
		SingleInstanceLock: &options.SingleInstanceLock{UniqueId: "de.mainbrueck.kfz", OnSecondInstanceLaunch: func(options.SecondInstanceData) {
			if ctx != nil {
				runtime.WindowUnminimise(ctx)
				runtime.Show(ctx)
			}
		}},
		Windows: &windows.Options{
			WebviewBrowserPath:  os.Getenv("KFZ_WEBVIEW"), // nur zum Prüfen: Ordner einer mitgelieferten WebView2
			WebviewUserDataPath: daten, Theme: windows.Dark, Messages: m, DisablePinchZoom: true,
			CustomTheme: &windows.ThemeSettings{DarkModeTitleBar: windows.RGB(7, 41, 79), DarkModeTitleBarInactive: windows.RGB(7, 41, 79), DarkModeTitleText: windows.RGB(255, 255, 255), DarkModeTitleTextInactive: windows.RGB(170, 190, 210), DarkModeBorder: windows.RGB(7, 41, 79), DarkModeBorderInactive: windows.RGB(7, 41, 79)},
		},
	})
	if err != nil {
		os.WriteFile(filepath.Join(os.TempDir(), name+".log"), []byte(err.Error()), 0o600)
		os.Exit(1)
	}
}
