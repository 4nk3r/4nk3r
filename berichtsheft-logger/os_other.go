//go:build !windows

package main

import (
	"fmt"
	"os"
)

func findBrowser() string { return "" }
func showError(s string)  { fmt.Fprintln(os.Stderr, s) }
func reveal(p string)     { fmt.Println(p) }
