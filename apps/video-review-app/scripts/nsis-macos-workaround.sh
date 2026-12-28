#!/bin/bash
# Makes `bun run app:win` work on macOS 27.
# The Homebrew makensis (3.13) crashes with std::bad_alloc, even in Unicode mode,
# and the older electron-builder makensis crashes only in Unicode mode. This
# script unpacks the old makensis and installs an ANSI-mode wrapper into
# /tmp/vr-nsi-bin; app:win puts that folder first on PATH.
set -euo pipefail

EB=/tmp/eb-nsis
BIN=/tmp/vr-nsi-bin
NSIS_SHARE="$(brew --prefix makensis)/share/nsis"

if [ ! -x "$EB/mac/makensis" ]; then
  mkdir -p "$EB"
  curl -sSL -m 180 -o "$EB/nsis.7z" \
    "https://github.com/electron-userland/electron-builder-binaries/releases/download/nsis-3.0.4.1/nsis-3.0.4.1.7z"
  7z x -y -o"$EB" "$EB/nsis.7z" >/dev/null
  rm -f "$EB/nsis.7z"
fi

# The old package lacks three Win includes and a few plugins used by Tauri's script.
mkdir -p "$EB/Include/Win" "$EB/Plugins/x86-ansi"
cp "$NSIS_SHARE/Include/Win/COM.nsh" "$NSIS_SHARE/Include/Win/Propkey.nsh" \
  "$NSIS_SHARE/Include/Win/RestartManager.nsh" "$EB/Include/Win/"
cp -n "$NSIS_SHARE/Plugins/x86-ansi/"*.dll "$EB/Plugins/x86-ansi/" 2>/dev/null || true

mkdir -p "$BIN"
cat > "$BIN/makensis" <<'EOF'
#!/bin/bash
# Compile Tauri's installer script in ANSI mode with the old electron-builder
# makensis. /tmp/eb-nsis holds its files plus newer Win includes and plugins.
nsi=""
for a in "$@"; do case "$a" in *.nsi) nsi="$a";; esac; done
if [ -z "$nsi" ]; then echo "no .nsi argument" >&2; exit 2; fi
orig=$(cd "$(dirname "$nsi")" && pwd)
work=/tmp/vr-nsi-work
rm -rf "$work"; mkdir -p "$work"
cp -R "$orig"/. "$work"/
base=$(basename "$nsi")
f="$work/$base"
/usr/bin/sed -i '' -E \
  -e '1s/^\xEF\xBB\xBF//' \
  -e 's/^[[:space:]]*Unicode[[:space:]]+(true|false)[[:space:]]*$//' \
  -e 's/^Target x86-unicode[[:space:]]*$//' \
  -e 's#Plugins/x86-unicode#Plugins/x86-ansi#' "$f"
out=$(/usr/bin/sed -n -E 's/^!define OUTFILE "([^"]+)".*/\1/p' "$f" | head -1)
out=${out:-nsis-output.exe}
export NSISDIR=/tmp/eb-nsis
newargs=()
for a in "$@"; do if [ "$a" = "$nsi" ]; then newargs+=("$f"); else newargs+=("$a"); fi; done
/tmp/eb-nsis/mac/makensis "${newargs[@]}"
status=$?
if [ $status -eq 0 ]; then
  cp "$work/$out" "$orig/$out"
fi
exit $status
EOF
chmod +x "$BIN/makensis"
echo "NSIS ANSI workaround ready in $BIN"
