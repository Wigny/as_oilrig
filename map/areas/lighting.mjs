// Lighting infrastructure (docs/design.md §2): what Valve's maps have and the map template only stubs.
// - Light probes and cubemaps: one combined volume per interior and per deckhouse (fine, high priority), one coarse
//   volume over the whole rig down to just over the sea (low priority), and one
//   over the open sea, so props and players in every room take that
//   room's bounce light and reflections instead of the open sky's. They need a baked build.
// - Post-processing: one master volume over the whole map with our own grading (addon/postprocess/as_oilrig.vpost);
//   the template's volume (a 32-unit box off the map, not master) is switched off.
// - Fog toward the 1.6 storm: the template's cubemap fog takes the sky's own colour in every direction (warm west, dark
//   east); nothing on the rig, opaque by 13000, so the sea ends in the sky instead of in an edge at the world's limit
//   (one fixed colour made a pale band against the dark eastern sky). A light purple-grey gradient haze over it.
// Usage: imported by map/build.mjs → args_lighting.json. Node ids 73 (cubemap fog) and 74 (template post volume) are
// the template's own entities.
import fs from 'node:fs';
import path from 'node:path';
import { MAT } from './materials.mjs';

// Rooms from the nav places' extents (reference/nav_areas.json), padded to reach walls and ceilings.
const ROOMS = [
  ['Middle', [-575, -1225, -656], [25, -450, -124]],   // up to the elevator shaft's roof (32)
  ['Basement', [-100, -1125, -772], [1375, -150, -487]],
  ['BackHall', [-575, -1325, -770], [875, -875, -512]],
  ['LongHall', [-400, -650, -487], [1375, -125, -272]],
  ['Ramp', [-375, -900, -512], [175, 300, -144], [-190, -300, -430]],   // from the lower walkway: the box's middle is the ladder room
  ['Stairwell', [-275, -675, -272], [75, -275, 72]],
  ['CTSpawn', [-100, -250, -656], [600, 375, -384]],
  ['SideHall', [-100, -125, -144], [625, 375, 28]],
  ['Side', [112, -1800, -368], [875, -875, -224]],      // from Middle's east wall (x 64): further west its probes are black in Middle
  ['Tower', [25, -1800, -256], [200, -1601, 232], [110, -1700, 280]],   // from the cabin: the box's middle is solid
];
const PAD = [48, 48, 24], TOP = 160;   // walls and floor a little beyond the walkable area; the ceiling well above it
const RIG = [[-1400, -2400, -1200], [2600, 900, 700]];

// The probes fill the volume from its origin: at must be a point in the open space it is for.
const probe = (name, lo, hi, voxel, level, bakefarz, at) => {
  const c = at ?? lo.map((v, i) => Math.round((v + hi[i]) / 2));
  return { op: 'add_entity', classname: 'env_combined_light_probe_volume', origin: c, keyvalues: {
    targetname: name, clientSideEntity: '1', StartDisabled: '0', voxelize: '1', flood_fill: '1',
    voxel_size: voxel, indoor_outdoor_level: level, bakefarz: String(bakefarz),
    box_mins: lo.map((v, i) => v - c[i]).join(' '), box_maxs: hi.map((v, i) => v - c[i]).join(' ') } };
};

export function probes() {
  const out = [];
  for (const [name, lo, hi, at] of ROOMS) {
    const a = lo.map((v, i) => v - PAD[i]), b = hi.map((v, i) => v + (i === 2 ? TOP : PAD[i]));
    out.push(probe('probe_' + name.toLowerCase(), a, b, '24.0', '1', 2048, at));
  }
  // The LongHall's own three, over the rooms' boxes that overlap in it: from those its ceiling reflected the Basement and
  // the Ramp in patches, with a hard border.
  out.push(probe('probe_longhall_upper', [-408, -584, -280], [644, -104, -140], '24.0', '2', 2048, [240, -192, -205]));
  out.push(probe('probe_longhall_lower', [644, -272, -392], [1400, -104, -140], '24.0', '2', 2048, [1000, -192, -310]));
  out.push(probe('probe_longhall_ramp', [1272, -728, -516], [1400, -272, -200], '24.0', '2', 2048, [1336, -420, -360]));
  // The moon pool's water, between the Basement's volume and the sea: all of it, out under the deck. Past the volume's edge
  // the water took the open sea's light and showed a purple sky indoors, with a hard border.
  out.push(probe('probe_moonpool', [-140, -1196, -1130], [1172, -132, -780], '24.0', '1', 2048, [480, -580, -850]));
  // The open sea, lit and reflecting from a point over the water: outside every volume it is black, and in the rig's it
  // reflected the room the rig's cubemap was taken in. Low over the water and wider than the sea: from higher up, the
  // sea's far rim reflected what is under the cubemap's horizon, an orange line against the dark storm.
  out.push(probe('probe_sea', [-14900, -14900, -1000], [14900, 14900, -600], '108.0', '-2', 16000, [3600, -2600, -860]));
  out.push(probe('probe_rig', [RIG[0][0], RIG[0][1], -900], RIG[1], '48.0', '-1', 8192, [1300, -700, 200]));   // over the open deck
  // Baked light at full resolution on the rig only: without this volume the sea and the ship share it.
  out.push({ op: 'add_mesh', name: 'lightmap resolution', shape: { shape: 'box', mins: RIG[0], maxs: RIG[1] }, material: MAT.lightmapRes });
  return out;
}

export function ops(fog = {}) {
  const out = [];

  // Post-processing: ours over everything, the template's off.
  out.push({ op: 'update', id: 74, keyvalues: { StartDisabled: '1', master: '0' } });
  out.push({ op: 'add_brush_entity', classname: 'post_processing_volume', shape: { shape: 'box', mins: [-16000, -16000, -4000], maxs: [16000, 16000, 6000] },
    material: MAT.postVolume, keyvalues: { targetname: 'rig_post', master: '1', StartDisabled: '0',
      postprocessing: 'postprocess/as_oilrig.vpost', enableexposure: '1', minexposure: '0.8', maxexposure: '1.2', exposurespeedup: '1', exposurespeeddown: '1', fadetime: '1' } });

  // Fog. The cubemap fog takes the sky's colour (the sunset band shows through it far out).
  out.push({ op: 'update', id: 73, keyvalues: { StartDisabled: '0', cubemapfogsource: '1', cubemapfogstartdistance: '2500', cubemapfogenddistance: '13000',
    cubemapfogfalloffexponent: '1.3', cubemapheightfog: '0', cubemapfogheightstart: '-2000', cubemapfogheightend: '6000', cubemapfogheightexponent: '1', cubemapfogmaxopacity: '1', cubemapfoglodbiase: '0.2' } });
  out.push({ op: 'add_entity', classname: 'env_gradient_fog', origin: [600, -700, 600], keyvalues: { targetname: 'storm_haze', StartDisabled: '0',
    fogcolor: '72 84 104', fogstrength: '1', fogmaxopacity: '0.3', fogstart: '1500', fogend: '13000', fogfalloffexponent: '1',
    heightfog: '0', fadetime: '0.1', ...fog } });
  return out;
}

// The probes are a package of their own (args_probes.json), applied only for a baked build: unbaked, they leave every
// shadow and interior black in a fast build (seen in game), so the map stays playable and judgeable without them.
export function write(outDir, fog) {
  const o = ops(fog), p = probes();
  fs.writeFileSync(path.join(outDir, 'args_lighting.json'), JSON.stringify({ package: 'lighting', needs: [], operations: o }));
  fs.writeFileSync(path.join(outDir, 'args_probes.json'), JSON.stringify({ package: 'probes', needs: [], operations: p }));
  return o.length + p.length;
}
