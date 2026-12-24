// The size every tiling material is shown at (docs/decisions.md, "Texture scale is Valve's own").
// cs2map's own default is 0.25 units per texel whatever the material, which showed Nuke's treadplate 16 times and
// Train's panelling 4 times too large. The tile sizes below were measured on Valve's maps (the texture mapping of the
// world meshes of de_nuke, de_train and de_cache: the median by area).
// Usage: fitScales(outDir) at the end of map/build.mjs gives every mesh its material's scale; a generator that needs a
// seam at a certain height writes its own set_uv with uvOf() and fitScales leaves that mesh alone.
import fs from 'node:fs';
import path from 'node:path';

const OURS = 'materials/oilrig/steel/';   // our painted, galvanised and rusted steel: dev/make_steel.py

// Every material of the map, by what the surface is. The generators name a role and never a path; the areas' own walls,
// floors and accents are in palettes.mjs. A new material needs its size in TILES too.
export const MAT = {
  // steel
  structural: OURS + 'paint_grey.vmat',   // columns, beams, frames: painted
  darkSteel: OURS + 'paint_dark.vmat',   // fittings, dark pipes, skids: painted dark
  galvanised: OURS + 'galvanised.vmat',   // rails, brackets, ribs, roof gear
  rusted: OURS + 'rusted.vmat',   // splash zone and below, leaks, forgotten corners
  hullPanel: 'materials/metal/hr_metal/hr_metal_panel_001.vmat',
  motorCasing: 'materials/metal/hr_metal/hr_metal_panel_002.vmat',
  pumpCasing: 'materials/de_train/hr_train_s2/metal/hrts2_metal_panelling_01_paint.vmat',
  duct: 'materials/metal/hr_metal/hr_metal_duct_001.vmat',
  // floors and roofs
  deckPlate: 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_treadplate_01.vmat',
  deckPlateWorn: 'materials/de_cache/metal/ch2_metal_diamondplate_rust_dust_blend.vmat',
  deckPlateWet: 'materials/de_cache/metal/ch2_metal_diamondplate_rust_dirt_blend.vmat',
  grating: 'materials/metal/hr_metal/hr_metal_grating_001.vmat',
  stairTread: 'materials/metal/hr_metal/hr_metal_floor_001.vmat',
  cement: 'materials/de_train/train_cement_floor_01.vmat',
  roof: 'materials/de_train/hr_train_s2/hrts2_blend_roofmetal01_roofmetal01rusted.vmat',
  helideck: OURS + 'deck_nonskid.vmat',
  helideckWhite: OURS + 'deck_line_white.vmat',   // worn lines on the non-skid
  helideckYellow: OURS + 'deck_line_yellow.vmat',
  deckGrey: OURS + 'deck_grey.vmat',   // indoor decks: grey non-skid, and the worn lines on it
  deckGreyWhite: OURS + 'deck_grey_line_white.vmat',
  deckGreyYellow: OURS + 'deck_grey_line_yellow.vmat',
  safetyNet: 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_grate_rusted_01.vmat',
  // walls
  wallPanel: 'materials/metal/hr_metal/hr_metal_wall_003.vmat',
  wallBand: OURS + 'paint_dark.vmat',
  bulkhead: OURS + 'paint_bulkhead.vmat',   // ribbed walls of the machinery rooms (bulkhead.mjs)
  wallBare: OURS + 'paint_white.vmat',
  // paint, stripes, light
  safetyYellow: OURS + 'paint_yellow.vmat',
  safetyOrange: OURS + 'paint_orange.vmat',
  paintWhite: OURS + 'paint_white.vmat',
  hazardStripe: 'materials/props/hazardstrip001a.vmat',
  helideckLight: 'materials/mcp/rig_light_green/rig_light_green.vmat',
  lampFace: 'materials/oilrig/lamp_face.vmat',
  // sky and sea
  sky: 'materials/oilrig/sky_storm.vmat',
  sea: 'materials/oilrig/sea_storm.vmat',
  seaFar: 'materials/oilrig/sea_far.vmat',
  moonPoolWater: 'materials/oilrig/moonpool_water.vmat',
  // decals
  decalLeak: 'materials/shared_base/decals/leakage_rust_001/leakage_rust_001.vmat',
  decalWallStain: 'materials/de_train/hr_train_s2/decals/hrts2_decal_wall_stains_01.vmat',
  decalFloorDirt: 'materials/de_train/hr_train_s2/decals/hrts2_decal_floor_dirt_01.vmat',
  decalOil: 'materials/decals/dirt/dirt_dark2.vmat',
  decalTyres: 'materials/decals/tiretracks_01.vmat',
  decalDrain1: 'materials/decals/drainage_stain_01.vmat',
  decalDrain3: 'materials/decals/drainage_stain_03.vmat',
  decalFoot: 'materials/decals/drainage_stain_04.vmat',         // grime growing up from a wall's foot
  decalRuns: 'materials/decals/decal_water_stain01.vmat',       // faint runs down a tall wall
  // the compiler's and the game's
  nodraw: 'materials/tools/toolsnodraw.vmat',
  playerClip: 'materials/tools/toolsplayerclip.vmat',
  trigger: 'materials/tools/toolstrigger.vmat',
  invisible: 'materials/tools/toolsinvisible.vmat',
  invisibleLadder: 'materials/tools/toolsinvisibleladder.vmat',
  lightmapRes: 'materials/tools/toolslightmapres.vmat',
  postVolume: 'materials/tools_postprocess_volume.vmat',
};
export const paint = (colour) => `${OURS}paint_${colour}.vmat`;   // a zone's accent: palettes.mjs
export const signFace = (n) => `materials/mcp_decals/oilrig_sign_${n}/oilrig_sign_${n}.vmat`;   // signs.mjs
export const flatColour = (n) => `materials/mcp/${n}/${n}.vmat`;                                 // the 1:1 reference copy only

const HR = 'materials/metal/hr_metal/hr_metal_';
const TRAIN = 'materials/de_train/hr_train_s2/';
const STEEL = 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_';
const CACHE = 'materials/de_cache/';

// material: [texture width and height in texels, tile width and height in units]
const TILES = {
  [HR + 'corrugated_001b_tint']: [1024, 256, 128, 32],
  [HR + 'corrugated_002']: [1024, 1024, 128, 128],
  [HR + 'duct_001']: [512, 512, 64, 64],
  [HR + 'floor_001']: [1024, 1024, 16, 16],
  [HR + 'floor_002']: [1024, 1024, 176, 176],
  [HR + 'floor_003']: [1024, 1024, 108, 108],
  [HR + 'grating_001']: [512, 512, 64, 64],
  [HR + 'panel_001']: [256, 512, 32, 64],
  [HR + 'panel_002']: [4, 4, 64, 128],          // its colour texture is one flat 4 x 4 swatch
  [HR + 'wall_001']: [2048, 512, 676, 179],
  [HR + 'wall_002']: [2048, 256, 563, 70],
  [HR + 'wall_003']: [1024, 512, 307, 154],
  [HR + 'wall_006']: [1024, 1024, 128, 128],
  [TRAIN + 'hrts2_blend_metalpanelling01-painted']: [2048, 2048, 128, 128],
  [TRAIN + 'hrts2_blend_metalpanelling01-painted_green_stripe']: [2048, 2048, 128, 128],
  [TRAIN + 'hrts2_blend_metalpanelling03-painted']: [2048, 2048, 128, 128],
  [TRAIN + 'metal/hrts2_metal_panelling_01_paint']: [2048, 2048, 128, 128],
  [TRAIN + 'metal/hrts2_metal_panelling_02_paint']: [2048, 2048, 128, 128],
  [TRAIN + 'hrts2_blend_roofmetal01_roofmetal01rusted']: [2048, 2048, 256, 256],
  [TRAIN + 'concrete/hrts2_concrete_floor_01']: [2048, 2048, 256, 256],
  'materials/oilrig/lamp_face': [512, 512, 64, 64],
  [OURS + 'paint_white']: [2048, 2048, 256, 256],
  [OURS + 'paint_bulkhead']: [2048, 2048, 256, 256],
  [OURS + 'paint_grey']: [2048, 2048, 256, 256],
  [OURS + 'paint_dark']: [2048, 2048, 256, 256],
  [OURS + 'paint_red']: [2048, 2048, 256, 256],
  [OURS + 'paint_orange']: [2048, 2048, 256, 256],
  [OURS + 'paint_yellow']: [2048, 2048, 256, 256],
  [OURS + 'paint_green']: [2048, 2048, 256, 256],
  [OURS + 'paint_blue']: [2048, 2048, 256, 256],
  [OURS + 'paint_teal']: [2048, 2048, 256, 256],
  [OURS + 'paint_olive']: [2048, 2048, 256, 256],
  [OURS + 'paint_sky']: [2048, 2048, 256, 256],
  [OURS + 'galvanised']: [1024, 1024, 128, 128],
  [OURS + 'rusted']: [1024, 1024, 192, 192],
  [OURS + 'deck_nonskid']: [1024, 1024, 256, 256],
  [OURS + 'deck_grey']: [1024, 1024, 256, 256],
  [OURS + 'deck_grey_line_white']: [1024, 1024, 256, 256],
  [OURS + 'deck_grey_line_yellow']: [1024, 1024, 256, 256],
  [OURS + 'deck_line_white']: [1024, 1024, 256, 256],
  [OURS + 'deck_line_yellow']: [1024, 1024, 256, 256],
  [STEEL + 'treadplate_01']: [1024, 1024, 64, 64],
  [STEEL + 'grate_rusted_01']: [2048, 2048, 64, 64],
  [CACHE + 'metal/ch2_metal_diamondplate_rust_dust_blend']: [2048, 2048, 84, 84],
  [CACHE + 'metal/ch2_metal_diamondplate_rust_dirt_blend']: [4096, 4096, 151, 151],
};

// World-aligned UV at the material's size. from: a height one tile starts at (a wall panel's foot), so its seams line up
// with the band under it and with the doors.
export function uvOf(material, from = 0) {
  const t = TILES[material.replace(/\.vmat$/, '')];
  if (!t) return null;
  const scale = [t[2] / t[0], t[3] / t[1]];
  const v = ((from / scale[1]) % t[1] + t[1]) % t[1];
  return { scale, ...(v ? { offset: [0, v] } : {}) };
}

export function fitScales(outDir) {
  let n = 0;
  for (const f of fs.readdirSync(outDir).filter((x) => /^args_.*\.json$/.test(x))) {
    const file = path.join(outDir, f), pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!pkg.operations) continue;
    const own = new Set(pkg.operations.filter((o) => o.op === 'set_uv').map((o) => o.id));
    const out = [];
    let own_n = 0;   // numbered per package: a change in one must not renumber, and so replay, all the others
    for (const o of pkg.operations) {
      out.push(o);
      if (o.op === 'texture_faces' && o.material && !o.uv && uvOf(o.material)) { o.uv = { mode: 'world', ...uvOf(o.material) }; n++; }
      const material = o.op === 'add_mover' ? o.texture : o.op === 'add_mesh' && !o.shape.faces?.some?.((x) => x.uv) ? o.material : null;
      const uv = material && uvOf(material);
      if (!uv || (o.ref && own.has('@' + o.ref))) continue;
      o.ref ??= `uv_${pkg.package}_${own_n++}`;
      out.push({ op: 'set_uv', id: '@' + o.ref, mode: 'world', ...uv });
      n++;
    }
    pkg.operations = out;
    fs.writeFileSync(file, JSON.stringify(pkg));
  }
  return n;
}
