// The storm out at sea (docs/design.md §6), as in the 1.6 sky: lightning far over the water, seen as the haze
// flickering, and thunder rolling in a few seconds later. Stock assets only. The bolts themselves wait for the 3D
// skybox: the stock lightning effects (de_train's) are made for skybox scale and draw as specks in the 1:1 world
// (tested: six effects, with and without an end point, at 2200 units).
// Gameplay rules: nothing lights the rig or the players (no screen flash, no light entity: the flash is the haze's
// colour, which is only seen far out); the thunder is quiet, distant and rare (one strike every 25-60 s), so it
// never masks footsteps for long; no rain on the rig (it would hide footsteps and cost frames on low-end PCs).
// Usage: imported by map/build.mjs → args_storm.json (needs args_lighting.json's haze, storm_haze).
import fs from 'node:fs';
import path from 'node:path';

const CENTRE = [600, -700];
// Strikes: distance in units; it sets how long the thunder takes (and, with the 3D skybox, where the bolt falls).
const STRIKES = [10000, 11500, 9500, 12000, 10500];
const HAZE = '84 70 104', FLASH = '150 140 182';

export function ops() {
  const out = [];
  out.push({ op: 'add_entity', classname: 'logic_timer', origin: [CENTRE[0], CENTRE[1], 700], keyvalues: {
    targetname: 'storm_timer', StartDisabled: '0', UseRandomTime: '1', LowerRandomBound: '25', UpperRandomBound: '60' } });
  out.push({ op: 'add_entity', classname: 'logic_case', origin: [CENTRE[0], CENTRE[1], 720], keyvalues: { targetname: 'storm_pick' } });
  out.push({ op: 'connect', from: 'storm_timer', output: 'OnTimer', target: 'storm_pick', input: 'PickRandomShuffle' });
  STRIKES.forEach((dist, i) => {
    const n = i + 1;
    out.push({ op: 'add_entity', classname: 'logic_relay', origin: [CENTRE[0] + 20 * n, CENTRE[1], 740], keyvalues: { targetname: `storm_strike_${n}` } });
    out.push({ op: 'connect', from: 'storm_pick', output: `OnCase0${n}`, target: `storm_strike_${n}`, input: 'Trigger' });
    const on = (target, input, param = '', delay = 0) => out.push({ op: 'connect', from: `storm_strike_${n}`, output: 'OnTrigger', target, input, param, delay });
    // The haze flickers twice with the strike.
    on('storm_haze', 'SetFogColor', FLASH);
    on('storm_haze', 'SetFogColor', HAZE, 0.1);
    on('storm_haze', 'SetFogColor', FLASH, 0.22);
    on('storm_haze', 'SetFogColor', HAZE, 0.34);
    // Thunder after the light: 3 s plus a little per kilometre (rounded; sound in air is about 3 s/km).
    on('storm_thunder', 'StartSound', '', 3 + Math.round(dist / 4000));
  });
  // One thunder source over the rig's middle, heard about the same everywhere on it (the strikes are all far away).
  out.push({ op: 'add_sound', event: 'mcp.oil_thunder', origin: [CENTRE[0], CENTRE[1], 600], name: 'storm_thunder', start: false });
  return out;
}

export function write(outDir) {
  const o = ops();
  fs.writeFileSync(path.join(outDir, 'args_storm.json'), JSON.stringify({ package: 'storm', needs: ['lighting'], operations: o }));
  return o.length;
}
