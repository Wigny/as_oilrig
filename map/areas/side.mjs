// Side, the upper compartment (docs/design.md §7), rebuilt in CS2 style as a pump room. The layout is the original's:
// south room x 328..632 y -1800..-1496 and north room y -1488..-1368, floor -256, ceiling -120; the west door to the
// outer walkway (y -1712..-1648, 88 high), the door between the rooms (x 560..624), the upper duct's mouth in the
// north wall (kept as the original and fixes.mjs leave it). What changes is how it reads: lined walls (dark lower band,
// painted panels above), steel columns and ceiling ribs, door frames, a pipe run with a valve, an electrical cabinet,
// fluorescent lights, walkway lines on the floor.
// Collision (docs/decisions.md): walls, columns and the cabinet are solid and flush; pipes, ribs, frames, lights and
// signs are visual only, so nothing up high or on a door's edge catches a player.
// Usage: imported by map/build.mjs → args_side.json; REGION is the original block it replaces.
import fs from 'node:fs';
import path from 'node:path';

const M = {
  hull: 'materials/metal/hr_metal/hr_metal_panel_001.vmat',
  roof: 'materials/de_train/hr_train_s2/hrts2_blend_roofmetal01_roofmetal01rusted.vmat',
  floor: 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_treadplate_01.vmat',
  panel: 'materials/de_train/hr_train_s2/metal/hrts2_metal_panelling_02_paint.vmat',
  band: 'materials/de_train/hr_train_s2/hrts2_blend_metalpanelling01-painted_green_stripe.vmat',
  ceiling: 'materials/metal/hr_metal/hr_metal_panel_001.vmat',
  beam: 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_beams_rusted_01.vmat',
  steelDark: 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_beams_rusted_01.vmat',
  yellow: 'materials/mcp/rig_paint_yellow/rig_paint_yellow.vmat',
  motor: 'materials/metal/hr_metal/hr_metal_panel_002.vmat',
  casing: 'materials/de_train/hr_train_s2/metal/hrts2_metal_panelling_01_paint.vmat',
  hazard: 'materials/props/hazardstrip001a.vmat',
};
const PIPE = 'models/props/de_nuke/hr_nuke/metal_pipe_001/';
const VISUAL = { physicsType: 'none' };
const NOSOLID = { solid: 0 };
const ops = [];
const box = (name, mins, maxs, material, options) => ops.push({ op: 'add_mesh', name, shape: { shape: 'box', mins, maxs }, material, ...(options ? { options } : {}) });
const model = (model, origin, angles, solid = true) => ops.push({ op: 'add_model', model, origin, angles, ...(solid ? {} : { keyvalues: NOSOLID }) });

// Cells whose centre lies inside are dropped from the original. The north wall (y -1368..-1344, the duct's mouth)
// is outside: it stays the original's, as reshaped by fixes.mjs.
export const REGIONS = [
  { name: 'side upper', mins: [320, -1808, -368], maxs: [640, -1368, 40] },
  // The machine on the lower walkway (its base plate, housings, feet and the pipe running north over the edge).
  { name: 'side lower machine', mins: [428, -1042, -366], maxs: [528, -730, -280] },
];

const F = -256, C = -120;           // floor and ceiling of both rooms
const DOOR_TOP = -168;
const LINE = 2, BAND = 3, BAND_H = 48; // lining thickness (upper panels, lower band) and band height

// ---- 1. Shell: floor, outer walls, roof, the partition (the original's sizes) ----
box('side floor', [320, -1808, -368], [640, -1344, F], M.floor);
box('side south wall', [320, -1808, F], [640, -1800, C], M.hull);
box('side east wall south', [632, -1800, F], [640, -1496, 16], M.hull);
box('side east wall north', [632, -1496, F], [640, -1360, C], M.hull);
box('side west wall south', [320, -1800, F], [328, -1712, C], M.hull);
box('side west door head', [320, -1712, DOOR_TOP], [328, -1648, C], M.hull);
box('side west wall north', [320, -1648, F], [328, -1368, C], M.hull);
box('side roof south', [320, -1808, C], [632, -1496, 32], M.roof);
box('side roof north', [320, -1496, C], [640, -1360, 32], M.roof);
box('side partition', [328, -1496, F], [560, -1488, C], M.hull);
box('side partition door head', [560, -1496, DOOR_TOP], [624, -1488, C], M.hull);
box('side partition jamb', [624, -1496, F], [632, -1488, C], M.hull);

// ---- 2. Linings: each room face gets a lower band (3 thick, 48 high) and panels above (2 thick), solid and flush ----
// face: [axis of the face's normal (0 = x, 1 = y), plane, inward sign, from, to (along the other axis), door gaps]
const ROOMS = {
  south: { x: [328, 632], y: [-1800, -1496] },
  north: { x: [328, 632], y: [-1488, -1368] },
};
const FACES = [
  ['south room west', 0, 328, +1, -1800, -1496, [[-1712, -1648]]],
  ['south room east', 0, 632, -1, -1800, -1496, []],
  ['south room south', 1, -1800, +1, 328, 632, []],
  ['south room north', 1, -1496, -1, 328, 632, [[560, 624]]],
  ['north room west', 0, 328, +1, -1488, -1368, []],
  ['north room east', 0, 632, -1, -1488, -1368, []],
  ['north room south', 1, -1488, +1, 328, 632, [[560, 624]]],
  ['north room north', 1, -1368, -1, 328, 632, [[356, 404, -160]]],
];
const faceBox = (name, ax, plane, dir, a, b, depth, z0, z1, mat) => {
  const p0 = dir > 0 ? plane : plane - depth, p1 = dir > 0 ? plane + depth : plane;
  if (ax === 0) box(name, [p0, a, z0], [p1, b, z1], mat);
  else box(name, [a, p0, z0], [b, p1, z1], mat);
};
for (const [name, ax, plane, dir, from, to, gaps] of FACES) {
  // Linings stop short of the corners by the other face's band so the two don't overlap.
  const a = from + BAND, b = to - BAND;
  const pieces = [];
  let cur = a;
  for (const [g0, g1] of gaps) { pieces.push([cur, g0, true]); cur = g1; }
  pieces.push([cur, b, true]);
  for (const [p, q] of pieces) {
    if (q - p < 1) continue;
    faceBox(`${name} band`, ax, plane, dir, p, q, BAND, F, F + BAND_H, M.band);
    faceBox(`${name} panels`, ax, plane, dir, p, q, LINE, F + BAND_H, C, M.panel);
  }
  // Above a door the panels continue over the opening, from the door's top.
  // Above an opening the panels continue over it, from its top (a door's, or the duct mouth's).
  for (const [g0, g1, top = DOOR_TOP] of gaps) faceBox(`${name} over opening`, ax, plane, dir, g0, g1, LINE, top, C, M.panel);
}
// Ceilings: perforated panels 2 below the roof (134 above the floor).
for (const [k, r] of Object.entries(ROOMS)) box(`${k} room ceiling`, [r.x[0], r.y[0], C - 2], [r.x[1], r.y[1], C], M.ceiling);

// ---- 3. Structure: steel columns on the walls (solid, flush, full height), ceiling ribs (visual) ----
// [x, y, wall normal axis, inward sign]
const COLUMNS = [
  [632, -1700, 0, -1], [632, -1600, 0, -1], [632, -1430, 0, -1],
  [328, -1580, 0, +1], [328, -1430, 0, +1],
  [430, -1800, 1, +1], [530, -1800, 1, +1],
  [450, -1496, 1, -1],
];
for (const [x, y, ax, dir] of COLUMNS) {
  const d = 6, w = 10;
  if (ax === 0) box('side column', [dir > 0 ? x : x - d, y - w / 2, F], [dir > 0 ? x + d : x, y + w / 2, C - 2], M.beam);
  else box('side column', [x - w / 2, dir > 0 ? y : y - d, F], [x + w / 2, dir > 0 ? y + d : y, C - 2], M.beam);
}
for (const y of [-1700, -1600, -1430]) box('side ceiling rib', [328 + LINE, y - 4, C - 6], [632 - LINE, y + 4, C - 2], M.beam, VISUAL);

// ---- 4. Door frames: steel jambs and head standing 2 off each wall face (visual) ----
const frame = (ax, plane, a, b) => {
  for (const s of [-1, 1]) {
    const p0 = s < 0 ? plane - 2 : plane, p1 = s < 0 ? plane : plane + 2;
    const E = 0.5;   // the frame stands this far into the opening, so it never shares a plane with the lining's ends
    const parts = [[a - 4, a + E, F, DOOR_TOP + 4], [b - E, b + 4, F, DOOR_TOP + 4], [a - 4, b + 4, DOOR_TOP - E, DOOR_TOP + 4]];
    for (const [u0, u1, z0, z1] of parts) {
      if (ax === 0) box('side door frame', [p0, u0, z0], [p1, u1, z1], M.steelDark, VISUAL);
      else box('side door frame', [u0, p0, z0], [u1, p1, z1], M.steelDark, VISUAL);
    }
  }
};
frame(0, 320, -1712, -1648);       // west door, both faces (outer at x 320, inner lining at 328 + 3)
frame(0, 331, -1712, -1648);
frame(1, -1499, 560, 624);         // partition door, south face (lining) and north face
frame(1, -1485, 560, 624);
// The upper duct's mouth (x 356..404, -224..-160, on the step fixes.mjs adds): a steel frame on the lining.
for (const [u0, u1, z0, z1] of [[352, 356, -228, -156], [404, 408, -228, -156], [352, 408, -160, -156], [352, 408, -228, -224]])
  box('side duct mouth frame', [u0, -1373, z0], [u1, -1371, z1], M.steelDark, VISUAL);

// ---- 5. Pipe run along the east wall of both rooms, 100 above the floor (visual) ----
{
  const x = 632 - LINE - 10, z = F + 100;   // pipe 16 across, 2 clear of the panels
  let y = -1792;
  for (const len of [256, 128, 32]) { model(`${PIPE}metal_pipe_001b_straight_${len}.vmdl`, [x, y, z], [0, 90, 0], false); y += len; }
  model(`${PIPE}metal_pipe_001b_valve.vmdl`, [x, -1640, z], [0, 90, 0], false);
  for (const yy of [-1760, -1680, -1560, -1440]) model(`${PIPE}metal_pipe_001b_wall_support.vmdl`, [632 - LINE, yy, z + 8], [0, -90, 0], false);
  model(`${PIPE}metal_pipe_001b_wallcap.vmdl`, [632 - LINE - 10, -1800 + BAND, z], [0, 90, 0], false);
}

// ---- 6. Equipment: an electrical cabinet in the south room's south-east corner (solid: a plain box against the
// wall, off the route between the doors), a small box and a fire-extinguisher sign on the walls ----
// The large cabinet is a kit: plinth, shell, door (hinged at local x 23, front at local y -25; turned 180° here).
{
  const kit = 'models/generic/electrical_boxes_kit_01/';
  const [cx, cy] = [580, -1800 + BAND];
  model(`${kit}electrical_box_01_large_01_standing_bottom.vmdl`, [cx, cy, F], [0, 180, 0]);
  model(`${kit}electrical_box_01_large_01.vmdl`, [cx, cy, F], [0, 180, 0]);
  model(`${kit}electrical_box_01_large_door_01.vmdl`, [cx - 23, cy + 25, F + 57], [0, 180, 0], false);
}
model('models/generic/electrical_boxes_kit_01/electrical_box_01_medium_01.vmdl', [390, -1496 - LINE, F + 52], [0, 0, 0], false);
model('models/props/de_nuke/hr_nuke/signs/sign_fire_extinguisher_001.vmdl', [329.2 + LINE, -1600, F + 64], [0, 0, 0], false);

// ---- 7. Lights: fluorescent fittings under the ceiling (visual) and their lamps ----
for (const [x, y] of [[480, -1720], [480, -1580], [480, -1428]]) {
  model('models/props/de_nuke/hr_nuke/nuke_light_fixture/nuke_fluorescent_light_64.vmdl', [x, y, C - 2 - 6], [0, 0, 0], false);
  ops.push({ op: 'add_light', kind: 'ceiling', origin: [x, y, C - 14], temperature: 4800, brightness: 'normal', range: 384, model: false });
}

// ---- 8. Walkway lines on the floor between the doors (painted strips, visual) ----
// The lane's outer edge runs from the west door's south jamb to the partition door's east jamb, its inner edge
// from the north jamb to the west jamb, so the two lines never cross.
for (const [mins, maxs] of [
  [[328 + BAND, -1716, F], [628, -1712, F + 0.25]], [[624, -1712, F], [628, -1499, F + 0.25]],
  [[328 + BAND, -1648, F], [560, -1644, F + 0.25]], [[556, -1644, F], [560, -1499, F + 0.25]],
]) box('side walkway line', mins, maxs, M.yellow, VISUAL);

// ---- 9. Wear (stock decals, one per plane, clear of columns, doors and props): rust run-off under the pipe
// brackets, stains on the large panel faces, grime on the floor in the corners and at the duct mouth ----
const decal = (material, origin, normal, size) => ops.push({ op: 'add_decal', material, origin, normal, size });
const D = {
  leak: 'materials/shared_base/decals/leakage_rust_001/leakage_rust_001.vmat',
  stain: 'materials/de_train/hr_train_s2/decals/hrts2_decal_wall_stains_01.vmat',
  floor: 'materials/de_train/hr_train_s2/decals/hrts2_decal_floor_dirt_01.vmat',
  dark: 'materials/decals/dirt/dirt_dark2.vmat',
};
for (const y of [-1760, -1680, -1560]) decal(D.leak, [632 - LINE, y, F + 74], [-1, 0, 0], [24, 44]);
decal(D.stain, [328 + LINE, -1760, F + 92], [1, 0, 0], [70, 60]);
decal(D.stain, [328 + LINE, -1530, F + 86], [1, 0, 0], [50, 50]);
decal(D.stain, [370, -1800 + LINE, F + 90], [0, 1, 0], [70, 64]);
decal(D.stain, [510, -1496 - LINE, F + 88], [0, -1, 0], [70, 60]);
for (const [x, y, s] of [[352, -1776, 96], [600, -1520, 80], [352, -1520, 72], [470, -1394, 88]]) decal(D.floor, [x, y, F], [0, 0, 1], [s, s]);
decal(D.dark, [380, -1392, F], [0, 0, 1], [48, 32]);
decal(D.dark, [350, -1680, F], [0, 0, 1], [40, 56]);

// ======== The lower walkway (x 64..896, y -1136..-896, floor -368, ceiling -160; open to the Basement on the north) ========
// The shell stays the original's; it gets the same linings, columns, beams and lights as the pump room, a painted
// edge, and the machine rebuilt in its exact envelope (it is cover: 80 high, as in 1.6).
{
  const LF = -368, LC = -160, EDGE = -896;
  // Linings: south wall (the lower duct's mouth x 484..548 up to -284 stays open), east and west ends.
  const LFACES = [
    ['walkway south', 1, -1136, +1, 64, 896, [[484, 548, -284]]],
    ['walkway east', 0, 896, -1, -1136, EDGE, []],
    ['walkway west', 0, 64, +1, -1136, -912, []],
  ];
  for (const [name, ax, plane, dir, from, to, gaps] of LFACES) {
    const a = ax === 1 ? from + BAND : from + BAND, b = ax === 1 ? to - BAND : to;
    let cur = a;
    const pieces = [];
    for (const [g0, g1] of gaps) { pieces.push([cur, g0]); cur = g1; }
    pieces.push([cur, b]);
    for (const [p, q] of pieces) {
      faceBox(`${name} band`, ax, plane, dir, p, q, BAND, LF, LF + BAND_H, M.band);
      faceBox(`${name} panels`, ax, plane, dir, p, q, LINE, LF + BAND_H, LC, M.panel);
    }
    for (const [g0, g1, top] of gaps) faceBox(`${name} over opening`, ax, plane, dir, g0, g1, LINE, top, LC, M.panel);
  }
  for (const [u0, u1, z0, z1] of [[480, 484, LF, -280], [548, 552, LF, -280], [480, 552, -284, -280]])
    box('walkway duct mouth frame', [u0, -1133, z0], [u1, -1131, z1], M.steelDark, VISUAL);
  // Columns on the south wall, beams across under the deck (208 headroom: a 12-deep beam leaves 196).
  for (const x of [160, 320, 680, 800]) box('walkway column', [x - 5, -1136, LF], [x + 5, -1130, LC], M.beam);
  for (const x of [200, 400, 600, 800]) {
    box('walkway beam flange', [x - 5, -1134, LC - 2], [x + 5, EDGE, LC], M.beam);
    box('walkway beam web', [x - 1, -1134, LC - 10], [x + 1, EDGE, LC - 2], M.beam);
    box('walkway beam flange', [x - 5, -1134, LC - 12], [x + 5, EDGE, LC - 10], M.beam);
  }
  // The edge: a painted hazard band on the floor and a steel edge angle (visual; the drop stays as in 1.6).
  box('walkway edge band', [64 + BAND, EDGE - 14, LF], [896 - BAND, EDGE, LF + 0.25], 'materials/props/hazardstrip001a.vmat', VISUAL);
  // Bell lights hanging from the deck on 16-unit cables (151 above the floor; visual).
  for (const x of [250, 660]) {
    const L = 'models/props/de_nuke/hr_nuke/nuke_light_fixture/';
    model(`${L}nuke_bell_light_cable16.vmdl`, [x, -1030, LC - 16], [0, 0, 0], false);
    model(`${L}nuke_bell_light.vmdl`, [x, -1030, LC - 16], [0, 0, 0], false);
    ops.push({ op: 'add_light', kind: 'ceiling', origin: [x, -1030, LC - 60], temperature: 3800, brightness: 'normal', range: 420, model: false });
  }
  // The machine (a pump skid): steel skid rails and deck, a chamfered housing (yellow, solid, the 1.6 block's
  // footprint and height), and the pipe running north from it over the edge with a flat walkable top as in 1.6.
  const [x0, x1, y0, y1] = [432, 524, -1038, -904];
  box('pump skid rail', [x0, y0, LF], [x0 + 12, y1, LF + 10], M.beam);
  box('pump skid rail', [x1 - 12, y0, LF], [x1, y1, LF + 10], M.beam);
  box('pump skid deck', [x0 + 12, y0, LF + 6], [x1 - 12, y1, LF + 10], M.floor);
  // On the skid, south to north: an electric motor (octagonal, blue-grey), a yellow coupling guard, and the pump
  // casing (yellow, chamfered) the pipe leaves from. All solid, within the 1.6 block's footprint and height (-288).
  const H0 = LF + 10, ax = 478, az = -326;
  const oct = (r) => Array.from({ length: 8 }, (_, i) => { const t = Math.PI / 8 + (i * Math.PI) / 4; return [az + r * Math.sin(t), ax + r * Math.cos(t)]; });
  ops.push({ op: 'add_mesh', name: 'pump motor', shape: { shape: 'prism', axis: 'y', z0: -1029, z1: -988, polygon: oct(30).map(([z, x]) => [z, x]) }, material: M.motor });
  for (const y of [-1030, -996]) ops.push({ op: 'add_mesh', name: 'pump motor rib', shape: { shape: 'prism', axis: 'y', z0: y, z1: y + 4, polygon: oct(32) }, material: M.steelDark, options: VISUAL });
  box('pump motor foot', [ax - 26, -1026, H0], [ax + 26, -992, az - 24], M.steelDark);
  box('pump motor terminal box', [ax + 24, -1020, -330], [ax + 36, -1000, -310], M.motor);
  box('pump coupling guard', [ax - 16, -988, H0], [ax + 16, -966, -306], M.hazard);
  const ch = 10, H1 = -288;
  ops.push({ op: 'add_mesh', name: 'pump casing', shape: { shape: 'prism', axis: 'x', z0: x0 + 10, z1: x1 - 10,
    polygon: [[-966, H0], [y1 - 4, H0], [y1 - 4, H1 - ch], [y1 - 4 - ch, H1], [-966 + ch, H1], [-966, H1 - ch]] }, material: M.casing });
  box('pump casing flange', [x0 + 6, -950, H0], [x1 - 6, -944, H1 - 4], M.steelDark);
  model('models/props/de_nuke/hr_nuke/metal_pipe_001/metal_pipe_001_gauge_a.vmdl', [x1 - 10, -930, -300], [0, 0, 0], false);
  // Pipe north: a 32 pipe from the housing to y -736, axis at -328 (top -312 as the 1.6 beam), flat clip on top.
  model(`${PIPE}metal_pipe_001d_straight_128.vmdl`, [477, y1 - 6, -328], [0, 90, 0]);
  model(`${PIPE}metal_pipe_001d_straight_32.vmdl`, [477, y1 - 6 + 128, -328], [0, 90, 0]);
  model(`${PIPE}metal_pipe_001d_straight_16.vmdl`, [477, y1 - 6 + 160, -328], [0, 90, 0]);
  model(`${PIPE}metal_pipe_001d_section_long.vmdl`, [477, -840, -328], [0, 90, 0], false);
  model(`${PIPE}metal_pipe_001d_endcap.vmdl`, [477, y1 - 6 + 176, -328], [0, 90, 0], false);
  box('pump pipe walkable top', [461, -960, -313], [493, -736, -312], 'materials/tools/toolsplayerclip.vmat');
  // Wear: grime under the machine and at the duct, rust run-off on the south panels.
  decal(D.floor, [400, -1080, LF], [0, 0, 1], [96, 96]);
  decal(D.floor, [516, -1110, LF], [0, 0, 1], [80, 48]);
  decal(D.floor, [120, -1000, LF], [0, 0, 1], [96, 96]);
  decal(D.stain, [240, -1136 + LINE, LF + 110], [0, 1, 0], [96, 80]);
  decal(D.stain, [740, -1136 + LINE, LF + 100], [0, 1, 0], [80, 70]);
  decal(D.leak, [600, -1136 + LINE, LF + 150], [0, 1, 0], [32, 80]);
}

export function write(outDir) {
  fs.writeFileSync(path.join(outDir, 'args_side.json'), JSON.stringify({ package: 'side', needs: [], operations: ops }));
  return ops.length;
}
