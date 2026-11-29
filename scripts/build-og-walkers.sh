#!/usr/bin/env bash
# Build each walker chapter's link card (1200x630) via headless Chrome.
#
# Output: assets/og/walkers/<slug>.png for each walkers/_src/<slug>/card.json,
# drawn by scripts/render-og-walker.html.
#
# Run from repo root, after node scripts/walkers/build.mjs:
#   bash scripts/build-og-walkers.sh            # render missing or stale cards
#   bash scripts/build-og-walkers.sh --force    # render every card again
#
# A card already on disk that is newer than its card.json is kept.
#
# Requires Google Chrome or Chromium (the macOS app, google-chrome or
# chromium on PATH, or $CHROME) and ImageMagick (Chrome's --screenshot
# leaves ~40px of bottom padding; we crop to exact 1200x630).

set -euo pipefail

FORCE=0
for arg in "$@"; do
  case "$arg" in
    --force) FORCE=1 ;;
    *) echo "error: unknown argument $arg" >&2; exit 1 ;;
  esac
done
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

if [ -z "${CHROME:-}" ]; then
  for c in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
      google-chrome google-chrome-stable chromium chromium-browser; do
    if command -v "$c" >/dev/null 2>&1; then CHROME="$(command -v "$c")"; break; fi
  done
fi
if [ -z "${CHROME:-}" ] || [ ! -x "$CHROME" ]; then
  echo "error: Chrome not found; set CHROME to its path" >&2
  exit 1
fi

if command -v magick >/dev/null 2>&1; then
  CROP=(magick)
elif command -v convert >/dev/null 2>&1; then
  CROP=(convert)
else
  echo "error: ImageMagick not found (brew install imagemagick)" >&2
  exit 1
fi

SANDBOX=()
if [ "$(uname)" = "Linux" ]; then SANDBOX=(--no-sandbox); fi

mkdir -p "$ROOT/assets/og/walkers"
RAW="$(mktemp).png"
trap 'rm -f "$RAW"' EXIT

echo "rendering walker link cards…"
for card in "$ROOT"/walkers/_src/*/card.json; do
  slug="$(basename "$(dirname "$card")")"
  out="$ROOT/assets/og/walkers/$slug.png"
  if [ "$FORCE" = 0 ] && [ -e "$out" ] && [ ! "$card" -nt "$out" ]; then continue; fi
  echo "  → assets/og/walkers/$slug.png"
  "$CHROME" ${SANDBOX[@]+"${SANDBOX[@]}"} \
    --headless --disable-gpu --hide-scrollbars \
    --force-device-scale-factor=1 \
    --window-size=1200,670 \
    --allow-file-access-from-files \
    --virtual-time-budget=5000 \
    --screenshot="$RAW" \
    "file://$ROOT/scripts/render-og-walker.html?card=../walkers/_src/$slug/card.json" >/dev/null 2>&1
  "${CROP[@]}" "$RAW" -crop 1200x630+0+0 +repage "$out"
done
echo "done."
