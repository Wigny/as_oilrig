// Wall linings for the original's interiors (docs/decisions.md: not tile-ish). Each vertical, axis-aligned wall face of
// the original that faces open space inside an area's box gets the CS2 lining the rebuilt rooms use: a dark lower band
// (3 thick, 48 high) where the wall stands on a floor, painted panels (2 thick) above. Doors, windows, vents and other
// openings stay as they are: the face is sampled every 8 units just outside it, and only the open parts are lined.
// Faces of glass, grates, vents, ducts, crates, ladders, lights, caution trims and doors are left alone.
// Usage: lineInteriors({ cellsPath, boxes, skip, carved }) → map_edit operations.
//   boxes: [{mins, maxs}] the interior volumes to line (a face is lined where the space in front of it is in one);
//   skip: boxes never lined (rooms rebuilt by hand); carved: the regions whose cells the remake leaves out.
import fs from 'node:fs';
import { MAT, uvOf } from './materials.mjs';

// Default look; an area box may carry its own `palette` so no two areas read the same (docs/decisions.md 2026-12-19:
// every place distinguishable, Vertigo-like). A palette: { panel, band, panelTint?, bandTint?, blend? }. Tints are mesh
// tints (they show on the Nuke hr_metal walls, not on the train panels); blend=true paints worn patches (the second
// layer of a blend material) by vertex paint: along the floor, at the corners and in seeded noise.
export const DEFAULT_PALETTE = {
  panel: MAT.wallPanel,
  band: MAT.wallBand,
};
let refN = 0;
const LINE = 2, BAND = 3, BAND_H = 48, STRIPE = 6, STEP = 8;
// Wear: stock decals, placed by a hash of the position so a rebuild puts them in the same places.
const WEAR = {
  leak: MAT.decalLeak,
  stain: MAT.decalWallStain,
  floor: MAT.decalFloorDirt,
};
const hash = (...v) => { let h = 2166136261; for (const c of v.join()) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
const SKIP_TEX = /caution|glass|vent|grate|flrgrt|ladder|crte|light|sky|nodraw|clip|trigger|duct|shutter|^!|dr4c|bord|ibeam|cable|emerg|scaffold/i;
const NONSOLID = /^(sky|nodraw|clip|aaatrigger|origin)$|^!/i;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const inBox = (p, b) => p[0] > b.mins[0] && p[0] < b.maxs[0] && p[1] > b.mins[1] && p[1] < b.maxs[1] && p[2] > b.mins[2] && p[2] < b.maxs[2];

export function loadCells(cellsPath, carved) {
  const out = [];
  for (const e of JSON.parse(fs.readFileSync(cellsPath, 'utf8'))) {
    for (const faces of e.cells) {
      const vs = faces.flatMap((f) => f.v);
      const lo = [0, 1, 2].map((k) => Math.min(...vs.map((v) => v[k])));
      const hi = [0, 1, 2].map((k) => Math.max(...vs.map((v) => v[k])));
      const c = lo.map((x, k) => (x + hi[k]) / 2);
      if (carved.some((r) => inBox(c, r))) continue;
      if (faces.every((f) => NONSOLID.test(f.tex))) continue;   // clips, triggers, water: open space
      const planes = faces.map((f) => {
        let n = cross(sub(f.v[1], f.v[0]), sub(f.v[2], f.v[0]));
        const l = Math.hypot(...n); n = n.map((x) => x / l);
        if (dot(n, sub(f.v[0], c)) < 0) n = n.map((x) => -x);   // outward
        return { n, d: dot(n, f.v[0]), f };
      });
      out.push({ lo, hi, planes, world: e.classname === 'worldspawn' });
    }
  }
  return out;
}

export const solidAt = (cells, p) => cells.some((c) => p[0] > c.lo[0] && p[0] < c.hi[0] && p[1] > c.lo[1] && p[1] < c.hi[1] && p[2] > c.lo[2] && p[2] < c.hi[2]
  && c.planes.every(({ n, d }) => dot(n, p) - d < -0.5));

// paletteAt(front, back): optional; picks the palette from the points in front of and behind a face (null: not lined).
// leaveOpen(area): there, a face that fills little of its rectangle (the side of a sloped slab) is not lined: the rectangle would
// wall up the open air above and below a stair.
// owner + only: the area each flat wall belongs to (ownership.mjs), and which of them this call lines.
export function lineInteriors({ cellsPath, boxes, skip = [], carved = [], paletteAt = null, owner = null, only = () => true, decals = true, bare = [], leaveOpen = () => false }) {
  const cells = loadCells(cellsPath, carved);
  const inside = (p) => boxes.some((b) => inBox(p, b)) && !skip.some((b) => inBox(p, b));
  const ops = [];
  const seen = new Set();
  for (const cell of cells) {
    if (!cell.world || bare.some((c) => c.lo.every((v, k) => v === cell.lo[k] && c.hi[k] === cell.hi[k]))) continue;
    for (const { n, f } of cell.planes) {
      if (Math.abs(n[2]) > 0.01 || SKIP_TEX.test(f.tex)) continue;
      const ax = Math.abs(n[0]) > 0.999 ? 0 : Math.abs(n[1]) > 0.999 ? 1 : -1;
      if (ax < 0) continue;
      const ux = 1 - ax, sign = Math.sign(n[ax]), plane = f.v[0][ax];
      const u0 = Math.min(...f.v.map((v) => v[ux])), u1 = Math.max(...f.v.map((v) => v[ux]));
      const z0 = Math.min(...f.v.map((v) => v[2])), z1 = Math.max(...f.v.map((v) => v[2]));
      if (u1 - u0 < 16 || z1 - z0 < 32) continue;
      const area = Math.abs(f.v.reduce((s, v, i) => { const w = f.v[(i + 1) % f.v.length]; return s + v[ux] * w[2] - w[ux] * v[2]; }, 0)) / 2;
      const sliver = area < 0.5 * (u1 - u0) * (z1 - z0);
      const key = [ax, sign, plane, u0, u1, z0, z1].join();
      if (seen.has(key)) continue;
      seen.add(key);
      const at = (u, z, off = 4) => { const p = [0, 0, z]; p[ax] = plane + sign * off; p[ux] = u; return p; };
      // Open samples in front of the face: inside an interior box and not inside any solid cell.
      const nu = Math.floor((u1 - u0) / STEP), nz = Math.floor((z1 - z0) / STEP);
      if (!nu || !nz) continue;
      const cols = [];
      for (let i = 0; i < nu; i++) {
        const u = u0 + (i + 0.5) * STEP, runs = [];
        let start = -1;
        for (let j = 0; j <= nz; j++) {
          const open = j < nz && (() => { const p = at(u, z0 + (j + 0.5) * STEP); return inside(p) && !solidAt(cells, p); })();
          if (open && start < 0) start = j;
          if (!open && start >= 0) { runs.push([start, j]); start = -1; }
        }
        cols.push(runs.map(([a, b]) => `${a}-${b}`).join(','));
      }
      // Merge neighbouring columns with the same runs into rectangles, then line each.
      for (let i = 0; i < nu;) {
        let k = i;
        while (k + 1 < nu && cols[k + 1] === cols[i]) k++;
        const ua = i === 0 ? u0 : u0 + i * STEP, ub = k === nu - 1 ? u1 : u0 + (k + 1) * STEP;
        if (cols[i] && ub - ua >= 16) {
          for (const run of cols[i].split(',')) {
            const [a, b] = run.split('-').map(Number);
            const za = a === 0 ? z0 : z0 + a * STEP, zb = b === nz ? z1 : z0 + b * STEP;
            if (zb - za < 16) continue;
            // Cracks between cells (less than a player's width open in front) are left bare.
            if (solidAt(cells, at((ua + ub) / 2, (za + Math.min(zb, za + 64)) / 2, 32))) continue;
            const floor = solidAt(cells, at((ua + ub) / 2, za - 4));
            const mid = at((ua + ub) / 2, (za + Math.min(zb, za + 64)) / 2);
            const mine = owner && owner(ax, sign, plane, (ua + ub) / 2, mid[2]);
            if (owner && (!mine || !only(mine))) continue;
            if (sliver) continue;   // the side of a sloped slab: a box over it would stand in the open beside the flight
            const P = mine ? mine.palette : paletteAt ? paletteAt(mid, at((ua + ub) / 2, (za + Math.min(zb, za + 64)) / 2, -4)) : boxes.find((b) => inBox(mid, b))?.palette || DEFAULT_PALETTE;
            if (!P) continue;
            // Panels start on the band of the floor under them, the bands on the floor: seams line up all round a room.
            let base = za;
            if (!floor) for (let z = za - 4; z > za - 320; z -= 4) if (solidAt(cells, at((ua + ub) / 2, z))) { base = z + 2; break; }
            const face = (sign > 0 ? '+' : '-') + 'xy'[ax];
            const piece = (depth, zz0, zz1, mat, tint, blend) => {
              if (zz1 - zz0 < 1) return;
              const lo = [0, 0, zz0], hi = [0, 0, zz1];
              lo[ax] = sign > 0 ? plane : plane - depth; hi[ax] = sign > 0 ? plane + depth : plane;
              lo[ux] = ua; hi[ux] = ub;
              const ref = `lining${refN++}`;
              ops.push({ op: 'add_mesh', name: mine ? `lining ${mine.name}` : 'interior lining', ref, shape: { shape: 'box', mins: lo, maxs: hi }, material: mat, ...(mat === P.stripe ? { stripe: { ax, sign, plane } } : {}) });
              const uv = uvOf(mat, mat === P.band || mat === P.stripe ? base : base + BAND_H);
              if (uv) ops.push({ op: 'set_uv', id: '@' + ref, mode: 'world', ...uv });
              if (tint) ops.push({ op: 'texture_faces', id: '@' + ref, faces: 'all', mesh_tint: tint });
              if (blend && /blend/.test(mat) && ub - ua >= 48 && zz1 - zz0 >= 32) ops.push({ op: 'paint_blend', id: '@' + ref, faces: face, cell: 64, rule: ['bottom', 'corners', 'noise'], radius: 80, seed: Math.floor(hash(lo, hi) * 1000) });
            };
            if (floor) {
              const top = Math.min(zb, za + BAND_H), stripe = P.stripe && top === za + BAND_H ? STRIPE : 0;
              piece(BAND, za, top - stripe, P.band, P.bandTint, P.blend); piece(BAND, top - stripe, top, P.stripe);
              piece(LINE, za + BAND_H, zb, P.panel, P.panelTint, P.blend); }
            else piece(LINE, za, zb, P.panel, P.panelTint, P.blend);
            // Wear along walls with a floor: grime above the kick band and dirt where the floor meets the wall, about one
            // mark per 200 units. Rust leaks are not scattered here: wear.mjs runs them down from what leaks.
            if (decals && floor && ub - ua >= 96 && zb - za >= 96) {
              const normal = [0, 0, 0]; normal[ax] = sign;
              for (let u = ua + 48; u < ub - 48; u += 200) {
                const r = hash(ax, sign, plane, Math.round(u));
                const on = (z, off) => at(u + (r - 0.5) * 80, z, off).map(Math.round);
                if (r < 0.45) ops.push({ op: 'add_decal', material: WEAR.stain, origin: on(za + BAND_H + 30 + r * 60, LINE), normal, size: [80, 70] });
                if (r > 0.6 && !(mine && leaveOpen(mine))) ops.push({ op: 'add_decal', material: WEAR.floor, origin: on(za, 28), normal: [0, 0, 1], size: [72, 56] });
              }
            }
          }
        }
        i = k + 1;
      }
    }
  }
  return ops;
}

// A wall beside a stair, lined flush: the steps in front of it are no floors, so its band must not climb with them.
// walls: { ax, sign, plane, u: [u0, u1], z: [z0, z1], palette, bandOnly? }; the lining pieces inside are replaced by one set.
export function flushWalls(ops, walls) {
  for (const { ax, sign, plane, u, z, palette: P, bandOnly } of walls) {
    const near = (o) => { if (!/^lining /.test(o.name || '')) return false; const { mins: a, maxs: b } = o.shape;
      return b[ax] - a[ax] <= BAND && Math.abs((sign > 0 ? a[ax] : b[ax]) - plane) < 0.01 && a[1 - ax] >= u[0] && b[1 - ax] <= u[1] && a[2] >= z[0] && b[2] <= z[1]; };
    const old = ops.filter(near), refs = new Set(old.map((o) => '@' + o.ref));
    if (old.length < 2) throw new Error(`flushWalls: nothing stepped at ${[ax, plane, ...u]}`);
    const rest = ops.filter((o) => !old.includes(o) && !refs.has(o.id));
    ops.length = 0; for (const o of rest) ops.push(o);
    const piece = (depth, z0, z1, material, base) => {
      const lo = [0, 0, z0], hi = [0, 0, z1], ref = `lining${refN++}`;
      lo[ax] = Math.min(plane, plane + sign * depth); hi[ax] = Math.max(plane, plane + sign * depth); [lo[1 - ax], hi[1 - ax]] = u;
      ops.push({ op: 'add_mesh', name: old[0].name, ref, shape: { shape: 'box', mins: lo, maxs: hi }, material, ...(material === P.stripe ? { stripe: { ax, sign, plane } } : {}) });
      const uv = uvOf(material, base); if (uv) ops.push({ op: 'set_uv', id: '@' + ref, mode: 'world', ...uv });
    };
    if (bandOnly) { piece(BAND, z[0], z[1], P.band, z[0]); continue; }
    piece(BAND, z[0], z[0] + BAND_H - STRIPE, P.band, z[0]); piece(BAND, z[0] + BAND_H - STRIPE, z[0] + BAND_H, P.stripe, z[0]);
    piece(LINE, z[0] + BAND_H, z[1], P.panel, z[0] + BAND_H);
  }
}

// Walls whose foot is a separate low cell (a kerb flush with them): the lining starts over it and takes the wall for one without
// a floor, so it gets no band. Those inside box, all starting at from, are lined again from the floor with palette P.
export function footWalls(ops, cells, { mins, maxs, from, floor, name, palette: P }) {
  const old = ops.filter((o) => /^lining /.test(o.name || '') && o.shape.mins[2] === from && o.shape.mins.every((v, k) => v >= mins[k]) && o.shape.maxs.every((v, k) => v <= maxs[k]));
  const refs = new Set(old.map((o) => '@' + o.ref)), rest = ops.filter((o) => !old.includes(o) && !refs.has(o.id));
  if (!old.length) throw new Error('footWalls: nothing to line');
  ops.length = 0; for (const o of rest) ops.push(o);
  for (const { shape: { mins: a, maxs: b } } of old) {
    const ax = b[0] - a[0] <= BAND ? 0 : 1, m = a.map((v, k) => (v + b[k]) / 2), behind = [...m]; behind[ax] = a[ax] - 2;
    const sign = solidAt(cells, behind) ? 1 : -1, plane = sign > 0 ? a[ax] : b[ax];
    for (const [depth, z0, z1, material, base] of [[BAND, floor, floor + BAND_H - STRIPE, P.band, floor], [BAND, floor + BAND_H - STRIPE, floor + BAND_H, P.stripe, floor], [LINE, floor + BAND_H, b[2], P.panel, floor + BAND_H]]) {
      const lo = [...a], hi = [...b], ref = `lining${refN++}`; lo[2] = z0; hi[2] = z1;
      lo[ax] = Math.min(plane, plane + sign * depth); hi[ax] = Math.max(plane, plane + sign * depth);
      ops.push({ op: 'add_mesh', name: `lining ${name}`, ref, shape: { shape: 'box', mins: lo, maxs: hi }, material, ...(material === P.stripe ? { stripe: { ax, sign, plane } } : {}) });
      const uv = uvOf(material, base); if (uv) ops.push({ op: 'set_uv', id: '@' + ref, mode: 'world', ...uv });
    }
  }
}

// Hanging lights on a grid over an area: at each grid point with open floor below (found by scanning down from
// each of fromZ, one height or a list) and a ceiling within reach, a caged bell light on a cable from the ceiling (visual) and its light.
// Returns map_edit operations. grid: {x: [x0, x1, step], y: [y0, y1, step]}.
export function hangLights({ cells, grid, fromZ: fromZs, boxes, skip = [], temperature = 4300, range = 340 }) {
  const L = 'models/props/de_nuke/hr_nuke/nuke_light_fixture/';
  const ops = [];
  const done = [];
  const inside = (p) => boxes.some((b) => inBox(p, b)) && !skip.some((b) => inBox(p, b));
  for (const fromZ of [].concat(fromZs)) for (let x = grid.x[0]; x <= grid.x[1]; x += grid.x[2]) {
    for (let y = grid.y[0]; y <= grid.y[1]; y += grid.y[2]) {
      if (!inside([x, y, fromZ]) || solidAt(cells, [x, y, fromZ])) continue;
      let floor = null, ceil = null;
      for (let z = fromZ; z > fromZ - 400; z -= 4) if (solidAt(cells, [x, y, z])) { floor = z + 4; break; }
      for (let z = fromZ; z < fromZ + 600; z += 4) if (solidAt(cells, [x, y, z])) { ceil = z - 4; break; }
      if (floor === null || ceil === null || ceil - floor < 112) continue;
      // The floor must be this area's (not a lower one seen through a void), and no cable longer than 256
      // (in tall voids the lamp hangs higher and its light reaches further).
      if (!inside([x, y, floor + 8])) continue;
      // Clear of walls: the fitting needs 24 free around it under the ceiling.
      if ([[24, 0], [-24, 0], [0, 24], [0, -24]].some(([dx, dy]) => solidAt(cells, [x + dx, y + dy, ceil - 20]))) continue;
      const top = Math.round(ceil), lamp = Math.max(Math.min(top - 16, Math.round(floor) + 220), top - 256);
      // The scans of two heights land up to a step apart on the same floor: one lamp, not two in each other.
      if (done.some((d) => d[0] === x && d[1] === y && Math.abs(d[2] - floor) < 16)) continue;
      done.push([x, y, floor]);
      // Cable from the lamp up to the ceiling, in the stock lengths (each piece spans its origin up by its length).
      let z = lamp;
      for (const len of [64, 32, 16, 8]) while (top - z >= len) { ops.push({ op: 'add_model', model: L + `nuke_bell_light_cable${len}.vmdl`, origin: [x, y, z], angles: [0, 0, 0], keyvalues: { solid: 0 } }); z += len; }
      ops.push({ op: 'add_model', model: L + 'nuke_bell_light.vmdl', origin: [x, y, lamp], angles: [0, 0, 0], keyvalues: { solid: 0 } });
      ops.push({ op: 'add_light', kind: 'ceiling', origin: [x, y, lamp - 34], temperature, brightness: 1600, range: Math.max(range, lamp - floor + 160), model: false });
    }
  }
  return ops;
}
