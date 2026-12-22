// Composed scenes in the main spots (docs/design.md §5): small hand-placed groups that tell what happens there, where
// the generated dressing only lines the walls. Each stands in a dead corner or against a wall, never in a lane; set
// dressing (dressing.mjs) runs after this package and keeps clear of it.
// Every solid prop is checked here: nothing inside a wall, floor, mesh or another prop, and each stands on something.
// Usage: imported by map/build.mjs → args_scenes.json.
import fs from 'node:fs';
import path from 'node:path';
import { loadCells, solidAt } from './lining.mjs';
import { ACCENT } from './palettes.mjs';
import { MAT } from './materials.mjs';

const V = 'models/props/de_vertigo/';
const N = 'models/props/de_nuke/hr_nuke/';
const M = {
  lockbox: V + 'tool_lockbox_open.vmdl',
  ladder: 'models/de_overpass/construction/ladder/ladder_stand_open_1.vmdl',
  conduit: V + 'flexconduit_spool.vmdl',
  cone: V + 'trafficcone_clean.vmdl',
  lamp: V + 'construction_safety_lamp.vmdl',
  chair: N + 'nuke_chair/nuke_chair.vmdl',
  clipboard: N + 'nuke_office_desk/nuke_clipboard.vmdl',
  shirt: N + 'nuke_clothes/nuke_tank_top_locker.vmdl',
  cooler: 'models/de_overpass/decorations/food/food_cooler_closed.vmdl',
  mug: N + 'nuke_office_desk/nuke_office_desk_mug.vmdl',
  radio: 'models/props/cs_office/radio.vmdl',
  ibc: V + 'ibc/ibc_1_metal.vmdl',
  ibcPlastic: V + 'ibc/ibc_1_plastic.vmdl',
  barrels: V + 'barrel_group_tintable_01.vmdl',
  drum: 'models/props/de_train/hr_t/barrel_a/barrel_a.vmdl',
  hatch: N + 'nuke_floor_hatch/nuke_floor_hatch_flat_64.vmdl',
  boat: 'models/props/coop_cementplant/coop_inflatable_boat/coop_inflatable_boat.vmdl',
  rope: 'models/props/de_venice/dock_ropes/dock_rope_1.vmdl',
  hoseReel: 'models/cs_italy/props/hose/italy_hose_1.vmdl',
  extCase: 'models/de_overpass/misc/fire_extinguisher_case/fire_extinguisher_case.vmdl',
  extinguisher: N + 'nuke_fire_extinguisher/nuke_fire_extinguisher.vmdl',
  alarmLight: N + 'nuke_fire_emergency/nuke_fire_alert_light.vmdl',
  chest: 'models/de_overpass/industrial/industrial_shelf/industrial_shelf_1.vmdl',
  cabinet: N + 'nuke_file_cabinet/nuke_file_cabinet_closed.vmdl',
  bucket: N + 'nuke_paint_bucket/nuke_paint_bucket.vmdl',
  plans: 'models/props/de_train/hr_t/blue_prints/blue_prints01.vmdl',
  machine: N + 'nuke_machinery/nuke_machinery_01.vmdl',
  panelBig: N + 'nuke_electric_panel/nuke_electric_panel01_big.vmdl',
  valve: N + 'transformer_add_01/transformer_valve.vmdl',
  heavy: N + 'signs/sign_caution_heavy_machinery_001.vmdl',
  bottles: 'models/props/de_dust/hr_dust/dust_propane_tanks/propane_tank_02_cluster_02.vmdl',
  caution: N + 'signs/sign_caution_001.vmdl',
  lockers: N + 'nuke_locker/nuke_lockers_row.vmdl',
  bin: N + 'nuke_recycling_bins/nuke_recycling_bin_01.vmdl',
  clock: N + 'nuke_clock/nuke_clock.vmdl',
  firstAid: N + 'signs/sign_first_aid_001.vmdl',
  buttons: N + 'control_room_displays/control_room_buttons_6x6.vmdl',
  callPanel: N + 'control_room_displays/control_room_buttons_1x1b.vmdl',
  display: N + 'control_room_displays/control_room_display01_big.vmdl',
  clipHolder: N + 'nuke_office_desk/nuke_clipboard_holder_wall.vmdl',
  breakGlass: N + 'signs/sign_fire_break_glass_001.vmdl',
};

// [model, x, y, z of the model's origin, yaw, hung]. Floors: interiors -656. hung: on the water or on a wall, so
// nothing under it is checked (collision with everything else still is).
const FLOOR = -656;
const DECK = -144;   // the main deck
export const SCENES = {
  // Middle: a repair under way at the long electrical cabinet on the west wall: stepladder, a spool of conduit, cones
  // with a warning lamp around the work. All of it within 60 of the wall: the lane to the BackHall doorway (x -563..-469, y -1192) stays clear.
  'Middle electrical repair': [
    [M.ladder, -536, -930, FLOOR, 0],
    [M.conduit, -537, -1060, FLOOR, 0],
    [M.cone, -528, -880, FLOOR + 14.9, 0],
    [M.lamp, -528, -880, FLOOR + 32.9, 0],
    [M.cone, -528, -984, FLOOR + 14.9, 20],
  ],
  // Middle: where the elevator is run from: a seat at the control board and its display, the log on the wall.
  'Middle operator station': [
    [M.chair, -540, -693, FLOOR, 180],
    [M.buttons, -572.5, -693, FLOOR + 62, 0, true],
    [M.display, -572.5, -656, FLOOR + 59, 0, true],
    [M.clipHolder, -574, -724, FLOOR + 62, 0, true],
  ],
  // Middle: the elevator's hydraulic power unit in the dead corner behind the shaft, its switchgear and shut-off valve
  // on the wall beside it, a drum of oil. PIPES below carries its line along the wall.
  'Middle hydraulic power unit': [
    [M.machine, 13, -1157, FLOOR, 90],
    [M.heavy, 45, -1157, FLOOR + 100, 180, true],
    [M.panelBig, 45, -1096, FLOOR + 59, 180, true],
    [M.valve, 45, -1062, FLOOR + 34, 180, true],
    [M.drum, 27, -1024, FLOOR, 0],
  ],
  // Middle: the elevator's call panel, over its button (ref_ops.mjs, elvbtnl) on the shaft's south wall.
  'Middle elevator call': [
    [M.callPanel, -267.5, -1185.5, -600, 90, true],
  ],
  // Middle: gas bottles for hot work, stored together under their sign with an extinguisher to hand.
  'Middle gas bottles': [
    [M.bottles, 26, -960, FLOOR, 180],
    [M.bottles, 26, -914, FLOOR, 180],
    [M.caution, 45, -937, FLOOR + 72, 180, true],
    [M.extinguisher, 41, -872, FLOOR + 40, 180, true],
  ],
  // Middle: the maintenance bay under the stairs: parts shelf, paint, oil, the open tool chest, a cabinet, drawings.
  'Middle maintenance bay': [
    [M.chest, -534, -603, FLOOR, 270],
    [M.bucket, -484, -596, FLOOR, 270],
    [M.lockbox, -400, -614, FLOOR, 270],
    [M.cabinet, -328, -600, FLOOR, 270],
    [M.plans, -262, -587, FLOOR + 62, 270, true],
    [M.drum, -214, -606, FLOOR, 270],
  ],
  // Middle: the crew's corner by the way through: lockers, a bin, the clock, first aid.
  'Middle crew point': [
    [M.lockers, 34, -636, FLOOR, 180],
    [M.bin, 27, -696, FLOOR, 180],
    [M.clock, 45, -748, FLOOR + 102, 180, true],
    [M.firstAid, 45, -782, FLOOR + 74, 180, true],
  ],
  // Crew quarters: the changing corner by the lockers: a shirt hung on a locker, a cool box, mugs and a radio on the
  // bench.
  'Quarters changing corner': [
    [M.shirt, -89, -20, FLOOR, 0],
    [M.cooler, -60, 42, FLOOR + 9.6, 90],
    [M.mug, -40, -28, FLOOR + 23.5, 35],
    [M.mug, -38, -96, FLOOR + 23.5, 200],
    [M.radio, -40, -58, FLOOR + 23.5, 0],
  ],
  // Moon pool (hole x 200..760, y -415..-745, water top -916): the rescue boat moored in the pool's east half, well
  // clear of the ladder (x 210, y -500); an inspection hatch in the south walkway; two drums in the south-east corner.
  'Moon pool': [
    [M.boat, 600, -600, -913, 90, true],
    [M.hatch, 330, -782, FLOOR, 0],
    [M.drum, 798, -790, FLOOR, 0],
    [M.drum, 838, -784, FLOOR, 0],
  ],
  // Helipad approach: the helideck's fire station on the skirt's west face (x 1536) at main-deck level, south of the
  // HELIDECK sign, as on real helidecks (a hose reel and extinguishers at each access): all on the wall or in its foot.
  'Helipad fire station': [
    [M.hoseReel, 1535, -560, DECK + 58, 90, true],
    [M.extCase, 1535, -610, DECK + 46, 90, true],
    [M.extinguisher, 1528, -636, DECK + 14.2, 180],
    [M.alarmLight, 1535, -560, DECK + 96, 180, true],
    [M.breakGlass, 1534.4, -610, DECK + 74, 180, true],
  ],
  // Basement, east: the closet off the south wall holds ladder #8's foot (x 964..996), so only one drum, in its
  // west corner, clear of the ladder (an IBC and a drum group there left under 32 in front of it: nav lost the ladder).
  'Basement chemical store': [
    [M.drum, 938, -1104, FLOOR, 20],
  ],
};

// Pipes that join a scene's parts: [path, radius, material], drawn only.
const PIPES = [
  // The hydraulic line: up from the power unit and along the east wall, over head height, into the wall by the shaft's end.
  [[[24, -1168, FLOOR + 76], [24, -1168, FLOOR + 134]], 3.5, ACCENT.Middle],
  [[[24, -1168, FLOOR + 134], [38, -1168, FLOOR + 134]], 3.5, ACCENT.Middle],
  [[[38, -1168, FLOOR + 134], [38, -850, FLOOR + 134]], 3.5, ACCENT.Middle],
  [[[38, -850, FLOOR + 134], [50, -850, FLOOR + 134]], 3.5, ACCENT.Middle],
  [[[40, -1062, FLOOR + 48], [40, -1062, FLOOR + 134]], 2, ACCENT.Middle],     // the drop to the shut-off valve
];
const tube = (r) => Array.from({ length: 10 }, (_, i) => [r * Math.cos((Math.PI * i) / 5), r * Math.sin((Math.PI * i) / 5)]);
// Each length runs on by its radius, so elbows close.
const grown = (a, b, r) => { const d = Math.hypot(...b.map((v, k) => v - a[k])); return b.map((v, k) => v + ((v - a[k]) / d) * r * 0.8); };

const SMALL = 6;   // props under this size in every direction are left non-solid: nothing to get caught on

export function scenes({ cellsPath, carved = [], pkgDir, factsPath }) {
  const cells = loadCells(cellsPath, carved);
  const facts = new Map();
  for (const l of fs.readFileSync(factsPath, 'utf8').trim().split('\n')) { const p = JSON.parse(l); facts.set(p.model, p); }
  const hull = (model, o, yaw, phys = true) => {
    const f = facts.get(model);
    if (!f) throw new Error('scenes: unknown model ' + model);
    const lo = (phys && f.phys?.lo) || f.lo, hi = (phys && f.phys?.hi) || f.hi, t = (yaw * Math.PI) / 180;
    const xs = [], ys = [];
    for (const x of [lo[0], hi[0]]) for (const y of [lo[1], hi[1]]) { xs.push(o[0] + x * Math.cos(t) - y * Math.sin(t)); ys.push(o[1] + x * Math.sin(t) + y * Math.cos(t)); }
    return { mins: [Math.min(...xs), Math.min(...ys), o[2] + lo[2]], maxs: [Math.max(...xs), Math.max(...ys), o[2] + hi[2]], f };
  };
  // What is already there: our meshes (boxes) and every other package's models, as boxes.
  const boxes = [];
  for (const file of fs.readdirSync(pkgDir).filter((n) => /^args_.*\.json$/.test(n) && !/^args_(scenes|dressing|original0|probes)\.json$/.test(n))) {
    for (const o of JSON.parse(fs.readFileSync(path.join(pkgDir, file), 'utf8')).operations || []) {
      if (o.op === 'add_mesh' && o.shape?.shape === 'box' && o.options?.physicsType !== 'none' && !/clip/.test(o.material || '')) boxes.push({ ...o.shape, what: file });
      if (o.op === 'add_model' && o.origin && facts.has(o.model) && !facts.get(o.model).empty) boxes.push({ ...hull(o.model, o.origin, o.angles?.[1] || 0), what: o.model });
    }
  }
  const inside = (p, b, g = 0) => p.every((v, k) => v > b.mins[k] + g && v < b.maxs[k] - g);
  const ops = [], problems = [];
  for (const [name, props] of Object.entries(SCENES)) {
    const placed = [];
    for (const [model, x, y, z, yaw, hung] of props) {
      const h = hull(model, [x, y, z], yaw);
      const size = h.maxs.map((v, k) => v - h.mins[k]);
      const solid = Math.max(...size) >= SMALL && !!h.f.phys;
      if (solid) {
        // Clear: sample the inside of the box (1 unit in from each face).
        for (let sx = h.mins[0] + 1; sx <= h.maxs[0] - 1; sx += Math.max(1, (size[0] - 2) / 6))
          for (let sy = h.mins[1] + 1; sy <= h.maxs[1] - 1; sy += Math.max(1, (size[1] - 2) / 6))
            for (let sz = h.mins[2] + 2; sz <= h.maxs[2] - 1; sz += Math.max(1, (size[2] - 3) / 4)) {
              const p = [sx, sy, sz];
              const hit = solidAt(cells, p) ? 'the level' : (boxes.find((b) => inside(p, b, 0.5)) || placed.find((b) => inside(p, b, 0.5)))?.what;
              if (hit) { problems.push(`${name}: ${path.basename(model)} at ${x},${y} runs into ${path.basename(hit)}`); sx = sy = sz = Infinity; }
            }
        // Standing: something under the middle of its foot.
        const c = [(h.mins[0] + h.maxs[0]) / 2, (h.mins[1] + h.maxs[1]) / 2, z + h.f.lo[2] - 2];   // its drawn foot: some collision starts higher
        if (!hung && !solidAt(cells, c) && !boxes.some((b) => inside(c, b)) && !placed.some((b) => inside(c, b, -1))) problems.push(`${name}: ${path.basename(model)} at ${x},${y} stands on nothing`);
        placed.push({ ...h, what: model });
      }
      ops.push({ op: 'add_model', model, origin: [x, y, z], angles: [0, yaw, 0], ...(solid ? {} : { keyvalues: { solid: 0 } }) });
    }
  }
  // The call panel's modules have gaps between them: a plate behind, drawn only.
  ops.push({ op: 'add_mesh', name: 'call panel plate', shape: { shape: 'box', mins: [-286.5, -1190, -618], maxs: [-250, -1186.5, -581] }, material: MAT.darkSteel, options: { physicsType: 'none' } });
  for (const [[start, end], r, material] of PIPES) {
    ops.push({ op: 'add_mesh', name: 'scene pipe', shape: { shape: 'extrude', profile: tube(r), start: grown(end, start, r), end: grown(start, end, r), caps: true }, material, options: { physicsType: 'none' } });
  }
  if (problems.length) throw new Error('scenes:\n' + problems.join('\n'));
  return ops;
}

export function write(outDir, opts) {
  const ops = scenes({ ...opts, pkgDir: outDir });
  fs.writeFileSync(path.join(outDir, 'args_scenes.json'), JSON.stringify({ package: 'scenes', needs: [], operations: ops }));
  return ops.length;
}
