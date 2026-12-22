package main

import (
	"crypto/rand"
	"encoding/hex"
	"flag"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

var onPanel = func(string) {} // для тестов

const tmpPrefix = "berichtsheft-logger-"

func main() {
	portal := flag.String("portal", "https://berichtsheft.autofachmann.de/", "адрес портала")
	hosts := flag.String("hosts", "autofachmann.de,lernwelt.vogel.de", "сайты, запросы к которым пишутся")
	browser := flag.String("browser", "", "путь к Chrome или Edge")
	dir := flag.String("dir", "", "папка для журнала")
	downloads := flag.String("downloads", "", "папка загрузок")
	headless := flag.Bool("headless", false, "без окон, для тестов")
	flag.Parse()
	if err := run(*portal, strings.Split(*hosts, ","), *browser, *dir, *downloads, *headless); err != nil {
		showError(err.Error())
		os.Exit(1)
	}
}

func logDir(want string) (string, error) {
	var tries []string
	if want != "" {
		tries = []string{want}
	} else {
		if exe, err := os.Executable(); err == nil {
			tries = append(tries, filepath.Join(filepath.Dir(exe), "logs"))
		}
		if h, err := os.UserHomeDir(); err == nil {
			tries = append(tries, filepath.Join(h, "BerichtsheftLogger"))
		}
	}
	for _, d := range tries {
		if os.MkdirAll(d, 0o700) == nil {
			if f, err := os.CreateTemp(d, ".probe"); err == nil {
				f.Close()
				os.Remove(f.Name())
				return d, nil
			}
		}
	}
	return "", fmt.Errorf("Не удалось создать папку для журнала.")
}

func run(portal string, hosts []string, browser, dir, downloads string, headless bool) error {
	if browser == "" {
		browser = findBrowser()
	}
	if browser == "" {
		return fmt.Errorf("Не найден Chrome или Edge.")
	}
	dir, err := logDir(dir)
	if err != nil {
		return err
	}
	// Остатки прошлых аварийных запусков содержат сессию входа, поэтому удаляются.
	if old, _ := filepath.Glob(filepath.Join(os.TempDir(), tmpPrefix+"*")); old != nil {
		for _, o := range old {
			if st, err := os.Stat(o); err == nil && time.Since(st.ModTime()) > 24*time.Hour {
				os.RemoveAll(o)
			}
		}
	}
	profile, err := os.MkdirTemp("", tmpPrefix)
	if err != nil {
		return err
	}
	defer func() {
		for i := 0; i < 20 && os.RemoveAll(profile) != nil; i++ {
			time.Sleep(300 * time.Millisecond)
		}
	}()

	r := &recorder{hosts: hosts, start: time.Now(), open: map[string]H{}, others: map[string]bool{}, pages: map[string]bool{}, sessions: map[string]string{}, urls: map[string]string{}, quiet: headless}
	path := filepath.Join(dir, "berichtsheft-log-"+r.start.Format("2006-01-02_15-04-05")+".jsonl")
	if r.f, err = os.OpenFile(path, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0o600); err != nil {
		return err
	}
	r.write(H{"kind": "start", "format": 1, "time": r.start.Format(time.RFC3339), "hosts": hosts})

	key := make([]byte, 16)
	rand.Read(key)
	var once sync.Once
	stop := make(chan struct{})
	panelURL, err := servePanel(r, hex.EncodeToString(key), path, portal, func() { once.Do(func() { close(stop) }) })
	if err != nil {
		return err
	}
	onPanel(panelURL)
	args := []string{"--user-data-dir=" + profile, "--remote-debugging-port=0", "--no-first-run", "--no-default-browser-check",
		"--disable-sync", "--disable-background-mode", "--disable-features=msImplicitSignin,msEdgeStartupBoost", "--window-size=460,760", "--app=" + panelURL}
	if headless {
		args = append(args, "--headless=new", "--no-sandbox")
	}
	cmd := exec.Command(browser, args...)
	if err := cmd.Start(); err != nil {
		return fmt.Errorf("Браузер не запустился: %v", err)
	}
	exited := make(chan struct{})
	go func() { cmd.Wait(); close(exited) }()

	var ws string
	for i := 0; i < 150 && ws == ""; i++ {
		time.Sleep(200 * time.Millisecond)
		if b, err := os.ReadFile(filepath.Join(profile, "DevToolsActivePort")); err == nil {
			if l := strings.Fields(string(b)); len(l) >= 2 {
				ws = "ws://127.0.0.1:" + l[0] + l[1]
			}
		}
	}
	if ws == "" {
		cmd.Process.Kill()
		r.close()
		return fmt.Errorf("Браузер не дал подключиться. Возможно, это запрещено политикой компьютера.")
	}
	if r.c, err = dial(ws); err != nil {
		cmd.Process.Kill()
		r.close()
		return err
	}
	looped := make(chan struct{})
	go func() { r.loop(); close(looped) }()
	r.c.call("", "Target.setDiscoverTargets", H{"discover": true})
	if _, err = r.c.call("", "Target.setAutoAttach", H{"autoAttach": true, "waitForDebuggerOnStart": true, "flatten": true}); err != nil {
		cmd.Process.Kill()
		r.close()
		return err
	}
	r.openPortal(portal)
	if downloads == "" {
		downloads = downloadsDir()
	}
	go r.watch([]string{downloads}, stop)

	select {
	case <-stop:
		time.Sleep(700 * time.Millisecond) // дать дойти последним ответам
		waitMax(&r.bodies, 5*time.Second)
		r.close()
		r.c.call("", "Browser.close", nil)
	case <-r.c.closed:
		<-looped
		waitMax(&r.bodies, 5*time.Second)
		r.close()
	}
	select {
	case <-exited:
	case <-time.After(8 * time.Second):
		cmd.Process.Kill()
	}
	if !headless {
		reveal(path)
	}
	return nil
}

func (r *recorder) openPortal(u string) {
	r.c.call("", "Target.createTarget", H{"url": u, "newWindow": true, "width": 1280, "height": 860})
}

func waitMax(w *sync.WaitGroup, d time.Duration) {
	ch := make(chan struct{})
	go func() { w.Wait(); close(ch) }()
	select {
	case <-ch:
	case <-time.After(d):
	}
}
