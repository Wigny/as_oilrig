// The finish of a wall beside a flight: a band, stripe, skirting and cap that follow the floor's slope, with posts and ribs over
// them. Drawn only, over the wall's own linings (halls.mjs), which are its collision.
// wall: { ax (its normal's axis), sign, plane, line: [[u, floor z], ...] ascending, top (z, or a line as well), accent, posts: [u, ...], ribs? }
import { MAT } from './materials.mjs';

const BAND = 48, STRIPE = 6, VISUAL = { physicsType: 'none' };
export const within = (v, [lo, hi]) => v.every((p) => p.every((x, k) => x >= lo[k] && x <= hi[k]));
export const points = (o) => o.shape.vertices || [o.shape.mins, o.shape.maxs];
export const on = (line, u) => {
  if (typeof line === 'number') return line;
  let i = 1; while (i < line.length - 1 && u > line[i][0]) i++;
  const [[a, za], [b, zb]] = [line[i - 1], line[i]];
  return za + ((zb - za) * (u - a)) / (b - a);
};

// The linings take every step for a floor: their bands climb in squares. Those over a flight turn into plain panel, and dressWall
// draws the band whole. walls: [axis, sign, plane, line]; returns how many it turned.
export function flatten(ops, area, walls) {
  let n = 0;
  for (const o of ops) {
    if (o.name !== `lining ${area}`) continue;
    const { mins: a, maxs: b } = o.shape;
    for (const [ax, sign, plane, line] of walls) {
      const u = (a[1 - ax] + b[1 - ax]) / 2;
      if (b[ax] - a[ax] > 3 || Math.abs((sign > 0 ? a[ax] : b[ax]) - plane) > 0.01 || u < line[0][0] || u > line[line.length - 1][0] || b[2] < on(line, u) + 1) continue;
      o.name += ' (flight)';   // bulkhead.mjs leaves it: dressWall draws its ribs
      if (!(o.material === MAT.wallBand || o.stripe)) break;
      n++;
      o.material = MAT.bulkhead; delete o.stripe;
      o.shape = { ...o.shape, mins: [...a], maxs: [...b] };
      if (sign > 0) o.shape.maxs[ax] = plane + 2; else o.shape.mins[ax] = plane - 2;
      break;
    }
  }
  return n;
}

export function dressWall(ops, { ax, sign, plane, line, top, accent, posts = [], ribs = true }) {
  // From u0 to u1, between two heights given at u, d proud of the wall; crown narrows its front.
  const piece = (name, material, u0, u1, lo, hi, d, crown = 0) => {
    const at = (u, n, z) => (ax === 0 ? [n, u, z] : [u, n, z]), n = plane + sign * d, [a, b] = [u0 + crown, u1 - crown];
    const v = [at(u0, plane, lo(u0)), at(u1, plane, lo(u1)), at(u1, plane, hi(u1)), at(u0, plane, hi(u0)),
      at(a, n, lo(a) + crown), at(b, n, lo(b) + crown), at(b, n, hi(b) - crown), at(a, n, hi(a) - crown)];
    const c = [0, 1, 2].map((k) => v.reduce((t, p) => t + p[k], 0) / 8);
    const faces = [[4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [3, 2, 1, 0]].flatMap((f) => {
      const [p, q, r] = f.map((i) => v[i]), e = q.map((x, k) => x - p[k]), g = r.map((x, k) => x - p[k]);
      const m = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]];
      const out = m.reduce((t, x, k) => t + x * (p[k] - c[k]), 0) > 0 ? f : [...f].reverse();
      const flat = Math.abs(m.reduce((t, x, k) => t + x * (v[f[3]][k] - p[k]), 0)) / Math.hypot(...m) < 0.001;
      return flat ? [out] : [[out[0], out[1], out[2]], [out[0], out[2], out[3]]];
    });
    ops.push({ op: 'add_mesh', name, shape: { shape: 'mesh', vertices: v, faces }, material, options: VISUAL });
  };
  const floor = (d) => (u) => on(line, u) + d, roof = (d) => (u) => on(top, u) - d;
  const from = line[0][0], to = line[line.length - 1][0];
  const cuts = [...new Set([...line.map(([u]) => u), ...(typeof top === 'number' ? [] : top.map(([u]) => u)).filter((u) => u > from && u < to)])].sort((a, b) => a - b);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [a, b] = [cuts[i], cuts[i + 1]];
    piece('slope band', MAT.wallBand, a, b, floor(0), floor(BAND - STRIPE), 3);
    piece('slope stripe', accent, a, b, floor(BAND - STRIPE), floor(BAND), 3);
    piece('slope skirting', MAT.structural, a, b, floor(0), floor(5), 4.5);
    piece('slope cap', MAT.structural, a, b, floor(BAND - 0.5), floor(BAND + 2), 4.5);
  }
  for (const u of posts) { piece('slope post', MAT.structural, u - 0.8, u + 0.8, floor(0), roof(0), 6.2); piece('slope post', MAT.structural, u - 6, u + 6, floor(0), roof(0), 7.4); }
  if (ribs) for (let u = Math.ceil((from + 12) / 24) * 24; u < to - 12; u += 24)
    if (posts.every((p) => Math.abs(p - u) > 14) && roof(7)(u) - floor(BAND + 9)(u) > 24) piece('slope rib', MAT.bulkhead, u - 7, u + 7, floor(BAND + 9), roof(7), 4.6, 2.6);
}
