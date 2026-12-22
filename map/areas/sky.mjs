// Sky, sun and sea (docs/design.md §3). The 1.6 sky (`blue`) is a storm at sunset: purple-blue clouds, a red-orange band
// at the horizon toward the sun, closed indigo storm with one violet gap on the other side. Ours is graded to that from a
// CC0 photo (map/sky/grade_sky.py). The sun follows the sky's sun, about 26 degrees south of west, low (12) and warm;
// the shade takes its colour from the sky's picture.
// The env_sky (76) and light_environment (77) come from map_create, so they are updated, not added.
// The sea: 1.6 painted it into the sky, so there was no surface under the rig. Now an opaque open sea (the deck is
// 770 units up: see-through water would show its bed) reaches the horizon, 2 units under the moon pool's water top
// (-916) so the two never share a plane. Render only: falling still dies at the 1.6 kill planes (z -640).
// Usage: imported by map/build.mjs → args_sky.json.
import fs from 'node:fs';
import path from 'node:path';

const SKY = 'materials/oilrig/sky_storm.vmat';   // ours: map/sky/grade_sky.py
// The storm sea: moving waves on Valve's water shader, opaque (addon/materials/oilrig/sea_storm.vmat).
const SEA_MATERIAL = 'materials/oilrig/sea_storm.vmat';
// Seen where the water shader fades itself out, ~10000 units from the origin: without it, bare concrete lit orange.
const SEA_BED = 'materials/oilrig/sea_far.vmat';
const SUN_YAW = 154;        // where the sun sits on the sky (world yaw)
const SUN_HEIGHT = 12;      // degrees over the horizon

export function write(outDir) {
  const ops = [
    // Our own sky is graded to the 1.6 colours already, so env_sky leaves it as it is.
    { op: 'update', id: 76, keyvalues: { skyname: SKY, tint_color: '255 255 255', brightnessscale: '1.0' } },
    // light_environment angles are the direction the light travels: down from the sun, away from it.
    // The shade is lit by the sky's own picture (skytexture, from the template), so its scale is the knob: skycolor and
    // skyintensity do nothing. directlight 3 (stationary): players and the helicopter cast the sun's shadow.
    { op: 'update', id: 77, angles: [SUN_HEIGHT, (SUN_YAW + 180) % 360, 0],
      keyvalues: { color: '255 176 120', brightness: '2.4', skytexturescale: '2.2', directlight: '3' } },
    { op: 'add_water_body', name: 'sea', kind: 'sea', bounds: { mins: [-14000, -14000, -982], maxs: [14000, 14000, -918] },
      water_level: -918, depth: 64, water_style: 'far', material: SEA_MATERIAL, bed_material: SEA_BED, shore_material: SEA_BED, shore_axis: 'x', shore_side: -1, shore_width: 4 },
  ];
  fs.writeFileSync(path.join(outDir, 'args_sky.json'), JSON.stringify({ package: 'sky', needs: [], operations: ops }));
  return ops.length;
}
