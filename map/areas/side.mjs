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
  hull: 'materials/metal/metalhull003a.vmat',
  roof: 'materials/de_overpass/buildings/roof_metal_painted_1.vmat',
  floor: 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_treadplate_01.vmat',
  panel: 'materials/de_train/hr_train_s2/metal/hrts2_metal_panelling_02_paint.vmat',
  band: 'materials/de_train/hr_train_s2/hrts2_blend_metalpanelling01-painted_green_stripe.vmat',
  ceiling: 'materials/metal/hr_metal/hr_metal_panel_001.vmat',
  beam: 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_beams_rusted_01.vmat',
  steelDark: 'materials/de_overpass/metal/rusty_metal_1.vmat',
  yellow: 'materials/mcp/rig_paint_yellow/rig_paint_yellow.vmat',
};
const PIPE = 'models/props/de_nuke/hr_nuke/metal_pipe_001/';
const VISUAL = { physicsType: 'none' };
const NOSOLID = { solid: 0 };
const ops = [];
const box = (name, mins, maxs, material, options) => ops.push({ op: 'add_mesh', name, shape: { shape: 'box', mins, maxs }, material, ...(options ? { options } : {}) });
const model = (model, origin, angles, solid = true) => ops.push({ op: 'add_model', model, origin, angles, ...(solid ? {} : { keyvalues: NOSOLID }) });

// Cells whose centre lies inside are dropped from the original. The north wall (y -1368..-1344, the duct's mouth)
// is outside: it stays the original's, as reshaped by fixes.mjs.
export const REGION = { name: 'side upper', mins: [320, -1808, -368], maxs: [640, -1368, 40] };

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
    const parts = [[a - 4, a, F, DOOR_TOP + 4], [b, b + 4, F, DOOR_TOP + 4], [a - 4, b + 4, DOOR_TOP, DOOR_TOP + 4]];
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
model('models/props/de_nuke/hr_nuke/signs/sign_fire_extinguisher_001.vmdl', [328 + LINE, -1600, F + 64], [0, 0, 0], false);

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

export function write(outDir) {
  fs.writeFileSync(path.join(outDir, 'args_side.json'), JSON.stringify({ package: 'side', needs: [], operations: ops }));
  return ops.length;
}
