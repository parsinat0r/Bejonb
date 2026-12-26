#!/usr/bin/env bash
# Rebuilds the single Estedad variable subset from the pinned upstream font.
# Requires fonttools + brotli (e.g. `python3 -m venv .venv && .venv/bin/pip install fonttools brotli`).
# Usage: scripts/subset-font.sh [path-to-pyftsubset]
set -euo pipefail
cd "$(dirname "$0")/.."
PYFTSUBSET="${1:-pyftsubset}"
FONTTOOLS="$(dirname "$(command -v "$PYFTSUBSET")")/fonttools"
scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT
"$PYFTSUBSET" design/upstream/estedad_vf.ttf \
  --output-file="$scratch/estedad.woff2" \
  --flavor=woff2 \
  --unicodes="U+0020-007E,U+00A0-00FF,U+0600-06FF,U+0750-077F,U+2000-206F,U+202A-202E,U+2066-2069" \
  --layout-features="init,medi,fina,isol,rlig,ccmp,locl,kern,mark,mkmk,tnum,frac" \
  --no-hinting \
  --name-IDs="0,1,2,3,4,5,6,13,14"
"$FONTTOOLS" varLib.instancer "$scratch/estedad.woff2" wght=400:700 \
  --no-recalc-timestamp --output=public/fonts/estedad-variable-subset.woff2
echo "Wrote public/fonts/estedad-variable-subset.woff2 ($(wc -c < public/fonts/estedad-variable-subset.woff2) bytes)"
