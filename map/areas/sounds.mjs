// Sound (docs/design.md §6): 3D looped sources only. Each player hears them by distance, which is right for
// multiplayer; room ambience that switches loops globally (add_ambience) is for one player, and Workshop Tools plays no
// soundscape. All quiet, so no footstep is ever masked. Events mcp.oil_* are in addon/soundevents/ (stock recordings).
// Usage: imported by map/build.mjs → args_sounds.json.
import fs from 'node:fs';
import path from 'node:path';

export const REGIONS = [];
const SOURCES = [
  // Machinery: the Side pump skid, and a low hum in the Basement and CT spawn's hold (the rig's generators).
  ['oil_hum', [478, -937, -300], 'pump skid'],
  ['oil_hum', [700, -1000, -600], 'basement hum'],
  ['oil_hum', [250, 100, -600], 'ct hold hum'],
  // Water dripping into the moon pool.
  ['oil_drips', [480, -620, -760], 'moon pool drips'],
  // Waves against the legs, under the deck on each side.
  ['oil_waves', [-900, -800, -500], 'waves west'],
  ['oil_waves', [600, 650, -500], 'waves north'],
  ['oil_waves', [600, -2100, -500], 'waves south'],
  ['oil_waves', [2200, -500, -500], 'waves east'],
  // The flare's low gas roar at the boom tip.
  ['oil_flare', [-1361, -980, 60], 'flare roar'],
  // Wind on the exposed tops: the helipad, the Tower top and the roofs.
  ['oil_wind', [1640, -410, 40], 'wind helipad'],
  ['oil_wind', [128, -1706, 260], 'wind tower'],
  ['oil_wind', [200, -800, 150], 'wind roofs'],
];

export function write(outDir) {
  const ops = SOURCES.map(([event, origin, name]) => ({ op: 'add_sound', event: `mcp.${event}`, origin, name: name.replace(/ /g, '_'), start: true }));
  fs.writeFileSync(path.join(outDir, 'args_sounds.json'), JSON.stringify({ package: 'sounds', needs: [], operations: ops }));
  return ops.length;
}
