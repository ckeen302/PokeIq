#!/usr/bin/env bash
# Regenerates Pokémon Hunt's map tile pictures, public/geo/hunt-tiles/<map>.webp: a real in-game route or
# grass scene from PokéGuessr's screenshots (the same store /api/geo/shot reads), cropped to Classic's tile
# shape (16:10); the name sits bottom-left. Wild areas only: no Pokémon is added to the picture.
#
# Needs ImageMagick (convert) and curl, and network access to the screenshot store.
# Usage: scripts/build-hunt-tiles.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/public/geo/hunt-tiles"
STORE="https://vowzddxxxhxcmibhplgl.supabase.co/storage/v1/object/public/geo"

W=640 H=400        # the tile's picture: 16:10

# map | screenshot id (a wild route or grass scene from that region)
TILES=(
  "world|gFLMVwoV8uPF"
  "kanto|Tq_pSiRzsg7Y"
  "johto|W7GMuvH7xHHj"
  "hoenn|-Q-r1DUfoGFs"
  "sinnoh|ddvj2tddHPWJ"
  "unova|l1Hhq9AhORUP"
  "kalos|PNEce0EhITXz"
  "alola|Wa1H9G9YN7zY"
  "galar|Ty5nenrN9BDr"
  "paldea|F6QAmii3FjmL"
)

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$OUT"

for row in "${TILES[@]}"; do
  IFS='|' read -r map shot <<<"$row"
  src="$TMP/$map.src.webp"
  curl -sfL --max-time 60 -o "$src" "$STORE/$shot.webp"
  convert "$src" -resize "${W}x${H}^" -gravity center -extent "${W}x${H}" +repage -quality 86 "$OUT/$map.webp"
  echo "wrote $OUT/$map.webp (scene $shot)"
done
