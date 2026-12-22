// The fixed cameras for before and after pictures: for each callout the two spots of its floor that see furthest, looking
// along their longest open line. Depends only on the original's cells and nav, so every build gets the same cameras.
// Usage: node dev/camera_views.mjs <cells.json> <packages dir> > views.json   (the `views` of the MCP's game_screenshot)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCells, solidAt } from '../map/areas/lining.mjs';

const [cellsPath, dir] = process.argv.slice(2);
const cells = loadCells(cellsPath, JSON.parse(fs.readFileSync(path.join(dir, 'replaced.json'), 'utf8')).filter((r) => !r.cell));
const nav = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../reference/nav_areas.json'), 'utf8'));
const ray = (p, yaw) => { const c = Math.cos(yaw * Math.PI / 180), s = Math.sin(yaw * Math.PI / 180); let d = 0; while (d < 900 && !solidAt(cells, [p[0] + c * d, p[1] + s * d, p[2] + 64])) d += 16; return d; };
const by = {};
for (const a of nav.areas) {
  const place = nav.places[a.place - 1], w = a.hi[0] - a.lo[0], h = a.hi[1] - a.lo[1];
  if (!place || w < 40 || h < 40 || Math.abs(a.neZ - a.swZ) > 2) continue;
  const p = [Math.round((a.lo[0] + a.hi[0]) / 2), Math.round((a.lo[1] + a.hi[1]) / 2), Math.round(a.lo[2])];
  if (solidAt(cells, [p[0], p[1], p[2] + 64])) continue;
  // The view: the 70 degree fan with the most open space in it.
  let best = [0, 0];
  for (let yaw = 0; yaw < 360; yaw += 15) { const s = [-35, -17, 0, 17, 35].reduce((t, d) => t + ray(p, yaw + d), 0); if (s > best[0]) best = [s, yaw]; }
  (by[place] ??= []).push({ p, s: best[0], yaw: best[1] });
}
const views = [];
for (const [place, list] of Object.entries(by).sort()) {
  list.sort((a, b) => b.s - a.s);
  const first = list[0], second = list.find((v) => Math.hypot(...v.p.map((x, k) => x - first.p[k])) > 250);
  [first, second].forEach((v, i) => v && views.push({ name: `${place}_${'ab'[i]}`, pos: v.p, ang: [2, v.yaw, 0] }));
}
console.log(JSON.stringify(views));
