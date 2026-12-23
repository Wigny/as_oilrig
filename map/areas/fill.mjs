// Fill lamps (docs/design.md §3: no light or dark traps). The lamps placed by the area files hang on grids that miss
// narrow halls, landings and corners. This pass estimates the direct light on every indoor walkable spot (lumens over
// distance squared, only from lamps it can see) and adds stock ceiling fittings, the one that helps the most dark
// spots first, until no spot is under MIN. Spots open to the sky are the sun's. Fittings are visual only.
// Usage: imported by map/build.mjs after every package that places lamps, props or ceilings → args_fill.json.
import fs from 'node:fs';
import path from 'node:path';
import { loadCells } from './lining.mjs';

const MIN = 0.035;                    // lumens / unit²: a 1600 lm lamp about 210 away
const LUMENS = 1600, KELVIN = 4300, REACH = 420, V = 8, GRID = 64;
// The topside places count too, where they are covered (the process shed, the Tower's cabin): spots open to the sky are skipped below.
const INDOOR = new Set(['Outside', 'Tower', 'Roof', 'CTSpawn', 'Middle', 'Basement', 'Side', 'SideHall', 'Stairwell', 'BackHall', 'LongHall', 'Ramp']);
const LO = [-900, -2000, -900], HI = [1700, 700, 400];
const L = 'models/props/de_nuke/hr_nuke/nuke_light_fixture/';
const WORDS = { dim: 300, normal: 1000, bright: 2400 };

function voxels(cells, boxes) {
  const n = LO.map((v, k) => Math.ceil((HI[k] - v) / V));
  const g = new Uint8Array(n[0] * n[1] * n[2]);
  const idx = (i, j, k) => (k * n[1] + j) * n[0] + i;
  const each = (lo, hi, test) => {
    const a = lo.map((v, k) => Math.max(0, Math.floor((v - LO[k]) / V) - 1)), b = hi.map((v, k) => Math.min(n[k] - 1, Math.ceil((v - LO[k]) / V) + 1));
    for (let k = a[2]; k <= b[2]; k++) for (let j = a[1]; j <= b[1]; j++) for (let i = a[0]; i <= b[0]; i++)
      if (test([LO[0] + (i + .5) * V, LO[1] + (j + .5) * V, LO[2] + (k + .5) * V])) g[idx(i, j, k)] = 1;
  };
  // A cell or box marks every voxel whose centre is in it or just off it, so a thin wall is never lost.
  for (const c of cells) each(c.lo, c.hi, (p) => c.planes.every(({ n: m, d }) => m[0] * p[0] + m[1] * p[1] + m[2] * p[2] - d < 3.9));
  for (const b of boxes) each(b.mins, b.maxs, (p) => p.every((v, k) => v > b.mins[k] - 3.9 && v < b.maxs[k] + 3.9));
  return (p) => { const q = p.map((v, k) => Math.floor((v - LO[k]) / V)); return q.every((v, k) => v >= 0 && v < n[k]) && g[idx(...q)] === 1; };
}

export function fill(pkgDir, { cellsPath, carved, navPath }) {
  const lamps = [], boxes = [], models = [], beams = [];
  for (const f of fs.readdirSync(pkgDir).filter((n) => /^args_.*\.json$/.test(n) && !/^args_(fill|original0|probes|lighting)\.json$/.test(n)))
    for (const o of JSON.parse(fs.readFileSync(path.join(pkgDir, f), 'utf8')).operations || []) {
      if (o.op === 'add_light' && !o.style && o.kind !== 'neon') lamps.push({ p: o.origin, lm: WORDS[o.brightness ?? 'normal'] ?? o.brightness });
      else if (o.op === 'add_model' && o.origin) models.push(o.origin);
      else if (o.name === 'kit purlin') beams.push([0, 1, 2].map((k) => o.shape.vertices.map((v) => v[k])).map((v) => [Math.min(...v), Math.max(...v)]));
      else if (o.op === 'add_mesh' && o.shape?.shape === 'box' && !/tools/.test(o.material || '')) boxes.push(o.shape);
    }
  const solid = voxels(loadCells(cellsPath, carved), boxes);
  const sees = (a, b) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.ceil(d / 6);
    for (let i = 2; i < n - 2; i++) if (solid(a.map((v, k) => v + (b[k] - v) * i / n))) return false;
    return true;
  };
  const light = (lamp, p) => { const d2 = lamp.p.reduce((s, v, k) => s + (v - p[k]) ** 2, 0); return d2 > REACH * REACH || !sees(lamp.p, p) ? 0 : lamp.lm / Math.max(d2, 1600); };
  const up = (p, limit) => { for (let z = p[2]; z < p[2] + limit; z += 4) if (solid([p[0], p[1], z])) return z; return null; };

  const nav = JSON.parse(fs.readFileSync(navPath, 'utf8')), spots = [], seen = new Set();
  for (const a of nav.areas) {
    if (!INDOOR.has(nav.places[a.place - 1])) continue;
    const steps = [0, 1].map((k) => Math.max(1, Math.round((a.hi[k] - a.lo[k]) / GRID)));
    for (let i = 0; i < steps[0]; i++) for (let j = 0; j < steps[1]; j++) {
      const x = a.lo[0] + (i + .5) * (a.hi[0] - a.lo[0]) / steps[0], y = a.lo[1] + (j + .5) * (a.hi[1] - a.lo[1]) / steps[1];
      const z = (Math.max(a.lo[2], a.hi[2]) + Math.min(a.lo[2], a.hi[2])) / 2, key = [x, y, z].map((v) => Math.round(v / 32)).join();
      if (seen.has(key)) continue;
      seen.add(key);
      const p = [x, y, z + 44], ceil = up(p, 900);
      if (solid(p) || ceil === null) continue;         // a crack, or open to the sky
      spots.push({ p, floor: z, ceil, e: lamps.reduce((s, l) => s + light(l, p), 0) });
    }
  }
  const before = spots.filter((s) => s.e < MIN).length, ops = [], added = [];
  // A fitting over a spot: under a low ceiling a fluorescent tube, under a high one a bell lamp on a cable.
  const candidates = spots.filter((s) => s.ceil - s.floor >= 84).map((s) => {
    const x = Math.round(s.p[0]), y = Math.round(s.p[1]), top = Math.floor(s.ceil / 4) * 4, low = top - s.floor < 230;
    const lampZ = low ? top - 18 : Math.max(Math.round(s.floor) + 180, top - 256);
    return { x, y, top, low, lamp: { p: [x, y, lampZ], lm: LUMENS } };
  }).filter((c) => !solid(c.lamp.p) && [[36, 0], [-36, 0], [0, 36], [0, -36]].every(([dx, dy]) => !solid([c.x + dx, c.y + dy, c.lamp.p[2]]))
    && models.every((m) => Math.hypot(m[0] - c.x, m[1] - c.y) > 44 || Math.abs(m[2] - c.lamp.p[2]) > 60)
    && !beams.some(([x, y, z]) => c.x > x[0] - 8 && c.x < x[1] + 8 && c.y > y[0] - 34 && c.y < y[1] + 34 && Math.abs(z[1] - c.top) < 12));
  const reach = candidates.map((c) => { const r = []; spots.forEach((s, i) => { if (s.e < MIN * 2) { const e = light(c.lamp, s.p); if (e > 0) r.push([i, e]); } }); return r; });
  for (;;) {
    let best = -1, gain = 0;
    candidates.forEach((c, i) => {
      if (added.some((q) => Math.hypot(q.x - c.x, q.y - c.y, q.lamp.p[2] - c.lamp.p[2]) < 150)) return;
      const g = reach[i].reduce((s, [k, e]) => s + Math.max(0, Math.min(MIN, spots[k].e + e) - spots[k].e), 0);
      if (g > gain) { gain = g; best = i; }
    });
    if (best < 0 || gain < MIN * 0.8) break;
    const c = candidates[best];
    added.push(c);
    for (const [k, e] of reach[best]) spots[k].e += e;
    if (c.low) ops.push({ op: 'add_model', model: L + 'nuke_fluorescent_light_64.vmdl', origin: [c.x, c.y, c.top - 8], angles: [0, 0, 0], keyvalues: { solid: 0 } });
    else {
      const lamp = c.lamp.p[2] + 34; let z = lamp;
      for (const len of [64, 32, 16, 8]) while (c.top - z >= len) { ops.push({ op: 'add_model', model: `${L}nuke_bell_light_cable${len}.vmdl`, origin: [c.x, c.y, z], angles: [0, 0, 0], keyvalues: { solid: 0 } }); z += len; }
      ops.push({ op: 'add_model', model: L + 'nuke_bell_light.vmdl', origin: [c.x, c.y, lamp], angles: [0, 0, 0], keyvalues: { solid: 0 } });
    }
    ops.push({ op: 'add_light', kind: 'ceiling', origin: c.lamp.p, temperature: KELVIN, brightness: LUMENS, range: REACH, model: false });
  }
  const left = spots.filter((s) => s.e < MIN / 2);
  console.log(`fill: ${spots.length} indoor spots, dim ${before} -> ${spots.filter((s) => s.e < MIN).length} (${left.length} under half) with ${added.length} fittings`);
  if (left.length) console.log('  darkest:', left.sort((a, b) => a.e - b.e).slice(0, 12).map((s) => s.p.map(Math.round).join(' ')).join(' | '));
  return ops;
}

export function write(outDir, opts) {
  fs.writeFileSync(path.join(outDir, 'args_fill.json'), JSON.stringify({ package: 'fill', needs: [], operations: fill(outDir, opts) }));
}