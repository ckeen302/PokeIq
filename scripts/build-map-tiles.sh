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

# region | screenshot id. The player's house in the starting town (Kanto: Pallet Town, Johto: New Bark Town,
# Hoenn: Littleroot Town, Sinnoh: Twinleaf Town, Unova: Nuvema Town, Kalos: Vaniville Town, Alola: Iki Town,
# Galar: Postwick, Paldea: Cabo Poco). Notes: Twinleaf and Iki show the town (no house-only shot exists in
# the data); Vaniville's shot is the house with the player out front, not confirmed against the game.
CLASSIC_TILES=(
  "kanto|p2PHHoqDHx-p"
  "johto|ji-4uQNEt3Ju"
  "hoenn|DsVcfX10lDxp"
  "sinnoh|WP16EnbyNyth"
  "unova|rUvGRYjSgfxa"
  "kalos|7tPeOOjUagqn"
  "alola|N0WfeZVzThqT"
  "galar|MLtPmLe6wsgp"
  "paldea|tIJ0Gc1GS6dl"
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
  IFS='|' read -r region id <<<"$row"
  tile "$id" "$CLASSIC/$region.webp"
  echo "wrote $CLASSIC/$region.webp (house shot $id)"
done

# The whole world map, fitted inside the tile (the rest is the sea).
convert "$WORLD_SRC" -resize "${W}x${H}" -background "$SEA" -gravity center -extent "${W}x${H}" +repage \
  -quality 86 "$CLASSIC/world.webp"
echo "wrote $CLASSIC/world.webp (whole world map, contained)"

for row in "${HUNT_TILES[@]}"; do
  IFS='|' read -r region id <<<"$row"
  tile "$id" "$HUNT/$region.webp"
  echo "wrote $HUNT/$region.webp (grass shot $id)"
done
