// The Basement, the lower deck every CT route crosses (docs/design.md §7): the moon pool in the middle, the gallery
// at -512 to the east, the rooms off it. Its structure stays the original's; what changes is how it reads: every wall
// facing into it gets the CS2 lining (lining.mjs), and it gets lights, railings, equipment and wear.
// Usage: imported by map/build.mjs → args_basement.json.
import fs from 'node:fs';
import path from 'node:path';
import { lineInteriors, hangLights, loadCells } from './lining.mjs';
import { area } from './palettes.mjs';

export const REGIONS = [];
// The Basement's own paint comes from palettes.mjs (every place distinguishable).
export const BOX = { mins: [-110, -1140, -700], maxs: [1390, -140, -380], palette: area('Basement').palette };

// Cover, not filler (owner, 2026-12-19: big props must serve play, like Inferno's banana car). dev/cover_spots.mjs
// finds one strong spot: outside the CT-spawn door, where the lane west of the moon pool runs 1288 units south to
// BackHall. The generator stands in that lane along it: it breaks the line from the door, leaves about 128 free on
// each side, and keeps the door and the north walkway clear.
const EQUIPMENT = [
  ['models/de_overpass/overpass_generator/overpass_generator.vmdl', [41, -480, -656], 0],
];

export function write(outDir, { cellsPath, carved, skip }) {
  const ops = lineInteriors({ cellsPath, boxes: [BOX], skip, carved });
  const cells = loadCells(cellsPath, carved);
  // The main deck (-656) and the gallery (-512): lights every 256, offset off the 1.6 grid of walls.
  ops.push(...hangLights({ cells, grid: { x: [-40, 1340, 230], y: [-1080, -200, 230] }, fromZ: [-620, -480], boxes: [BOX], skip }));
  for (const [model, origin, yaw] of EQUIPMENT) ops.push({ op: 'add_model', model, origin, angles: [0, yaw, 0] });
  fs.writeFileSync(path.join(outDir, 'args_basement.json'), JSON.stringify({ package: 'basement', needs: [], operations: ops }));
  return ops.length;
}
