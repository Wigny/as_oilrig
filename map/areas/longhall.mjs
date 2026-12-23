// The LongHall, after Middle, the moon pool and the BackHall: the rig's cable and pipe corridor on two levels, with its tray,
// its lube oil lines (map/models/middle_steel.py, parts long_*) and the walls of its east ramp, whose band follows the slope:
// lining.mjs lines level floors only. Drawn only, but for those walls' panels and bands.
// Usage: clearRamp(ops) on the linings of halls.mjs and basement.mjs; write(outDir) before scenes, dressing and fill.
import fs from 'node:fs';
import path from 'node:path';
import { MAT } from './materials.mjs';
import { ACCENT } from './palettes.mjs';

const VISUAL = { physicsType: 'none' };
const TOP = -272, BAND = 48, STRIPE = 6;
// The ramp down to the Basement: its floor's height along y, and its two walls. The east one is bare from the corridor on.
const FLOOR = [[-720, -512], [-704, -512], [-640, -480], [-256, -384], [-128, -384]];
const WALLS = [{ plane: 1280, sign: 1, from: -720, to: -256 }, { plane: 1392, sign: -1, from: -712, to: -128 }];
const floorAt = (y) => { const i = FLOOR.findIndex(([v], k) => k && y <= v) || 1, [a, za] = FLOOR[i - 1], [b, zb] = FLOOR[i]; return za + ((zb - za) * (y - a)) / (b - a); };
// The original's caution-striped rail in the upper corridor's opening to CT spawn: kept as collision under the tube rail.
const RAIL = [[127, -129, -241], [385, -123, -235]];

// The linings of the two walls climb with the slope in steps: they go, and write() draws them whole.
let cleared = 0;
export function clearRamp(ops) {
  const mine = (o) => /^lining /.test(o.name || '') && WALLS.some(({ plane, sign, from, to }) => { const { mins: a, maxs: b } = o.shape;
    return b[0] - a[0] <= 3 && Math.abs((sign > 0 ? a[0] : b[0]) - plane) < 0.01 && a[1] >= from - 0.01 && b[1] <= to + 0.01 && a[2] >= -513 && b[2] <= TOP + 1; });
  const old = ops.filter(mine), refs = new Set(old.map((o) => '@' + o.ref)), rest = ops.filter((o) => !old.includes(o) && !refs.has(o.id));
  cleared += old.length;
  ops.length = 0; for (const o of rest) ops.push(o);
}

export function write(outDir) {
  if (cleared < 20) throw new Error(`longhall: only ${cleared} linings cleared on the ramp`);
  const file = path.join(outDir, 'args_original0.json'), pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
  let hidden = 0;
  for (const o of pkg.operations) {
    const v = /^ref worldspawn/.test(o.name || '') && o.shape?.vertices;
    if (!v || !v.every((p) => p.every((x, k) => x >= RAIL[0][k] && x <= RAIL[1][k]))) continue;
    hidden++;
    for (const f of o.shape.faces) { f.material = MAT.invisible; delete f.uv; }
    if (o.material) o.material = MAT.invisible;
  }
  if (hidden !== 1) throw new Error(`longhall: ${hidden} rail cells, not 1`);
  fs.writeFileSync(file, JSON.stringify(pkg));

  const ops = ['long_low', 'long_up'].map((part) => ({ op: 'add_model', model: `models/mcp/rig_hall_${part}/rig_hall_${part}.vmdl`,
    origin: part === 'long_low' ? [1070, -192, -290] : [240, -192, -180], angles: [0, 0, 0], keyvalues: { solid: 0, bakelighting: 0 } }));
  // A piece on a wall from y0 to y1, between two heights over the floor's line (or up to a level top), d off the wall.
  const piece = (name, material, { plane, sign }, y0, y1, lo, hi, d, crown = 0) => {
    const z = (y, h) => (typeof h === 'number' ? floorAt(y) + h : h.top), x = plane + sign * d;
    const v = [[plane, y0, z(y0, lo)], [plane, y1, z(y1, lo)], [plane, y1, z(y1, hi)], [plane, y0, z(y0, hi)],
      [x, y0 + crown, z(y0 + crown, lo) + crown], [x, y1 - crown, z(y1 - crown, lo) + crown], [x, y1 - crown, z(y1 - crown, hi) - crown], [x, y0 + crown, z(y0 + crown, hi) - crown]];
    const c = [0, 1, 2].map((k) => v.reduce((t, p) => t + p[k], 0) / 8);
    const faces = [[4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [3, 2, 1, 0]].map((f) => {
      const [p, q, r] = f.map((i) => v[i]), a = q.map((n, k) => n - p[k]), b = r.map((n, k) => n - p[k]);
      const m = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const out = m.reduce((t, n, k) => t + n * (p[k] - c[k]), 0) > 0 ? f : [...f].reverse();
      // A rib over a bend of the floor has warped faces: two triangles each.
      const flat = Math.abs(m.reduce((t, n, k) => t + n * (v[f[3]][k] - p[k]), 0)) / Math.hypot(...m) < 0.001;
      return flat ? [out] : [[out[0], out[1], out[2]], [out[0], out[2], out[3]]];
    }).flat();
    ops.push({ op: 'add_mesh', name, shape: { shape: 'mesh', vertices: v, faces }, material, ...(/panel|band/.test(name) ? {} : { options: VISUAL }) });   // solid, as the linings they replace
  };
  const top = { top: TOP };
  for (const w of WALLS) {
    const cuts = [w.from, ...FLOOR.map(([y]) => y).filter((y) => y > w.from && y < w.to), w.to];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const [a, b] = [cuts[i], cuts[i + 1]];
      piece('ramp panel', MAT.bulkhead, w, a, b, BAND, top, 2);
      piece('ramp band', MAT.wallBand, w, a, b, 0, BAND - STRIPE, 3);
      piece('ramp stripe', ACCENT.LongHall, w, a, b, BAND - STRIPE, BAND, 3);
      piece('ramp skirting', MAT.structural, w, a, b, 0, 5, 4.5);
      piece('ramp cap', MAT.structural, w, a, b, BAND - 0.5, BAND + 2, 4.5);
    }
    piece('ramp ceiling joint', MAT.structural, w, w.from, w.to, { top: TOP - 5 }, top, 4.5);
    const posts = [-672, -576, -448, -320, -192].filter((y) => y > w.from + 12 && y < w.to - 12);
    for (const y of posts) { piece('ramp post', MAT.structural, w, y - 0.8, y + 0.8, 0, top, 6.2); piece('ramp post', MAT.structural, w, y - 6, y + 6, 0, top, 7.4); }
    for (let y = Math.ceil((w.from + 14) / 24) * 24 + 4; y < w.to - 14; y += 24) if (posts.every((p) => Math.abs(p - y) > 14)) piece('ramp rib', MAT.bulkhead, w, y - 7, y + 7, BAND + 9, { top: TOP - 7 }, 4.6, 2.6);
    for (const y of [w.from, w.to]) if (y !== -720 && y !== -128) piece('ramp end post', MAT.structural, w, y - 2.5, y + 2.5, 0, top, 5);
  }
  // Under the window to the Basement, too low for the lining: the band goes on, with its cap as the sill's edge.
  for (const [z0, z1, d, m] of [[-384, -353, 3, MAT.wallBand], [-353, -351, 4.5, MAT.structural], [-384, -379, 4.5, MAT.structural]])
    ops.push({ op: 'add_mesh', name: 'window band', shape: { shape: 'box', mins: [136, -256, z0], maxs: [320, -256 + d, z1] }, material: m, options: VISUAL });
  // The walked lane of the lower corridor, clear of the ladder's foot.
  for (const y of [-148, -236]) ops.push({ op: 'add_mesh', name: 'floor line', shape: { shape: 'box', mins: [688, y - 2, -385], maxs: [1276, y + 2, -383.75] }, material: MAT.deckGreyWhite, options: VISUAL });
  fs.writeFileSync(path.join(outDir, 'args_longhall.json'), JSON.stringify({ package: 'longhall', needs: [], operations: ops }));
  return `${ops.length} pieces`;
}
