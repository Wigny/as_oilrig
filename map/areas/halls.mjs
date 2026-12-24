// The halls between the Basement and the main deck (docs/design.md §7): Middle (the elevator hall), BackHall,
// LongHall, Ramp, the Stairwell and SideHall. Their structure stays the original's; every wall facing into them gets the
// CS2 lining and they get hanging lights (lining.mjs). Boxes are the nav places' extents, SideHall's cut to its
// walls; the upper Stairwell's is cut to its tower's walls.
// Usage: imported by map/build.mjs → args_halls.json.
import fs from 'node:fs';
import path from 'node:path';
import { lineInteriors, flushWalls, footWalls, hangLights, loadCells } from './lining.mjs';
import { columns } from './ownership.mjs';
import { area, AREAS, FINISHED, zoneStripes } from './palettes.mjs';
import { clearRamp } from './longhall.mjs';
import { clearSteps } from './ramp.mjs';
import { clearStair } from './sidehall.mjs';

export const REGIONS = [];
export const BOXES = [
  { name: 'Middle', mins: [-585, -1235, -660], maxs: [47, -440, -150] },
  { name: 'BackHall', mins: [-585, -1335, -780], maxs: [885, -865, -500] },
  { name: 'LongHall', mins: [-410, -660, -500], maxs: [1385, -115, -262] },
  { name: 'Ramp', mins: [-385, -910, -520], maxs: [185, 310, -150] },
  { name: 'Stairwell (lower)', mins: [-285, -685, -280], maxs: [85, -265, -150] },
  // The upper Stairwell: the tower room above the main deck, inside its walls.
  { name: 'Stairwell (upper)', mins: [-266, -578, -150], maxs: [42, -272, 100] },
  // SideHall: inside its own walls only (the south wall at y -110 faces the outdoor deck, so the box starts at -100).
  { name: 'SideHall', mins: [-120, -100, -150], maxs: [635, 395, 114] },
].map((b) => ({ ...b, palette: area(b.name).palette }));

// Equipment against walls and in corners, clearances measured on the cells (dev: probe floor and walls first).
// Only wall panels here (12-13 deep, they narrow nothing): dev/cover_spots.mjs finds no lane in these halls that
// cover would improve, and corner filler is not wanted.
const NUKE = 'models/props/de_nuke';
const EQUIPMENT = [
  // Middle (x -580..52, y -1348..-580, floor -656): a panel on the west wall (its collision reaches 4 behind the origin).
  [NUKE + '/electricalbox01.vmdl', [-572, -1000, -656], 0],
  // LongHall's north wall (y -124, floor -384).
  [NUKE + '/electricalbox02.vmdl', [1300, -127, -384], -90],
];

export function write(outDir, { cellsPath, carved, skip, hand, owner }) {
  const cells = loadCells(cellsPath, carved);
  const ops = lineInteriors({ cellsPath, boxes: AREAS, skip: hand, carved, owner, only: (a) => a.name !== 'Basement', bare: columns(cells),
    leaveOpen: (a) => FINISHED.includes(a.name) });
  ops.push(...hangLights({ cells, grid: { x: [-560, 1380, 200], y: [-1320, 300, 200] }, fromZ: [-740, -620, -470, -330, -200, -100], boxes: BOXES, skip: [...skip, ...BOXES.filter((b) => FINISHED.includes(b.name))] }));   // lamps.mjs lights the finished rooms
  // The wall behind the BackHall's stair, and the east side of the stair down to the ledge.
  const back = area('BackHall').palette;
  flushWalls(ops, [{ ax: 1, sign: -1, plane: -1024, u: [272, 644], z: [-656, -528], palette: back }, { ax: 1, sign: -1, plane: -1024, u: [644, 800], z: [-656, -528], palette: back },
    { ax: 0, sign: -1, plane: 256, u: [-1200, -904], z: [-772, -656], palette: back, bandOnly: true }]);
  // The LongHall's lower corridor under CT spawn's upper deck stands on a kerb of its own.
  footWalls(ops, cells, { mins: [-112.1, -256.1, -373], maxs: [624.1, -127.9, -283], from: -372, floor: -384, name: 'LongHall', palette: area('LongHall').palette });
  clearRamp(ops);
  clearSteps(ops);
  clearStair(ops);
  zoneStripes(ops);
  for (const [model, origin, yaw] of EQUIPMENT) ops.push({ op: 'add_model', model, origin, angles: [0, yaw, 0] });
  fs.writeFileSync(path.join(outDir, 'args_halls.json'), JSON.stringify({ package: 'halls', needs: [], operations: ops }));
  return ops.length;
}
