#!/usr/bin/env bash
# Cuts PokéGuessr's 290 tall screenshots into full-width pieces and uploads the pieces to the screenshot store.
#
#   SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… scripts/geo/slice-and-upload.sh
#
# 1. scripts/geo/slice-tall-shots.ts downloads each tall shot and plans its pieces (about 5 minutes) into
#    .data/slice-tall-shots/plan.json. It is skipped when that file exists, so running this again after an
#    interruption carries on without planning twice.
# 2. scripts/geo/upload-additions.ts uploads each piece under a fresh random id (nothing already in the bucket is
#    overwritten) and writes the id into the plan as it goes; pieces that already have an id are skipped.
# 3. The finished list (piece id, the shot it was cut from, its place and game) is written to
#    scripts/geo/slice-pieces.json: commit that file, and the data can be updated from it.
set -euo pipefail
: "${SUPABASE_URL:?set SUPABASE_URL}"
: "${SUPABASE_SERVICE_ROLE_KEY:?set SUPABASE_SERVICE_ROLE_KEY}"
cd "$(dirname "$0")/../.."
PLAN=.data/slice-tall-shots/plan.json
[ -f "$PLAN" ] || npx tsx scripts/geo/slice-tall-shots.ts --exclude scripts/geo/slice-exclude.json
npx tsx scripts/geo/upload-additions.ts "$PLAN"
node -e '
const plan = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
const done = plan.filter((p) => p.id).map(({ id, from, region, name, game, crop }) => ({ id, from, region, name, game, crop }));
if (done.length !== plan.length) { console.error(`only ${done.length}/${plan.length} pieces have ids: run this again`); process.exit(1); }
require("fs").writeFileSync("scripts/geo/slice-pieces.json", JSON.stringify(done, null, 1));
console.log(`wrote scripts/geo/slice-pieces.json (${done.length} pieces)`);
' "$PLAN"
