// The finishing pieces of the lined rooms: a skirting on the floor, a cap over the band, a joint under the ceiling, a
// cover strip per wall bay and steel posts in the corners and round openings, so no lining ends in a bare edge. Worked out from the linings that
// halls.mjs and basement.mjs wrote, so they follow every wall. Drawn only: no collision, no ledge, nothing to catch on.
// Usage (after the linings, before scenes and dressing): write(outDir, { cellsPath, carved, areas: ['Middle'] })
import fs from 'node:fs';
import path from 'node:path';
import { loadCells, solidAt } from './lining.mjs';
import { bar } from './kit.mjs';
import { MAT } from './materials.mjs';
import { columns } from './ownership.mjs';
import { areaAt, area as zone } from './palettes.mjs';

const DEPTH = 4.5;            // proud of the band's 3
const SKIRT = 5, CAP = 2, JOINT = 5, POST = 5, BAND_H = 48;
const VISUAL = { physicsType: 'none' };

// Linings as wall faces: { ax (normal), sign, plane, ua, ub, z0, z1, band } with a band, stripe and panel stacked into one.
function faces(outDir, areas) {
  const out = [];
  for (const pkg of ['halls', 'basement', 'ctspawn']) {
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
      // Bevelled: the skirting and the cap slope back to the wall.
      if (r.foot) ops.push(bar('trim skirting', ax, [[plane, z0], [out, z0], [out, z0 + SKIRT - 1.5], [plane + sign * 3, z0 + SKIRT], [plane, z0 + SKIRT]], ua, ub, MAT.structural));
      if (r.foot && z1 > z0 + BAND_H + CAP) ops.push(bar('trim cap', ax, [[plane, z0 + BAND_H - 0.5], [out, z0 + BAND_H - 0.5], [out, z0 + BAND_H + 0.7], [plane, z0 + BAND_H + CAP + 1]], ua, ub, MAT.structural));
      // Wall bays: a cover strip over the panels every 192 on long walls, on one grid so facing walls line up.
      if (r.panel && ub - ua >= 256 && z1 - z0 >= 96)
        for (let u = Math.ceil((ua + 40) / 192) * 192; u < ub - 40; u += 192)
          ops.push(bar('trim bay strip', 1 - ax, [[u - 4, r.foot ? z0 + BAND_H + CAP : z0], [u + 4, r.foot ? z0 + BAND_H + CAP : z0], [u + 4, z1], [u - 4, z1]], Math.min(plane, plane + sign * 3.5), Math.max(plane, plane + sign * 3.5), MAT.structural));
      if (r.panel && solid(ax, plane + sign * 8, um, z1 + 6)) box('trim ceiling joint', ax, plane, out, ua, ub, z1 - JOINT, z1, MAT.structural);
      // Over an opening, or where the panels stop above a step: a header along the bottom edge.
      if (!r.foot && !solid(ax, plane + sign * 8, um, z0 - 6)) box('trim header', ax, plane, out, ua, ub, z0 - 0.5, z0 + SKIRT, MAT.structural);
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
  // Slits between two linings on one wall, too narrow for a panel (floor slabs end there): a pilaster closes them.
  const walls = new Map(), whole = columns(cells);
  for (const f of [...stacks.values()].flat()) { const k = [f.ax, f.sign, f.plane].join(); (walls.get(k) ?? walls.set(k, []).get(k)).push(f); }
  for (const list of walls.values()) {
    const { ax, sign, plane } = list[0], slits = new Map();
    for (const a of list) for (const b of list) {
      const gap = b.ua - a.ub, z0 = Math.max(a.z0, b.z0), z1 = Math.min(a.z1, b.z1), um = (a.ub + b.ua) / 2;
      if (gap < 1 || gap > 32 || z1 <= z0) continue;
      if (list.some((f) => f.ua < b.ua - 0.5 && f.ub > a.ub + 0.5 && f.z0 < z1 - 0.5 && f.z1 > z0 + 0.5)) continue;   // a panel is there
      const zs = [0.2, 0.5, 0.8].map((t) => z0 + (z1 - z0) * t);
      if (!zs.every((z) => solid(ax, plane - sign * 4, um, z) && !solid(ax, plane + sign * 6, um, z))) continue;
      const back = [0, 0, zs[1]]; back[ax] = plane - sign * 4; back[1 - ax] = um;
      if (whole.some((c) => back.every((v, k) => v > c.lo[k] && v < c.hi[k]))) continue;      // a column, cased by the kit
      const k = [a.ub, b.ua].join();
      (slits.get(k) ?? slits.set(k, []).get(k)).push([z0, z1]);
    }
    for (const [k, spans] of slits) {
      const [u0, u1] = k.split(',').map(Number), merged = [];
      for (const s of spans.sort((x, y) => x[0] - y[0])) { const l = merged[merged.length - 1]; if (l && s[0] <= l[1] + 0.6) l[1] = Math.max(l[1], s[1]); else merged.push([...s]); }
      for (const [z0, z1] of merged) if (z1 - z0 >= 32) box('trim pilaster', ax, plane, plane + sign * (DEPTH + 0.5), u0 - 1, u1 + 1, z0, z1, MAT.structural);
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
      // The sides of a doorway (door high, standing on a floor) are its frame, in the room's colour.
      const door = !inner && z1 - z0 >= 112 && z1 - z0 <= 136 && [-1, 1].some((k) => solidAt(cells, [c[0] - k * 3 * legs[0], c[1] - k * 3 * legs[1], z0 - 4]));
      ops.push({ op: 'add_mesh', name: inner ? 'trim corner' : door ? 'trim door frame' : 'trim jamb', shape: { shape: 'box', mins: lo, maxs: hi }, material: door ? (areaAt([c[0] + legs[0] * 24, c[1] + legs[1] * 24, z0 + 60]) ?? zone(areas[0])).accent : MAT.structural, options: VISUAL });
    }
  }
  fs.writeFileSync(path.join(outDir, 'args_trim.json'), JSON.stringify({ package: 'trim', needs: [], operations: ops }));
  return ops.length;
}
