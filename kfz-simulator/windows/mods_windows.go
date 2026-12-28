//go:build windows

package main

import (
	"os"
	"os/exec"
)

// Ordner öffnet den Ordner mods im Explorer
func (a *App) Ordner() error {
	if err := os.MkdirAll(a.dir, 0o755); err != nil {
		return err
	}
	return exec.Command("explorer.exe", a.dir).Start()
}
