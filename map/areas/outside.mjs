// Outside (the main deck, -144) in CS2 style, first pass (docs/design.md §7): the layout, the
// buildings and every route stay; what changes is how the deck reads.
// 1. Railings: the original's caution bars on 4x4 posts become the stock Nuke pipe railing, with one smooth clip per
//    run at the railing's height (still jumpable, as in 1.6).
// 2. Exposed steel frames on the buildings' outer walls (Vertigo): I-beam pilasters at the ends and at most 192 apart,
//    and a channel belt along each wall's top edge. Positions were measured on the original (walls rising from the
//    deck, open to the sky, deck floor in front, nothing standing against the wall there).
// 3. The derrick: corner legs and X-bracing on the tower shaft, so it reads as a derrick, not a box (sightlines kept).
// Usage: node map/areas/outside.mjs <out dir>   → args_outside.json; REGIONS lists the original cells it replaces.
import fs from 'node:fs';
import path from 'node:path';

const M = {
  beam: 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_beams_rusted_01.vmat',
  steelDark: 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_beams_rusted_01.vmat',
  yellow: 'materials/mcp/rig_paint_yellow/rig_paint_yellow.vmat',
  orange: 'materials/mcp/rig_heli_orange/rig_heli_orange.vmat',
  white: 'materials/mcp/rig_paint_white/rig_paint_white.vmat',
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
// Caged bulkhead lamps on the deckhouse walls (every real rig lights its decks from the module walls): in every other
// bay between the columns, on walls at least 120 tall, 130 over the deck (above the pipe runs, out of reach of a
// jump), with a small warm light. Visual, non-solid fittings.
{
  const LAMP = 'models/de_overpass/lights/industrial_lights/cage_light_wall_1_lit.vmdl';
  const cols = new Map();
  for (const [face, plane, positions] of PILASTERS) cols.set(face + plane, [...(cols.get(face + plane) || []), ...positions]);
  for (const [face, plane, from, to, top] of BELTS) {
    if (top - FLOOR < 120) continue;
    const d = face[1] === '+' ? 1 : -1;
    const at = [...new Set((cols.get(face + plane) || []).filter((c) => c >= from - 1 && c <= to + 1))].sort((p, q) => p - q);
    const bays = at.slice(1).map((c, i) => [at[i], c]).filter(([p, q]) => q - p >= 96);
    const yaw = face === 'x+' ? -90 : face === 'x-' ? 90 : face === 'y+' ? 0 : 180;
    bays.forEach(([p, q], i) => {
      if (i % 2) return;
      const m = Math.round((p + q) / 2), z = Math.min(FLOOR + 130, top - 20);
      const P = (out) => (face[0] === 'x' ? [plane + d * out, m, z] : [m, plane + d * out, z]);
      ops.push({ op: 'add_model', model: LAMP, origin: P(0.5), angles: [0, yaw, 0], keyvalues: { solid: 0 } });
      ops.push({ op: 'add_light', kind: 'wall', origin: P(12).map((v, k) => (k === 2 ? v - 6 : v)), temperature: 3200, brightness: 'dim', range: 320, model: false });
    });
  }
}
for (const [face, plane, from, to, top] of BELTS) {
  const d = face[1] === '+' ? 1 : -1;
  const [a, b] = [plane, plane + d * 6].sort((p, q) => p - q);
  const mins = face[0] === 'x' ? [a, from, top - BELT_H] : [from, a, top - BELT_H];   // the top 1 under the cladding's, never in its plane
  const maxs = face[0] === 'x' ? [b, to, top - 1] : [to, b, top - 1];
  box('deck wall belt', mins, maxs, M.beam, VISUAL);
}

// Pipe runs on brackets along the longest walls (real rigs carry piping between modules): two pipes, 100 and 112
// above the deck, standing 12 and 22 off the wall (outside the columns). Visual only, above a standing player's head.
const PIPE_WALLS = [
  ['x-', -592, -1192, -576], ['x-', 192, -944, -288], ['y-', -960, 192, 644], ['y-', -1200, -592, -96],
  ['x+', 48, -568, -288], ['x+', 888, -720, -320], ['y+', -272, 192, 640],
];
{
  const tube = (r) => Array.from({ length: 8 }, (_, i) => [r * Math.cos((Math.PI * i) / 4), r * Math.sin((Math.PI * i) / 4)]);
  for (const [face, plane, from, to] of PIPE_WALLS) {
    const d = face[1] === '+' ? 1 : -1, P = (out, s, z) => (face[0] === 'x' ? [plane + d * out, s, z] : [s, plane + d * out, z]);
    const [a, b] = [from + 16, to - 16];
    mesh('deck pipe', { shape: 'extrude', profile: tube(3.5), start: P(12, a, FLOOR + 100), end: P(12, b, FLOOR + 100), caps: true }, M.yellow, VISUAL);
    mesh('deck pipe', { shape: 'extrude', profile: tube(5), start: P(22, a, FLOOR + 112), end: P(22, b, FLOOR + 112), caps: true }, M.steelDark, VISUAL);
    for (let s = a; s <= b; s += 128) {
      for (const z of [FLOOR + 93, FLOOR + 104]) {
        const [p, q] = [P(0, s - 1.5, z), P(28, s + 1.5, z + 3)];
        box('deck pipe bracket', p.map((v, i) => Math.min(v, q[i])), p.map((v, i) => Math.max(v, q[i])), M.beam, VISUAL);
      }
    }
  }
}

// ---- 2b. The deck's three crates (64-unit boxes in 1.6, one turned 45°) become the stock Nuke crate (66 x 66 x 65) ----
for (const [name, cx, cy, yaw] of [['crate north', 352, -58, 0], ['crate centre', 307, -1060, 45], ['crate west', -264, -1248, 0]]) {
  const r = yaw ? 44 : 32;
  REGIONS.push({ name, mins: [cx - r, cy - r, FLOOR - 1], maxs: [cx + r, cy + r, FLOOR + 66] });
  ops.push({ op: 'add_model', model: 'models/props/de_nuke/crate_small.vmdl', origin: [cx, cy, FLOOR], angles: [0, yaw, 0] });
}

// ---- 2b'. Cover on the VIP's last run (docs/design.md §2: the Tower sees the whole finish). From the Tower top
// (128, -1706, 212) the east deck x 800..1400, y -450..-1150 is in view, and the run to the helipad ramp (x 1408..1536,
// foot at y -752) crosses all of it. Two large Nuke crates (96: too tall to jump onto, tall enough to hide a crouched
// player at that range; a 50-tall piece hides nothing from 420 above) stand on the open lane 300 apart: each hides
// its north and east sides, the side toward the ramp, so the run has two stops; the ramp itself stays in view.
for (const [cx, cy, yaw] of [[950, -944, 0], [1250, -800, 15]]) {
  ops.push({ op: 'add_model', model: 'models/props/de_nuke/crate_large.vmdl', origin: [cx, cy, FLOOR], angles: [0, yaw, 0] });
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

// ---- 4. What real rigs have (docs/design.md §4), placed out of reach so no route or perch is added ----
{
  const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b) => a.map((v, i) => v + b[i]), mul = (a, k) => a.map((v) => v * k);
  const norm = (a) => mul(a, 1 / Math.hypot(...a));
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const tubeP = (r, n = 6) => Array.from({ length: n }, (_, i) => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n)]);
  const rod = (name, a, b, r, mat = M.beam) => mesh(name, { shape: 'extrude', profile: tubeP(r), start: a, end: b, caps: true }, mat, VISUAL);

  // 4a. Flare boom off the west end: a triangular lattice from the hull under the walkway, rising west, flame at the tip.
  // Visual only: a player jumping off the walkway falls through it into the sea, as off any edge in 1.6.
  // A triangular lattice boom from base to tip (two chords along s, one along u), bays of about 96.
  const lattice = (name, base, tip, s, half, rise, mat) => {
    const d = norm(sub(tip, base)), u = norm(cross(d, s));
    const L = Math.hypot(...sub(tip, base)), n = Math.max(2, Math.round(L / 96));
    const chord = (k) => [add(base, mul(s, half)), add(base, mul(s, -half)), add(base, mul(u, rise))][k];
    const at = (k, t) => add(chord(k), mul(d, L * t));
    for (let k = 0; k < 3; k++) rod(`${name} chord`, at(k, 0), at(k, 1), 3.2, mat);
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      for (let k = 0; k < 3; k++) rod(`${name} lacing`, at(k, t0), at((k + 1) % 3, t1), 1.6, mat);
      for (let k = 0; k < 3; k++) rod(`${name} frame`, at(k, t1), at((k + 1) % 3, t1), 1.6, mat);
    }
    return u;
  };
  const base = [-594, -980, -420], tip = [-1350, -980, 20];
  const u = lattice('flare boom', base, tip, [0, 1, 0], 28, 44, M.yellow);
  const top = add(tip, mul(u, 22));
  mesh('flare tip', { shape: 'cylinder', center: [top[0], top[1]], radius: 10, z0: top[2] - 10, z1: top[2] + 36, sides: 10 }, M.steelDark, VISUAL);
  ops.push({ op: 'add_fx', effect: 'fire_large', origin: [top[0], top[1], top[2] + 40], name: 'flare_flame', start: true, light: true });

  // 4b. Pedestal crane on the south-east hull, below the deck edge, boom resting out over the sea. Its cab top is
  // 98 above the deck and 50 out from the rail: out of jump reach.
  const P = [1290, -1200];
  mesh('crane pedestal', { shape: 'cylinder', center: P, radius: 40, z0: -400, z1: -150, sides: 16 }, M.yellow);
  mesh('crane pedestal ring', { shape: 'cylinder', center: P, radius: 46, z0: -158, z1: -149, sides: 16 }, M.steelDark);
  ops.push({ op: 'add_model', model: 'models/props/de_nuke/hr_nuke/nuke_crane_cab/nuke_crane_cab.vmdl', origin: [P[0], P[1], -150 + 47], angles: [0, -60, 0] });
  // The boom: a lattice rising 30° south-south-east from the cab's foot, out over the sea, with a hook line. Visual only.
  const yaw = (-60 * Math.PI) / 180, dir = [Math.cos(yaw), Math.sin(yaw), 0], side = [-Math.sin(yaw), Math.cos(yaw), 0];
  const boomBase = [P[0] + dir[0] * 30, P[1] + dir[1] * 30, -110];
  const boomTip = [boomBase[0] + dir[0] * 620, boomBase[1] + dir[1] * 620, -110 + 360];
  lattice('crane boom', boomBase, boomTip, side, 20, 30, M.yellow);
  // The hook line and block hang from the boom tip and sway slightly: two rotating doors hinged on the tip, swinging
  // 2 degrees at 0.8 deg/s, each end held half a second; each door's own end outputs send it back (no script). Out over the sea,
  // out of reach, so their collision never meets a player.
  const T = boomTip.map((v) => Math.round(v));
  const sway = (name, mins, maxs) => {
    ops.push({ op: 'add_door', targetname: name, kind: 'rotate', mins, maxs, hinge: T, axis: 'x', rotation: 2, speed: 0.8, open_by: 'script', stay_open: true, texture: M.steelDark });
    ops.push({ op: 'connect', from: name, output: 'OnFullyClosed', target: name, input: 'Open', delay: 0.5 });
    ops.push({ op: 'connect', from: name, output: 'OnFullyOpen', target: name, input: 'Close', delay: 0.5 });
    for (const output of ['OnMapSpawn', 'OnMultiNewRound']) ops.push({ op: 'connect', from: 'crane_hook_start', output, target: name, input: 'Open' });
  };
  ops.push({ op: 'add_entity', classname: 'logic_auto', origin: [T[0], T[1], -300], keyvalues: { targetname: 'crane_hook_start' } });
  sway('crane_hook_line', [T[0] - 1, T[1] - 1, -260], [T[0] + 1, T[1] + 1, T[2]]);
  sway('crane_hook_block', [T[0] - 8, T[1] - 8, -284], [T[0] + 8, T[1] + 8, -260]);

  // 4c. Lifeboats under the quarters (the north block, the CT and VIP start): two enclosed boats on davits on its
  // outer north wall, over the sea. Visual only.
  for (const cx of [70, 470]) {
    const y = 472, z = -70;
    mesh('lifeboat hull', { shape: 'revolve', origin: [cx - 150, y, z], axis: [1, 0, 0], segments: 16, profile: [[0, 0], [26, 10], [44, 50], [48, 150], [44, 250], [26, 290], [0, 300]] }, M.orange, VISUAL);
    mesh('lifeboat canopy', { shape: 'box', mins: [cx - 90, y - 30, z + 40], maxs: [cx + 70, y + 30, z + 56] }, M.white, VISUAL);
    for (const dx of [-110, 110]) {
      rod('lifeboat davit', [cx + dx, 402, z + 40], [cx + dx, 430, z + 120], 4, M.yellow);
      rod('lifeboat davit arm', [cx + dx, 430, z + 120], [cx + dx, y, z + 110], 4, M.yellow);
      rod('lifeboat fall', [cx + dx, y, z + 110], [cx + dx * 0.8, y, z + 44], 0.8, M.steelDark);
    }
  }
}

export function write(outDir) {
  fs.writeFileSync(path.join(outDir, 'args_outside.json'), JSON.stringify({ package: 'outside', needs: [], operations: ops }));
  return ops.length;
}
if (process.argv[1] && process.argv[1].endsWith('outside.mjs') && process.argv[2]) console.log(`outside: ${write(process.argv[2])} ops`);
