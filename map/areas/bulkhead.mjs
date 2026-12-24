// The walls of the finished rooms as ribbed steel bulkheads in a visible frame: trapezoid ribs on every large panel of the
// lining, H-posts in place of trim.mjs' flat bay strips, a channel girder where two storeys of panels meet, bolted
// plates at the crossings and cross braces in the tall bays. The ribs stop short of whatever hangs on the wall. Drawn
// only, at most 7.5 proud of the wall: routes, cover and collision are unchanged.
// Usage: write(outDir, { cellsPath, carved, factsPath }) after everything that hangs things on walls, before wear.
import fs from 'node:fs';
import path from 'node:path';
import { loadCells, solidAt } from './lining.mjs';
import { bar } from './kit.mjs';
import { MAT } from './materials.mjs';
import { FITTINGS } from './middle.mjs';

const VISUAL = { physicsType: 'none' };
// The finished rooms, inside their walls; the panels of each are the lining pieces that carry its name.
const ROOMS = { Middle: { mins: [-600, -1200, -660], maxs: [70, -560, 60] }, Basement: { mins: [-110, -1142, -790], maxs: [1394, -130, -150] },
  BackHall: { mins: [-600, -1350, -790], maxs: [900, -860, -150] }, LongHall: { mins: [-410, -590, -500], maxs: [1396, -110, -150] },
  // The Ramp's and the tower's walls have theirs from slopes.mjs.
  'Stairwell (lower)': { mins: [-90, -440, -280], maxs: [56, -268, -150] },
  SideHall: { mins: [-120, -100, -150], maxs: [635, 395, 114] },
  CTSpawn: { mins: [-114, -258, -660], maxs: [626, 386, -158] } };
const FACE = 2, PROUD = 4.6;                                           // a rib's depths from the wall
// Its spacing and half widths: a wider profile on the two walls across the room than on the long ones.
const PROFILE = [{ PITCH: 24, FOOT: 7, CROWN: 4 }, { PITCH: 32, FOOT: 10, CROWN: 6 }];
const POST = 6.2, FRONT = 7.4;                                         // the frame's web and front flange
const SPLICE = 'models/mcp/rig_mid_splice/rig_mid_splice.vmdl';
// Flat places the models of middle.mjs need, as boxes: the lift's sign, the wall gear, the door leaf.
const CLEAR = [[[-384, -1200, -498], [-192, -1180, -382]], [[36, -862, -628], [50, -688, -517]], [[-580, -1192, -656], [-560, -1134, -562]],
  [[36, -1076, -626], [50, -1048, -600]],
  // The Basement's stencils and the swimming notice (signs.mjs).
  [[396, -278, -504], [564, -262, -456]], [[248, -278, -610], [324, -262, -566]], [[1380, -706, -584], [1394, -494, -528]],
  // Its riser tensioner (moonpool.mjs).
  [[384, -486, -760], [512, -466, -562]]];
// The door leaf hangs under this post, which ends over it: [axis, plane, u, z].
const SHORT = [0, -576, -1152, -558];
// Tall bays with a cross brace: [axis of the wall's normal, plane, sign, u0, u1, z0, z1].
const BRACED = [[0, -576, 1, -1152, -960, -362, 28], [0, 48, -1, -1152, -960, -362, -166]];

// Leaks with a cause: under the main's valve, its brackets, the riser's joint, the west wall's valve and pipe supports.
const LEAKS = [[MAT.decalLeak, 0, 48, -1, -930, -520, 34, 80], [MAT.decalDrain1, 0, 48, -1, -1010, -528, 18, 64], [MAT.decalDrain3, 0, 48, -1, -1120, -528, 20, 70],
  [MAT.decalLeak, 1, -1192, 1, 32, -340, 30, 110], [MAT.decalDrain1, 0, -576, 1, -968, -546, 16, 50], [MAT.decalLeak, 0, -576, 1, -866, -386, 34, 100]];

export function write(outDir, { cellsPath, carved, factsPath }) {
  const cells = loadCells(cellsPath, carved), ops = [];
  const read = (n) => JSON.parse(fs.readFileSync(path.join(outDir, `args_${n}.json`), 'utf8'));
  const within = (p, r) => p.every((v, k) => v > r.mins[k] && v < r.maxs[k]), inRoom = (p) => Object.values(ROOMS).some((r) => within(p, r));
  const pt = (ax, n, u, z) => { const p = [0, 0, z]; p[ax] = n; p[1 - ax] = u; return p; };

  // What hangs on the walls, as boxes.
  const facts = new Map();
  for (const l of fs.readFileSync(factsPath, 'utf8').trim().split('\n')) { const p = JSON.parse(l); facts.set(p.model, p); }
  const hung = [...CLEAR, ...FITTINGS.map(([, ax, plane, sign, u, z, w, h]) => {
    const a = pt(ax, plane, u - w, z - h), b = pt(ax, plane + sign * 7, u + w, z + h);
    return [a.map((v, k) => Math.min(v, b[k])), a.map((v, k) => Math.max(v, b[k]))];
  })];
  for (const f of fs.readdirSync(outDir).filter((n) => /^args_.*\.json$/.test(n) && !/^args_(original0|bulkhead)\.json$/.test(n)))
    for (const o of JSON.parse(fs.readFileSync(path.join(outDir, f), 'utf8')).operations || []) {
      const m = o.op === 'add_model' && o.origin && facts.get(o.model);
      if (!m || !inRoom(o.origin)) continue;
      const t = ((o.angles?.[1] || 0) * Math.PI) / 180, xs = [], ys = [];
      for (const x of [m.lo[0], m.hi[0]]) for (const y of [m.lo[1], m.hi[1]]) { xs.push(o.origin[0] + x * Math.cos(t) - y * Math.sin(t)); ys.push(o.origin[1] + x * Math.sin(t) + y * Math.cos(t)); }
      hung.push([[Math.min(...xs), Math.min(...ys), o.origin[2] + m.lo[2]], [Math.max(...xs), Math.max(...ys), o.origin[2] + m.hi[2]]]);
    }

  // The panels: { ax, sign, plane, ua, ub, z0, z1 }.
  const panels = [];
  for (const o of [...read('halls').operations, ...read('basement').operations, ...read('ctspawn').operations]) {
    const room = o.op === 'add_mesh' && o.material === MAT.bulkhead && ROOMS[o.name?.replace('lining ', '')];
    if (!room) continue;
    const { mins: a, maxs: b } = o.shape, ax = b[0] - a[0] < 2.5 ? 0 : 1, um = (a[1 - ax] + b[1 - ax]) / 2, zm = (a[2] + b[2]) / 2;
    const sign = solidAt(cells, pt(ax, a[ax] - 1, um, zm)) ? 1 : -1, plane = sign > 0 ? a[ax] : b[ax];
    if (within(pt(ax, plane + sign * 6, um, zm), room)) panels.push({ ax, sign, plane, ua: a[1 - ax], ub: b[1 - ax], z0: a[2], z1: b[2] });
  }

  // The frame. Posts stand where trim.mjs put its strips, down to the floor where there is one.
  let shortened = false;
  const posts = [], trim = read('trim');
  trim.operations = trim.operations.filter((o) => {
    if (o.name !== 'trim bay strip') return true;
    const v = o.shape.vertices, lo = [0, 1, 2].map((k) => Math.min(...v.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...v.map((p) => p[k])));
    const ax = hi[0] - lo[0] < hi[1] - lo[1] ? 0 : 1, u = (lo[1 - ax] + hi[1 - ax]) / 2;
    const wall = panels.find((p) => p.ax === ax && (p.plane === lo[ax] || p.plane === hi[ax]) && u > p.ua && u < p.ub && lo[2] < p.z1 && hi[2] > p.z0);
    if (!wall) return true;
    const { sign, plane } = wall, off = plane + sign * 9;
    const floor = solidAt(cells, pt(ax, off, u, lo[2] - 56)) && !solidAt(cells, pt(ax, off, u, lo[2] - 44));
    const short = floor && ax === SHORT[0] && plane === SHORT[1] && u === SHORT[2];
    if (short) shortened = true;
    posts.push({ ax, sign, plane, u, z0: short ? SHORT[3] : floor ? lo[2] - 50 : lo[2], z1: hi[2], floor });
    return false;
  });
  if (!shortened) throw new Error('bulkhead: no post found over the door leaf');
  fs.writeFileSync(path.join(outDir, 'args_trim.json'), JSON.stringify(trim));
  const slab = (name, ax, plane, sign, d0, d1, u0, u1, z0, z1, material) =>
    ops.push({ op: 'add_mesh', name, shape: { shape: 'box', mins: pt(ax, Math.min(plane + sign * d0, plane + sign * d1), u0, z0), maxs: pt(ax, Math.max(plane + sign * d0, plane + sign * d1), u1, z1) }, material, options: VISUAL });
  for (const p of posts) {
    slab('bulkhead post', p.ax, p.plane, p.sign, 0, POST, p.u - 0.8, p.u + 0.8, p.z0, p.z1, MAT.structural);
    slab('bulkhead post', p.ax, p.plane, p.sign, POST, FRONT, p.u - 6, p.u + 6, p.z0, p.z1, MAT.structural);
    if (p.floor) slab('bulkhead post foot', p.ax, p.plane, p.sign, 0, FRONT + 0.8, p.u - 8, p.u + 8, p.z0, p.z0 + 2, MAT.darkSteel);
  }
  // Girders: where one storey of panels stands on another for 128 or more, over head height.
  const seams = new Map();
  for (const a of panels) for (const b of panels) {
    if (a.ax !== b.ax || a.plane !== b.plane || a.sign !== b.sign || Math.abs(a.z1 - b.z0) > 0.6) continue;
    const u0 = Math.max(a.ua, b.ua), u1 = Math.min(a.ub, b.ub);
    if (u1 - u0 < 128) continue;
    seams.set([a.ax, a.plane, a.sign, u0, u1, a.z1].join(), { ax: a.ax, plane: a.plane, sign: a.sign, u0, u1, z: a.z1 });
  }
  const turn = (ax, sign) => (ax === 0 ? (sign > 0 ? 0 : 180) : sign > 0 ? 90 : 270);
  for (const g of seams.values()) {
    slab('bulkhead girder', g.ax, g.plane, g.sign, 0, 3, g.u0, g.u1, g.z - 7, g.z + 7, MAT.structural);
    for (const z of [g.z - 7, g.z + 5.6]) slab('bulkhead girder', g.ax, g.plane, g.sign, 0, POST - 0.2, g.u0, g.u1, z, z + 1.4, MAT.structural);
    for (const p of posts) if (p.ax === g.ax && p.plane === g.plane && p.u > g.u0 && p.u < g.u1 && (Math.abs(p.z0 - g.z) < 60 || Math.abs(p.z1 - g.z) < 12) && !g[p.u]) {
      g[p.u] = true;
      ops.push({ op: 'add_model', model: SPLICE, origin: pt(g.ax, g.plane + g.sign * FRONT, p.u, g.z), angles: [0, turn(g.ax, g.sign), 0], keyvalues: { solid: 0, bakelighting: 0 } });
    }
  }
  // Rust where water stands: it runs from the bolted plates down the panel under the girder, at most of them.
  const hash = (...v) => { let h = 2166136261; for (const c of v.join()) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
  const normal = (ax, sign) => (ax === 0 ? [sign, 0, 0] : [0, sign, 0]);
  let streaks = 0;
  const streak = (material, ax, plane, sign, u, top, w, h) => { streaks++; ops.push({ op: 'add_decal', material, origin: pt(ax, plane + sign * PROUD, u, top - h / 2), normal: normal(ax, sign), size: [w, h] }); };
  for (const g of seams.values()) for (const p of posts) {
    if (!g[p.u] || p.ax !== g.ax || p.plane !== g.plane) continue;
    const r = hash(g.plane, p.u, g.z);
    if (r < 0.75) streak([MAT.decalLeak, MAT.decalDrain1, MAT.decalDrain3][Math.floor(r * 4)], g.ax, g.plane, g.sign, p.u + (r > 0.35 ? 12 : -12), g.z - 7, 20 + r * 16, 60 + r * 60);
  }
  for (const [m, ax, plane, sign, u, top, w, h] of LEAKS) streak(m, ax, plane, sign, u, top, w, h);
  for (const [ax, plane, sign, u0, u1, z0, z1] of BRACED) for (const flip of [0, 1]) {
    const [a, b] = flip ? [u1 - 5, u0 + 5] : [u0 + 5, u1 - 5], l = Math.hypot(b - a, z1 - z0), w = [(-(z1 - z0) / l) * 2.6, ((b - a) / l) * 2.6];
    const n = [plane + sign * (4.7 + flip * 0.7), plane + sign * (5.4 + flip * 0.7)].sort((x, y) => x - y);
    ops.push(bar('bulkhead brace', 1 - ax, [[a + w[0], z0 + w[1]], [b + w[0], z1 + w[1]], [b - w[0], z1 - w[1]], [a - w[0], z0 - w[1]]], ...n, MAT.structural));
  }

  // The ribs, one mesh a panel, cut round what hangs there.
  let ribs = 0;
  for (const p of panels) {
    if (p.ub - p.ua < 60 || p.z1 - p.z0 < 60) continue;
    const { ax, sign, plane } = p, { PITCH, FOOT, CROWN } = PROFILE[ax], vertices = [], faces = [];
    const at = (d, u, z) => pt(ax, plane + sign * d, u, z);
    const near = hung.filter(([lo, hi]) => Math.min(Math.abs(lo[ax] - plane), Math.abs(hi[ax] - plane)) < 9);
    const top = p.z1 - ([...seams.values()].some((g) => g.ax === ax && g.plane === plane && Math.abs(g.z - p.z1) < 1) ? 9 : 7);
    for (let u = Math.ceil((p.ua + FOOT + 6) / PITCH) * PITCH + PITCH / 2; u <= p.ub - FOOT - 6; u += PITCH) {
      if (posts.some((q) => q.ax === ax && q.plane === plane && Math.abs(q.u - u) < FOOT + 5 && q.z0 < p.z1 && q.z1 > p.z0)) continue;
      let spans = [[p.z0 + 9, top]];
      for (const [lo, hi] of near) if (lo[1 - ax] < u + FOOT + 2 && hi[1 - ax] > u - FOOT - 2)
        spans = spans.flatMap(([a, b]) => (hi[2] + 5 < a || lo[2] - 5 > b ? [[a, b]] : [[a, lo[2] - 5], [hi[2] + 5, b]]));
      for (const [a, b] of spans) {
        if (b - a < 20) continue;
        const i = vertices.length, e = PROUD - FACE;
        vertices.push(at(FACE, u - FOOT, a), at(FACE, u + FOOT, a), at(FACE, u + FOOT, b), at(FACE, u - FOOT, b),
          at(PROUD, u - CROWN, a + e), at(PROUD, u + CROWN, a + e), at(PROUD, u + CROWN, b - e), at(PROUD, u - CROWN, b - e));
        // Wound outwards; which way round that is depends on the wall's side.
        const quads = [[4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [3, 2, 1, 0]].map((q) => q.map((k) => i + k));
        const flip = (ax === 0) === (sign > 0);
        faces.push(...(flip ? quads : quads.map((q) => q.reverse())));
        ribs++;
      }
    }
    if (faces.length) ops.push({ op: 'add_mesh', name: 'bulkhead ribs', shape: { shape: 'mesh', vertices, faces }, material: MAT.bulkhead, options: VISUAL });
  }
  fs.writeFileSync(path.join(outDir, 'args_bulkhead.json'), JSON.stringify({ package: 'bulkhead', needs: [], operations: ops }));
  return `${ribs} ribs on ${panels.length} panels, ${posts.length} posts, ${seams.size} girders, ${streaks} streaks`;
}
