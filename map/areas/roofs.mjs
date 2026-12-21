// Roofs (docs/design.md §7): dressing that reads on the skyline and stays out of reach. The Stairwell tower's roof
// top (slab top 224, 130 over the roofs around it) has no way up since its two T spawns moved to the stair's top
// landing (map/data/spawn_fixes.json), so it carries the rig's radio gear: a satellite dish and a steel mast with
// two small dishes and a red obstruction light, as on a real platform's quarters. None of it can be stood on or reached.
// Usage: imported by map/build.mjs → args_roofs.json.
import fs from 'node:fs';
import path from 'node:path';

// 1.6's three roof vents were plain textured blocks (duct_wall03). Each becomes a stock CS2 rooftop AC unit
// (de_train acunit1, 104 x 37 x 54 collision) on a 6-unit steel curb with the block's footprint, as units stand on
// real roofs. Cover stays where it was and about as high (top 126-132 vs 130-136); gaps between units are under
// 32, so nobody gets wedged. [name, centre x, y, roof z, footprint x, y, unit offsets along x]
const VENTS = [
  ['north roof vent', 332, -788, 66, 64, 128, [0]],
  ['south roof vent', -117, -1046, 72, 128, 128, [-30, 30]],
  ['tower top vent', -52, -464, 224, 64, 128, [0]],
];
export const REGIONS = VENTS.map(([name, x, y, z, w, d]) => ({ name, mins: [x - w / 2 + 2, y - d / 2 + 2, z + 2], maxs: [x + w / 2 - 2, y + d / 2 - 2, z + 62] }));
const CURB = 6;
const AC = 'models/props/de_train/acunit1.vmdl';
const TOP = 224;
const M = { steel: 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_beams_rusted_01.vmat' };
const VISUAL = { physicsType: 'none' };
const KIT = 'models/generic/antenna_kit_01/';

export function write(outDir) {
  const ops = [];
  const model = (m, origin, yaw = 0) => ops.push({ op: 'add_model', model: m, origin, angles: [0, yaw, 0] });
  const box = (name, mins, maxs) => ops.push({ op: 'add_mesh', name, shape: { shape: 'box', mins, maxs }, material: M.steel, options: VISUAL });
  for (const [name, x, y, z, w, d, units] of VENTS) {
    ops.push({ op: 'add_mesh', name: name + ' curb', shape: { shape: 'box', mins: [x - w / 2, y - d / 2, z], maxs: [x + w / 2, y + d / 2, z + CURB] }, material: M.steel });
    for (const dx of units) model(AC, [x + dx, y, z + CURB], 90);
  }
  // Satellite dish at the tower's south-west corner, turned to the open sea.
  model('models/props/de_dust/hr_dust/dust_satellite_dish/dust_satellite_dish.vmdl', [-215, -515, TOP], 225);
  // Mast at the north-east corner: base plate, a 4-unit square pole to 220 over the roof, two arms, a small dish.
  const [mx, my] = [-20, -300];
  box('radio mast base', [mx - 12, my - 12, TOP], [mx + 12, my + 12, TOP + 4]);
  box('radio mast pole', [mx - 2, my - 2, TOP + 4], [mx + 2, my + 2, TOP + 224]);
  // No crossing arms (two crossed arms read as a cross on the skyline): short stubs to one side carry the dishes,
  // and a red obstruction light caps the mast as on any offshore mast.
  box('radio mast stub', [mx + 2, my - 1, TOP + 108], [mx + 10, my + 1, TOP + 110]);
  box('radio mast stub', [mx - 10, my - 1, TOP + 158], [mx - 2, my + 1, TOP + 160]);
  model(KIT + 'antennakit01_dish_01.vmdl', [mx - 7, my, TOP + 150], 225);
  ops.push({ op: 'add_light', kind: 'neon', origin: [mx, my, TOP + 230], color: [255, 40, 30], brightness: 'dim', range: 96, model: false });
  box('radio mast lamp', [mx - 3, my - 3, TOP + 224], [mx + 3, my + 3, TOP + 230]);
  model(KIT + 'antennakit01_dish_01.vmdl', [mx + 3, my, TOP + 110], 45);
  fs.writeFileSync(path.join(outDir, 'args_roofs.json'), JSON.stringify({ package: 'roofs', needs: [], operations: ops }));
  return ops.length;
}
