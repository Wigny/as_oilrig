// CT spawn, the quarters block (docs/design.md §7), rebuilt in CS2 style. The layout is the original's and its cells
// stay where they carry play: the outer walls, the lower hold (floor -656), the deck above it (-384), the ramp up the
// north wall to the landing (-512) and on south to the deck, the ladder and its hole, the two-level strip along the
// south (corridor -384, grate catwalk -272 with the window jump into the room), the vent housing in the north-west
// corner. What changes is how it reads: the square beam-textured pillars become steel H-columns, the flat strip rails
// become railings, the walls get linings (dark lower band, painted panels) with the openings kept, and the block gets
// lights, crew lockers, a mess table, shelving, pipes, signs and wear.
// Collision (docs/decisions.md): columns, linings, lockers, shelves and the table are solid and flush with a wall or
// well clear of the spawns; chairs, pipes, lights, signs and the bench are visual only. Nothing narrows a doorway.
// Usage: imported by map/build.mjs → args_ctspawn.json; REGIONS are the original cells it replaces.
import fs from 'node:fs';
import path from 'node:path';

const M = {
  hull: 'materials/metal/hr_metal/hr_metal_panel_001.vmat',
  panel: 'materials/de_train/hr_train_s2/metal/hrts2_metal_panelling_02_paint.vmat',
  band: 'materials/de_train/hr_train_s2/hrts2_blend_metalpanelling01-painted_green_stripe.vmat',
  beam: 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_beams_rusted_01.vmat',
  steelDark: 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_beams_rusted_01.vmat',
};
const PIPE = 'models/props/de_nuke/hr_nuke/metal_pipe_001/';
const LIGHT = 'models/props/de_nuke/hr_nuke/nuke_light_fixture/';
const VISUAL = { physicsType: 'none' };
const NOSOLID = { solid: 0 };
const ops = [];
const box = (name, mins, maxs, material, options) => ops.push({ op: 'add_mesh', name, shape: { shape: 'box', mins, maxs }, material, ...(options ? { options } : {}) });
const model = (model, origin, angles, solid = true) => ops.push({ op: 'add_model', model, origin, angles, ...(solid ? {} : { keyvalues: NOSOLID }) });

const LF = -656, DECK = -384, LOW_TOP = -432, UP_TOP = -192; // hold floor, deck, under the deck beams, under the ceiling beams
const LINE = 2, BAND = 3, BAND_H = 48;

// ---- 1. Columns: the original's 32-square pillars, as H-sections (two flanges, a web) on the same footprint ----
// [x0, y0 (the 32-square's corner), [z ranges]]; the flanges run along x, so a column's open sides face east/west.
const COLUMNS = [
  [-112, -256, [[LF, LOW_TOP]]],
  [-112, 352, [[LF, -372]]],
  [336, -256, [[LF, LOW_TOP]]],
  [336, -42, [[LF, LOW_TOP]]],
  [336, 176, [[LF, LOW_TOP], [-400, UP_TOP]]],
  [336, 352, [[LF, UP_TOP]]],
  [200, 352, [[LF, UP_TOP]]],
  [592, 352, [[LF, -144]]],
];
export const REGIONS = [];
for (const [x, y, spans] of COLUMNS) {
  for (const [z0, z1] of spans) {
    REGIONS.push({ name: 'ct column', mins: [x + 2, y + 2, z0 + 2], maxs: [x + 30, y + 30, z1 - 2] });
    box('ct column flange', [x, y, z0], [x + 32, y + 4, z1], M.beam);
    box('ct column flange', [x, y + 28, z0], [x + 32, y + 32, z1], M.beam);
    box('ct column web', [x + 14, y + 4, z0], [x + 18, y + 28, z1], M.beam);
    box('ct column base', [x - 2, y - 2, z0], [x + 34, y + 34, z0 + 4], M.steelDark);
  }
}
// The north-east column ran into the north wall (y 384..400): fill that back.
box('ct north wall at the NE column', [592, 384, -372], [624, 400, -144], M.hull);
// The thin rails: on the deck edge over the ramp, by the ladder hole, along the north ramp's wall (replaced below).
REGIONS.push({ name: 'ct deck edge rail', mins: [379, -40, -390], maxs: [385, 390, -335] });
REGIONS.push({ name: 'ct ladder hole rail', mins: [-113, 318, -346], maxs: [-38, 326, -338] });
REGIONS.push({ name: 'ct ramp wall rail', mins: [90, 351, -660], maxs: [594, 357, -466] });

// ---- 2. Linings: lower band (3 thick, 48 high) and panels above (2 thick), solid and flush; openings kept ----
// [name, normal axis (0 = x, 1 = y), plane, inward sign, from, to, z0, z1, openings [[u0, u1, z0, z1]]]
const FACES = [
  // Hold (under the deck): west, south (door to the Basement), north behind the ramp, east under the high block.
  ['hold west', 0, -112, +1, -224, 352, LF, LOW_TOP, []],
  ['hold south', 1, -256, +1, -80, 336, LF, LOW_TOP, [[8, 184, LF, -568]]],
  ['hold south east', 1, -256, +1, 368, 624, LF, -528, []],
  ['hold north west', 1, 384, -1, -80, 200, LF, LOW_TOP, []],
  ['hold north', 1, 384, -1, 232, 336, LF, LOW_TOP, []],
  ['hold north east', 1, 384, -1, 368, 592, LF, -528, []],
  ['hold east', 0, 624, -1, -256, 352, LF, -528, []],
  // Deck: west wall, the strip wall (two doors, the window), the north wall east of the vent and above the landing.
  ['deck west', 0, -112, +1, -80, 320, DECK, UP_TOP, []],
  ['deck strip wall', 1, -112, +1, -80, 592, DECK, UP_TOP, [[-80, -16, DECK, -296], [128, 384, -272, UP_TOP], [528, 592, DECK, -296]]],
  ['deck north', 1, 384, -1, 232, 336, DECK, UP_TOP, []],
  ['landing north', 1, 384, -1, 368, 592, -512, UP_TOP, []],
];
const faceBox = (name, ax, plane, dir, a, b, depth, z0, z1, mat) => {
  if (b - a < 1 || z1 - z0 < 1) return;
  const p0 = dir > 0 ? plane : plane - depth, p1 = dir > 0 ? plane + depth : plane;
  if (ax === 0) box(name, [p0, a, z0], [p1, b, z1], mat);
  else box(name, [a, p0, z0], [b, p1, z1], mat);
};
for (const [name, ax, plane, dir, from, to, z0, z1, holes] of FACES) {
  // Cut the face into strips at every opening's edge; in each strip, line the heights no opening covers.
  const cuts = [...new Set([from, to, ...holes.flatMap(([u0, u1]) => [u0, u1])])].filter((u) => u >= from && u <= to).sort((p, q) => p - q);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [a, b] = [cuts[i], cuts[i + 1]];
    const over = holes.filter(([u0, u1]) => u0 < b && u1 > a).map(([, , h0, h1]) => [h0, h1]).sort((p, q) => p[0] - q[0]);
    let z = z0;
    const free = [];
    for (const [h0, h1] of over) { if (h0 > z) free.push([z, h0]); z = Math.max(z, h1); }
    if (z < z1) free.push([z, z1]);
    for (const [f0, f1] of free) {
      const top = z0 + BAND_H;
      if (f0 < top) faceBox(`${name} band`, ax, plane, dir, a, b, BAND, f0, Math.min(f1, top), M.band);
      if (f1 > top) faceBox(`${name} panels`, ax, plane, dir, a, b, LINE, Math.max(f0, top), f1, M.panel);
    }
  }
}

// ---- 3. Railings: Vertigo's steel railing along the deck edge over the ramp (solid, a guard as the original's
// rail was), and a plain steel rail on the ladder hole's north side (the ladder's exits stay open: east and south) ----
for (const y of [34, 162, 290]) model('models/props/de_vertigo/railingstraight_128.vmdl', [382, y, DECK], [0, 90, 0]);
for (const x of [-108, -74, -42]) box('ct hole rail post', [x, 318, DECK], [x + 2, 320, DECK + 42], M.steelDark);
box('ct hole rail', [-110, 318, DECK + 38], [-40, 320, DECK + 42], M.steelDark);
box('ct hole rail mid', [-110, 318, DECK + 20], [-40, 320, DECK + 22], M.steelDark);
// The ramp's wall handrail: a steel pipe on brackets, following the north ramp and the landing (visual).
{
  const y = 384 - LINE - 4, h = 36;
  const segs = [[[96, LF], [338, -528]], [[338, -528], [368, -512]], [[368, -512], [592, -512]]];
  for (const [[xa, za], [xb, zb]] of segs) {
    // A thin bar in the x-z plane (prism along y: polygon points are [z, x]).
    ops.push({ op: 'add_mesh', name: 'ct ramp handrail', shape: { shape: 'prism', axis: 'y', z0: y - 1.5, z1: y + 1.5,
      polygon: [[za + h - 1.5, xa], [zb + h - 1.5, xb], [zb + h + 1.5, xb], [za + h + 1.5, xa]] }, material: M.steelDark, options: VISUAL });
  }
  for (const [x, z] of [[120, LF + 13], [260, -581], [460, -512], [560, -512]]) box('ct handrail bracket', [x - 1, y, z + h - 1], [x + 1, 384 - LINE, z + h + 1], M.steelDark, VISUAL);
}

// ---- 4. Lights: fluorescent fittings under the deck's ceiling, caged bell lights under the deck in the hold ----
for (const [x, y] of [[40, 0], [40, 220], [250, 0], [250, 220], [500, -90]]) {
  model(`${LIGHT}nuke_fluorescent_light_64.vmdl`, [x, y, -168], [0, 0, 0], false);
  ops.push({ op: 'add_light', kind: 'ceiling', origin: [x, y, -180], temperature: 4800, brightness: 'normal', range: 380, model: false });
}
for (const [x, y, top] of [[40, -100, -400], [40, 200, -400], [250, -100, -400], [250, 100, -400], [500, -170, -528], [480, 280, -528]]) {
  model(`${LIGHT}nuke_bell_light_cable16.vmdl`, [x, y, top - 16], [0, 0, 0], false);
  model(`${LIGHT}nuke_bell_light.vmdl`, [x, y, top - 16], [0, 0, 0], false);
  ops.push({ op: 'add_light', kind: 'ceiling', origin: [x, y, top - 50], temperature: 3800, brightness: 'normal', range: 340, model: false });
}

// ---- 5. Furniture (clear of the 15 CT spawns at -372 and -640, and of every doorway) ----
// Deck: two locker cabinets on the west wall, one between the north columns; a mess table with four chairs in the
// north-east corner of the deck; a notice board and a fire extinguisher on the strip wall.
const CAB = 'models/generic/lockers_01/lockers_cabinet_3x3.vmdl';
for (const y of [-56, 32]) model(CAB, [-112 + BAND, y, DECK], [0, -90, 0]);
model(CAB, [330, 384 - BAND, DECK], [0, 180, 0]);
model('models/de_cache_s2/table_01/ch2_table_01.vmdl', [300, 262, DECK], [0, 0, 0]);
for (const [dx, dy, yaw] of [[-40, 0, 0], [40, 0, 180], [0, -40, 90], [0, 40, 270]]) model('models/de_cache_s2/table_01/ch2_chair_01_frame.vmdl', [300 + dx, 262 + dy, DECK], [0, yaw, 0], false);
model('models/props/cs_office/offcorkboarda.vmdl', [440, -112 + LINE, DECK + 64], [0, 0, 0], false);
model('models/de_overpass/misc/fire_extinguisher_case/fire_extinguisher_case.vmdl', [20, -112 + LINE, DECK + 56], [0, 0, 0], false);
// Hold: crew lockers (the same grey cabinets; the train lockers are purple) along the west wall with a bench in front, shelving on the north wall west of the ramp.
for (const y of [-150, -60]) model(CAB, [-112 + BAND, y, LF], [0, -90, 0]);
model('models/props/de_train/locker_bench_new.vmdl', [-40, -60, LF], [0, 0, 0], false);
for (const x of [-40, 30]) model('models/de_overpass/industrial/industrial_shelf/industrial_shelf_1.vmdl', [x, 384 - BAND - 15, LF], [0, 90, 0]);

// The vent housing in the north-west corner (the duct from SideHall drops out on top of it): clad its open faces
// in the same band and panels, with a steel cap and ribs, so it reads as plant, not a block.
for (const [nm, ax, plane, dir, a, b] of [['vent housing south', 1, 312, -1, -32, 200], ['vent housing east', 0, 200, 1, 312, 352]]) {
  const fb = (d, z0, z1, mat) => (ax === 0 ? box(nm, [dir > 0 ? plane : plane - d, a, z0], [dir > 0 ? plane + d : plane, b, z1], mat) : box(nm, [a, dir > 0 ? plane : plane - d, z0], [b, dir > 0 ? plane + d : plane, z1], mat));
  fb(BAND, DECK, DECK + BAND_H, M.band);
  fb(LINE, DECK + BAND_H, -236, M.panel);
  fb(4, -236, -232, M.steelDark);
}
for (const x of [20, 90, 150]) box('vent housing rib', [x - 3, 306, DECK + BAND_H], [x + 3, 310, -236], M.steelDark, VISUAL);
model('models/props/de_nuke/hr_nuke/signs/sign_fire_extinguisher_001.vmdl', [175, 310, DECK + 70], [0, -90, 0], false);

// ---- 6. Pipes under the deck along the hold's south wall, over the Basement door (visual) ----
{
  const y = -256 + BAND + 10, z = -462;
  let x = -76;
  for (const len of [256, 128, 32]) { model(`${PIPE}metal_pipe_001b_straight_${len}.vmdl`, [x, y, z], [0, 0, 0], false); x += len; }
  model(`${PIPE}metal_pipe_001b_valve.vmdl`, [250, y, z], [0, 0, 0], false);
  for (const xx of [-40, 100, 220, 320]) model(`${PIPE}metal_pipe_001b_wall_support.vmdl`, [xx, -256 + BAND, z + 8], [0, 0, 0], false);
}

// ---- 7. Wear (stock decals, one per plane) ----
const decal = (material, origin, normal, size) => ops.push({ op: 'add_decal', material, origin, normal, size });
const D = {
  leak: 'materials/shared_base/decals/leakage_rust_001/leakage_rust_001.vmat',
  stain: 'materials/de_train/hr_train_s2/decals/hrts2_decal_wall_stains_01.vmat',
  floor: 'materials/de_train/hr_train_s2/decals/hrts2_decal_floor_dirt_01.vmat',
  dark: 'materials/decals/dirt/dirt_dark2.vmat',
};
decal(D.stain, [-112 + LINE, 200, DECK + 100], [1, 0, 0], [80, 70]);
decal(D.stain, [60, -112 + LINE, DECK + 110], [0, 1, 0], [70, 60]);
decal(D.stain, [500, 384 - LINE, -512 + 150], [0, -1, 0], [80, 80]);
decal(D.leak, [-112 + LINE, 300, LF + 110], [1, 0, 0], [28, 60]);
decal(D.leak, [100, -256 + LINE, LF + 130], [0, 1, 0], [28, 60]);
decal(D.leak, [624 - LINE, 100, LF + 70], [-1, 0, 0], [28, 50]);
for (const [x, y, s] of [[-60, -180, 96], [450, -150, 110], [500, 260, 90], [40, 300, 80]]) decal(D.floor, [x, y, LF], [0, 0, 1], [s, s]);
for (const [x, y, s] of [[300, 250, 90], [-60, 0, 80], [460, -100, 70]]) decal(D.floor, [x, y, DECK], [0, 0, 1], [s, s]);
decal(D.dark, [80, 20, LF], [0, 0, 1], [64, 48]);

export function write(outDir) {
  fs.writeFileSync(path.join(outDir, 'args_ctspawn.json'), JSON.stringify({ package: 'ctspawn', needs: [], operations: ops }));
  return ops.length;
}
