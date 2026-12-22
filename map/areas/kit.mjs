// The modular kit players see over the original's plain cells, in the finished rooms (palettes.mjs FINISHED): gangways
// (cleats and stringers on the sloped stairs), deck edges (channels round every slab), ceiling bays (purlins under the
// decking) and column casings (corner angles, batten and base plates). trim.mjs adds the wall bays and door frames.
// Everything is worked out from the cells and drawn only: the cells keep the collision, so routes and cover are unchanged.
// Usage: write(outDir, { cellsPath, carved }) before scenes, dressing and fill.
import fs from 'node:fs';
import path from 'node:path';
import { loadCells, solidAt } from './lining.mjs';
import { MAT } from './materials.mjs';
import { columns } from './ownership.mjs';
import { AREAS, areaAt, FINISHED } from './palettes.mjs';

export const VISUAL = { physicsType: 'none' };

// A straight bar with any convex profile: ax = the axis the profile's first value runs along (the other horizontal axis
// is its length), profile = [[n, z], ...].
export function bar(name, ax, profile, u0, u1, material) {
  const at = (n, u, z) => { const p = [0, 0, z]; p[ax] = n; p[1 - ax] = u; return p; };
  const k = profile.length, vertices = [...profile.map(([n, z]) => at(n, u0, z)), ...profile.map(([n, z]) => at(n, u1, z))];
  const faces = [profile.map((_, i) => i), profile.map((_, i) => k + i), ...profile.map((_, i) => [i, (i + 1) % k, k + (i + 1) % k, k + i])];
  const c = [0, 1, 2].map((d) => vertices.reduce((s, v) => s + v[d], 0) / vertices.length);
  for (const f of faces) {          // wound outwards
    const [a, b, d] = f.map((i) => vertices[i]), x = b.map((v, i) => v - a[i]), y = d.map((v, i) => v - a[i]);
    const n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
    if (n.reduce((s, v, i) => s + v * (a[i] - c[i]), 0) < 0) f.reverse();
  }
  return { op: 'add_mesh', name, shape: { shape: 'mesh', vertices, faces }, material, options: VISUAL };
}

export function write(outDir, { cellsPath, carved }) {
  const cells = loadCells(cellsPath, carved), ops = [];
  const solid = (p) => solidAt(cells, p);
  const here = (p) => FINISHED.includes(areaAt(p)?.name);
  const box = (name, lo, hi, material) => ops.push({ op: 'add_mesh', name, shape: { shape: 'box', mins: lo, maxs: hi }, material, options: VISUAL });
  // Runs of positions along [a, b] where test holds, 8 at a time.
  const runs = (a, b, test) => {
    const out = [], n = Math.max(1, Math.round((b - a) / 8)), step = (b - a) / n;
    let s = null;
    for (let i = 0; i <= n; i++) {
      const ok = i < n && test(a + (i + 0.5) * step);
      if (ok && s === null) s = a + i * step;
      if (!ok && s !== null) { out.push([s, a + i * step]); s = null; }
    }
    return out.filter(([x, y]) => y - x >= 16);
  };
  // Nothing may stand out into a moving platform's shaft.
  const shafts = JSON.parse(fs.readFileSync(path.join(outDir, 'args_entities.json'), 'utf8')).operations.filter((o) => o.op === 'add_mover');
  const inShaft = (p) => shafts.some((s) => [0, 1].every((k) => p[k] > s.mins[k] - 1 && p[k] < s.maxs[k] + 1));
  const rooms = AREAS.filter((a) => FINISHED.includes(a.name));
  const near = cells.filter((c) => c.world && rooms.some((r) => [0, 1, 2].every((k) => c.hi[k] > r.mins[k] - 8 && c.lo[k] < r.maxs[k] + 8)));

  // Gangways: the original's stairs are grated slopes. A cleat every 16 along the slope, a stringer down each open side.
  for (const c of near) for (const { n, f } of c.planes) {
    if (n[2] < 0.75 || n[2] > 0.97 || !/flrgrt/i.test(f.tex)) continue;
    const run = Math.abs(n[0]) > Math.abs(n[1]) ? 0 : 1, side = 1 - run;
    const lo = [0, 1].map((k) => Math.min(...f.v.map((v) => v[k]))), hi = [0, 1].map((k) => Math.max(...f.v.map((v) => v[k])));
    const d = n[0] * f.v[0][0] + n[1] * f.v[0][1] + n[2] * f.v[0][2];
    const zAt = (r) => (d - n[run] * r) / n[2];                 // the slope's height (it is level across)
    if (!here([(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, zAt((lo[run] + hi[run]) / 2) + 24]) || hi[run] - lo[run] < 24) continue;
    for (let r = lo[run] + 8; r < hi[run] - 4; r += 16)
      ops.push(bar('kit cleat', run, [[r - 1.5, zAt(r - 1.5) - 0.5], [r + 1.5, zAt(r + 1.5) - 0.5], [r + 1, zAt(r + 1) + 1], [r - 1, zAt(r - 1) + 1]], lo[side] + 2, hi[side] - 2, MAT.galvanised));
    for (const [edge, out] of [[lo[side], -1], [hi[side], 1]]) {
      const open = runs(lo[run], hi[run], (r) => { const p = [0, 0, zAt(r) - 6]; p[run] = r; p[side] = edge + out * 6; return !solid(p); });
      for (const [a, b] of open) {
        const m = bar('kit stringer', run, [[a, zAt(a) - 13], [b, zAt(b) - 13], [b, zAt(b) + 2], [a, zAt(a) + 2]], Math.min(edge, edge + out * 2.5), Math.max(edge, edge + out * 2.5), MAT.structural);
        ops.push(m);
      }
    }
  }

  // Deck edges: a channel round every open side of a slab.
  for (const c of near) {
    const size = c.hi.map((v, k) => v - c.lo[k]);
    if (size[2] > 24 || size[2] < 10 || size[0] < 40 || size[1] < 40) continue;
    const zm = (c.lo[2] + c.hi[2]) / 2;
    for (const ax of [0, 1]) for (const [plane, out] of [[c.lo[ax], -1], [c.hi[ax], 1]]) {
      const at = (u, off, z) => { const p = [0, 0, z]; p[ax] = plane + out * off; p[1 - ax] = u; return p; };
      for (const [a, b] of runs(c.lo[1 - ax], c.hi[1 - ax], (u) => here(at(u, 6, zm)) && [c.lo[2] + 1, zm, c.hi[2] - 1].every((z) => !solid(at(u, 5, z))))) {
        const n0 = plane, n1 = plane + out * 0.6, n2 = plane + out * (inShaft(at((a + b) / 2, 2, zm)) ? 0.6 : 3.5), z0 = c.lo[2], z1 = c.hi[2];
        ops.push(bar('kit deck edge web', ax, [[n0, z0], [n1, z0], [n1, z1], [n0, z1]], a, b, MAT.structural));
        ops.push(bar('kit deck edge flange', ax, [[n0, z1 - 2.5], [n2, z1 - 1.8], [n2, z1 - 0.4], [n0, z1 - 0.4]], a, b, MAT.structural));
        ops.push(bar('kit deck edge flange', ax, [[n0, z0 - 0.5], [n2, z0 - 0.5], [n2, z0 + 0.9], [n0, z0 + 1.6]], a, b, MAT.structural));
      }
    }
  }

  // Ceiling bays: purlins under the decking, across its short way, 96 apart on one grid so neighbouring slabs line up.
  for (const c of near) for (const { n, f } of c.planes) {
    if (n[2] > -0.99 || /sky|nodraw|light/i.test(f.tex)) continue;
    const lo = [0, 1].map((k) => Math.min(...f.v.map((v) => v[k]))), hi = [0, 1].map((k) => Math.max(...f.v.map((v) => v[k]))), z = f.v[0][2];
    const along = hi[0] - lo[0] > hi[1] - lo[1] ? 0 : 1, across = 1 - along;     // purlins step along, run across
    if (hi[along] - lo[along] < 64 || hi[across] - lo[across] < 64) continue;
    for (let s = Math.ceil((lo[along] + 6) / 96) * 96; s < hi[along] - 6; s += 96)
      for (const [a, b] of runs(lo[across], hi[across], (u) => { const p = (dz) => { const q = [0, 0, z - dz]; q[along] = s; q[across] = u; return q; }; return here(p(12)) && !inShaft(p(12)) && [4, 12, 60, 120, 136].every((dz) => !solid(p(dz))); })) {
        for (const [w, z0, z1] of [[3, z - 1.2, z], [0.7, z - 7, z - 1.2], [3, z - 8.2, z - 7]])
          ops.push(bar('kit purlin', along, [[s - w, z0], [s + w, z0], [s + w, z1], [s - w, z1]], a, b, MAT.structural));
      }
  }

  // Column casings: an angle on each corner, batten plates between them, a base plate on the floor.
  for (const c of columns(cells)) {
    const { lo, hi } = c;
    if (Math.min(hi[0] - lo[0], hi[1] - lo[1]) < 16) continue;
    for (const x of [0, 1]) for (const y of [0, 1]) {
      const cx = x ? hi[0] : lo[0], cy = y ? hi[1] : lo[1], sx = x ? 1 : -1, sy = y ? 1 : -1;
      box('kit column angle', [Math.min(cx + sx * 1.5, cx - sx * 7), Math.min(cy, cy + sy * 1.5), lo[2]], [Math.max(cx + sx * 1.5, cx - sx * 7), Math.max(cy, cy + sy * 1.5), hi[2]], MAT.darkSteel);
      box('kit column angle', [Math.min(cx, cx + sx * 1.5), Math.min(cy, cy - sy * 7), lo[2]], [Math.max(cx, cx + sx * 1.5), Math.max(cy, cy - sy * 7), hi[2]], MAT.darkSteel);
    }
    for (let z = lo[2] + 72; z < hi[2] - 24; z += 72) box('kit column batten', [lo[0] - 1, lo[1] - 1, z], [hi[0] + 1, hi[1] + 1, z + 10], MAT.darkSteel);
    // On the floor, which may start a few units above the column; none where the floor differs from side to side.
    const mx = (lo[0] + hi[0]) / 2, my = (lo[1] + hi[1]) / 2;
    const floors = [[lo[0] - 6, my], [hi[0] + 6, my], [mx, lo[1] - 6], [mx, hi[1] + 6]].filter(([x, y]) => !solid([x, y, lo[2] + 24])).map(([x, y]) => {
      let z = lo[2] + 24;
      while (z > lo[2] - 12 && !solid([x, y, z - 0.6])) z -= 0.5;
      return z;
    });
    if (floors.length && floors[0] > lo[2] - 12 && floors.every((z) => z === floors[0])) box('kit column base', [lo[0] - 4, lo[1] - 4, floors[0]], [hi[0] + 4, hi[1] + 4, floors[0] + 1.8], MAT.darkSteel);
  }
  fs.writeFileSync(path.join(outDir, 'args_kit.json'), JSON.stringify({ package: 'kit', needs: [], operations: ops }));
  return ops.length;
}
