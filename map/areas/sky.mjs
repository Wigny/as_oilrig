// Sky, sun and sea (docs/design.md §3). The 1.6 sky (`blue`) is a storm at sunset: purple-blue clouds, a red-orange band
// at the horizon. Of the stock skies, Cobblestone's sunset (sky_cbble_sunset) matches it: purple-blue clouds over an
// open horizon with a pink-orange band; compared in game with five others (the light_test skies render black, the
// night sky has mountains, Overpass and cloudy01 are daytime). The sun follows the sky's bright spot, about 26° south
// of west, low (12°) and warm, against a deep blue-purple ambient (1.6: 38 56 130, lifted so the decks still read).
// The env_sky (76) and light_environment (77) come from map_create, so they are updated, not added.
// The sea: 1.6 painted it into the sky, so there was no surface under the rig. Now an opaque open sea (the deck is
// 770 units up: see-through water would show its bed) reaches the horizon, 2 units under the moon pool's water top
// (-916) so the two never share a plane. Render only: falling still dies at the 1.6 kill planes (z -640).
// Usage: imported by map/build.mjs → args_sky.json.
import fs from 'node:fs';
import path from 'node:path';

const SKY = 'materials/skybox/sky_cbble_sunset.vmat';
// The storm sea: moving waves on Valve's water shader, opaque (addon/materials/oilrig/sea_storm.vmat).
const SEA_MATERIAL = 'materials/oilrig/sea_storm.vmat';
const SUN_YAW = 154;        // where the sun sits on the sky (world yaw)
const SUN_HEIGHT = 12;      // degrees over the horizon

export function write(outDir) {
  const ops = [
    // Toward the 1.6 storm: the stock sunset darkened and pulled to purple-grey (env_sky tint); the warm band stays.
    { op: 'update', id: 76, keyvalues: { skyname: SKY, tint_color: '150 132 172', brightnessscale: '0.75' } },
    // light_environment angles are the direction the light travels: down from the sun, away from it.
    // The shade is lit by the sky's own picture (skytexture, from the template), so its scale is the knob: skycolor and
    // skyintensity do nothing. directlight 3 (stationary): players and the helicopter cast the sun's shadow.
    { op: 'update', id: 77, angles: [SUN_HEIGHT, (SUN_YAW + 180) % 360, 0],
      keyvalues: { color: '255 176 120', brightness: '2.4', skytexturescale: '2.2', directlight: '3' } },
    { op: 'add_water_body', name: 'sea', kind: 'sea', bounds: { mins: [-14000, -14000, -982], maxs: [14000, 14000, -918] },
      water_level: -918, depth: 64, water_style: 'far', material: SEA_MATERIAL, shore_axis: 'x', shore_side: -1, shore_width: 4 },
  ];
  fs.writeFileSync(path.join(outDir, 'args_sky.json'), JSON.stringify({ package: 'sky', needs: [], operations: ops }));
  return ops.length;
}
