// Sky and sun (docs/design.md §3). The 1.6 sky (`blue`) is a storm at sunset: purple-blue clouds, a red-orange band
// at the horizon. Of the stock skies, Cobblestone's sunset (sky_cbble_sunset) matches it: purple-blue clouds over an
// open horizon with a pink-orange band; compared in game with five others (the light_test skies render black, the
// night sky has mountains, Overpass and cloudy01 are daytime). The sun follows the sky's bright spot, about 26° south
// of west, low (12°) and warm, against a deep blue-purple ambient (1.6: 38 56 130, lifted so the decks still read).
// The env_sky (76) and light_environment (77) come from map_create, so they are updated, not added.
// Usage: imported by map/build.mjs → args_sky.json.
import fs from 'node:fs';
import path from 'node:path';

const SKY = 'materials/skybox/sky_cbble_sunset.vmat';
const SUN_YAW = 154;        // where the sun sits on the sky (world yaw)
const SUN_HEIGHT = 12;      // degrees over the horizon

export function write(outDir) {
  const ops = [
    { op: 'update', id: 76, keyvalues: { skyname: SKY } },
    // light_environment angles are the direction the light travels: down from the sun, away from it.
    { op: 'update', id: 77, angles: [SUN_HEIGHT, (SUN_YAW + 180) % 360, 0],
      keyvalues: { color: '255 176 120', brightness: '1.8', skycolor: '96 104 176', skyintensity: '0.8' } },
  ];
  fs.writeFileSync(path.join(outDir, 'args_sky.json'), JSON.stringify({ package: 'sky', needs: [], operations: ops }));
  return ops.length;
}
