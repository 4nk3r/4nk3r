#!/bin/sh
# APK ohne Gradle bauen: build.sh <SDK-Ordner> <Schlüsselspeicher> <Ziel.apk>. Braucht build-tools 35.0.0, platforms/android-35 und ein JDK.
# Fehlt der Schlüsselspeicher, wird ein Testschlüssel erzeugt. Er gehört nicht ins Repository.
set -e
A=$(cd "$(dirname "$0")" && pwd); W=$(dirname "$A"); B=$1/build-tools/35.0.0; J=$1/platforms/android-35/android.jar; KS=$2; O=$3; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
mkdir -p "$T/assets/www" "$T/c" "$T/d" "$T/g"
cp -r "$W/index.html" "$W/css" "$W/js" "$W/img" "$T/assets/www/"; mkdir "$T/assets/www/fonts"; cp "$A"/fonts/* "$T/assets/www/fonts/"
# Schrift aus dem Paket statt aus dem Netz. Nach bau/buendel.js steckt sie schon in css/start.css
sed -i 's#https://fonts.googleapis.com/css2[^"]*#fonts/barlow.css#' "$T/assets/www/index.html"; grep -q 'fonts/barlow.css\|css/start.css' "$T/assets/www/index.html"
"$B/aapt2" compile --dir "$A/res" -o "$T/res.zip"
"$B/aapt2" link -o "$T/u.apk" -I "$J" --manifest "$A/AndroidManifest.xml" --java "$T/g" -A "$T/assets" --min-sdk-version 29 --target-sdk-version 35 --version-code "${CODE:-1}" --version-name "${NAME:-1.0}" "$T/res.zip"
javac -nowarn -source 11 -target 11 -classpath "$J" -d "$T/c" $(find "$A/src" "$T/g" -name '*.java')
"$B/d8" --release --min-api 29 --lib "$J" --output "$T/d" $(find "$T/c" -name '*.class')
(cd "$T/d" && zip -q "$T/u.apk" classes.dex)
"$B/zipalign" -f -p 4 "$T/u.apk" "$T/a.apk"
[ -f "$KS" ] || keytool -genkeypair -keystore "$KS" -storepass android -keypass android -alias test -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Test"
"$B/apksigner" sign --ks "$KS" --ks-pass pass:android --out "$O" "$T/a.apk"
"$B/apksigner" verify --print-certs "$O"
