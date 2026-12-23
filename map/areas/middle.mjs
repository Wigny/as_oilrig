// Middle's composition: the cargo lift is the room's centrepiece (red lattice masts, a yellow hoist under the shaft's
// roof), and the stairs, guardrail and column round it are modelled steel (map/models/middle_steel.py) in place of the
// original's plain cells. Runs after ref_ops, kit, trim and halls: the cells those models stand for turn invisible and keep
// their collision; the kit's own pieces on them go. Usage: write(outDir) before scenes, dressing and fill.
import fs from 'node:fs';
import path from 'node:path';
import { MAT } from './materials.mjs';

const OWN = (n) => `models/mcp/rig_mid_${n}/rig_mid_${n}.vmdl`;
const FLOOR = -656;
const ROOM = { mins: [-600, -1210, -660], maxs: [70, -570, 40] };
const MASTS = [[-442, -1186], [-94, -1186], [-442, -854], [-94, -854]];
const WINDOW = 'models/props/de_nuke/hr_nuke/window_001/window_001_96.vmdl';
// What breaks the ribbed walls up: [part, axis of the wall's normal, plane, sign, u, z, half width, half height]. The ribs
// (bulkhead.mjs) stop round them. The window is the lift operator's, over the hydraulic unit's corner.
export const FITTINGS = [
  ['louvre', 1, -1192, 1, -288, -268, 38, 28], ['patch_a', 1, -1192, 1, -472, -446, 33, 27], ['hatch', 1, -1192, 1, -142, -560, 19, 24],
  ['patch_b', 1, -1192, 1, -500, -250, 22, 31], ['louvre', 0, -576, 1, -1056, -410, 38, 28], ['patch_b', 0, -576, 1, -912, -290, 22, 31],
  ['patch_a', 0, 48, -1, -1052, -424, 33, 27], ['window', 0, 48, -1, -896, -262, 52, 36], ['patch_a', 1, -576, -1, -30, -422, 33, 27],
];
const PLATE = { mins: [44, -1084, -412], maxs: [48, -956, -332] };
const COLUMN = { x: -315, y: -703, lo: FLOOR + 4, top: 28 };
// The stairs' sloped slabs, by their corners: [x0, x1, y0, y1, z0, z1].
const SLABS = [[-480, -288, -832, -736, -288, -184], [-480, -288, -680, -584, -372, -272], [-480, -257, -832, -736, -472, -368],
  [-480, -288, -680, -584, -576, -456], [-480, -288, -832, -736, -656, -560]];

const bounds = (o) => {
  const s = o.shape, v = s?.vertices || (s?.mins && [s.mins, s.maxs]);
  return v && [[0, 1, 2].map((k) => Math.min(...v.map((p) => p[k]))), [0, 1, 2].map((k) => Math.max(...v.map((p) => p[k])))];
};
const within = (lo, hi, a, b, pad = 0.5) => [0, 1, 2].every((k) => lo[k] >= a[k] - pad && hi[k] <= b[k] + pad);
const SLOPE = (lo, hi) => SLABS.some((s) => Math.abs(lo[0] - s[0]) < 1 && Math.abs(hi[0] - s[1]) < 1 && Math.abs(lo[1] - s[2]) < 1 && Math.abs(hi[1] - s[3]) < 1
  && Math.abs(lo[2] - s[4]) < 1 && Math.abs(hi[2] - s[5]) < 1);

export function write(outDir) {
  const edit = (name, fn) => {
    const file = path.join(outDir, `args_${name}.json`), pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
    pkg.operations = fn(pkg.operations);
    fs.writeFileSync(file, JSON.stringify(pkg));
  };
  // 1. The original's cells: caution bars (4 thick, thin in height or standing 36 at most), the masts' poles, the slabs.
  let bars = 0, poles = 0, slabs = 0, plates = 0;
  edit('original0', (ops) => {
    for (const o of ops) {
      const p = /^ref func_wall/.test(o.name || '') && bounds(o);
      // A blank plate, 4 thick, high on the east wall: the ribs stand in for it.
      if (p && within(...p, PLATE.mins, PLATE.maxs)) {
        plates++;
        for (const f of o.shape.faces) { f.material = MAT.invisible; delete f.uv; }
        if (o.material) o.material = MAT.invisible;
      }
      const b = /^ref worldspawn/.test(o.name || '') && bounds(o);
      if (!b || !within(...b, ROOM.mins, ROOM.maxs)) continue;
      const [lo, hi] = b, d = hi.map((v, k) => v - lo[k]);
      const striped = (o.shape.faces || []).filter((f) => f.material === MAT.hazardStripe).length;
      const pole = d[0] < 4.5 && d[1] < 4.5 && d[2] > 200 && MASTS.some(([x, y]) => Math.hypot((lo[0] + hi[0]) / 2 - x, (lo[1] + hi[1]) / 2 - y) < 3);
      // A sloped bar is 4 thick at any place along it: its ends are 4 high.
      const end = o.shape.vertices.filter((v) => Math.abs(v[0] - hi[0]) < 0.1).map((v) => v[2]);
      const level = d[2] <= 4.5 && Math.min(d[0], d[1]) <= 4.5, post = d[0] <= 4.5 && d[1] <= 4.5 && d[2] <= 52;
      const sloped = d[1] <= 4.5 && d[0] > 60 && d[2] > 40 && Math.max(...end) - Math.min(...end) <= 4.5;
      const link = d[0] <= 4.5 && d[1] <= 12.5 && d[2] <= 13;
      const bar = striped >= 2 && (level || post || sloped || link), slab = SLOPE(lo, hi);
      if (!bar && !pole && !slab) continue;
      if (bar) bars++; else if (pole) poles++; else slabs++;
      for (const f of o.shape.faces) { f.material = MAT.invisible; delete f.uv; }
      if (o.material) o.material = MAT.invisible;
    }
    return ops;
  });
  if (poles !== 8 || slabs !== 5 || plates !== 1) throw new Error(`middle: ${poles} mast poles, ${slabs} stair slabs and ${plates} wall plates found, not 8, 5 and 1`);
  // 2. The kit's cleats and stringers on those slabs, and its angles, battens and base on that column.
  let gone = 0;
  edit('kit', (ops) => ops.filter((o) => {
    const b = bounds(o);
    const stair = /^kit (cleat|stringer)$/.test(o.name || '') && b && within(...b, ROOM.mins, ROOM.maxs, 4);
    const col = /^kit column/.test(o.name || '') && b && within(...b, [COLUMN.x - 30, COLUMN.y - 30, -999], [COLUMN.x + 30, COLUMN.y + 30, 999]);
    if (stair || col) gone++;
    return !stair && !col;
  }));
  // The stairwell's own rails at the top (outside.mjs) take the paint of the ones they meet.
  edit('outside', (ops) => ops.map((o) => /metal_railing_001/.test(o.model || '') && within(o.origin, o.origin, [-500, -840, -150], [-250, -670, -140])
    ? { ...o, keyvalues: { ...o.keyvalues, rendercolor: '222 164 36' } } : o));
  // The lining's floor dirt is pale and was meant for bare plate: none on the painted deck.
  edit('halls', (ops) => ops.filter((o) => !(o.op === 'add_decal' && o.material === MAT.decalFloorDirt && within(o.origin, o.origin, ROOM.mins, ROOM.maxs))));
  // 3. The models. Every one is drawn only, and lit by the light probes: their many small faces get only a few lightmap
  // texels each, which came out as pink and green noise.
  const ops = [];
  const add = (name, origin, yaw = 0) => ops.push({ op: 'add_model', model: OWN(name), origin, angles: [0, yaw, 0], keyvalues: { solid: 0, bakelighting: 0 } });
  add('rails', [-384, -758, -400]);
  for (const [n, , , y0, y1, z0, z1] of [[1, 0, 0, -832, -736, -184, -272], [2, 0, 0, -680, -584, -356, -272], [3, 0, 0, -832, -736, -368, -456],
    [4, 0, 0, -680, -584, -560, -456], [5, 0, 0, -832, -736, -560, -656]]) add(`stairs${n}`, [-384, (y0 + y1) / 2, (z0 + z1) / 2]);
  for (const [x, y] of MASTS) {
    add('mast_base', [x, y, FLOOR]);
    for (let i = 0; i < 4; i++) add('mast', [x, y, FLOOR + i * 172], x < -268 ? 0 : 180);
  }
  // The floor's paint, drawn only: the two ways through, and the edge of the hydraulic unit's place.
  const line = (material, x0, y0, x1, y1) => ops.push({ op: 'add_mesh', name: 'floor line', shape: { shape: 'box', mins: [x0, y0, FLOOR - 1], maxs: [x1, y1, FLOOR + 0.25] },
    material, options: { physicsType: 'none' } });
  const W = MAT.deckGreyWhite, Y = MAT.deckGreyYellow;
  line(W, -558, -1186, -554, -738); line(W, -478, -1186, -474, -848);       // BackHall's door, up the west aisle
  line(W, -250, -826, 44, -822); line(W, -250, -742, 44, -738);             // the Basement's door to the foot of the stairs
  line(Y, -34, -1186, -30, -998); line(Y, -30, -1002, 44, -998);
  // Walked dark where everyone passes: inside the two doors, the foot of the stairs, the step onto the lift.
  for (const [x, y, w, d] of [[-516, -1140, 96, 120], [-20, -782, 120, 90], [-236, -784, 90, 104], [-60, -900, 70, 110], [-512, -960, 80, 130]])
    ops.push({ op: 'add_decal', material: MAT.decalOil, origin: [x, y, FLOOR], normal: [0, 0, 1], size: [w, d] });
  add('hoist', [-268, -1020, 0]);
  add('lift_sign', [-288, -1184.4, -440]);      // on its own plate, between two of the wall's posts
  // The pipework, the safety gear and the BackHall's watertight door, in map coordinates (origins as in middle_steel.py).
  add('process', [32, -880, -506]);
  add('westpipes', [-556, -1016, -504]);
  add('cabletray', [-20, -705, -492]);
  add('safety', [44, -780, -590]);
  add('gas_detector', [-333, -729.5, -590], 270);
  add('door_leaf', [-574, -1163, -610]);
  // The last pass: fittings that break up the walls, the hydraulic unit's gear, the laydown area, the wall beside the stairs.
  for (const [part, ax, plane, sign, u, z] of FITTINGS) {
    const yaw = ax === 0 ? (sign > 0 ? 0 : 180) : sign > 0 ? 90 : 270;
    if (part !== 'window') { add(part, ax === 0 ? [plane, u, z] : [u, plane, z], yaw); continue; }
    // The stock window's origin is at one end of it (its glass is y -96..0); a dark plate behind stands for the room.
    ops.push({ op: 'add_model', model: WINDOW, origin: [plane - 5, u - 48, z], angles: [0, yaw, 0], keyvalues: { solid: 0 } });
    ops.push({ op: 'add_mesh', name: 'window dark', shape: { shape: 'box', mins: [plane - 2.6, u - 48, z - 32], maxs: [plane - 1, u + 48, z + 32] }, material: MAT.darkSteel, options: { physicsType: 'none' } });
  }
  add('hpu', [13, -1157, FLOOR]);
  add('cargo', [23, -960, FLOOR]);
  line(Y, -14, -998, -10, -880); line(Y, -10, -884, 44, -880);
  add('laydown', [-24, -941, FLOOR], 270);
  add('stairwall', [-384, -588, -380]);
  add('top_feet', [-384, -750, -144]);
  // Wear low down, where boots, trolleys and wash water reach: [material, normal, x, y, z, width, height].
  const E = [-1, 0, 0], S = [0, 1, 0], V = [1, 0, 0], N = [0, -1, 0], UP = [0, 0, 1];
  for (const [m, n, x, y, z, w, h] of [
    [MAT.decalFoot, E, 45, -1120, -634, 120, 44], [MAT.decalFoot, E, 45, -930, -632, 130, 48], [MAT.decalFoot, E, 45, -680, -636, 110, 40],
    [MAT.decalFoot, S, -420, -1189, -634, 130, 44], [MAT.decalFoot, S, -150, -1189, -632, 110, 48], [MAT.decalFoot, V, -573, -1040, -634, 130, 44],
    [MAT.decalFoot, V, -573, -880, -636, 100, 40], [MAT.decalFoot, N, -40, -587, -634, 120, 44], [MAT.decalFoot, N, -220, -587, -636, 100, 40],
    [MAT.decalRuns, S, -288, -1190, -330, 80, 60], [MAT.decalRuns, V, -574, -1056, -480, 80, 80], [MAT.decalRuns, E, 46, -896, -332, 100, 64],
    [MAT.decalOil, UP, -30, -1130, FLOOR, 90, 80], [MAT.decalOil, UP, 16, -930, FLOOR, 90, 110], [MAT.decalOil, UP, -440, -650, FLOOR, 150, 90],
  ]) ops.push({ op: 'add_decal', material: m, origin: [x, y, z], normal: n, size: [w, h] });
  // The lift's own deck rides with it (the mover is ref_ops.mjs' elevator, its top at -637 when down).
  ops.push({ op: 'add_model', dynamic: true, model: OWN('lift_deck'), origin: [-268, -1020, -637], angles: [0, 0, 0], keyvalues: { solid: 0, parentname: 'elevator' } });
  add('column_base', [COLUMN.x, COLUMN.y, FLOOR]);
  for (let z = FLOOR; z < COLUMN.top - 20; z += 171) add('column', [COLUMN.x, COLUMN.y, z]);
  fs.writeFileSync(path.join(outDir, 'args_middle.json'), JSON.stringify({ package: 'middle', needs: [], operations: ops }));
  return `${ops.length} pieces for ${bars} bars, ${poles} poles, ${slabs} slabs; ${gone} kit pieces dropped`;
}
