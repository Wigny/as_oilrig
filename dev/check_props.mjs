// Checks every model placed by the map packages against the level: does it sink into the original's cells or into our
// meshes (clipping), and does a floor prop actually stand on something (floating)? Uses the measured model bounds of
// the cs2-map MCP (facts.jsonl); rotation is yaw only (others are reported, not checked).
// Usage: node dev/check_props.mjs <cells.json> <packages dir> [facts.jsonl]
import fs from 'node:fs';
import path from 'node:path';
import { loadCells, solidAt } from '../map/areas/lining.mjs';

const [cellsPath, pkgDir, factsPath = 'C:/Users/wigny/Workspace/cs2-map-mcp/src/cs2map/data/props/facts.jsonl'] = process.argv.slice(2);
const facts = new Map();
for (const line of fs.readFileSync(factsPath, 'utf8').split('\n')) if (line.trim()) { const f = JSON.parse(line); facts.set(f.model, f); }
const carved = JSON.parse(fs.readFileSync(path.join(pkgDir, 'replaced.json'), 'utf8')).filter((r) => !r.cell);
const cells = loadCells(cellsPath, carved);

const pkgs = fs.readdirSync(pkgDir).filter((f) => /^args_.*\.json$/.test(f) && f !== 'args_original0.json');
const boxes = [], models = [];
for (const f of pkgs) {
  for (const op of JSON.parse(fs.readFileSync(path.join(pkgDir, f), 'utf8')).operations) {
    if (op.op === 'add_mesh' && op.shape?.shape === 'box' && op.options?.physicsType !== 'none' && !/clip|lightmapres|trigger/.test(op.material)) boxes.push(op.shape);
    if (op.op === 'add_model' && !/metal_ladder_001/.test(op.model)) models.push({ ...op, pkg: f });   // ladders hang in the plates they replace, now invisible
  }
}
const inBox = (p) => boxes.some((b) => p.every((v, k) => v > b.mins[k] + 0.5 && v < b.maxs[k] - 0.5));
// Other models' collision boxes (axis-aligned hull of the turned box) count as support, e.g. stacked crates.
const hulls = models.map((m) => {
  const f = facts.get(m.model); if (!f || f.empty) return null;
  const lo = f.phys?.lo || f.lo, hi = f.phys?.hi || f.hi, t = ((m.angles?.[1] || 0) * Math.PI) / 180;
  const xs = [], ys = [];
  for (const x of [lo[0], hi[0]]) for (const y of [lo[1], hi[1]]) { xs.push(m.origin[0] + x * Math.cos(t) - y * Math.sin(t)); ys.push(m.origin[1] + x * Math.sin(t) + y * Math.cos(t)); }
  return { m, mins: [Math.min(...xs), Math.min(...ys), m.origin[2] + lo[2]], maxs: [Math.max(...xs), Math.max(...ys), m.origin[2] + hi[2]] };
}).filter(Boolean);
const onModel = (p, self) => hulls.some((h) => h.m !== self && p.every((v, k) => v >= h.mins[k] && v <= h.maxs[k]));
const solid = (p) => solidAt(cells, p) || inBox(p);

// Hanging, wall-mounted or moored things are meant to touch what holds them, and have no floor under them.
const ATTACHED = /control_room_(buttons|display)|office_exit|cable|bell_light|light|lamp|sign|corkboard|extinguisher|gauge|railing|wire|hook|crane|pipe|vent|net|davit|electrical_?box|antennakit|fuse_box|emkit|clipboard_holder|transformer_|powerbox|electric_panel|gas_meter|clock|ac_street|lifering|blue_prints|buttons_1x1|hose|inflatable_boat|tank_top/i;
let problems = 0;
for (const m of models) {
  const f = facts.get(m.model);
  if (!f || f.empty) { console.log('no bounds   ', m.pkg, m.model); continue; }
  const [pitch = 0, yaw = 0, roll = 0] = m.angles || [];
  if (pitch || roll) continue;
  const t = (yaw * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
  const world = (x, y, z) => [m.origin[0] + x * c - y * s, m.origin[1] + x * s + y * c, m.origin[2] + z];
  const lo = f.phys?.lo || f.lo, hi = f.phys?.hi || f.hi;
  // Clipping: interior samples, 3 units in from the collision bounds (the floor contact layer excluded).
  let inside = 0, total = 0;
  const N = 5;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) {
    const x = lo[0] + 3 + ((hi[0] - lo[0] - 6) * (i + 0.5)) / N, y = lo[1] + 3 + ((hi[1] - lo[1] - 6) * (j + 0.5)) / N, z = lo[2] + 3 + ((hi[2] - lo[2] - 6) * (k + 0.5)) / N;
    total++; if (solid(world(x, y, z))) inside++;
  }
  // Support: something solid within 3 units under at least 3 of the 5 foot points.
  const feet = [[0.5, 0.5], [0.15, 0.15], [0.85, 0.15], [0.15, 0.85], [0.85, 0.85]].map(([a, b]) => [lo[0] + (hi[0] - lo[0]) * a, lo[1] + (hi[1] - lo[1]) * b]);
  const held = feet.filter(([x, y]) => [1, 3].some((d) => { const q = world(x, y, f.lo[2] - d); return solid(q) || onModel(q, m); })).length;
  const attached = ATTACHED.test(m.model);
  const clip = inside / total > 0.04, floating = !attached && held < 3;
  if ((clip && !attached) || floating) {
    problems++;
    console.log(`${clip ? 'CLIPS ' + Math.round((100 * inside) / total) + '%' : '         '} ${floating ? 'FLOATS ' + held + '/5' : '       '}  ${m.pkg.padEnd(20)} ${m.origin.map(Math.round).join(',').padEnd(18)} yaw ${yaw}  ${m.model}`);
  }
}
console.log(`${models.length} models checked, ${problems} to look at`);
