// Finds where a big floor prop would work as cover (the Inferno banana car idea): open floor with room on every side
// (passages stay wide) that lies on a long unbroken sightline, which the prop would split.
// Usage: node dev/cover_spots.mjs <cells.json> <packages dir> x0 y0 x1 y1 floorZ [minClear=160] [minLane=700]
import fs from 'node:fs';
import path from 'node:path';
import { loadCells, solidAt } from '../map/areas/lining.mjs';

const [cellsPath, pkgDir, ...n] = process.argv.slice(2);
const [x0, y0, x1, y1, fz, minClear = 160, minLane = 700] = n.map(Number);
const carved = JSON.parse(fs.readFileSync(path.join(pkgDir, 'replaced.json'), 'utf8')).filter((r) => !r.cell);
const cells = loadCells(cellsPath, carved);
const eye = fz + 40;
// A ray runs at chest height until it hits a wall or the floor under it ends (a deck edge, a drop over 64).
const ground = (x, y) => [2, 24, 64].some((d) => solidAt(cells, [x, y, fz - d]));
const ray = (x, y, dx, dy) => { let t = 0; while (t < 2000 && !solidAt(cells, [x + dx * t, y + dy * t, eye]) && ground(x + dx * t, y + dy * t)) t += 8; return t; };
const hasFloor = (x, y) => solidAt(cells, [x, y, fz - 2]) && !solidAt(cells, [x, y, fz + 8]);
const out = [];
for (let x = x0; x <= x1; x += 32) for (let y = y0; y <= y1; y += 32) {
  if (!hasFloor(x, y)) continue;
  const e = ray(x, y, 1, 0), w = ray(x, y, -1, 0), nn = ray(x, y, 0, 1), s = ray(x, y, 0, -1);
  if (Math.min(e, w, nn, s) < minClear) continue;
  const lane = Math.max(e + w, nn + s);
  if (lane >= minLane) out.push({ x, y, lane, axis: e + w >= nn + s ? 'x' : 'y', clear: Math.min(e, w, nn, s) });
}
out.sort((a, b) => b.lane * b.clear - a.lane * a.clear);
for (const o of out.slice(0, 15)) console.log(`${o.x},${o.y}  lane ${o.lane} along ${o.axis}  min room ${o.clear}`);
console.log(out.length, 'spots');
