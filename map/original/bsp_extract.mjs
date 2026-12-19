// Reads a GoldSrc (BSP v30) map and writes its visible faces as polygons, grouped by model and texture.
// Used to build oilrig_ref, a 1:1 reference copy of the CS 1.6 map for measuring routes in CS2.
// The output is the original author's geometry: keep it out of the repo and out of any release.
// Usage: node map/original/bsp_extract.mjs <map.bsp> <out.json>
import fs from 'node:fs';

const [, , inPath, outPath] = process.argv;
const buf = fs.readFileSync(inPath);
const version = buf.readInt32LE(0);
if (version !== 30) throw new Error(`not a BSP v30 file (version ${version})`);
const lump = (i) => ({ ofs: buf.readInt32LE(4 + i * 8), len: buf.readInt32LE(8 + i * 8) });
const L = { entities: 0, planes: 1, textures: 2, vertices: 3, texinfo: 6, faces: 7, edges: 12, surfedges: 13, models: 14 };

const ent = lump(L.entities);
const entityText = buf.toString('latin1', ent.ofs, ent.ofs + ent.len).replace(/\0+$/, '');

const vl = lump(L.vertices);
const verts = [];
for (let o = vl.ofs; o < vl.ofs + vl.len; o += 12) verts.push([buf.readFloatLE(o), buf.readFloatLE(o + 4), buf.readFloatLE(o + 8)]);

const pl = lump(L.planes);
const planes = [];
for (let o = pl.ofs; o < pl.ofs + pl.len; o += 20) planes.push({ n: [buf.readFloatLE(o), buf.readFloatLE(o + 4), buf.readFloatLE(o + 8)], d: buf.readFloatLE(o + 12) });

const tl = lump(L.textures);
const texNames = [];
const ntex = buf.readInt32LE(tl.ofs);
for (let i = 0; i < ntex; i++) {
  const off = buf.readInt32LE(tl.ofs + 4 + i * 4);
  texNames.push(off < 0 ? '' : buf.toString('latin1', tl.ofs + off, tl.ofs + off + 16).replace(/\0.*$/s, '').toLowerCase());
}

const til = lump(L.texinfo);
const texinfo = [];
for (let o = til.ofs; o < til.ofs + til.len; o += 40) {
  const f = (k) => buf.readFloatLE(o + k * 4);
  texinfo.push({ s: [f(0), f(1), f(2), f(3)], t: [f(4), f(5), f(6), f(7)], tex: buf.readInt32LE(o + 32), flags: buf.readInt32LE(o + 36) });
}

const el = lump(L.edges);
const edges = [];
for (let o = el.ofs; o < el.ofs + el.len; o += 4) edges.push([buf.readUInt16LE(o), buf.readUInt16LE(o + 2)]);
const sl = lump(L.surfedges);
const surfedges = [];
for (let o = sl.ofs; o < sl.ofs + sl.len; o += 4) surfedges.push(buf.readInt32LE(o));

const fl = lump(L.faces);
const faces = [];
for (let o = fl.ofs; o < fl.ofs + fl.len; o += 20) {
  faces.push({ plane: buf.readUInt16LE(o), side: buf.readUInt16LE(o + 2), first: buf.readInt32LE(o + 4), num: buf.readUInt16LE(o + 8), ti: buf.readUInt16LE(o + 10) });
}

const ml = lump(L.models);
const models = [];
for (let o = ml.ofs; o < ml.ofs + ml.len; o += 64) {
  models.push({ mins: [0, 1, 2].map((k) => buf.readFloatLE(o + k * 4)), maxs: [0, 1, 2].map((k) => buf.readFloatLE(o + 12 + k * 4)), firstFace: buf.readInt32LE(o + 56), numFaces: buf.readInt32LE(o + 60) });
}

const round = (v) => v.map((x) => Math.round(x * 100) / 100);
const out = { entities: entityText, textures: {}, models: [] };
models.forEach((m, mi) => {
  const groups = {};
  for (let fi = m.firstFace; fi < m.firstFace + m.numFaces; fi++) {
    const f = faces[fi];
    const ti = texinfo[f.ti];
    const name = texNames[ti.tex] ?? '';
    if (name === 'sky' || name === '' ) continue;
    const poly = [];
    for (let e = 0; e < f.num; e++) {
      const se = surfedges[f.first + e];
      poly.push(round(verts[se >= 0 ? edges[se][0] : edges[-se][1]]));
    }
    const p = planes[f.plane];
    const normal = f.side ? p.n.map((x) => -x) : p.n;
    (groups[name] ??= []).push({ v: poly, n: round(normal) });
    out.textures[name] = (out.textures[name] ?? 0) + 1;
  }
  out.models.push({ index: mi, mins: m.mins, maxs: m.maxs, groups });
});
fs.writeFileSync(outPath, JSON.stringify(out));
const world = out.models[0];
console.log(`models ${models.length}, world faces ${Object.values(world.groups).reduce((a, g) => a + g.length, 0)}, textures ${Object.keys(out.textures).length}`);
