// The Basement, the lower deck every CT route crosses (docs/design.md §7): the moon pool in the middle, the gallery
// at -512 to the east, the rooms off it. Its structure stays the original's; what changes is how it reads: every wall
// facing into it gets the CS2 lining (lining.mjs), and it gets lights, railings, equipment and wear.
// Usage: imported by map/build.mjs → args_basement.json.
import fs from 'node:fs';
import path from 'node:path';
import { lineInteriors, hangLights, loadCells } from './lining.mjs';

export const REGIONS = [];
export const BOX = { mins: [-110, -1140, -700], maxs: [1390, -140, -380] };

const EQUIPMENT = [
  ['models/de_overpass/overpass_generator/overpass_generator.vmdl', [1360, -580, -656], 0],
  ['models/props/de_vertigo/spoolwire.vmdl', [862, -1152, -656], 20],
];

export function write(outDir, { cellsPath, carved, skip }) {
  const ops = lineInteriors({ cellsPath, boxes: [BOX], skip, carved });
  const cells = loadCells(cellsPath, carved);
  // The main deck (-656) and the gallery (-512): lights every 256, offset off the 1.6 grid of walls.
  ops.push(...hangLights({ cells, grid: { x: [-40, 1340, 230], y: [-1080, -200, 230] }, fromZ: [-620, -480], boxes: [BOX], skip }));
  // Equipment, only against walls and in corners off the routes (clearance measured on the cells):
  // the east room's east wall (x 1395) and the dead end east of BackHall (x 898, y -1188).
  for (const [model, origin, yaw] of EQUIPMENT) ops.push({ op: 'add_model', model, origin, angles: [0, yaw, 0] });
  fs.writeFileSync(path.join(outDir, 'args_basement.json'), JSON.stringify({ package: 'basement', needs: [], operations: ops }));
  return ops.length;
}
