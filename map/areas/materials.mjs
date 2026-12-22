// The size every tiling material is shown at (docs/decisions.md, "Texture scale is Valve's own").
// cs2map's own default is 0.25 units per texel whatever the material, which showed Nuke's treadplate 16 times and
// Train's panelling 4 times too large. The tile sizes below were measured on Valve's maps (the texture mapping of the
// world meshes of de_nuke, de_train and de_cache: the median by area).
// Usage: fitScales(outDir) at the end of map/build.mjs gives every mesh its material's scale; a generator that needs a
// seam at a certain height writes its own set_uv with uvOf() and fitScales leaves that mesh alone.
import fs from 'node:fs';
import path from 'node:path';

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
  [STEEL + 'beams_rusted_01']: [2048, 2048, 128, 128],
  [STEEL + 'treadplate_01']: [1024, 1024, 64, 64],
  [STEEL + 'grate_rusted_01']: [2048, 2048, 64, 64],
  [CACHE + 'metal/ch2_metal_diamondplate_rust_dust_blend']: [2048, 2048, 84, 84],
  [CACHE + 'metal/ch2_metal_diamondplate_rust_dirt_blend']: [4096, 4096, 151, 151],
  [CACHE + 'trim/ch2_trim_metal_painted_blend_01b']: [2048, 2048, 86, 86],
  [CACHE + 'trim/ch2_trim_metal_painted_blend_01c']: [2048, 2048, 86, 86],
  [CACHE + 'trim/ch2_trim_metal_painted_wear_blend_01a']: [2048, 2048, 174, 174],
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
    for (const o of pkg.operations) {
      out.push(o);
      if (o.op === 'texture_faces' && o.material && !o.uv && uvOf(o.material)) { o.uv = { mode: 'world', ...uvOf(o.material) }; n++; }
      const material = o.op === 'add_mover' ? o.texture : o.op === 'add_mesh' && !o.shape.faces?.some?.((x) => x.uv) ? o.material : null;
      const uv = material && uvOf(material);
      if (!uv || (o.ref && own.has('@' + o.ref))) continue;
      o.ref ??= `uv_${pkg.package}_${n}`;
      out.push({ op: 'set_uv', id: '@' + o.ref, mode: 'world', ...uv });
      n++;
    }
    pkg.operations = out;
    fs.writeFileSync(file, JSON.stringify(pkg));
  }
  return n;
}
