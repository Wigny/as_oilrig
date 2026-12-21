// The helipad area of the remake (docs/design.md §7), in CS2 style: the original's layout kept
// (pad outline and height -36, the wide ramp from the west rising south, the landing, the escape beside the helicopter),
// rebuilt as an offshore helideck: a thin deck on girders and diagonal struts, an edge beam, an outward safety net
// with edge lights, markings (perimeter line, touchdown circle, H), steel stairs and pipe railings.
// Fixes from docs/design.md §2 (one zone Ts reach first): a second way up (steel stair from the main deck's north strip) and a wider escape zone.
// Usage: node map/areas/helipad.mjs <out dir>   → args_helipad.json
import fs from 'node:fs';
import path from 'node:path';

const M = {
  deckTop: 'materials/mcp/rig_deck_green/rig_deck_green.vmat',
  steel: 'materials/metal/hr_metal/hr_metal_panel_001.vmat',
  steelDark: 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_beams_rusted_01.vmat',
  deck: 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_treadplate_01.vmat',
  grate: 'materials/metal/hr_metal/hr_metal_floor_001.vmat',
  net: 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_grate_rusted_01.vmat',
  beam: 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_beams_rusted_01.vmat',
  hazard: 'materials/props/hazardstrip001a.vmat',
  yellow: 'materials/mcp/rig_paint_yellow/rig_paint_yellow.vmat',
  white: 'materials/mcp/rig_paint_white/rig_paint_white.vmat',
  orange: 'materials/mcp/rig_heli_orange/rig_heli_orange.vmat',
  glass: 'materials/mcp/ref_glass/ref_glass.vmat',
  light: 'materials/mcp/rig_light_green/rig_light_green.vmat',
  trigger: 'materials/tools/toolstrigger.vmat',
  clip: 'materials/tools/toolsplayerclip.vmat',
};
const RAIL = (n) => `models/props/de_nuke/hr_nuke/metal_railing_001/metal_railing_001_${n}.vmdl`;
const VISUAL = { physicsType: 'none' };
const ops = [];
const mesh = (name, shape, material, options, ref) => ops.push({ op: 'add_mesh', ...(ref ? { ref } : {}), name, shape, material, ...(options ? { options } : {}) });
const box = (name, mins, maxs, material, options, ref) => mesh(name, { shape: 'box', mins, maxs }, material, options, ref);

// The area this package replaces in the original (cells whose centre lies inside are dropped).
export const REGION = { name: 'helipad', mins: [1400, -890, -390], maxs: [2040, -100, 120] };

const TOP = -36;
// The pad's outline (the original's, counter-clockwise from the south-west corner); the west edge is the access side.
const PAD = [[1536, -880], [1756, -880], [2032, -752], [2032, -224], [1756, -112], [1536, -112]];
const CENTRE = [1800, -496];

// Offset a counter-clockwise polygon (closed) or polyline (open) by d: + outward, - inward.
function offset(pts, d, closed) {
  const n = pts.length;
  const edges = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const nx = (b[1] - a[1]) / len, ny = -(b[0] - a[0]) / len; // outward normal of a CCW edge
    edges.push([[a[0] + nx * d, a[1] + ny * d], [b[0] + nx * d, b[1] + ny * d]]);
  }
  const meet = (e, f) => {
    const [p, p2] = e, [q, q2] = f;
    const r = [p2[0] - p[0], p2[1] - p[1]], s = [q2[0] - q[0], q2[1] - q[1]];
    const den = r[0] * s[1] - r[1] * s[0];
    if (Math.abs(den) < 1e-9) return p2;
    const t = ((q[0] - p[0]) * s[1] - (q[1] - p[1]) * s[0]) / den;
    return [p[0] + r[0] * t, p[1] + r[1] * t];
  };
  const out = [];
  if (closed) for (let i = 0; i < n; i++) out.push(meet(edges[(i - 1 + n) % n], edges[i]));
  else {
    out.push(edges[0][0]);
    for (let i = 1; i < edges.length; i++) out.push(meet(edges[i - 1], edges[i]));
    out.push(edges[edges.length - 1][1]);
  }
  return out.map((p) => p.map((v) => Math.round(v * 100) / 100));
}
const ring = (c, r, n = 48) => Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos((2 * Math.PI * i) / n), c[1] + r * Math.sin((2 * Math.PI * i) / n)]);
// A flat open surface (paint) 1 unit above the deck: outer ring with an optional hole, both counter-clockwise.
function paint(name, outer, hole, material) {
  const vertices = [...outer.map((p) => [p[0], p[1], TOP + 1]), ...(hole ?? []).map((p) => [p[0], p[1], TOP + 1])];
  const face = { vertices: outer.map((_, i) => i) };
  if (hole) face.holes = [hole.map((_, i) => outer.length + hole.length - 1 - i)];
  mesh(name, { shape: 'mesh', solid: false, vertices, faces: [face] }, material);
}
const tube = (r, n = 8) => Array.from({ length: n }, (_, i) => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n)]);
// I-beam profile (lateral x, up y), top flange at y = 0.
const ibeam = (w, h, t = 2.5) => [[-w / 2, -h], [w / 2, -h], [w / 2, -h + t], [t / 2, -h + t], [t / 2, -t], [w / 2, -t], [w / 2, 0], [-w / 2, 0], [-w / 2, -t], [-t / 2, -t], [-t / 2, -h + t], [-w / 2, -h + t]];

// ---- A. The helideck ----
mesh('helideck plate', { shape: 'prism', polygon: PAD, z0: TOP - 14, z1: TOP }, M.steel, null, 'pad');
ops.push({ op: 'texture_faces', id: '@pad', faces: 'top', material: M.deckTop });
// Edge beam all around, 1 unit proud of the plate so the two side faces never share a plane.
mesh('helideck edge beam', { shape: 'extrude', profile: [[-1, -40], [10, -40], [10, -1], [-1, -1]], path: PAD.map((p) => [p[0], p[1], TOP]), closed: true }, M.beam);
// Girders under the deck (east-west) and cross beams (north-south).
for (const [y, x1] of [[-784, 1950], [-496, 2020], [-208, 1950]]) mesh('helideck girder', { shape: 'extrude', profile: ibeam(16, 30), start: [1546, y, TOP - 14.5], end: [x1, y, TOP - 14.5] }, M.beam, VISUAL);
for (const [x, y0, y1] of [[1640, -870, -122], [1800, -860, -150], [1960, -778, -200]]) mesh('helideck cross beam', { shape: 'extrude', profile: ibeam(12, 22), start: [x, y0, TOP - 15], end: [x, y1, TOP - 15] }, M.beam, VISUAL);
// Diagonal struts from the hull to the girders, as the original's two plus one in the middle.
for (const y of [-145, -496, -849]) mesh('helideck strut', { shape: 'extrude', profile: ibeam(18, 24, 3).map(([a, b]) => [a, b + 12]), start: [1548, y, -380], end: [1790, y, TOP - 40], up: [0, 0, 1] }, M.beam);
// The pad's west face under the deck: a plated skirt, so nobody walks under the helideck from the ramp.
box('helideck skirt', [1536, -880, -192], [1546, -112, TOP - 14], M.steelDark);
box('helideck skirt band', [1535, -880, TOP - 24], [1536, -112, TOP - 14], M.hazard, VISUAL);

// ---- B. Safety net, edge lights and the barrier (all edges but the west access side) ----
const NETPATH = PAD; // open polyline from the south-west corner round to the north-west corner
const netIn = offset(NETPATH, 1, false), netOut = offset(NETPATH, 62, false);
for (let i = 0; i < NETPATH.length - 1; i++) {
  const a = netIn[i], b = netIn[i + 1], c = netOut[i + 1], d = netOut[i];
  const z0 = TOP - 6, z1 = TOP + 4; // rises 10 units outward
  const v = [[...a, z0], [...b, z0], [...c, z1], [...d, z1], [...a, z0 - 1], [...b, z0 - 1], [...c, z1 - 1], [...d, z1 - 1]];
  mesh('helideck net', { shape: 'mesh', vertices: v, faces: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] }, M.net, VISUAL);
}
mesh('helideck net frame', { shape: 'extrude', profile: tube(1.6), path: netOut.map((p) => [p[0], p[1], TOP + 4]), caps: true }, M.steel, VISUAL);
for (let i = 0; i < NETPATH.length; i++) {
  const [x, y] = netOut[i];
  mesh('helideck net bracket', { shape: 'extrude', profile: tube(1.4, 6), start: [NETPATH[i][0], NETPATH[i][1], TOP - 8], end: [x, y, TOP + 3], caps: true }, M.steel, VISUAL);
}
// The net reads as the edge: an invisible player barrier stands on it (no falls into the sea from the helideck).
mesh('helideck barrier', { shape: 'extrude', profile: [[-2, 0], [0, 0], [0, 64], [-2, 64]], path: NETPATH.map((p) => [p[0], p[1], TOP]), caps: true }, M.clip);
for (let i = 0; i < NETPATH.length - 1; i++) {
  const [a, b] = [NETPATH[i], NETPATH[i + 1]];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(1, Math.round(len / 110));
  const [nx, ny] = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len];
  for (let k = 0; k <= n; k++) {
    if (k === n && i < NETPATH.length - 2) continue;
    const t = k / n, cx = a[0] + (b[0] - a[0]) * t - nx * 6, cy = a[1] + (b[1] - a[1]) * t - ny * 6;
    box('helideck edge light', [cx - 2.5, cy - 2.5, TOP], [cx + 2.5, cy + 2.5, TOP + 3], M.light, VISUAL);
  }
}

// ---- C. Markings ----
paint('helideck perimeter line', offset(PAD, -6, true), offset(PAD, -14, true), M.white);
paint('helideck touchdown circle', ring(CENTRE, 150), ring(CENTRE, 134), M.yellow);
{
  const [cx, cy] = CENTRE;
  const h = [[-42, -60], [-24, -60], [-24, -9], [24, -9], [24, -60], [42, -60], [42, 60], [24, 60], [24, 9], [-24, 9], [-24, 60], [-42, 60]];
  paint('helideck H', h.map(([x, y]) => [cx + x, cy + y]), null, M.white);
}

// ---- D. The main deck block north of the ramp, the landing and the ramp ----
box('helipad deck block', [1392, -720, -384], [1536, -112, -146], M.steel);
box('helipad deck block top', [1392, -720, -146], [1536, -112, -144], M.deck);
box('helipad landing base', [1408, -880, -368], [1536, -720, -144], M.steel);
box('helipad landing', [1408, -880, -144], [1536, -752, TOP], M.steel, null, 'landing');
ops.push({ op: 'texture_faces', id: '@landing', faces: 'top', material: M.grate });
mesh('helipad ramp', { shape: 'wedge', mins: [1408, -752, -144], maxs: [1536, -272, TOP], rise: '-y' }, M.grate);
{ // hazard band at the ramp's foot, on the slope
  const s = (TOP + 144) / 480, z = (y) => -144 + (-272 - y) * s + 1;
  mesh('helipad ramp hazard band', { shape: 'mesh', solid: false, vertices: [[1408, -290, z(-290)], [1536, -290, z(-290)], [1536, -272, z(-272)], [1408, -272, z(-272)]], faces: [[0, 1, 2, 3]] }, M.hazard);
}

// ---- E. Steel stair from the main deck's north strip up the pad's west face (fix: second way up) ----
{
  const x0 = 1400, x1 = 1536, y0 = -262, y1 = -150, z0 = -144, n = 8, run = (x1 - x0) / n, rise = (TOP - z0) / n;
  for (let i = 1; i <= n; i++) box('helipad stair tread', [x0 + (i - 1) * run, y0 + 4, z0 + i * rise - 3], [Math.min(x1, x0 + i * run + 2), y1 - 4, z0 + i * rise], M.grate, VISUAL);
  for (const y of [y0 + 2, y1 - 2]) mesh('helipad stair stringer', { shape: 'extrude', profile: [[-2, -12], [2, -12], [2, 2], [-2, 2]], start: [x0 - 8, y, z0 - 6], end: [x1, y, TOP - 2], up: [0, 0, 1] }, M.beam, VISUAL);
  for (const y of [y0 + 2, y1 - 2]) {
    mesh('helipad stair handrail', { shape: 'extrude', profile: tube(1.3), path: [[x0, y, z0 + 38], [x1, y, TOP + 38], [x1 + 24, y, TOP + 38]], caps: true }, M.yellow, VISUAL);
    for (const x of [x0 + 2, (x0 + x1) / 2, x1 - 2]) {
      const zs = z0 + ((x - x0) / (x1 - x0)) * (TOP - z0);
      mesh('helipad stair post', { shape: 'extrude', profile: tube(1.2), start: [x, y, zs], end: [x, y, zs + 38], caps: true }, M.yellow, VISUAL);
    }
  }
  // Collision: one smooth clip ramp over the treads (the CS2 way: no stepping jitter, nothing to snag).
  mesh('helipad stair clip', { shape: 'wedge', mins: [x0, y0, z0], maxs: [x1, y1, TOP], rise: '+x' }, M.clip);
}

// ---- F. Pipe railings (stock Nuke railing, 42 tall) where the original had rails, with smooth clip ----
function rail(name, x0, x1, y, z) {
  let x = x0;
  for (const len of [512, 256, 128, 64, 32, 16]) while (x1 - x >= len - 0.5) { ops.push({ op: 'add_model', model: RAIL(len), origin: [x + 2, y, z], angles: [0, 0, 0] }); x += len; }
  box(`${name} clip`, [x0, y - 2, z], [x1, y + 2, z + 64], M.clip);
}
rail('landing south rail', 1408, 1536, -879, TOP);
rail('main deck north rail', 1392, 1536, -113, -144);

// ---- G. Escape zone (wider than the original's 68 x 127 box): a strip along the helicopter's west side ----
const zone = { mins: [1580, -560, TOP], maxs: [1700, -260, TOP + 128] };
ops.push({ op: 'add_brush_entity', classname: 'trigger_multiple', shape: { shape: 'box', ...zone }, material: M.trigger, keyvalues: { targetname: 'vip_escape', spawnflags: '1', wait: '0.1' } });
ops.push({ op: 'add_entity', classname: 'radar_element', origin: [1640, -410, TOP + 8], keyvalues: { targetname: 'vip_escape_radar', element_type: '0', element_color: '6', team_filter: '0' } });
ops.push({ op: 'add_entity', classname: 'point_nav_walkable', origin: [1640, -700, TOP + 1] });

// ---- H. The helicopter (stand-in until a model exists: needs Blender), where the original's stood, nose north ----
{
  const X = 1760, Y = -600, Z = 30;
  mesh('helicopter fuselage', { shape: 'revolve', origin: [X, Y, Z], axis: [0, 1, 0], segments: 20, profile: [[0, 0], [34, 8], [50, 40], [56, 120], [56, 300], [46, 384], [26, 424], [0, 436]] }, M.orange, null, 'heli');
  ops.push({ op: 'texture_faces', id: '@heli', faces: { mins: [X - 80, Y - 10, Z - 80], maxs: [X + 80, Y + 450, Z - 18] }, material: M.white });
  ops.push({ op: 'texture_faces', id: '@heli', faces: { mins: [X - 80, Y + 330, Z + 6], maxs: [X + 80, Y + 450, Z + 80] }, material: M.glass });
  mesh('helicopter tail boom', { shape: 'revolve', origin: [X, Y + 10, Z + 26], axis: [0, -1, 0], segments: 12, profile: [[0, 0], [20, 0], [15, 130], [8, 250], [0, 256]] }, M.orange);
  mesh('helicopter tail fin', { shape: 'prism', axis: 'x', polygon: [[Y - 236, Z + 30], [Y - 196, Z + 30], [Y - 226, Z + 120], [Y - 256, Z + 120]].map(([y, z]) => [y, z]), z0: X - 3, z1: X + 3 }, M.orange, VISUAL);
  mesh('helicopter tail rotor', { shape: 'revolve', origin: [X + 5, Y - 236, Z + 100], axis: [1, 0, 0], segments: 16, profile: [[0, 0], [28, 0], [28, 2], [0, 2]] }, M.steelDark, VISUAL);
  mesh('helicopter mast', { shape: 'cylinder', center: [X, Y + 180], radius: 7, z0: Z + 52, z1: Z + 76, sides: 12 }, M.steelDark, VISUAL);
  mesh('helicopter hub', { shape: 'cylinder', center: [X, Y + 180], radius: 15, z0: Z + 74, z1: Z + 82, sides: 12 }, M.steelDark, VISUAL);
  for (const a of [45, 135, 225, 315]) {
    const r = (a * Math.PI) / 180;
    mesh('helicopter blade', { shape: 'extrude', profile: [[-6, -1], [6, -1], [6, 1], [-6, 1]], start: [X + 14 * Math.cos(r), Y + 180 + 14 * Math.sin(r), Z + 78], end: [X + 330 * Math.cos(r), Y + 180 + 330 * Math.sin(r), Z + 74], up: [0, 0, 1] }, M.steelDark, VISUAL);
  }
  for (const s of [-1, 1]) {
    const sx = X + s * 54;
    mesh('helicopter skid', { shape: 'extrude', profile: tube(2.6), path: [[sx, Y + 40, TOP + 3], [sx, Y + 370, TOP + 3], [sx, Y + 392, TOP + 14]], caps: true }, M.steelDark, VISUAL);
    for (const dy of [110, 290]) mesh('helicopter skid strut', { shape: 'extrude', profile: tube(2.2), start: [sx, Y + dy, TOP + 4], end: [X + s * 38, Y + dy, Z - 30], caps: true }, M.steelDark, VISUAL);
  }
}

const outDir = process.argv[1] && process.argv[1].endsWith('helipad.mjs') ? process.argv[2] : null;
if (outDir) {
  fs.writeFileSync(path.join(outDir, 'args_helipad.json'), JSON.stringify({ package: 'helipad', needs: [], operations: ops }));
  console.log(`helipad: ${ops.length} ops; region ${JSON.stringify(REGION)}`);
}
