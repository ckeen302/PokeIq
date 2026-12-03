#!/usr/bin/env bash
# Regenerates the Pokémon Hunt setup's map tile pictures (public/geo/hunt-tiles/<region>.webp), at Classic's tile
# shape (16:10). Every tile follows one rule, like Classic's: a real in-game screenshot of the player standing in or
# at a patch of grass, from the same game as that region's Classic tile, no menus or text boxes on it, framed so the
# player sits in the middle at about the same size. Nothing is added to a picture; the name sits bottom-left.
#
# The screenshots are PokéGuessr's own (the store /api/geo/shot reads). Needs ImageMagick (convert), awk and curl.
# Usage: scripts/build-hunt-tiles.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
HUNT="$ROOT/public/geo/hunt-tiles"
STORE="https://vowzddxxxhxcmibhplgl.supabase.co/storage/v1/object/public/geo"
W=640 H=400

# region | screenshot id | frame: centre x, centre y (fractions of the picture), zoom (1 = the whole picture)
#   Kanto   Let's Go, Route 1: the player and wild Pokémon in the tall grass
#   Johto   HeartGold/SoulSilver, Route 29        Hoenn  Omega Ruby/Alpha Sapphire, Secret Meadow
#   Sinnoh  Brilliant Diamond/Shining Pearl, Route 202   Unova  Black 2/White 2, Route 1
#   Kalos   X/Y, Route 4 (the yellow-flower patch)   Alola  Sun/Moon, Route 1
#   Galar   Sword/Shield, Route 1                 Paldea Scarlet/Violet, South Province (Area One)
HUNT_TILES=(
  "kanto|Qx-2fFV072Wl|0.38|0.52|1.5"
  "johto|cDrsAzo7LPFh|0.46|0.58|2.0"
  "hoenn|rvveEBLU5nbM|0.50|0.55|1.5"
  "sinnoh|C5cGcIME2QCx|0.47|0.50|1.7"
  "unova|hEMFtDsPqb6s|0.50|0.49|2.0"
  "kalos|GLBvO3pQ6Kl6|0.54|0.40|1.9"
  "alola|t-P2cG7iyIkA|0.50|0.55|1.6"
  "galar|rh8CVfhQN7Dj|0.52|0.55|1.6"
  "paldea|Xg32yKAAHnxj|0.60|0.58|1.5"
)

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$HUNT"

for row in "${HUNT_TILES[@]}"; do
  IFS='|' read -r region id cx cy zoom <<<"$row"
  src="$TMP/$region.src.webp"
  curl -sfL --max-time 60 -o "$src" "$STORE/$id.webp"
  read -r w h <<<"$(identify -format '%w %h' "$src[0]")"
  # The crop: 16:10, `zoom` times tighter than the whole picture, centred on (cx, cy) and kept in the picture.
  geom=$(awk -v w="$w" -v h="$h" -v cx="$cx" -v cy="$cy" -v z="$zoom" 'BEGIN {
    cw = w / z; ch = cw * 10 / 16; if (ch > h) { ch = h; cw = h * 16 / 10 }
    x = cx * w - cw / 2; y = cy * h - ch / 2
    if (x < 0) x = 0; if (x > w - cw) x = w - cw; if (y < 0) y = 0; if (y > h - ch) y = h - ch
    printf "%dx%d+%d+%d", cw, ch, x, y }')
  convert "$src[0]" -crop "$geom" +repage -resize "${W}x${H}!" -quality 88 "$HUNT/$region.webp"
  echo "wrote $HUNT/$region.webp (shot $id, framed $cx,$cy zoom $zoom)"
done
