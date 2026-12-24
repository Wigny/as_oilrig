// Finds flat walls whose lining changes palette with nothing built at the change (no corner, column or opening): two
// lining pieces of different areas on one plane, edge to edge. Reads the built packages, not the rule that made them.
// Usage: node dev/check_palettes.mjs <packages dir>. Exit code 1 when any is found.
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2], MIN = 16;   // a shared edge shorter than this is not a wall
const pieces = [];
for (const f of fs.readdirSync(dir).filter((x) => /^args_(basement|halls)\.json$/.test(x)))
  for (const o of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).operations) {
    if (o.op !== 'add_mesh' || !/lining/.test(o.name || '')) continue;
    const { mins, maxs } = o.shape, ax = maxs[0] - mins[0] <= 3 ? 0 : 1;
    // The wall's plane is the side the 2 deep panels and 3 deep bands share; either side may be it.
    pieces.push({ look: o.name.startsWith('lining ') ? o.name.replace(' (flight)', '') : f, ax, sides: [mins[ax], maxs[ax]], u: [mins[1 - ax], maxs[1 - ax]], z: [mins[2], maxs[2]] });
  }
const common = (a, b) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]);
const touch = (a, b) => Math.abs(a[1] - b[0]) < 0.6 || Math.abs(b[1] - a[0]) < 0.6;
let n = 0, length = 0;
pieces.forEach((a, i) => pieces.slice(i + 1).forEach((b) => {
  if (a.look === b.look || a.ax !== b.ax || !(a.sides[0] === b.sides[0] || a.sides[1] === b.sides[1])) return;
  const size = touch(a.u, b.u) ? common(a.z, b.z) : touch(a.z, b.z) ? common(a.u, b.u) : 0;
  if (size < MIN) return;
  n++; length += size;
  console.log(`${a.look} | ${b.look}: ${'xy'[a.ax]} ${a.sides[0]}, along ${a.u} and ${b.u}, z ${a.z} and ${b.z}`);
}));
console.log(`${pieces.length} lining pieces, ${n} palette changes on flat walls, ${length} units long`);
process.exitCode = n ? 1 : 0;
