#!/usr/bin/env bash
# Build each walker chapter's link card (1200x630) via headless Chrome.
#
# Output: assets/og/walkers/<slug>.png for each walkers/_src/<slug>/card.json,
# drawn by scripts/render-og-walker.html.
#
# Run from repo root, after node scripts/walkers/build.mjs:
#   bash scripts/build-og-walkers.sh            # render missing or stale cards
#   bash scripts/build-og-walkers.sh --force    # render every card again
#   bash scripts/build-og-walkers.sh --index [YYYY-MM]
#       render only assets/og/walkers/index.png (the /walkers card) for that
#       month's chapter; no month means the current local month
#
# A card already on disk that is newer than its card.json is kept.
#
# Requires Google Chrome or Chromium (the macOS app, google-chrome or
# chromium on PATH, or $CHROME) and ImageMagick (Chrome's --screenshot
# leaves ~40px of bottom padding; we crop to exact 1200x630).

set -euo pipefail

FORCE=0
INDEX=0
INDEX_MONTH=""
while [ $# -gt 0 ]; do
  case "$1" in
    --force) FORCE=1 ;;
    --index)
      INDEX=1
      if [ $# -gt 1 ] && [[ "$2" =~ ^[0-9]{4}-[0-9]{2}$ ]]; then INDEX_MONTH="$2"; shift; fi ;;
    *) echo "error: unknown argument $1" >&2; exit 1 ;;
  esac
  shift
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

RAW="$(mktemp).png"
trap 'rm -f "$RAW"' EXIT

SRC="${WALKERS_SRC:-$ROOT/walkers/_src}"
OUT="${WALKERS_OUT:-$ROOT/assets/og/walkers}"
mkdir -p "$OUT"

# Chrome prints the page title once the page has drawn; anything but "ok" fails.
render() {
  local url="$1" out="$2" label="$3" title
  title="$("$CHROME" ${SANDBOX[@]+"${SANDBOX[@]}"} \
    --headless --disable-gpu --allow-file-access-from-files \
    --virtual-time-budget=5000 --dump-dom "$url" 2>/dev/null \
    | grep -o '<title>[^<]*</title>' | head -1 | sed 's/<[^>]*>//g' || true)"
  if [ "$title" != "ok" ]; then
    echo "error: $label did not render: ${title:-no title}" >&2
    exit 1
  fi
  "$CHROME" ${SANDBOX[@]+"${SANDBOX[@]}"} \
    --headless --disable-gpu --hide-scrollbars \
    --force-device-scale-factor=1 \
    --window-size=1200,670 \
    --allow-file-access-from-files \
    --virtual-time-budget=5000 \
    --screenshot="$RAW" \
    "$url" >/dev/null 2>&1
  "${CROP[@]}" "$RAW" -crop 1200x630+0+0 +repage -define png:exclude-chunks=date,time "$out"
}

if [ "$INDEX" = 1 ]; then
  [ -n "$INDEX_MONTH" ] || INDEX_MONTH="$(date +%Y-%m)"
  month_number=$((10#${INDEX_MONTH#*-}))
  slug="$(node -e '
    const fs = require("fs"), dir = process.argv[1] + "/";
    const hit = fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory())
      .map((d) => JSON.parse(fs.readFileSync(dir + d.name + "/walk.json", "utf8")))
      .find((w) => w.chapter === Number(process.argv[2]));
    if (hit) console.log(hit.slug);
  ' "$SRC" "$month_number")"
  if [ -z "$slug" ]; then echo "error: no chapter for month $INDEX_MONTH" >&2; exit 1; fi
  month_name="$(node -e 'console.log(new Date(Date.UTC(2000, Number(process.argv[1]) - 1, 1)).toLocaleString("en", { month: "long", timeZone: "UTC" }))' "$month_number")"
  echo "rendering the /walkers card for $month_name ($slug)…"
  render "file://$ROOT/scripts/render-og-walkers-index.html?card=file://$SRC/$slug/card.json&month=$month_name" "$OUT/index.png" "the /walkers card"
  echo "done."
  exit 0
fi

echo "rendering walker link cards…"
for card in "$SRC"/*/card.json; do
  slug="$(basename "$(dirname "$card")")"
  out="$OUT/$slug.png"
  if [ "$FORCE" = 0 ] && [ -e "$out" ] && [ ! "$card" -nt "$out" ]; then continue; fi
  echo "  → $out"
  render "file://$ROOT/scripts/render-og-walker.html?card=file://$card" "$out" "$card"
done
echo "done."
