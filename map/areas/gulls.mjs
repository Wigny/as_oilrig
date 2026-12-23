// Gulls circling the rig (docs/design.md §6): CS2's own seagull model, placed as Valve places it on cs_italy. One model is
// three birds, spread out on a 33 s loop: they stay within 1460 of its origin, from 63 under it to 145 over it.
// Drawn only: no collision, no shadow. Measured on those paths, the lowest bird is at z 407, over every place a player can
// stand (the Tower's top is at 240); the derrick's crown, the flare and the helicopter's flight (775
// at the nearest) stay clear. Moving a group: check those again.
// Usage: imported by map/build.mjs → args_gulls.json.
import fs from 'node:fs';
import path from 'node:path';

const MODEL = 'models/props_critters/seagull_group.vmdl';
// Name, middle of the circle, yaw. Different yaws and a random start keep the groups out of step.
const GROUPS = [
  ['gulls_derrick', [112, -1704, 830], 0],     // over the derrick's crown, whose top is at 737
  ['gulls_west', [-800, -350, 470], 110],      // the west edge, against the sunset
  ['gulls_north', [-100, 1000, 560], 160],     // north side; keep it west: the helicopter leaves north-east
];

export function ops() {
  const out = GROUPS.map(([name, origin, yaw]) => ({ op: 'add_model', model: MODEL, dynamic: true, origin, angles: [0, yaw, 0], keyvalues: {
    targetname: name, solid: '0', disableshadows: '1', StartingAnim: 'idle', IdleAnim: 'idle', randomizecycle: '1',
    StartingAnimationLoopMode: 'ANIM_LOOP_MODE_LOOPING', IdleAnimationLoopMode: 'ANIM_LOOP_MODE_LOOPING' } }));
  // One short call every 25-70 s, from the western group: quiet and rare, so it never hides a footstep. A timer starts it,
  // as in storm.mjs.
  const at = GROUPS[1][1];
  out.push({ op: 'add_sound', event: 'mcp.oil_gulls', origin: at, name: 'gull_calls', start: false });
  out.push({ op: 'add_entity', classname: 'logic_timer', origin: [at[0], at[1], at[2] + 20], keyvalues: {
    targetname: 'gull_timer', StartDisabled: '0', UseRandomTime: '1', LowerRandomBound: '25', UpperRandomBound: '70' } });
  out.push({ op: 'connect', from: 'gull_timer', output: 'OnTimer', target: 'gull_calls', input: 'StartSound' });
  return out;
}

export function write(outDir) {
  const o = ops();
  fs.writeFileSync(path.join(outDir, 'args_gulls.json'), JSON.stringify({ package: 'gulls', needs: [], operations: o }));
  return o.length;
}
