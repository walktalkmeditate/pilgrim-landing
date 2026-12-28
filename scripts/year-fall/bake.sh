#!/bin/bash
# The whole year, eight at a time. Usage: scripts/year-fall/bake.sh <pilgrim-ios>/docs/superpowers/reference/emaki [walker's name ...]
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; brush="$1"; shift
[ $# -gt 0 ] || set -- john amara elijah rosa ben sarah tomas maya priya daniel grace walter walker amara-sky amara-0 amara-1 amara-2 amara-3 amara-4 amara-5
printf '%s\n' "$@" | xargs -P 8 -I{} sh -c 'node "$1/bake.mjs" "$2" jobs "$3" > "${TMPDIR:-/tmp}/year-fall-$3.log" 2>&1 || { echo "$3 failed"; cat "${TMPDIR:-/tmp}/year-fall-$3.log"; exit 1; }' _ "$here" "$brush" {}
