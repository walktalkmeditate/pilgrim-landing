#!/bin/bash
# Paints assets/year/<walker>.webp, one month for each of the twelve walkers, with the app's own brush.
# Usage: scripts/year-painting/paint.sh <pilgrim-ios>/docs/superpowers/reference/emaki
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
brush="$(cd "$1" && pwd)"
work="$(mktemp -d)"
cp "$here/paint.html" "$here/paint.js" "$here/months.js" "$work/"
node "$here/walkers.mjs" > "$work/walkers.js"
ln -s "$brush" "$work/emaki"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --allow-file-access-from-files \
  --user-data-dir="$work/profile" --virtual-time-budget=60000 --dump-dom "file://$work/paint.html" > "$work/dom.html" 2> "$work/chrome.log"
python3 - "$work" <<'P'
import base64, html, json, re, sys
work = sys.argv[1]
out = json.loads(html.unescape(re.search(r'<pre id="out">(.*?)</pre>', open(work + '/dom.html').read(), re.S)[1]))
for name, url in out.items():
    open(f'{work}/{name}.png', 'wb').write(base64.b64decode(url.split(',')[1]))
P
mkdir -p "$here/../../assets/year"
for f in "$work"/*.png; do magick "$f" -resize 800x1200 -quality 80 "$here/../../assets/year/$(basename "$f" .png).webp"; done
echo "painted; working files in $work"
