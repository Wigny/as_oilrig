// The helicopter (docs/design.md §6): it lands as each round starts and takes off when the VIP escapes. The prop falls
// back to its looping idle after a clip; every clip is marked as looping in the model, so these are played once. The
// landing takes 11.4 s, inside the 15 s freeze time, so it is on the pad before anyone can reach it.
import { Instance } from 'cs_script/point_script';
import { ENT } from './constants';

const play = (clip: string): void => Instance.EntFireAtName({ name: ENT.helicopter, input: 'SetAnimationNotLooping', value: clip });

export const land = (): void => play('landing');
/** The clip lasts 14 s; the next round starts before it ends (mp_round_restart_delay, 7 s). */
export const takeOff = (): void => play('takeoff');