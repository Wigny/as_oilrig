// Signage (docs/design.md §3, wayfinding): stencilled names on the walls of the places a player has to tell apart,
// in the rig's paint colours (safety yellow on the open deck, cream inside; dark on the finished rooms' pale walls: their colour
// picture is one flat ink, as an edge colour in it turned the letters black at a distance). The letters are our own stencils
// (addon/materials/mcp_decals/oilrig_sign_*, made by the cs2-map MCP's decal_create, Impact font).
// Each sign is given as a point in the room and the direction of its wall; the wall is found in the original's cells
// or our meshes,
// and the sign sits on the lining in front of it, high enough to stay clear of the wall dressing.
// Usage: imported by map/build.mjs → args_signs.json.
import fs from 'node:fs';
import path from 'node:path';
import { loadCells, solidAt } from './lining.mjs';
import { signFace } from './materials.mjs';

const mat = signFace;
// [stencil, point in the room (z = height of the letters' middle), direction to the wall, width]
export const SIGNS = [
  ['moonpool', [480, -340, -480], [0, 1], 164],        // the moon pool's north wall, between two posts, over the block
  ['quarters', [450, 260, -586], [0, 1], 192],         // crew quarters, north wall, under the overhead slab
  ['lowerdeck', [1300, -600, -556], [1, 0], 208],      // the Basement's east room
  ['pumproom', [362, -1300, -300], [0, 1], 128],       // Side: the pump room, west of the duct
  ['helideck', [1300, -450, -84], [1, 0], 192],        // the helipad base, seen from the main deck
  ['maindeck', [-166, -420, -66], [0, -1], 144],       // the stair tower at main-deck level: its south wall, clear of posts
  // The 1.6 map's signatures (design.md §1): the rig's number, big on the derrick shaft over the main deck,
  // and the moon pool's swimming notice, a red-on-cream plate.
  ['56', [112, -1450, 40], [0, -1], 320],
  ['swim', [286, -340, -588], [0, 1], 72, 'plate'],
];

export function signs({ cellsPath, carved = [], pkgDir }) {
  const cells = loadCells(cellsPath, carved);
  const boxes = [];
  for (const file of fs.readdirSync(pkgDir).filter((n) => /^args_.*\.json$/.test(n) && !/^args_(signs|wear|original0|probes)\.json$/.test(n)))
    for (const o of JSON.parse(fs.readFileSync(path.join(pkgDir, file), 'utf8')).operations || [])
      if (o.op === 'add_mesh' && o.shape?.shape === 'box' && !/clip|nodraw/.test(o.material || '')) boxes.push(o.shape);
  const solid = (q) => solidAt(cells, q) || boxes.some((b) => q.every((v, k) => v > b.mins[k] && v < b.maxs[k]));
  const ops = [], missed = [];
  for (const [name, p, d, w, style] of SIGNS) {
    let t = 0;
    while (t < 1200 && !solid([p[0] + d[0] * t, p[1] + d[1] * t, p[2]])) t += 1;
    if (t >= 1200) { missed.push(name); continue; }
    const back = t - 3;   // just in front of the first solid: the lining or the wall itself
    const origin = [p[0] + d[0] * back, p[1] + d[1] * back, p[2]], normal = [-d[0], -d[1], 0];
    if (style === 'plate') ops.push({ op: 'add_sign', name: 'oilrig_sign_' + name, origin: origin.map((v, i) => v - d[i] * 1 || v), normal, size: [w, w / 2], frame: 1 });
    else ops.push({ op: 'add_decal', material: mat(name), origin, normal, size: [w, Math.round(w / 4)] });
  }
  if (missed.length) throw new Error('signs: no wall found for ' + missed.join(', '));
  return ops;
}

export function write(outDir, opts) {
  const ops = signs({ ...opts, pkgDir: outDir });
  fs.writeFileSync(path.join(outDir, 'args_signs.json'), JSON.stringify({ package: 'signs', needs: [], operations: ops }));
  return ops.length;
}
