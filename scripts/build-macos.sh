#!/bin/bash
# Baut Farbcode-Löser.app (Universal: Apple Silicon und Intel) und das .dmg
# nach dist-macos/. Benötigt nur Node.js und die Xcode Command Line Tools.
#
# Ohne weitere Angaben wird ad hoc signiert, also ohne Apple-Entwicklerkonto.
# Für eine reguläre Verteilung (siehe docs/macos.md):
#   CODESIGN_IDENTITY  "Developer ID Application: …" aus dem Schlüsselbund
#   NOTARY_PROFILE     mit `xcrun notarytool store-credentials` angelegtes Profil
set -euo pipefail
cd "$(dirname "$0")/.."

readonly NAME="Farbcode-Löser"
readonly MIN_MACOS="14.0"
readonly OUT="dist-macos"
readonly APP="$OUT/$NAME.app"
VERSION="$(node -p 'require("./package.json").version')"
readonly VERSION
readonly DMG="$OUT/Farbcode-Loeser-$VERSION-universal.dmg"
readonly IDENTITY="${CODESIGN_IDENTITY:--}"

if [[ -n "${NOTARY_PROFILE:-}" && "$IDENTITY" == "-" ]]; then
  echo "NOTARY_PROFILE benötigt auch CODESIGN_IDENTITY." >&2
  exit 1
fi

npm run build

rm -rf "$OUT"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"

pids=()
for arch in arm64 x86_64; do
  swiftc -O -swift-version 5 -target "$arch-apple-macosx$MIN_MACOS" \
    macos/main.swift -o "$work/$arch" &
  pids+=($!)
done
swiftc macos/make-icon.swift -o "$work/make-icon" &
pids+=($!)
# Einzeln warten, damit ein Compilerfehler den Build abbricht.
for pid in "${pids[@]}"; do wait "$pid"; done

lipo -create "$work/arm64" "$work/x86_64" -output "$APP/Contents/MacOS/farbcode-loeser"

"$work/make-icon" "$work/AppIcon.iconset"
iconutil -c icns "$work/AppIcon.iconset" -o "$APP/Contents/Resources/AppIcon.icns"

cp dist/index.html "$APP/Contents/Resources/"
sed -e "s/__VERSION__/$VERSION/" -e "s/__MIN_MACOS__/$MIN_MACOS/" \
  macos/Info.plist > "$APP/Contents/Info.plist"
plutil -lint "$APP/Contents/Info.plist"

if [[ "$IDENTITY" == "-" ]]; then
  codesign --force --sign - "$APP"
else
  codesign --force --options runtime --timestamp --sign "$IDENTITY" "$APP"
fi
codesign --verify --strict "$APP"

staging="$work/dmg"
mkdir "$staging"
ditto "$APP" "$staging/$NAME.app"
ln -s /Applications "$staging/Programme"
cp macos/Installation.txt "$staging/"
hdiutil create -quiet -volname "$NAME" -srcfolder "$staging" -format UDZO "$DMG"

if [[ -n "${NOTARY_PROFILE:-}" ]]; then
  codesign --timestamp --sign "$IDENTITY" "$DMG"
  xcrun notarytool submit "$DMG" --keychain-profile "$NOTARY_PROFILE" --wait
  xcrun stapler staple "$DMG"
fi
echo "Fertig: $DMG"
