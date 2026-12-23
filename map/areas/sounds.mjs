// Sound (docs/design.md §6) and the elevator's cues: 3D looped sources only. Each player hears them by distance, which is right for
// multiplayer; room ambience that switches loops globally (add_ambience) is for one player, and Workshop Tools plays no
// soundscape. All quiet, so no footstep is ever masked. Events mcp.oil_* are in addon/soundevents/ (stock recordings).
// Usage: imported by map/build.mjs → args_sounds.json.
import fs from 'node:fs';
import path from 'node:path';
import { MAT } from './materials.mjs';

export const REGIONS = [];
const SOURCES = [
  // Machinery: the Side pump skid, and a low hum in the Basement and CT spawn's hold (the rig's generators).
  ['oil_hum', [478, -937, -300], 'pump skid'],
  ['oil_hum', [700, -1000, -600], 'basement hum'],
  ['oil_hum', [250, 100, -600], 'ct hold hum'],
  // Ventilation: air moving in the long corridors' ceiling ducts (stock Nuke vent loop, quieter than the hum).
  ['oil_vent', [0, -390, -290], 'vent longhall west'],
  ['oil_vent', [1000, -390, -290], 'vent longhall east'],
  ['oil_vent', [150, -1100, -540], 'vent backhall'],
  // Water dripping into the moon pool.
  ['oil_drips', [480, -620, -760], 'moon pool drips'],
  // Waves against the legs, under the deck on each side.
  ['oil_waves', [-900, -800, -500], 'waves west'],
  ['oil_waves', [600, 650, -500], 'waves north'],
  ['oil_waves', [600, -2100, -500], 'waves south'],
  ['oil_waves', [2200, -500, -500], 'waves east'],
  // The flare's low gas roar at the boom tip.
  ['oil_flare', [-1361, -980, 60], 'flare roar'],
  // (The helicopter's rotor rides the helicopter: helipad.mjs.)
  // Wind on the exposed tops: the helipad, the Tower top and the roofs.
  ['oil_wind', [1640, -410, 40], 'wind helipad'],
  ['oil_wind', [128, -1706, 260], 'wind tower'],
  ['oil_wind', [200, -800, 150], 'wind roofs'],
];

export function write(outDir) {
  const ops = SOURCES.map(([event, origin, name]) => ({ op: 'add_sound', event: `mcp.${event}`, origin, name: name.replace(/ /g, '_'), start: true }));
  // The elevator (docs/design.md §2: sound and light only while moving): a winch loop riding the car, and an amber
  // strobe on an alarm fitting on Middle's west wall over the lower landing; the mode script (mode/src/elevator.ts)
  // switches both. CS2 lights are client-side entities by default, which inputs never reach: this one is made a
  // server entity (clientSideEntity 0), fully dynamic, starting disabled.
  ops.push({ op: 'add_model', model: 'models/props/de_nuke/hr_nuke/nuke_fire_emergency/nuke_fire_alert_light.vmdl', origin: [-584.5, -1020, -548], angles: [0, 0, 0], keyvalues: { solid: 0 } });
  ops.push({ op: 'add_light', kind: 'wall', name: 'elevator_beacon', ref: 'beacon', origin: [-574, -1020, -548], color: [255, 140, 20], brightness: 'normal', range: 420, style: 'slow_strobe', size: 3, model: false, shadows: false });
  ops.push({ op: 'update', id: '@beacon', keyvalues: { clientSideEntity: '0', enabled: '0', directlight: '2' } });
  ops.push({ op: 'add_sound', event: 'mcp.oil_elevator', origin: [-268, -1020, -620], name: 'elevator_motor', start: false, parent: 'elevator' });
  // 1.6's "Protect the VIP, team": the mode script plays it to each CT (mode/src/vip_mode.ts), the same everywhere.
  ops.push({ op: 'add_sound', event: 'mcp.oil_radio_vip', origin: [600, -700, 300], name: 'radio_vip', start: false });
  // The original's three groans (reference/entities_summary.txt): walking through one of three boxes makes the Side
  // machine (now the pump skid) groan 2 s later, at most every 10 s, heard by everyone near it as in 1.6.
  const GROANS = [
    [[476, -945, -301], [561, -1058, -343], [617, -994, -296]], // Side, upper compartment
    [[480, -928, -301], [648, -992, -496], [704, -912, -449]], // Side, lower walkway
    [[479, -961, -301], [73, -873, -654], [194, -755, -607]], // Basement, west of the moon pool
  ];
  GROANS.forEach(([origin, mins, maxs], i) => {
    ops.push({ op: 'add_sound', event: 'mcp.oil_groan', origin, name: `groan_${i + 1}`, start: false });
    ops.push({ op: 'add_brush_entity', classname: 'trigger_multiple', shape: { shape: 'box', mins, maxs }, material: MAT.trigger, keyvalues: { targetname: `groan_trigger_${i + 1}`, spawnflags: '1', wait: '10' } });
    ops.push({ op: 'connect', from: `groan_trigger_${i + 1}`, output: 'OnStartTouch', target: `groan_${i + 1}`, input: 'StartSound', delay: 2 });
  });
  fs.writeFileSync(path.join(outDir, 'args_sounds.json'), JSON.stringify({ package: 'sounds', needs: ['entities'], operations: ops }));
  return ops.length;
}
