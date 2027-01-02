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
NDK="${ANDROID_NDK_HOME:-}"
if [[ ! -d "$NDK/toolchains/llvm" ]]; then
    NDK=$(find "$SDK/ndk" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)
fi
CLANG="$NDK/toolchains/llvm/prebuilt/linux-x86_64/bin/clang++"
[[ -x "$CLANG" ]] || { echo "Falta Android NDK para Linux"; exit 1; }
node native/table.cjs > "$TMP/table.hpp"
for target in arm64-v8a:aarch64 armeabi-v7a:armv7a x86_64:x86_64 x86:i686; do
    abi=${target%:*}
    arch=${target#*:}
    triple="$arch-linux-android26"
    if [[ "$arch" == armv7a ]]; then triple=armv7a-linux-androideabi26; fi
    mkdir -p "$TMP/lib/$abi"
    "$CLANG" --target="$triple" -std=c++17 -I"$TMP" -O2 -fvisibility=hidden -fno-exceptions -fno-rtti \
        -shared -fPIC -static-libstdc++ -Wl,-z,max-page-size=16384 -Wl,--no-undefined -Wl,-s \
        native/duel.cpp -llog -o "$TMP/lib/$abi/librpcombat.so"
done
"$TOOLS/aapt2" compile --dir android/res -o "$TMP/res.zip"
# Archive references used in older releases stay in Git, outside the APK.
mkdir -p "$TMP/assets"
for entry in game/*; do
    case "$entry" in
        game/a[0-9]*.webp|game/c[0-9]*.webp|game/lv?.webp|game/cr?.webp|game/rects.js) continue ;;
        game/rig[0-4].webp|game/stance*.webp|game/idle*.webp|game/walk*.webp|game/strike*.webp|game/fitting.webp) continue ;;
        game/duo.webp|game/twins.webp|game/fuyu.webp|game/splash.webp) continue ;;
    esac
    cp -R "$entry" "$TMP/assets/"
done
MANIFEST=android/AndroidManifest.xml
# Disposable signing keys cannot replace a previous install. Keep every
# test channel separate, reserving the stable ID for a persistent key.
[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
channel=""
if [[ "${GITHUB_EVENT_NAME:-}" == pull_request || "${PREVIEW:-}" == 1 ]]; then
    OUT="RPmods-Fighters-$VERSION-preview.apk"
    channel=preview
elif [[ -z "${SIGN_STORE_B64:-}" ]]; then
    channel=test
fi
if [[ -n "$channel" ]]; then
    sed -e "s/package=\"games\.rpmods\.fighters\.bloom\"/package=\"games.rpmods.fighters.bloom.$channel${VERSION//./_}\"/" \
        -e "s/android:label=\"RPmods Fighters Bloom\"/android:label=\"RPmods Fighters $VERSION $channel\"/" \
        "$MANIFEST" > "$TMP/AndroidManifest.xml"
    MANIFEST="$TMP/AndroidManifest.xml"
fi
"$TOOLS/aapt2" link -I "$JAR" --manifest "$MANIFEST" -A "$TMP/assets" -0 mp4 -0 ogg -o "$TMP/game.apk" "$TMP/res.zip"
javac -source 8 -target 8 -cp "$JAR" -d "$TMP/obj" android/src/MainActivity.java
"$TOOLS/d8" --min-api 26 --lib "$JAR" --output "$TMP/dex" "$TMP/obj/games/rpmods/fighters"/MainActivity*.class
(cd "$TMP/dex" && zip -0q "$TMP/game.apk" classes.dex)
(cd "$TMP" && zip -q game.apk lib/*/librpcombat.so)
"$TOOLS/zipalign" -P 16 -f 4 "$TMP/game.apk" "$TMP/aligned.apk"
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
