// Bots play the objective (docs/mode.md, "Bots"): a bot VIP goes to the helicopter, the CTs stay with the VIP, the Ts go to
// where one of them last saw it, and otherwise keep moving between their starts. The behaviour itself is
// addon/scripts/ai/assassination/bt_default.kv3; a behaviour tree can walk to a named entity, so this file only keeps
// three markers in place.
import { Console, Entities, Instance, type CSPlayerPawn, type Entity, type Vector } from 'cs_script/point_script';
import { ENT, TEAM_T } from './constants';

const TREE = 'scripts/ai/assassination/bt_default.kv3';
const VIP = 'assassination_bot_vip';     // on the VIP
const GOAL = 'assassination_bot_goal';   // where the CTs near the VIP go
const HUNT = 'assassination_bot_hunt';   // where the Ts go
// The tree finds the VIP's marker by its class, so no other marker may have it.
const VIP_CLASS = 'info_target_server_only';
const SEE_EVERY_SECONDS = 0.5;
const LOST_AFTER_SECONDS = 6;   // then the Ts search on, on the VIP's way to the helicopter
const PATROL_SECONDS = 15;      // how long the Ts stay around one place, so they never camp

let lastSeen: Vector | undefined;
let patrolled: Entity | undefined;
let nextLook = 0;
let nextPatrol = 0;

export function useTree(): void { Console.SetConvar('mp_bot_ai_bt', TREE); }

function marker(name: string, at: Vector, classname = 'info_target'): void {
  const found: Entity | undefined = Entities.FindByName(name)[0];
  if (found) found.Teleport({ position: at });
  else Entities.Spawn([{ classname, origin: at, targetname: name }]);
}

/** A person decides where to go, so the CTs near a human VIP stay with them. A bot VIP goes to the helicopter,
 * until a person takes it over. */
function follow(vip: CSPlayerPawn): void {
  const at = vip.GetAbsOrigin();
  const byBot = vip.GetPlayerController()?.IsBot() ?? false;
  marker(VIP, at, VIP_CLASS);
  marker(GOAL, (byBot && Entities.FindByName(ENT.escape)[0]?.GetAbsOrigin()) || at);
}

const flat = (a: Vector, b: Vector): number => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * To another of the Ts' starts. Once the VIP has been seen: only those nearer to the helicopter than it was, and the
 * helicopter itself. The Ts know no more than what one of them saw.
 */
function patrol(): void {
  const all = Entities.FindByClass('info_player_terrorist');
  const own = all.filter((e) => e.GetEntityName() === 'vip_t_spawn');
  let places = own.length > 0 ? own : all;
  const escape = Entities.FindByName(ENT.escape)[0];
  if (lastSeen && escape) {
    const goal = escape.GetAbsOrigin(), left = flat(lastSeen, goal);
    places = [...places.filter((e) => flat(e.GetAbsOrigin(), goal) < left), escape];
  }
  const fresh = places.filter((e) => e !== patrolled);
  const pool = fresh.length > 0 ? fresh : places;
  patrolled = pool[Math.floor(Math.random() * pool.length)];
  if (patrolled) marker(HUNT, patrolled.GetAbsOrigin());
}

export function roundStart(vip: CSPlayerPawn | undefined): void {
  lastSeen = undefined; patrolled = undefined; nextLook = 0;
  nextPatrol = Instance.GetGameTime() + PATROL_SECONDS;
  patrol();
  if (vip) { follow(vip); return; }
  // No VIP (warmup, or no CT): the CTs go where the Ts are. Without its markers the tree fills the console with errors.
  const at = Entities.FindByName(HUNT)[0]?.GetAbsOrigin();
  if (at) { marker(VIP, at, VIP_CLASS); marker(GOAL, at); }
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
  follow(vip);
  if (now < nextLook) return;
  nextLook = now + SEE_EVERY_SECONDS;
  if (ts.some((t) => t.GetTeamNumber() === TEAM_T && sees(t, vip))) {
    lastSeen = vip.GetAbsOrigin();
    nextPatrol = now + LOST_AFTER_SECONDS;
    marker(HUNT, lastSeen);
  } else if (now >= nextPatrol) {
    nextPatrol = now + PATROL_SECONDS;
    patrol();
  }
}
