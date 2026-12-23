// The moon pool's hall: the Basement's centrepiece, as middle.mjs is Middle's. The original's caution bars, its hook and
// jib and the lit strip on the gallery's edge are modelled steel (map/models/middle_steel.py, parts pool_*): those cells
// turn invisible and keep their collision. The rest is drawn only. Usage: write(outDir) before scenes, dressing and fill.
import fs from 'node:fs';
import path from 'node:path';
import { MAT } from './materials.mjs';

const OWN = (n) => `models/mcp/rig_base_${n}/rig_base_${n}.vmdl`;
const FLOOR = -656;
// What the models stand for, as boxes: [mins, maxs, how many cells are in it].
const RAILS = [
  [[195, -749, -773], [205, -415, -671], 3],          // the ledge's west rail and its corner post
  [[199, -749, -733], [761, -743, -727], 2],          // its south rail
  [[-113, -469, -473], [177, -463, -467], 2],         // the upper landing's rail, north and east
  [[171, -881, -473], [177, -463, -467], 3],
];
const HANGERS = [[[171, -469, -513], [177, -463, -160], 3], [[171, -577, -513], [177, -571, -160], 3], [[31, -469, -513], [37, -463, -288], 2]];
const JIB = [[[465, -725, -339], [489, -578, -317], 1], [[470, -592, -564], [484, -578, -326], 15]];
const STRIP = [[63, -897, -529], [897, -879, -367]];

const bounds = (o) => {
  const v = o.shape?.vertices;
  return v && [[0, 1, 2].map((k) => Math.min(...v.map((p) => p[k]))), [0, 1, 2].map((k) => Math.max(...v.map((p) => p[k])))];
};
const within = ([lo, hi], [a, b]) => [0, 1, 2].every((k) => lo[k] >= a[k] && hi[k] <= b[k]);

export function write(outDir) {
  const file = path.join(outDir, 'args_original0.json'), pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
  const groups = [...RAILS, ...HANGERS, ...JIB], found = groups.map(() => 0);
  let hidden = 0, strip = 0;
  for (const o of pkg.operations) {
    const b = /^ref worldspawn/.test(o.name || '') && bounds(o);
    if (!b) continue;
    const hits = groups.map((g, i) => (within(b, g) ? i : -1)).filter((i) => i >= 0);
    if (hits.length) {
      hidden++;
      for (const i of hits) found[i]++;
      for (const f of o.shape.faces) { f.material = MAT.invisible; delete f.uv; }
      if (o.material) o.material = MAT.invisible;
    } else if (within(b, STRIP)) {
      for (const f of o.shape.faces) if (f.material === MAT.lampFace) { f.material = MAT.structural; delete f.uv; strip++; }
    }
  }
  groups.forEach((g, i) => { if (found[i] !== g[2]) throw new Error(`moonpool: ${found[i]} cells in ${g[0]}..${g[1]}, not ${g[2]}`); });
  if (!strip) throw new Error('moonpool: the lit strip was not found');
  fs.writeFileSync(file, JSON.stringify(pkg));

  const ops = [];
  const add = (name, origin) => ops.push({ op: 'add_model', model: OWN(name), origin, angles: [0, 0, 0], keyvalues: { solid: 0, bakelighting: 0 } });
  add('pool_rails', [480, -600, -728]);
  add('pool_deckrail', [174, -672, -470]);
  add('pool_jib', [477, -650, -330]);
  add('pool_tensioner', [448, -474, -660]);
  add('pool_main', [480, -290, -416]);
  // The open edge over the water, and the ways along it.
  const line = (material, x0, y0, x1, y1) => ops.push({ op: 'add_mesh', name: 'floor line', shape: { shape: 'box', mins: [x0, y0, FLOOR - 1], maxs: [x1, y1, FLOOR + 0.25] },
    material, options: { physicsType: 'none' } });
  line(MAT.deckGreyYellow, 200, -414, 382, -408); line(MAT.deckGreyYellow, 514, -414, 758, -408);
  line(MAT.deckGreyWhite, 200, -306, 758, -302);
  // Wear low down on the walls, and where people walk.
  const S = [0, -1, 0], N = [0, 1, 0], W = [-1, 0, 0], UP = [0, 0, 1];
  for (const [m, n, x, y, z, w, h] of [
    [MAT.decalFoot, S, 190, -277, -634, 120, 44], [MAT.decalFoot, S, 560, -277, -632, 130, 48], [MAT.decalFoot, S, 780, -277, -634, 110, 44],
    [MAT.decalFoot, W, 891, -500, -634, 120, 44], [MAT.decalFoot, W, 891, -790, -632, 120, 48],
    [MAT.decalFoot, N, 360, -1005, -634, 120, 44], [MAT.decalFoot, N, 620, -1005, -634, 130, 44],
    [MAT.decalRuns, S, 300, -276, -420, 100, 80], [MAT.decalRuns, W, 892, -640, -470, 100, 90],
    [MAT.decalLeak, S, 700, -276, -470, 34, 90], [MAT.decalLeak, W, 892, -560, -470, 34, 90],
    [MAT.decalOil, UP, 640, -300, FLOOR, 80, 60], [MAT.decalOil, UP, 300, -350, FLOOR, 130, 90], [MAT.decalOil, UP, 830, -400, FLOOR, 110, 130],
  ]) ops.push({ op: 'add_decal', material: m, origin: [x, y, z], normal: n, size: [w, h] });
  fs.writeFileSync(path.join(outDir, 'args_moonpool.json'), JSON.stringify({ package: 'moonpool', needs: [], operations: ops }));
  return `${ops.length} pieces for ${hidden} cells; ${strip} lit faces turned to steel`;
}
