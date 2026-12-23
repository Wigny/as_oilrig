// The BackHall, after Middle and the moon pool: its pipe main (map/models/middle_steel.py, part hall_main), the slanted wall at
// its east end, which lining.mjs leaves out (it lines walls along the axes only), and the lane on its floor. Drawn only.
// Usage: write(outDir) before scenes, dressing and fill.
import fs from 'node:fs';
import path from 'node:path';
import { MAT } from './materials.mjs';
import { ACCENT } from './palettes.mjs';

const VISUAL = { physicsType: 'none' };
// The original's caution-striped rail on the stair and its landing: hidden, and kept as collision under the tube rail.
const RAIL = [[443, -1153, -657], [897, -1147, -475]], RAIL_CELLS = 5;
const FLOOR = -656, TOP = -368, BAND = 48, STRIPE = 6;
const A = [644, -1341], B = [896, -1152];                         // the slanted wall's foot, west to east

export function write(outDir) {
  const file = path.join(outDir, 'args_original0.json'), pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
  let hidden = 0;
  for (const o of pkg.operations) {
    const v = /^ref worldspawn/.test(o.name || '') && o.shape?.vertices;
    if (!v || !v.every((p) => p.every((x, k) => x >= RAIL[0][k] && x <= RAIL[1][k])) || !o.shape.faces.some((f) => /hazardstrip/.test(f.material || ''))) continue;
    if (Math.max(...v.map((p) => p[2])) < -500 && Math.min(...v.map((p) => p[0])) > 700) continue;   // the landing's edge stays
    hidden++;
    for (const f of o.shape.faces) { f.material = MAT.invisible; delete f.uv; }
    if (o.material) o.material = MAT.invisible;
  }
  if (hidden !== RAIL_CELLS) throw new Error(`backhall: ${hidden} rail cells, not ${RAIL_CELLS}`);
  fs.writeFileSync(file, JSON.stringify(pkg));

  const ops = [{ op: 'add_model', model: 'models/mcp/rig_hall_rail/rig_hall_rail.vmdl', origin: [670, -1150, -560], angles: [0, 0, 0], keyvalues: { solid: 0, bakelighting: 0 } },
    { op: 'add_model', model: 'models/mcp/rig_hall_main/rig_hall_main.vmdl', origin: [20, -1330, -540], angles: [0, 0, 0], keyvalues: { solid: 0, bakelighting: 0 } }];
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n = [-u[1], u[0]];   // n: into the room
  // A solid on the wall from foot to crown: s along it, d off it, at two depths.
  const solid = (name, material, s0, s1, z0, z1, d, crown = 0) => {
    const at = (s, off, z) => [A[0] + u[0] * s + n[0] * off, A[1] + u[1] * s + n[1] * off, z];
    const v = [at(s0, 0, z0), at(s1, 0, z0), at(s1, 0, z1), at(s0, 0, z1),
      at(s0 + crown, d, z0 + crown), at(s1 - crown, d, z0 + crown), at(s1 - crown, d, z1 - crown), at(s0 + crown, d, z1 - crown)];
    const c = [0, 1, 2].map((k) => v.reduce((t, p) => t + p[k], 0) / 8);
    const faces = [[4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [3, 2, 1, 0]].map((f) => {
      const [p, q, r] = f.map((i) => v[i]), a = q.map((x, k) => x - p[k]), b = r.map((x, k) => x - p[k]);
      const m = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      return m.reduce((t, x, k) => t + x * (p[k] - c[k]), 0) > 0 ? f : [...f].reverse();
    });
    ops.push({ op: 'add_mesh', name, shape: { shape: 'mesh', vertices: v, faces }, material, options: VISUAL });
  };
  solid('slant panel', MAT.bulkhead, 0, L, FLOOR + BAND, TOP, 2);
  solid('slant band', MAT.wallBand, 0, L, FLOOR, FLOOR + BAND - STRIPE, 3);
  solid('slant stripe', ACCENT.BackHall, 0, L, FLOOR + BAND - STRIPE, FLOOR + BAND, 3);
  const posts = [L / 3, (2 * L) / 3];
  for (const s of posts) solid('slant post', MAT.structural, s - 6, s + 6, FLOOR, TOP, 7.4);
  for (let s = 20; s < L - 14; s += 28) if (posts.every((p) => Math.abs(p - s) > 17)) solid('slant rib', MAT.bulkhead, s - 9, s + 9, FLOOR + BAND + 9, TOP - 7, 4.6, 2.6);
  // Behind the open treads of the stair to the ledge: through them one saw out of the hull, to the sea.
  ops.push({ op: 'add_mesh', name: 'stair back plate', shape: { shape: 'box', mins: [128, -1204, -772], maxs: [256, -1202, -658] }, material: MAT.wallBand, options: VISUAL });
  // The walked lane, from Middle's door to the tall end.
  for (const y of [-1236, -1300]) ops.push({ op: 'add_mesh', name: 'floor line', shape: { shape: 'box', mins: [-460, y - 2, FLOOR - 1], maxs: [120, y + 2, FLOOR + 0.25] }, material: MAT.deckGreyWhite, options: VISUAL });
  fs.writeFileSync(path.join(outDir, 'args_backhall.json'), JSON.stringify({ package: 'backhall', needs: [], operations: ops }));
  return `${ops.length} pieces`;
}
