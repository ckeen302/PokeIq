#!/usr/bin/env bash
# Regenerates the map tile pictures for PokéGuessr's Classic setup and Pokémon Hunt's setup, all at Classic's
# tile shape (16:10). Nothing is added to a picture (no Pokémon, people or text); the name sits bottom-left.
#
#   public/geo/classic-tiles/<region>.webp: a real in-game screenshot of the player's house in that region's
#     starting town (the best shot of the town where no house shot exists; see the notes below).
#   public/geo/hunt-tiles/<region>.webp: a real in-game screenshot of tall grass on that region's first route.
#   public/geo/classic-tiles/world.webp: the whole world map, contained (not cropped) on the map's sea colour.
#     Both modes use this one World tile.
#
# The screenshots are PokéGuessr's (the store /api/geo/shot reads). Needs ImageMagick (convert) and curl.
# Usage: scripts/build-map-tiles.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CLASSIC="$ROOT/public/geo/classic-tiles"
HUNT="$ROOT/public/geo/hunt-tiles"
WORLD_SRC="$ROOT/public/geo/maps/world.webp"
STORE="https://vowzddxxxhxcmibhplgl.supabase.co/storage/v1/object/public/geo"
SEA="#155994"   # the world map's sea (its corner pixel)
W=640 H=400

# region | screenshot id | where to frame it (centre x, centre y, zoom) | the player at their own front door,
# Galar's framing. A region with no such shot uses its Atlas map picture instead (empty id): there is no
# house-door shot of the player for Johto, Hoenn, Sinnoh, Unova or Alola in the screenshot data.
CLASSIC_TILES=(
  "kanto|p2PHHoqDHx-p|0.48|0.52|1.10"
  "johto||||"
  "hoenn||||"
  "sinnoh||||"
  "unova||||"
  "kalos|7tPeOOjUagqn|0.50|0.45|1.10"
  "alola||||"
  "galar|MLtPmLe6wsgp|0.50|0.50|1.00"
  "paldea|J6VGtjIQWp3Y|0.64|0.66|1.30"
)

# region | screenshot id: tall grass on the region's first route. Notes: Hoenn's Route 101 is a top-down view
# (the only shot there); Kalos's Route 1 has no grass shot, so Route 4 is used; Kalos Route 4 shares its
# shot id with Unova's Route 4 in the data.
HUNT_TILES=(
  "kanto|Tq_pSiRzsg7Y"
  "johto|wx-tj5Itf8RA"
  "hoenn|2RQ0wj3QuLVB"
  "sinnoh|N8npb1qlN28Q"
  "unova|hEMFtDsPqb6s"
  "kalos|WwFzy4A9Xy3V"
  "alola|t-P2cG7iyIkA"
  "galar|rh8CVfhQN7Dj"
  "paldea|J34_daI7gHBJ"
)

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$CLASSIC" "$HUNT"

# A screenshot, cropped to the tile's shape (16:10) around its centre.
tile() {
  local id="$1" out="$2" src="$TMP/$(basename "$2").src.webp"
  curl -sfL --max-time 60 -o "$src" "$STORE/$id.webp"
  convert "$src" -resize "${W}x${H}^" -gravity center -extent "${W}x${H}" +repage -quality 86 "$out"
}

for row in "${CLASSIC_TILES[@]}"; do
  IFS='|' read -r region id cx cy zoom <<<"$row"
  if [ -n "$id" ]; then
    src="$TMP/$region.src.webp"
    curl -sfL --max-time 60 -o "$src" "$STORE/$id.webp"
    read -r w h <<<"$(identify -format '%w %h' "$src[0]")"
    # The crop: 16:10, `zoom` times tighter than the whole picture, centred on (cx, cy) and kept in the picture.
    geom=$(awk -v w="$w" -v h="$h" -v cx="$cx" -v cy="$cy" -v z="$zoom" 'BEGIN {
      cw = w / z; ch = cw * 10 / 16; if (ch > h) { ch = h; cw = h * 16 / 10 }
      x = cx * w - cw / 2; y = cy * h - ch / 2
      if (x < 0) x = 0; if (x > w - cw) x = w - cw; if (y < 0) y = 0; if (y > h - ch) y = h - ch
      printf "%dx%d+%d+%d", cw, ch, x, y }')
    convert "$src[0]" -crop "$geom" +repage -resize "${W}x${H}!" -quality 86 "$CLASSIC/$region.webp"
    echo "wrote $CLASSIC/$region.webp (house shot $id, framed $cx,$cy zoom $zoom)"
  else
    convert "$ROOT/public/geo/maps/$region.webp" -resize "${W}x${H}^" -gravity center -extent "${W}x${H}" +repage \
      -quality 86 "$CLASSIC/$region.webp"
    echo "wrote $CLASSIC/$region.webp (no player-at-door shot: Atlas map picture)"
  fi
done

# The World tile is the site's 3D globe (the hub's still of it), centred: night in dark mode, day in light mode.
# Both stills come from the same camera (their continents line up at 100%), but the night one also draws a bright
# atmosphere ring outside the planet, which made it look about 15% bigger. That ring is cut back to the planet's own
# edge (the day still's sphere: radius 350 around 440,439 of 880) and a soft glow put behind it instead.
GLOBE_TMP="$(mktemp -d)"
convert -size 880x880 xc:black -fill white -draw "circle 440,439 440,89" -blur 0x1.2 "$GLOBE_TMP/disc.png"
convert "$ROOT/public/geo/hub-globe.webp" \( +clone -alpha extract "$GLOBE_TMP/disc.png" -compose multiply -composite \) \
  -alpha off -compose copy_opacity -composite "$GLOBE_TMP/night-disc.png"
convert -size 880x880 xc:none -fill '#8a6cf0' -draw "circle 440,439 440,79" -channel A -evaluate multiply 0.45 +channel \
  -blur 0x22 "$GLOBE_TMP/night-disc.png" -compose over -composite "$GLOBE_TMP/night-globe.png"
convert -size "${W}x${H}" radial-gradient:'#2a2160'-'#0d0b1f' \( "$GLOBE_TMP/night-globe.png" -resize 372x372 \) \
  -gravity center -geometry +0-4 -compose over -composite -quality 88 "$CLASSIC/world.webp"
# The light background is a mid lavender so the white day globe's edge shows as clearly as the night one's.
convert -size "${W}x${H}" radial-gradient:'#d9cff8'-'#b9aaec' \( "$ROOT/public/geo/hub-globe-day.webp" -resize 372x372 \) \
  -gravity center -geometry +0-4 -composite -quality 88 "$CLASSIC/world-light.webp"
rm -rf "$GLOBE_TMP"
echo "wrote $CLASSIC/world.webp and world-light.webp (the 3D globe)"

for row in "${HUNT_TILES[@]}"; do
  IFS='|' read -r region id <<<"$row"
  tile "$id" "$HUNT/$region.webp"
  echo "wrote $HUNT/$region.webp (grass shot $id)"
done
