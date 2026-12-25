#!/bin/sh
# EXE für Windows 10/11 (x64) bauen, auch unter Linux: build.sh <Ziel.exe>. Braucht Go. NAME=3.2 setzt die Version.
# Mit ZIEL=linux entsteht stattdessen ein Prüfserver mit denselben Dateien (pruef.go).
set -e
A=$(cd "$(dirname "$0")" && pwd); W=$(dirname "$A"); O=$1; V=${NAME:-1.0}; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
case $O in /*) ;; *) O=$PWD/$O;; esac
cp "$A"/*.go "$A/go.mod" "$A/go.sum" "$T/"; mkdir -p "$T/www/fonts" "$T/winres"
cp -rL "$W/index.html" "$W/css" "$W/js" "$W/img" "$T/www/"; cp "$W"/android/fonts/* "$T/www/fonts/"; cp "$A/huelle.js" "$T/www/js/"
# Schrift aus dem Paket statt aus dem Netz, dazu die Fensterfunktionen
sed -i 's#https://fonts.googleapis.com/css2[^"]*#fonts/barlow.css#; s#<script src="js/circuit.js">#<script src="js/huelle.js"></script>&#' "$T/www/index.html"
grep -q fonts/barlow.css "$T/www/index.html"; grep -q js/huelle.js "$T/www/index.html"
cd "$T"
if [ "$ZIEL" = linux ]; then CGO_ENABLED=0 go build -o "$O" .; exit; fi
cp "$A/icon.png" winres/; sed "s/@V@/$V/g" "$A/winres.json" > winres/winres.json
go run github.com/tc-hib/go-winres@v0.3.3 make --arch amd64
# Wails hat keine Einstellung für Startparameter von WebView2: in der Kopie des Quelltexts ergänzen
go mod vendor
F=vendor/github.com/wailsapp/wails/v2/internal/frontend/desktop/windows/frontend.go
sed -i 's#^\tchromium := f.chromium$#&\n\tchromium.AdditionalBrowserArgs = append(chromium.AdditionalBrowserArgs, strings.Fields(os.Getenv("KFZ_WEBVIEW_ARGS"))...)#' "$F"
grep -q KFZ_WEBVIEW_ARGS "$F"
CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -trimpath -tags desktop,production -ldflags "-s -w -H windowsgui" -o "$O" .
