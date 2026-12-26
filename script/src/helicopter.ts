// The helicopter (docs/mode.md): it lands as each round starts and takes off when the VIP escapes. The prop falls
// back to its looping idle after a clip; every clip is marked as looping in the model, so these are played once. The
// landing takes 11.4 s, so a freeze time of 15 s means it is on the pad before anyone can reach it.
import { CSMoveType, Entities, Instance, type CSPlayerPawn, type Entity } from 'cs_script/point_script';
import { ENT } from './constants';

const SEAT = 'assassination_seat';
const CABIN = { x: -50, z: 26 };   // the VIP's feet, from the mast's foot

let aboard: CSPlayerPawn | undefined;

const play = (clip: string): void => Instance.EntFireAtName({ name: ENT.helicopter, input: 'SetAnimationNotLooping', value: clip });

export const land = (): void => play('landing');
/**
 * The clip lasts 14 s; the next round starts before it ends (mp_round_restart_delay, 7 s). The VIP goes along: out of sight
 * in the cabin, seeing the flight from there.
 */
export function takeOff(vip: CSPlayerPawn | undefined): void {
  play('takeoff');
  const craft = Entities.FindByName(ENT.helicopter)[0];
  if (!vip || !craft) return;
  // Only an entity that is spawned with these keys follows the flight: the clips move the craft's bone, not the prop.
  const seat = Entities.Spawn([{ classname: 'info_target', targetname: SEAT, origin: craft.GetAbsOrigin(), angles: craft.GetAbsAngles(),
    parentname: ENT.helicopter, parentAttachmentName: 'root' }])[0];
  if (!seat) return;
  aboard = vip;
  void ride(vip, seat, (craft.GetAbsAngles().yaw * Math.PI) / 180);
}

/** A player can't be parented to the craft (that threw them under the map), so each tick moves the VIP to the seat. */
async function ride(vip: CSPlayerPawn, seat: Entity, yaw: number): Promise<void> {
  vip.SetMoveType(CSMoveType.NONE);
  while (aboard === vip && vip.IsValid() && vip.IsAlive() && seat.IsValid()) {
    const at = seat.GetAbsOrigin();
    vip.Move({ position: { x: at.x + CABIN.x * Math.cos(yaw), y: at.y + CABIN.x * Math.sin(yaw), z: at.z + CABIN.z }, velocity: { x: 0, y: 0, z: 0 } });
    await Instance.Delay(0);
  }
}

/** Before the respawns of the next round. */
export function leave(): void {
  if (aboard?.IsValid()) aboard.SetMoveType(CSMoveType.WALK);
  aboard = undefined;
  for (const seat of Entities.FindByName(SEAT)) seat.Remove();
}
