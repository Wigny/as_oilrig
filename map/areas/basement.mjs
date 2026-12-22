// The Basement, the lower deck every CT route crosses (docs/design.md §7): the moon pool in the middle, the gallery
// at -512 to the east, the rooms off it. Its structure stays the original's; what changes is how it reads: every wall
// facing into it gets the CS2 lining (lining.mjs), and it gets lights, railings, equipment, wear and overhead steel.
// Usage: imported by map/build.mjs → args_basement.json.
import fs from 'node:fs';
import path from 'node:path';
import { lineInteriors, hangLights, loadCells, solidAt } from './lining.mjs';
import { area, AREAS } from './palettes.mjs';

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

// Overhead steel (docs/design.md §3, the Vertigo look: "I-beams, trusses and pipe racks instead of flat ceilings"):
// the Basement's tall bays (main floor -656, ceiling 230+ over it) get a frame under their flat 1.6 ceilings: I-beam
// girders every 128 along y, channel purlins every 256 along x, each only along a run of one ceiling height, ending
// at the walls. Drawn only: nothing overhead catches a jump.
const FLOOR = -656, STEP = 16, MIN_HEAD = 230, MIN_RUN = 96;
const BEAM = 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_beams_rusted_01.vmat';
const VISUAL = { physicsType: 'none' };
const FLUO = 'models/generic/fluorescent_lights_01/fluorescent_light_wall_48_a.vmdl';
const PIPE_YELLOW = 'materials/mcp/rig_paint_yellow/rig_paint_yellow.vmat', PIPE_DARK = 'materials/mcp/rig_paint_white/rig_paint_white.vmat';
function frame(cells, skip) {
  const near = cells.filter((c) => c.hi[2] > FLOOR - 20 && c.lo[2] < FLOOR + 520 && c.hi[0] > BOX.mins[0] && c.lo[0] < BOX.maxs[0] && c.hi[1] > BOX.mins[1] && c.lo[1] < BOX.maxs[1]);
  const skipped = (x, y) => skip.some((b) => x > b.mins[0] && x < b.maxs[0] && y > b.mins[1] && y < b.maxs[1] && FLOOR > b.mins[2] && FLOOR < b.maxs[2]);
  const ceiling = (x, y) => {   // the ceiling over a standable spot of the main floor, or null
    if (skipped(x, y) || !solidAt(near, [x, y, FLOOR - 4]) || solidAt(near, [x, y, FLOOR + 8]) || solidAt(near, [x, y, FLOOR + 70])) return null;
    let z = FLOOR + 70; while (z < FLOOR + 520 && !solidAt(near, [x, y, z])) z += 2;
    return z - FLOOR >= MIN_HEAD && z < FLOOR + 520 ? z : null;
  };
  const ops = [];
  const box = (name, mins, maxs) => ops.push({ op: 'add_mesh', name, shape: { shape: 'box', mins, maxs }, material: BEAM, options: VISUAL });
  const tube = (r) => Array.from({ length: 8 }, (_, i) => [r * Math.cos((Math.PI * i) / 4), r * Math.sin((Math.PI * i) / 4)]);
  const pipe = (start, end, r, material) => ops.push({ op: 'add_mesh', name: 'basement pipe', shape: { shape: 'extrude', profile: tube(r), start, end, caps: true }, material, options: VISUAL });
  // runs along axis ax (0: x, 1: y) at fixed coordinate c: [from, to, ceiling]
  const runs = (ax, c, lo, hi) => {
    const out = []; let cur = null;
    for (let t = lo; t <= hi; t += STEP) {
      const z = ax === 0 ? ceiling(t, c) : ceiling(c, t);
      if (z !== null && cur && Math.abs(z - cur[2]) <= 4) cur[1] = t;
      else { if (cur) out.push(cur); cur = z === null ? null : [t, t, z]; }
    }
    if (cur) out.push(cur);
    return out.filter(([a, b]) => b - a >= MIN_RUN).map(([a, b, z]) => [a - STEP / 2, b + STEP / 2, z]);
  };
  // girders: I-beams along y (flanges 10 wide, 14 deep)
  for (let x = -64; x <= 1344; x += 128)
    for (const [a, b, z] of runs(1, x, BOX.mins[1], BOX.maxs[1])) {
      box('basement girder flange', [x - 5, a, z - 2.5], [x + 5, b, z]);
      box('basement girder web', [x - 1, a, z - 12], [x + 1, b, z - 2]);
      box('basement girder flange', [x - 5, a, z - 14.5], [x + 5, b, z - 12]);
    }
  // purlins: channels along x, just over the girders' bottom flange; each carries a pipe pair on hanger rods
  // 22 and 30 under it (a service rack: water and air), still ~170 over the floor, out of any jump's reach.
  for (let y = -192; y >= -1120; y -= 256)
    for (const [a, b, z] of runs(0, y, BOX.mins[0], BOX.maxs[0])) {
      box('basement purlin', [a, y - 3, z - 9], [b, y + 3, z - 1]);
      box('basement purlin lip', [a, y - 3, z - 10], [b, y - 1, z - 9]);
      if (b - a < 192) continue;
      pipe([a + 8, y - 9, z - 24], [b - 8, y - 9, z - 24], 3.5, PIPE_YELLOW);
      pipe([a + 8, y + 9, z - 30], [b - 8, y + 9, z - 30], 5, PIPE_DARK);
      for (let x = a + 32; x <= b - 32; x += 128) {
        box('basement pipe hanger', [x - 0.75, y - 0.75, z - 30], [x + 0.75, y + 0.75, z - 10]);
        box('basement pipe hanger bar', [x - 1.5, y - 16, z - 37], [x + 1.5, y + 16, z - 35]);
      }
    }
  // pipe runs along every other girder bay, 40 east of the girder, hung on rods from the ceiling every 128
  for (let x = -64; x <= 1344; x += 256)
    for (const [a, b, z] of runs(1, x + 40, BOX.mins[1], BOX.maxs[1])) {
      if (b - a < 192) continue;
      pipe([x + 34, a + 8, z - 26], [x + 34, b - 8, z - 26], 3.5, PIPE_YELLOW);
      pipe([x + 48, a + 8, z - 30], [x + 48, b - 8, z - 30], 5, PIPE_DARK);
      for (let y = a + 32; y <= b - 32; y += 128) {
        box('basement pipe hanger', [x + 40.75, y - 0.75, z - 37], [x + 42.25, y + 0.75, z]);
        box('basement pipe hanger bar', [x + 26, y - 1.5, z - 37], [x + 56, y + 1.5, z - 35]);
      }
    }
  // fluorescent fittings clipped under the girders' bottom flange, one every 192 along each girder (the bell lamps
  // light the floor; these are the fittings a real machine deck has). No collision.
  for (let x = -64; x <= 1344; x += 128)
    for (const [a, b, z] of runs(1, x, BOX.mins[1], BOX.maxs[1]))
      for (let y = a + 64; y <= b - 40; y += 192)
        ops.push({ op: 'add_model', model: FLUO, origin: [x, y, z - 14], angles: [90, 0, 0], keyvalues: { solid: 0 } });
  return ops;
}

export function write(outDir, { cellsPath, carved, skip, owner }) {
  const ops = lineInteriors({ cellsPath, boxes: AREAS, skip, carved, owner, only: (a) => a.name === 'Basement' });
  const cells = loadCells(cellsPath, carved);
  // The main deck (-656) and the gallery (-512): lights every 256, offset off the 1.6 grid of walls.
  ops.push(...hangLights({ cells, grid: { x: [-40, 1340, 230], y: [-1080, -200, 230] }, fromZ: [-620, -480], boxes: [BOX], skip }));
  ops.push(...frame(cells, skip));
  for (const [model, origin, yaw] of EQUIPMENT) ops.push({ op: 'add_model', model, origin, angles: [0, yaw, 0] });
  fs.writeFileSync(path.join(outDir, 'args_basement.json'), JSON.stringify({ package: 'basement', needs: [], operations: ops }));
  return ops.length;
}
