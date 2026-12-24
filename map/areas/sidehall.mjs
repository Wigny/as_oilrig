// SideHall, after the Ramp: the crew's hall on the north side, its stair, and the corridor under it. A tube rail round the
// stairwell and a handrail down it, the ventilation duct and the instrument air lines (IA-610)
// (map/models/middle_steel.py, parts side_*), and bands that follow the stair (slopes.mjs).
// Drawn only: the original's bars keep the collision.
// Usage: clearStair(ops) on the linings of halls.mjs; write(outDir) after ramp.mjs, before scenes, dressing and fill.
import fs from 'node:fs';
import path from 'node:path';
import { MAT } from './materials.mjs';
import { ACCENT } from './palettes.mjs';
import { dressWall, flatten, within } from './slopes.mjs';

const ROOM = [[-130, -113, -145], [641, 402, 145]], RAIL = [[30, 123, -9], [309, 209, 37]];
// The stair, from the hall's floor (-8) down to the corridor's (-144). The well's south wall reaches the hall's floor only.
const NORTH = [[-80, -8], [-24, -8], [256, -144], [304, -144]], SOUTH = [[0, -19.66], [256, -144], [304, -144]], SOUTH_BAND = [[100, -68.23], [256, -144], [304, -144]];

let cleared = 0;
export function clearStair(ops) { cleared = flatten(ops, 'SideHall', [[1, -1, 208, NORTH], [1, 1, 128, SOUTH]]); }

export function write(outDir) {
  if (cleared < 10) throw new Error(`sidehall: only ${cleared} stepped bands cleared on the stair`);
  const file = path.join(outDir, 'args_original0.json'), pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
  let bars = 0, edges = 0;
  for (const o of pkg.operations) {
    const v = /^ref worldspawn/.test(o.name || '') && o.shape?.vertices;
    if (!v || !within(v, ROOM)) continue;
    if (within(v, RAIL)) { bars++; for (const f of o.shape.faces) { f.material = MAT.invisible; delete f.uv; } if (o.material) o.material = MAT.invisible; continue; }
    // Caution-striped slab edges, and the reveals of doors and windows in diamond plate: painted steel, as the posts beside them.
    for (const f of o.shape.faces) if ([MAT.hazardStripe, MAT.deckPlate].includes(f.material)) { edges++; f.material = MAT.structural; delete f.uv; }
  }
  if (bars !== 4) throw new Error(`sidehall: ${bars} rail cells, not 4`);
  fs.writeFileSync(file, JSON.stringify(pkg));

  const ops = [['rail', [170, 166, -8]], ['duct', [250, 300, -42]]].map(([part, origin]) => ({ op: 'add_model', model: `models/mcp/rig_side_${part}/rig_side_${part}.vmdl`,
    origin, angles: [0, 0, 0], keyvalues: { solid: 0, bakelighting: 0 } }));
  dressWall(ops, { ax: 1, sign: -1, plane: 208, line: NORTH, top: 112, accent: ACCENT.SideHall, posts: [116] });
  // The hall's south wall stands 6 behind the slabs' edge, whose own faces there run on into the wall and bake black.
  for (const [mins, maxs, material] of [[[-84, -96, -8.5], [624, -89.5, -7.75], MAT.deckGrey], [[-84, -96, 111.5], [624, -89.5, 112.5], MAT.structural]])
    ops.push({ op: 'add_mesh', name: 'hall edge strip', shape: { shape: 'box', mins, maxs }, material, options: { physicsType: 'none' } });
  dressWall(ops, { ax: 1, sign: 1, plane: 128, line: SOUTH_BAND, top: -9, accent: ACCENT.SideHall, ribs: false });
  fs.writeFileSync(path.join(outDir, 'args_sidehall.json'), JSON.stringify({ package: 'sidehall', needs: [], operations: ops }));
  return `${ops.length} pieces; ${edges} striped and plated edges painted`;
}
