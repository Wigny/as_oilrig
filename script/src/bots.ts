// Bots play the objective (docs/mode.md, "Bots"): the VIP goes to the helicopter, the CTs stay with it, the Ts go to
// where one of them last saw it, or to the helicopter when they lost it. The behaviour itself is addon/scripts/ai/assassination/bt_default.kv3; a behaviour
// tree can walk to a named entity, so this file only keeps two markers in place.
import { Console, Entities, Instance, type CSPlayerPawn, type Entity, type Vector } from 'cs_script/point_script';
import { ENT, TEAM_T } from './constants';

const TREE = 'scripts/ai/assassination/bt_default.kv3';
const ESCORT = 'assassination_bot_escort';
const HUNT = 'assassination_bot_hunt';
const SEE_EVERY_SECONDS = 0.5;
const LOST_AFTER_SECONDS = 6;   // then the Ts cut the VIP off at the helicopter
const PATROL_UNTIL_SECONDS = 40;   // nobody has seen the VIP by then: to the helicopter as well
const PATROL_SECONDS = 15;      // before anyone has seen the VIP: how long the Ts stay around one of their starts

let seenAt: number | null = null;
let nextLook = 0;
let nextPatrol = 0;
let patrolEnds = 0;

export function useTree(): void { Console.SetConvar('mp_bot_ai_bt', TREE); }

function marker(name: string, at: Vector): void {
  const found: Entity | undefined = Entities.FindByName(name)[0];
  if (found) found.Teleport({ position: at });
  else Entities.Spawn([{ classname: 'info_target', origin: at, targetname: name }]);
}

/** The escort marker is fixed to the VIP and moves with it. */
function follow(vip: CSPlayerPawn): void {
  Entities.FindByName(ESCORT)[0]?.SetParent(undefined);
  marker(ESCORT, vip.GetAbsOrigin());
  Entities.FindByName(ESCORT)[0]?.SetParent(vip);
}

function patrol(): void {
  const starts = Entities.FindByClass('info_player_terrorist').filter((e) => e.GetEntityName() === 'vip_t_spawn');
  const pool = starts.length > 0 ? starts : Entities.FindByClass('info_player_terrorist');
  const start = pool[Math.floor(Math.random() * pool.length)];
  if (start) marker(HUNT, start.GetAbsOrigin());
}

export function roundStart(vip: CSPlayerPawn | undefined): void {
  seenAt = null; nextLook = 0;
  nextPatrol = Instance.GetGameTime() + PATROL_SECONDS;
  patrolEnds = Instance.GetGameTime() + PATROL_UNTIL_SECONDS;
  patrol();
  if (vip) follow(vip);
}

function sees(t: CSPlayerPawn, vip: CSPlayerPawn): boolean {
  const from = t.GetEyePosition(), to = vip.GetEyePosition();
  const d = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
  const yaw = (t.GetEyeAngles().yaw * Math.PI) / 180;
  if (d.x * Math.cos(yaw) + d.y * Math.sin(yaw) < 0.5 * Math.hypot(d.x, d.y)) return false;   // 60 degrees each way
  const hit = Instance.TraceLine({ start: from, end: to, ignoreEntity: t });
  return !hit.didHit || hit.hitEntity === vip;
}

export function think(vip: CSPlayerPawn | undefined, ts: CSPlayerPawn[]): void {
  if (!vip) return;
  const now = Instance.GetGameTime();
  if (now < nextLook) return;
  nextLook = now + SEE_EVERY_SECONDS;
  if (ts.some((t) => t.GetTeamNumber() === TEAM_T && sees(t, vip))) { seenAt = now; marker(HUNT, vip.GetAbsOrigin()); }
  else if (seenAt === null && now < patrolEnds) { if (now >= nextPatrol) { nextPatrol = now + PATROL_SECONDS; patrol(); } }
  else if (seenAt === null || now - seenAt > LOST_AFTER_SECONDS) {
    const escape = Entities.FindByName(ENT.escape)[0];
    if (escape) marker(HUNT, escape.GetAbsOrigin());
  }
}
