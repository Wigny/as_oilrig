// The halls between the Basement and the main deck (docs/design.md §7): Middle (the elevator hall), BackHall,
// LongHall, Ramp, the Stairwell and SideHall. Their structure stays the original's; every wall facing into them gets the
// CS2 lining and they get hanging lights (lining.mjs). Boxes are the nav places' extents, SideHall's cut to its
// walls; the upper Stairwell's is cut to its tower's walls.
// Usage: imported by map/build.mjs → args_halls.json.
import fs from 'node:fs';
import path from 'node:path';
import { lineInteriors, hangLights, loadCells } from './lining.mjs';

export const REGIONS = [];
export const BOXES = [
  { name: 'Middle', mins: [-585, -1235, -660], maxs: [35, -440, -150] },
  { name: 'BackHall', mins: [-585, -1335, -780], maxs: [885, -865, -500] },
  { name: 'LongHall', mins: [-410, -660, -500], maxs: [1385, -115, -262] },
  { name: 'Ramp', mins: [-385, -910, -520], maxs: [185, 310, -150] },
  { name: 'Stairwell (lower)', mins: [-285, -685, -280], maxs: [85, -265, -150] },
  // The upper Stairwell: the tower room above the main deck, inside its walls.
  { name: 'Stairwell (upper)', mins: [-266, -578, -150], maxs: [42, -272, 100] },
  // SideHall: inside its own walls only (the south wall at y -110 faces the outdoor deck, so the box starts at -100).
  { name: 'SideHall', mins: [-120, -100, -150], maxs: [635, 395, 40] },
];

export function write(outDir, { cellsPath, carved, skip }) {
  const ops = lineInteriors({ cellsPath, boxes: BOXES, skip, carved });
  const cells = loadCells(cellsPath, carved);
  ops.push(...hangLights({ cells, grid: { x: [-560, 1380, 200], y: [-1320, 300, 200] }, fromZ: [-740, -620, -470, -330, -200, -100], boxes: BOXES, skip }));
  fs.writeFileSync(path.join(outDir, 'args_halls.json'), JSON.stringify({ package: 'halls', needs: [], operations: ops }));
  return ops.length;
}
