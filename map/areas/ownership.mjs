// Which area a wall belongs to. The area boxes (palettes.mjs) overlap and cut across rooms, so asking them point by point
// changed the paint in the middle of flat walls. Instead every continuous flat stretch of open wall belongs to one area,
// the one that holds most of it: the paint can change only at a corner, a column or an opening. The linings
// (lining.mjs) and the original's own faces (map/original/ref_ops.mjs) both ask here. Checked by dev/check_palettes.mjs.
import { solidAt } from './lining.mjs';
import { AREAS, areaAt, FINISHED } from './palettes.mjs';

const STEP = 8;
const inBox = (p, b) => [0, 1, 2].every((k) => p[k] > b.mins[k] && p[k] < b.maxs[k]);
const snap = (v) => Math.floor(v / STEP) * STEP + STEP / 2;

// cells: loadCells(); hand: rooms built by hand, whose walls are their own. Returns (axis, sign, plane, u, z) → area or null.
export function wallOwner(cells, hand) {
  const planes = new Map();
  for (const c of cells) {
    if (!c.world) continue;
    for (const { n, f } of c.planes) {
      const ax = Math.abs(n[0]) > 0.999 ? 0 : Math.abs(n[1]) > 0.999 ? 1 : -1;
      if (ax < 0) continue;
      const key = [ax, Math.sign(n[ax]), f.v[0][ax]].join(), us = f.v.map((v) => v[1 - ax]), zs = f.v.map((v) => v[2]);
      if (!planes.has(key)) planes.set(key, []);
      planes.get(key).push([Math.min(...us), Math.max(...us), Math.min(...zs), Math.max(...zs)]);
    }
  }
  const owners = new Map();
  for (const [key, rects] of planes) {
    const [ax, sign, plane] = key.split(',').map(Number);
    const open = new Map();   // "u|z" → the box the point lies in
    for (const r of rects) for (let u = snap(r[0]); u <= r[1]; u += STEP) for (let z = snap(r[2]); z <= r[3]; z += STEP) {
      // Edges count: a joint between two cells of one wall must not part it.
      if (u < r[0] || z < r[2] || open.has(u + '|' + z)) continue;
      const p = [0, 0, z]; p[ax] = plane + sign * 4; p[1 - ax] = u;
      const a = areaAt(p);
      if (a && !hand.some((b) => inBox(p, b)) && !solidAt(cells, p)) open.set(u + '|' + z, a);
    }
    const done = new Map();
    for (const start of open.keys()) {
      if (done.has(start)) continue;
      const part = [start], votes = new Map();
      done.set(start, null);
      for (let i = 0; i < part.length; i++) {
        const [u, z] = part[i].split('|').map(Number), a = open.get(part[i]);
        votes.set(a, (votes.get(a) || 0) + 1);
        for (const id of [`${u + STEP}|${z}`, `${u - STEP}|${z}`, `${u}|${z + STEP}`, `${u}|${z - STEP}`]) if (open.has(id) && !done.has(id)) { done.set(id, null); part.push(id); }
      }
      const best = AREAS.filter((a) => votes.has(a)).sort((a, b) => votes.get(b) - votes.get(a))[0];
      for (const id of part) done.set(id, best);
    }
    owners.set(key, done);
  }
  return (ax, sign, plane, u, z) => {
    const m = owners.get([ax, sign, plane].join());
    if (!m) return null;
    for (const du of [0, STEP, -STEP]) for (const dz of [0, STEP, -STEP]) { const a = m.get(`${snap(u) + du}|${snap(z) + dz}`); if (a) return a; }
    return null;
  };
}

// The rooms rebuilt by hand: never lined. CT spawn, over and under the LongHall's floor (z -400..-384), which runs along its south side.
export const handBuilt = (sideRegions) => [{ mins: [-112, -112, -660], maxs: [624, 384, -150] }, { mins: [-112, -256, -660], maxs: [624, -112, -400] }, ...sideRegions];

// Freestanding columns of the finished rooms, as cells: 8 to 64 square, a storey high, open on three sides or more. They
// are one painted piece (ref_ops.mjs) and get no lining.
export function columns(cells) {
  return cells.filter((c) => {
    const [w, d, h] = c.hi.map((v, k) => v - c.lo[k]);
    if (!c.world || Math.min(w, d) < 8 || Math.max(w, d) > 64 || h < 128) return false;
    const m = c.lo.map((v, k) => (v + c.hi[k]) / 2), z = c.lo[2] + Math.min(64, h / 2);
    const sides = [[c.lo[0] - 8, m[1], z], [c.hi[0] + 8, m[1], z], [m[0], c.lo[1] - 8, z], [m[0], c.hi[1] + 8, z]];
    return sides.some((p) => FINISHED.includes(areaAt(p)?.name)) && sides.filter((p) => !solidAt(cells, p)).length >= 3;
  });
}
