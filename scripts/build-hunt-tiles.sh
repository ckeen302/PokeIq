#!/usr/bin/env bash
# Regenerates Pokémon Hunt's map tile pictures, public/geo/hunt-tiles/<map>.webp: a real in-game route or
# grass scene from PokéGuessr's screenshots (the same store /api/geo/shot reads), with that region's Pokémon
# standing in it on a soft ground shadow. Cropped to Classic's tile shape (16:10); the name sits bottom-left.
#
# Needs ImageMagick (convert) and curl, and network access to the screenshot store.
# Usage: scripts/build-hunt-tiles.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/public/geo/hunt-tiles"
ART="$ROOT/public/sizes/art/256"
STORE="https://vowzddxxxhxcmibhplgl.supabase.co/storage/v1/object/public/geo"

W=640 H=400        # the tile's picture: 16:10
PK_H=210           # the Pokémon's height in the picture
FEET=318           # its feet (y): lower-middle, clear of the name at bottom-left

# map | screenshot id | Pokémon (national dex number) | its centre x in the picture (a clear spot, off the scene's trainer)
TILES=(
  "world|gFLMVwoV8uPF|448|470"
  "kanto|Tq_pSiRzsg7Y|25|400"
  "johto|W7GMuvH7xHHj|245|390"
  "hoenn|-Q-r1DUfoGFs|383|400"
  "sinnoh|ddvj2tddHPWJ|483|450"
  "unova|l1Hhq9AhORUP|646|400"
  "kalos|PNEce0EhITXz|700|240"
  "alola|Wa1H9G9YN7zY|784|470"
  "galar|Ty5nenrN9BDr|888|230"
  "paldea|F6QAmii3FjmL|1007|400"
)

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$OUT"

for row in "${TILES[@]}"; do
  IFS='|' read -r map shot mon cx <<<"$row"
  src="$TMP/$map.src.webp"
  curl -sfL --max-time 60 -o "$src" "$STORE/$shot.webp"

  # The scene, cropped to the tile's shape.
  convert "$src" -resize "${W}x${H}^" -gravity center -extent "${W}x${H}" +repage "$TMP/$map.scene.png"

  # The Pokémon, trimmed and scaled to PK_H, with its ground shadow under the feet.
  convert "$ART/$mon.webp" -trim +repage -resize "x${PK_H}" "$TMP/$map.pk.png"
  pw=$(convert "$TMP/$map.pk.png" -format %w info:)
  ph=$(convert "$TMP/$map.pk.png" -format %h info:)
  sw=$((pw + 60))
  convert -size "${sw}x44" xc:none -fill 'rgba(0,0,0,0.6)' \
    -draw "ellipse $((sw / 2)),22 $((pw * 44 / 100)),13 0,360" -blur 0x4 "$TMP/$map.shadow.png"

  convert "$TMP/$map.scene.png" "$TMP/$map.shadow.png" -geometry "+$((cx - sw / 2))+$((FEET - 28))" -composite "$TMP/$map.step.png"
  convert "$TMP/$map.step.png" "$TMP/$map.pk.png" -geometry "+$((cx - pw / 2))+$((FEET - ph))" -composite \
    -quality 86 "$OUT/$map.webp"
  echo "wrote $OUT/$map.webp (scene $shot, Pokémon $mon at x=$cx)"
done
