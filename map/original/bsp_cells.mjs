// Rebuilds the solid volumes of a GoldSrc (BSP v30) map from its BSP tree: every solid leaf is a convex cell,
// the intersection of the half-spaces on its path from the root. Each cell face is matched to the visible face
// lying on it, so it gets that face's texture; faces nobody sees get "nodraw", faces on sky get "sky".
// Used for oilrig_ref, the local 1:1 reference copy of CS 1.6 as_oilrig (never committed or released).
// Usage: node map/original/bsp_cells.mjs <map.bsp> <out.json>
import fs from 'node:fs';

const [, , inPath, outPath] = process.argv;
const buf = fs.readFileSync(inPath);
if (buf.readInt32LE(0) !== 30) throw new Error('not a BSP v30 file');
const lump = (i) => ({ ofs: buf.readInt32LE(4 + i * 8), len: buf.readInt32LE(8 + i * 8) });
const read = (i, size, fn) => { const l = lump(i); const out = []; for (let o = l.ofs; o < l.ofs + l.len; o += size) out.push(fn(o)); return out; };
const f32 = (o) => buf.readFloatLE(o);

const planes = read(1, 20, (o) => ({ n: [f32(o), f32(o + 4), f32(o + 8)], d: f32(o + 12) }));
const verts = read(3, 12, (o) => [f32(o), f32(o + 4), f32(o + 8)]);
const nodes = read(5, 24, (o) => ({ plane: buf.readInt32LE(o), c: [buf.readInt16LE(o + 4), buf.readInt16LE(o + 6)], firstFace: buf.readUInt16LE(o + 20), numFaces: buf.readUInt16LE(o + 22) }));
const texinfo = read(6, 40, (o) => buf.readInt32LE(o + 32));
const faces = read(7, 20, (o) => ({ plane: buf.readUInt16LE(o), side: buf.readUInt16LE(o + 2), first: buf.readInt32LE(o + 4), num: buf.readUInt16LE(o + 8), ti: buf.readUInt16LE(o + 10) }));
const leaves = read(10, 28, (o) => buf.readInt32LE(o));
const edges = read(12, 4, (o) => [buf.readUInt16LE(o), buf.readUInt16LE(o + 2)]);
const surfedges = read(13, 4, (o) => buf.readInt32LE(o));
const models = read(14, 64, (o) => ({ mins: [f32(o), f32(o + 4), f32(o + 8)], maxs: [f32(o + 12), f32(o + 16), f32(o + 20)], head: buf.readInt32LE(o + 36) }));
const tl = lump(2);
const texNames = [];
for (let i = 0, n = buf.readInt32LE(tl.ofs); i < n; i++) {
  const off = buf.readInt32LE(tl.ofs + 4 + i * 4);
  texNames.push(buf.toString('latin1', tl.ofs + off, tl.ofs + off + 16).replace(/\0.*$/s, '').toLowerCase());
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const EPS = 0.01;

/** Convex polyhedron as faces {poly, n, d, src}; src = node index whose plane made it (or -1 for the box). */
function boxPoly(mins, maxs) {
  const [x0, y0, z0] = mins, [x1, y1, z1] = maxs;
  const P = (x, y, z) => [x, y, z];
  return [
    { n: [0, 0, 1], d: z1, poly: [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], src: -1 },
    { n: [0, 0, -1], d: -z0, poly: [P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0), P(x0, y0, z0)], src: -1 },
    { n: [1, 0, 0], d: x1, poly: [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], src: -1 },
    { n: [-1, 0, 0], d: -x0, poly: [P(x0, y1, z0), P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1)], src: -1 },
    { n: [0, 1, 0], d: y1, poly: [P(x1, y1, z0), P(x0, y1, z0), P(x0, y1, z1), P(x1, y1, z1)], src: -1 },
    { n: [0, -1, 0], d: -y0, poly: [P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1)], src: -1 },
  ];
}

/** Keeps the part of the polyhedron with dot(n,x) <= d (n is the outward normal of the new face). */
function clip(poly3, n, d, src) {
  const out = [];
  const cut = [];
  for (const f of poly3) {
    const p = f.poly;
    const res = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      const da = dot(n, a) - d, db = dot(n, b) - d;
      if (da <= EPS) res.push(a);
      if ((da < -EPS && db > EPS) || (da > EPS && db < -EPS)) {
        const t = da / (da - db);
        const q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
        res.push(q);
        cut.push(q);
      }
      if (Math.abs(da) <= EPS) cut.push(a);
    }
    if (res.length >= 3) out.push({ ...f, poly: res });
  }
  if (out.length === 0) return null;
  // Cap: unique cut points, sorted counter-clockwise around n.
  const pts = [];
  for (const q of cut) if (!pts.some((p) => Math.hypot(...sub(p, q)) < 0.05)) pts.push(q);
  if (pts.length >= 3) {
    const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length, a[2] + p[2] / pts.length], [0, 0, 0]);
    const u0 = sub(pts[0], c); const ul = Math.hypot(...u0); const u = u0.map((x) => x / ul);
    const v = cross(n, u);
    pts.sort((p, q) => Math.atan2(dot(sub(p, c), v), dot(sub(p, c), u)) - Math.atan2(dot(sub(q, c), v), dot(sub(q, c), u)));
    out.push({ n, d, poly: pts, src });
  }
  return out;
}

const ents = buf.toString('latin1', lump(0).ofs, lump(0).ofs + lump(0).len).match(/\{[^}]*\}/g)
  .map((t) => Object.fromEntries([...t.matchAll(/"([^"]*)" "([^"]*)"/g)].map((m) => [m[1], m[2]])));
const KIND = { func_wall: 'solid', func_illusionary: 'visual', func_water: 'water' };
const jobs = [{ model: 0, kind: 'solid', classname: 'worldspawn' }];
for (const e of ents) if (e.model?.startsWith('*') && KIND[e.classname]) jobs.push({ model: +e.model.slice(1), kind: KIND[e.classname], classname: e.classname });
const pad = 16;
let cells = [];
let wantLeaf = (c) => c === -2;
function walk(node, poly3) {
  if (!poly3) return;
  if (node < 0) {
    const contents = leaves[-(node + 1)];
    if (wantLeaf(contents)) cells.push(poly3);
    return;
  }
  const nd = nodes[node];
  const p = planes[nd.plane];
  // front child: dot(n,x) >= d  →  keep dot(-n,x) <= -d
  walk(nd.c[0], clip(poly3, p.n.map((x) => -x), -p.d, node));
  walk(nd.c[1], clip(poly3, p.n, p.d, node));
}
const groups = [];
for (const j of jobs) {
  const m = models[j.model];
  cells = [];
  // Brush entities: their own tree; anything not empty is the entity's volume.
  wantLeaf = j.model === 0 ? (c) => c === -2 : (c) => c !== -1;
  walk(m.head, boxPoly(m.mins.map((x) => x - pad), m.maxs.map((x) => x + pad)));
  groups.push({ ...j, cells });
}

// Texture of each cell face: a visible BSP face on the same plane, facing out of the cell, containing the centre.
const facePoly = (f) => { const p = []; for (let e = 0; e < f.num; e++) { const se = surfedges[f.first + e]; p.push(verts[se >= 0 ? edges[se][0] : edges[-se][1]]); } return p; };
function inside(poly, pt, n) {
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const s = dot(cross(sub(b, a), sub(pt, a)), n);
    if (s < -0.5) return false;
  }
  return true;
}
// faces by plane (index), with their facing normal
const facesByPlane = new Map();
faces.forEach((f) => {
  const p = planes[f.plane];
  const n = f.side ? p.n.map((x) => -x) : p.n;
  let poly = facePoly(f);
  const nw = [0, 0, 0];
  for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; nw[0] += (a[1] - b[1]) * (a[2] + b[2]); nw[1] += (a[2] - b[2]) * (a[0] + b[0]); nw[2] += (a[0] - b[0]) * (a[1] + b[1]); }
  if (dot(nw, n) < 0) poly = poly.slice().reverse();
  (facesByPlane.get(f.plane) ?? facesByPlane.set(f.plane, []).get(f.plane)).push({ n, poly, tex: texNames[texinfo[f.ti]] });
});

const used = {};
const out = groups.map((g) => ({ model: g.model, kind: g.kind, classname: g.classname, cells: g.cells.map(cellFaces) }));
function cellFaces(cell) {
  const cf = [];
  for (const f of cell) {
    let tex = 'nodraw';
    if (f.src >= 0) {
      const cands = facesByPlane.get(nodes[f.src].plane) ?? [];
      const c = f.poly.reduce((a, p) => [a[0] + p[0] / f.poly.length, a[1] + p[1] / f.poly.length, a[2] + p[2] / f.poly.length], [0, 0, 0]);
      // The visible face faces out of the solid cell: same direction as the cell face's outward normal.
      const hit = cands.find((v) => dot(v.n, f.n) > 0.99 && inside(v.poly, c, v.n))
        ?? cands.find((v) => dot(v.n, f.n) > 0.99 && f.poly.some((q) => inside(v.poly, q, v.n)));
      if (hit) tex = hit.tex;
    }
    used[tex] = (used[tex] ?? 0) + 1;
    cf.push({ v: f.poly.map((q) => q.map((x) => Math.round(x * 1000) / 1000)), tex });
  }
  return cf;
}
fs.writeFileSync(outPath, JSON.stringify(out));
console.log(`models ${out.length}, cells ${out.reduce((a, g) => a + g.cells.length, 0)}; faces by texture:`, Object.entries(used).sort((a, b) => b[1] - a[1]).map((e) => e.join(':')).join(' '));
