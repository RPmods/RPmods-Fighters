#!/usr/bin/env bash
# Offline Android SDK build, API 35. Only files inside game/ are bundled.
set -euo pipefail
cd "$(dirname "$0")/.."
SDK="${ANDROID_HOME:?Set ANDROID_HOME first}"
TOOLS="$SDK/build-tools/35.0.0"
JAR="$SDK/platforms/android-35/android.jar"
VERSION=$(cat VERSION)
OUT="RPmods-Fighters-$VERSION.apk"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
mkdir -p dist "$TMP/obj" "$TMP/dex"
"$TOOLS/aapt2" compile --dir android/res -o "$TMP/res.zip"
"$TOOLS/aapt2" link -I "$JAR" --manifest android/AndroidManifest.xml -A game -0 mp4 -0 ogg -o "$TMP/game.apk" "$TMP/res.zip"
javac -source 8 -target 8 -cp "$JAR" -d "$TMP/obj" android/src/MainActivity.java
"$TOOLS/d8" --min-api 26 --lib "$JAR" --output "$TMP/dex" "$TMP/obj/games/rpmods/fighters/MainActivity.class"
(cd "$TMP/dex" && zip -0q "$TMP/game.apk" classes.dex)
"$TOOLS/zipalign" -f 4 "$TMP/game.apk" "$TMP/aligned.apk"
if [[ -n "${SIGN_STORE_B64:-}" ]]; then
    printf %s "$SIGN_STORE_B64" | base64 --decode > "$TMP/game.p12"
    export SIGN_PASS="${SIGN_PASS:?Missing SIGN_PASS}"
else
    echo 'Sin firma permanente. Se generará una clave efímera para pruebas.'
    export SIGN_PASS=$(openssl rand -hex 24)
    keytool -genkeypair -alias fighters -keystore "$TMP/game.p12" -storetype PKCS12 -storepass:env SIGN_PASS -keyalg RSA -keysize 3072 -validity 7300 -dname "CN=RPmods Fighters Test"
fi
"$TOOLS/apksigner" sign --ks "$TMP/game.p12" --ks-pass env:SIGN_PASS --ks-key-alias fighters --out "dist/$OUT" "$TMP/aligned.apk"
"$TOOLS/apksigner" verify --verbose --print-certs "dist/$OUT"
"$TOOLS/aapt" dump badging "dist/$OUT"
rm -f "dist/$OUT.idsig"
(cd dist && sha256sum "$OUT" > SHA256SUMS)
