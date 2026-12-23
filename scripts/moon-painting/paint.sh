#!/bin/bash
# Paints assets/moon/stage-0..5.webp, walker.webp and crest.json with the app's own brush.
# Usage: scripts/moon-painting/paint.sh <pilgrim-ios>/docs/superpowers/reference/emaki
# After a repaint, copy crest.json's heights into CREST in js/walk-story-lift.js.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
brush="$(cd "$1" && pwd)"
work="$(mktemp -d)"
cp "$here/paint.html" "$here/paint.js" "$work/"
ln -s "$brush" "$work/emaki"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --allow-file-access-from-files \
  --user-data-dir="$work/profile" --virtual-time-budget=60000 --dump-dom "file://$work/paint.html" > "$work/dom.html" 2> "$work/chrome.log"
python3 - "$work" "$here" <<'P'
import base64, html, json, re, sys
work, here = sys.argv[1:]
out = json.loads(html.unescape(re.search(r'<pre id="out">(.*?)</pre>', open(work + '/dom.html').read(), re.S)[1]))
for i, url in enumerate(out['imgs']):
    open(f'{work}/stage-{i}.png', 'wb').write(base64.b64decode(url.split(',')[1]))
open(work + '/walker.png', 'wb').write(base64.b64decode(out['walker'].split(',')[1]))
json.dump(out['crest'], open(here + '/crest.json', 'w'))
P
for i in 0 1 2 3 4 5; do magick "$work/stage-$i.png" -resize 800x1200 -quality 80 "$here/../../assets/moon/stage-$i.webp"; done
magick "$work/walker.png" -quality 90 -define webp:alpha-quality=95 "$here/../../assets/moon/walker.webp"
echo "painted; working files in $work"
