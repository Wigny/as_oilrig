// The Basement, the lower deck every CT route crosses (docs/design.md §7): the moon pool in the middle, the gallery
// at -512 to the east, the rooms off it. Its structure stays the original's; what changes is how it reads: every wall
// facing into it gets the CS2 lining (lining.mjs). Lamps, ribs, trim and ceiling steel come from the finished rooms' files.
// Usage: imported by map/build.mjs → args_basement.json.
import fs from 'node:fs';
import path from 'node:path';
import { lineInteriors, flushWalls, loadCells } from './lining.mjs';
import { columns } from './ownership.mjs';
import { area, AREAS, FINISHED, zoneStripes } from './palettes.mjs';
import { clearRamp } from './longhall.mjs';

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

export function write(outDir, { cellsPath, carved, skip, owner }) {
  const cells = loadCells(cellsPath, carved);
  const ops = lineInteriors({ cellsPath, boxes: AREAS, skip, carved, owner, only: (a) => a.name === 'Basement', bare: columns(cells),
    leaveOpen: (a) => FINISHED.includes(a.name) });
  for (const [model, origin, yaw] of EQUIPMENT) ops.push({ op: 'add_model', model, origin, angles: [0, yaw, 0] });
  // The west side of the stair down to the ledge.
  flushWalls(ops, [{ ax: 0, sign: 1, plane: 128, u: [-1200, -904], z: [-772, -656], palette: BOX.palette, bandOnly: true }]);
  clearRamp(ops);
  zoneStripes(ops);
  fs.writeFileSync(path.join(outDir, 'args_basement.json'), JSON.stringify({ package: 'basement', needs: [], operations: ops }));
  return ops.length;
}
