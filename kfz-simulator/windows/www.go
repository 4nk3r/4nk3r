package main

import (
	"embed"
	"io/fs"
)

// build.sh legt die Anwendung in www ab
//
//go:embed all:www
var files embed.FS

func www() fs.FS {
	f, err := fs.Sub(files, "www")
	if err != nil {
		panic(err)
	}
	return f
}
