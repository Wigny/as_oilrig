// Every lining piece must lie on a wall: a panel over the edge of a sloped slab once stood in the open as a solid sheet.
// Samples the space right behind each piece in the original's cells and lists those with much of it open.
// Usage: node dev/check_linings.mjs <oilrig_cells.json> <package dir>
import fs from 'node:fs';
import path from 'node:path';
import { loadCells, solidAt } from '../map/areas/lining.mjs';

const [, , cellsPath, dir] = process.argv;
const cells = loadCells(cellsPath, []);
let n = 0, bad = 0;
for (const pkg of ['halls', 'basement']) for (const o of JSON.parse(fs.readFileSync(path.join(dir, `args_${pkg}.json`), 'utf8')).operations) {
  if (!o.name?.startsWith('lining ')) continue;
  const { mins: a, maxs: b } = o.shape, ax = b[0] - a[0] <= 3 && b[0] - a[0] < b[1] - a[1] ? 0 : 1, share = [0, 0];
  n++;
  for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) for (const s of [0, 1]) {
    const p = [0, 0, a[2] + ((b[2] - a[2]) * (j + 0.5)) / 12];
    p[ax] = s ? b[ax] + 1 : a[ax] - 1; p[1 - ax] = a[1 - ax] + ((b[1 - ax] - a[1 - ax]) * (i + 0.5)) / 12;
    if (solidAt(cells, p)) share[s] += 1 / 144;
  }
  const held = Math.max(...share);
  if (held < 0.75) { bad++; console.log(`${Math.round((1 - held) * 100)}% open`.padEnd(10), pkg, o.name, a.map(Math.round).join(), '..', b.map(Math.round).join()); }
}
console.log(`${n} lining pieces, ${bad} standing in the open`);
