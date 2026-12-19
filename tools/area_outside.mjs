// Outside (the main deck, -144) in CS2 style, first pass (docs/remake-plan.md, package "outside"): the layout, the
// buildings and every route stay; what changes is how the deck reads.
// 1. Railings: the original's caution bars on 4x4 posts become the stock Nuke pipe railing, with one smooth clip per
//    run at the railing's height (still jumpable, as in 1.6).
// 2. Exposed steel frames on the buildings' outer walls (Vertigo): I-beam pilasters at the ends and at most 192 apart,
//    and a channel belt along each wall's top edge. Positions were measured on the original (walls rising from the
//    deck, open to the sky, deck floor in front, nothing standing against the wall there).
// 3. The derrick: corner legs and X-bracing on the tower shaft, so it reads as a derrick, not a box (sightlines kept).
// Usage: node tools/area_outside.mjs <out dir>   → args_outside.json; REGIONS lists the original cells it replaces.
import fs from 'node:fs';
import path from 'node:path';

const M = {
  beam: 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_beams_rusted_01.vmat',
  steelDark: 'materials/de_overpass/metal/rusty_metal_1.vmat',
  yellow: 'materials/mcp/rig_paint_yellow/rig_paint_yellow.vmat',
  clip: 'materials/tools/toolsplayerclip.vmat',
};
const RAIL = (n) => `models/props/de_nuke/hr_nuke/metal_railing_001/metal_railing_001_${n}.vmdl`;
const VISUAL = { physicsType: 'none' };
const ops = [];
export const REGIONS = [];
const mesh = (name, shape, material, options) => ops.push({ op: 'add_mesh', name, shape, material, ...(options ? { options } : {}) });
const box = (name, mins, maxs, material, options) => mesh(name, { shape: 'box', mins, maxs }, material, options);

// ---- 1. Railings: [x0, y0, x1, y1, floor z], axis-aligned; pad = how far the carved region reaches past the line ----
const RAILS = [
  ['west walkway', -702, -1550, -702, -434, -144],
  ['west walkway north', -702, -434, -414, -434, -144],
  ['west step', -414, -434, -414, -110, -144],
  ['west step north', -414, -110, -126, -110, -144],
  ['middle stair opening north', -482, -678, -286, -678, -144],
  ['middle stair opening east', -286, -830, -286, -678, -144],
  ['middle stair opening west', -482, -724, -482, -680, -144],
  ['middle stair opening south', -288, -830, -246, -830, -144],
  ['north stair', -238, 222, -238, 302, -144],
  ['north stair top', -238, 302, -126, 302, -144],
  ['north deck edge', 640, -108, 789, -108, -144, 3],
  ['east deck edge', 1410, -1152, 1410, -880, -144],
  ['south-east deck edge', 910, -1150, 1406, -1150, -144],
  ['south deck edge', -48, -1358, 192, -1358, -144],
  ['south platform edge', -46, -1608, -46, -1358, -144],
];
for (const [name, x0, y0, x1, y1, z, pad = 5] of RAILS) {
  const lo = [Math.min(x0, x1), Math.min(y0, y1)], hi = [Math.max(x0, x1), Math.max(y0, y1)];
  REGIONS.push({ name: `rail: ${name}`, mins: [lo[0] - pad, lo[1] - pad, z + 0.5], maxs: [hi[0] + pad, hi[1] + pad, z + 44] });
  const alongX = y0 === y1;
  const [a, b] = alongX ? [lo[0], hi[0]] : [lo[1], hi[1]];
  let s = a;
  const piece = (len) => {
    const origin = alongX ? [s + 2, y0, z] : [x0, s + 2, z];
    ops.push({ op: 'add_model', model: RAIL(len), origin, angles: [0, alongX ? 0 : 90, 0] });
    s += len;
  };
  for (const len of [512, 256, 128, 64, 32, 16]) while (b - s >= len - 0.5) piece(len);
  if (b - s > 4) { s = b - 16; piece(16); } // close the gap with an overlapping short piece
  const t = 2;
  box(`rail clip: ${name}`, alongX ? [a, y0 - t, z] : [x0 - t, a, z], alongX ? [b, y0 + t, z + 42] : [x0 + t, b, z + 42], M.clip);
}

// ---- 2. Steel frames on the outer walls of the deck buildings ----
// [face (axis and the side it faces), plane, positions along the wall, wall top]
const PILASTERS = [
  ['x-', -592, [-1184, -1033, -883, -732, -716, -584], 32], ['x-', -272, [-568, -424, -280], 192],
  ['x-', -128, [72, 216, 300], -24], ['x-', -48, [-1792, -1616], 16], ['x-', 192, [-936, -834, -732, -716, -576, -436, -296], -16],
  ['x+', 48, [-1184, -1012, -840], -20], ['x+', 48, [-824, -732, -716, -592], 32], ['x+', 48, [-560, -428, -296], 192],
  ['x+', 888, [-712, -520, -328], -16], ['y-', -1200, [-584, -424, -264, -104], 32], ['y-', -960, [200, 345, 491, 636, 824, 880], -16],
  ['y-', -112, [392, 480, 568, 616], -24], ['y+', -576, [-480, -351], 32], ['y+', -304, [652, 766, 880], -16],
  ['y+', -272, [-248, -92], 192], ['y+', -272, [-76, 40], 192], ['y+', -272, [200, 344, 488, 632], -16],
];
// [face, plane, from, to, wall top]
const BELTS = [
  ['x-', -592, -1192, -576, 32], ['x-', -272, -576, -272, 192], ['x-', -128, -80, 224, -24], ['x-', -48, -1800, -1608, 16],
  ['x-', 192, -944, -288, -16], ['x+', 48, -1192, -832, -20], ['x+', 48, -832, -584, 32], ['x+', 48, -568, -288, 192],
  ['x+', 888, -720, -320, -16], ['y-', -1200, -592, -96, 32], ['y-', -960, 192, 644, -16], ['y-', -960, 816, 888, -16],
  ['y-', -112, 384, 488, -24], ['y-', -112, 560, 624, -24], ['y+', -576, -488, -84, 32], ['y+', -304, 644, 888, -16],
  ['y+', -272, -256, 48, 192], ['y+', -272, 192, 640, -16],
];
const FLOOR = -144, BELT_H = 10;
// An I-beam column against a wall: flanges parallel to the wall, 12 wide, standing 8 proud; as a prism in plan.
function iColumn(face, plane, s, z0, z1) {
  const d = face[1] === '+' ? 1 : -1, along = face[0] === 'x' ? 1 : 0; // index of the coordinate running along the wall
  const P = (out, side) => { const p = [0, 0]; p[1 - along] = plane + d * out; p[along] = s + side; return p; };
  const w = 6, t = 1.5, web = 1;
  let poly = [P(0, -w), P(t, -w), P(t, -web), P(8 - t, -web), P(8 - t, -w), P(8, -w), P(8, w), P(8 - t, w), P(8 - t, web), P(t, web), P(t, w), P(0, w)];
  // keep the polygon counter-clockwise seen from above
  const area = poly.reduce((a, p, i) => { const q = poly[(i + 1) % poly.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0);
  if (area < 0) poly = poly.reverse();
  mesh('deck wall column', { shape: 'prism', polygon: poly, z0, z1 }, M.beam);
}
for (const [face, plane, positions, top] of PILASTERS) {
  const kept = [];
  for (const s of positions) if (!kept.some((k) => Math.abs(k - s) < 48)) kept.push(s);
  for (const s of kept) iColumn(face, plane, s, FLOOR, top - BELT_H);
}
for (const [face, plane, from, to, top] of BELTS) {
  const d = face[1] === '+' ? 1 : -1;
  const [a, b] = [plane, plane + d * 6].sort((p, q) => p - q);
  const mins = face[0] === 'x' ? [a, from, top - BELT_H] : [from, a, top - BELT_H];
  const maxs = face[0] === 'x' ? [b, to, top] : [to, b, top];
  box('deck wall belt', mins, maxs, M.beam, VISUAL);
}

// ---- 2b. The deck's three crates (64-unit boxes in 1.6, one turned 45°) become the stock Nuke crate (66 x 66 x 65) ----
for (const [name, cx, cy, yaw] of [['crate north', 352, -58, 0], ['crate centre', 307, -1060, 45], ['crate west', -264, -1248, 0]]) {
  const r = yaw ? 44 : 32;
  REGIONS.push({ name, mins: [cx - r, cy - r, FLOOR - 1], maxs: [cx + r, cy + r, FLOOR + 66] });
  ops.push({ op: 'add_model', model: 'models/props/de_nuke/crate_small.vmdl', origin: [cx, cy, FLOOR], angles: [0, yaw, 0] });
}

// ---- 2c. Cantilevers over the sea, seen over the railings: knee braces under the west walkway (x -704..-592, from
// the hull at x -592), and two more struts under the south deck beside the original's one (x -148), with edge girders.
const ibeam = (w, h, t = 2.5) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, -h / 2 + t], [t / 2, -h / 2 + t], [t / 2, h / 2 - t], [w / 2, h / 2 - t], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2, h / 2 - t], [-t / 2, h / 2 - t], [-t / 2, -h / 2 + t], [-w / 2, -h / 2 + t]];
const strut = (name, a, b, w = 12, h = 16) => mesh(name, { shape: 'extrude', profile: ibeam(w, h), start: a, end: b, up: [0, 0, 1] }, M.beam, VISUAL);
for (let y = -1344; y <= -592; y += 188) strut('walkway knee brace', [-594, y, -330], [-690, y, -170]);
strut('walkway edge girder', [-698, -1360, -168], [-698, -576, -168], 10, 16);
for (const x of [-552, -352]) strut('south deck strut', [x, -1362, -520], [x, -1752, -170], 40, 24);
strut('south deck edge girder', [-704, -1864, -170], [-96, -1864, -170], 12, 20);

// ---- 3. The derrick: legs and X-bracing on the tower shaft (x 32..192, y -1808..-1600, deck -144 to the cabin at 160) ----
{
  const X0 = 32, X1 = 192, Y0 = -1808, Y1 = -1600, Z0 = FLOOR, Z1 = 160;
  const leg = (x, y) => mesh('derrick leg', { shape: 'prism', polygon: [[x - 7, y - 7], [x + 7, y - 7], [x + 7, y + 7], [x - 7, y + 7]], z0: Z0, z1: Z1 }, M.beam);
  leg(X1, Y0); leg(X1, Y1); leg(X0, Y0);
  const tube = Array.from({ length: 6 }, (_, i) => [2.2 * Math.cos((Math.PI * i) / 3), 2.2 * Math.sin((Math.PI * i) / 3)]);
  const brace = (a, b) => mesh('derrick brace', { shape: 'extrude', profile: tube, start: a, end: b, caps: true }, M.beam, VISUAL);
  const levels = [Z0, Z0 + 101, Z0 + 202, Z1];
  for (let i = 0; i < 3; i++) {
    const [za, zb] = [levels[i], levels[i + 1]];
    // east face (x = X1 + 9), south face (y = Y0 - 9): an X per bay, and a horizontal strut on top
    brace([X1 + 9, Y0, za], [X1 + 9, Y1, zb]); brace([X1 + 9, Y1, za], [X1 + 9, Y0, zb]);
    brace([X0, Y0 - 9, za], [X1, Y0 - 9, zb]); brace([X1, Y0 - 9, za], [X0, Y0 - 9, zb]);
    if (i < 2) {
      box('derrick strut', [X1 + 4, Y0, zb - 3], [X1 + 12, Y1, zb + 3], M.beam, VISUAL);
      box('derrick strut', [X0, Y0 - 12, zb - 3], [X1, Y0 - 4, zb + 3], M.beam, VISUAL);
    }
  }
}

export function write(outDir) {
  fs.writeFileSync(path.join(outDir, 'args_outside.json'), JSON.stringify({ package: 'outside', needs: [], operations: ops }));
  return ops.length;
}
if (process.argv[1] && process.argv[1].endsWith('area_outside.mjs') && process.argv[2]) console.log(`outside: ${write(process.argv[2])} ops`);
