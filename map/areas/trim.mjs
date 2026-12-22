// The finishing pieces of the lined rooms: a skirting on the floor, a cap over the band, a joint under the ceiling and
// steel posts in the corners and round openings, so no lining ends in a bare edge. Worked out from the linings that
// halls.mjs and basement.mjs wrote, so they follow every wall. Drawn only: no collision, no ledge, nothing to catch on.
// Usage (after the linings, before scenes and dressing): write(outDir, { cellsPath, carved, areas: ['Middle'] })
import fs from 'node:fs';
import path from 'node:path';
import { loadCells, solidAt } from './lining.mjs';
import { MAT } from './materials.mjs';
import { areaAt } from './palettes.mjs';

const DEPTH = 4.5;            // proud of the band's 3
const SKIRT = 5, CAP = 2, JOINT = 5, POST = 5, BAND_H = 48;
const VISUAL = { physicsType: 'none' };

// Linings as wall faces: { ax (normal), sign, plane, ua, ub, z0, z1, band } with a band, stripe and panel stacked into one.
function faces(outDir, areas) {
  const out = [];
  for (const pkg of ['halls', 'basement']) {
    const ops = JSON.parse(fs.readFileSync(path.join(outDir, `args_${pkg}.json`), 'utf8')).operations;
    for (const o of ops) {
      if (!o.name?.startsWith('lining ')) continue;
      const { mins: a, maxs: b } = o.shape;
      const ax = b[0] - a[0] <= 3 && b[0] - a[0] < b[1] - a[1] ? 0 : 1;
      // A room's trim runs along everything it can see, whichever zone the wall belongs to.
      const at = (s) => { const p = a.map((v, k) => (v + b[k]) / 2); p[ax] += 40 * s; return areaAt(p)?.name; };
      if (!areas.includes(at(1)) && !areas.includes(at(-1))) continue;
      out.push({ at, ax, lo: a[ax], hi: b[ax], ua: a[1 - ax], ub: b[1 - ax], z0: a[2], z1: b[2], panel: b[ax] - a[ax] < 2.5 });
    }
  }
  return out;
}

export function write(outDir, { cellsPath, carved, areas }) {
  const cells = loadCells(cellsPath, carved);
  const solid = (ax, n, u, z) => { const p = [0, 0, z]; p[ax] = n; p[1 - ax] = u; return solidAt(cells, p); };
  const ops = [], posts = new Map();
  const box = (name, ax, n0, n1, u0, u1, z0, z1, material) => {
    const lo = [0, 0, z0], hi = [0, 0, z1];
    lo[ax] = Math.min(n0, n1); hi[ax] = Math.max(n0, n1); lo[1 - ax] = u0; hi[1 - ax] = u1;
    ops.push({ op: 'add_mesh', name, shape: { shape: 'box', mins: lo, maxs: hi }, material, options: VISUAL });
  };
  const stacks = new Map();
  for (const f of faces(outDir, areas)) {
    // The wall is on the solid side of the piece.
    const um = (f.ua + f.ub) / 2, zm = (f.z0 + f.z1) / 2;
    const sign = solid(f.ax, f.lo - 1, um, zm) ? 1 : -1;
    if (!areas.includes(f.at(sign))) continue;
    f.sign = sign; f.plane = sign > 0 ? f.lo : f.hi;
    const key = [f.ax, sign, f.plane, f.ua, f.ub].join();
    (stacks.get(key) ?? stacks.set(key, []).get(key)).push(f);
  }
  for (const list of stacks.values()) {
    list.sort((a, b) => a.z0 - b.z0);
    const runs = [];
    for (const f of list) {
      const last = runs[runs.length - 1];
      if (last && f.z0 - last.z1 < 0.6) { last.z1 = f.z1; last.panel ||= f.panel; } else runs.push({ ...f, foot: !f.panel });
    }
    for (const r of runs) {
      const { ax, sign, plane, ua, ub, z0, z1 } = r, out = plane + sign * DEPTH, um = (ua + ub) / 2;
      if (r.foot) box('trim skirting', ax, plane, out, ua, ub, z0, z0 + SKIRT, MAT.structural);
      if (r.foot && z1 > z0 + BAND_H + CAP) box('trim cap', ax, plane, out, ua, ub, z0 + BAND_H, z0 + BAND_H + CAP, MAT.structural);
      if (r.panel && solid(ax, plane + sign * 8, um, z1 + 6)) box('trim ceiling joint', ax, plane, out, ua, ub, z1 - JOINT, z1, MAT.structural);
      // Over an opening, or where the panels stop above a step: a header along the bottom edge.
      if (!r.foot && !solid(ax, plane + sign * 8, um, z0 - 6)) box('trim header', ax, plane, out, ua, ub, z0, z0 + SKIRT, MAT.structural);
      // Posts where the wall ends: an inside corner (something solid stands in front just past the end) or an outside
      // corner or opening (nothing solid behind it there). A wall that just goes on gets none.
      for (const [u, dir] of [[ua, -1], [ub, 1]]) {
        const zs = [0.2, 0.5, 0.8].map((t) => z0 + (z1 - z0) * t);
        const inner = zs.every((z) => solid(ax, plane + sign * 8, u + dir * 4, z));
        const outer = !inner && zs.every((z) => !solid(ax, plane - sign * 4, u + dir * 4, z) && !solid(ax, plane + sign * 4, u + dir * 4, z));
        if (!inner && !outer) continue;
        // The corner point and the way each leg of the angle runs from it.
        const c = [0, 0]; c[ax] = plane; c[1 - ax] = u;
        const key = `${c.join()},${inner}`, legs = [0, 0]; legs[ax] = sign; legs[1 - ax] = inner ? -dir : dir;   // into the open
        const p = posts.get(key) ?? posts.set(key, { c, inner, spans: [], legs }).get(key);
        p.spans.push([z0, z1]);
      }
    }
  }
  for (const { c, inner, spans, legs } of posts.values()) {
    spans.sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const s of spans) { const l = merged[merged.length - 1]; if (l && s[0] <= l[1] + 0.6) l[1] = Math.max(l[1], s[1]); else merged.push([...s]); }
    for (const [z0, z1] of merged) {
      if (z1 - z0 < 32) continue;
      // Inside: fills the corner. Outside: wraps it, a little prouder than the skirting on both faces (the rest is in the wall).
      const lo = [0, 0, z0], hi = [0, 0, z1];
      for (const k of [0, 1]) {
        const a = inner ? c[k] : c[k] - legs[k] * POST, b = c[k] + legs[k] * (POST + 0.25);
        lo[k] = Math.min(a, b); hi[k] = Math.max(a, b);
      }
      ops.push({ op: 'add_mesh', name: inner ? 'trim corner' : 'trim jamb', shape: { shape: 'box', mins: lo, maxs: hi }, material: MAT.structural, options: VISUAL });
    }
  }
  fs.writeFileSync(path.join(outDir, 'args_trim.json'), JSON.stringify({ package: 'trim', needs: [], operations: ops }));
  return ops.length;
}
