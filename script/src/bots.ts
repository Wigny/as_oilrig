// Bots play the objective (docs/mode.md, "Bots"): a bot VIP goes to the helicopter, the CTs stay with the VIP, the Ts go to
// where one of them last saw it, and otherwise keep moving between their starts. The behaviour itself is
// addon/scripts/ai/assassination/bt_default.kv3; a behaviour tree can walk to a named entity, so this file only keeps
// a few markers in place.
import { Console, Entities, Instance, type CSPlayerPawn, type Entity, type Vector } from 'cs_script/point_script';
import { ENT, TEAM_T } from './constants';

const TREE = 'scripts/ai/assassination/bt_default.kv3';
const VIP = 'assassination_bot_vip';     // on the VIP
const PERSON = 'assassination_bot_person'; // on the VIP too, while a person plays it
const GOAL = 'assassination_bot_goal';   // the helicopter
const HUNT = 'assassination_bot_hunt';   // where the Ts go
const WAIT = 'assassination_bot_wait_';   // on each CT bot that is far enough ahead of a person who is the VIP
const ASIDE = 'assassination_bot_aside_'; // where a CT bot that is in the way of a person who is the VIP goes
// The trees find these four by class, so nothing else may have it.
const VIP_CLASS = 'info_target_server_only';
const PERSON_CLASS = 'info_target_instructor_hint';
const WAIT_CLASS = 'info_target_choreo';
const ASIDE_CLASS = 'info_target';
const NAMED_CLASS = 'info_teleport_destination';   // for the markers that are only walked to by name
const AHEAD_MIN = 450, AHEAD_MAX = 900;
const IN_THE_WAY = 120, STEP = 200, TRY_ANOTHER_SECONDS = 1;
const SEE_EVERY_SECONDS = 0.5;
const LOST_AFTER_SECONDS = 6;   // then the Ts search on, on the VIP's way to the helicopter
const PATROL_SECONDS = 15;      // how long the Ts stay around one place, so they never camp

let lastSeen: Vector | undefined;
let patrolled: Entity | undefined;
let nextLook = 0;
let nextPatrol = 0;
const nextAside = new Map<number, number>();   // by slot: when to choose another place, in case it could not get there

export function useTree(): void { Console.SetConvar('mp_bot_ai_bt', TREE); }

function marker(name: string, at: Vector, classname = NAMED_CLASS): void {
  const found: Entity | undefined = Entities.FindByName(name)[0];
  if (found) found.Teleport({ position: at });
  else Entities.Spawn([{ classname, origin: at, targetname: name }]);
}

/** A bot VIP and its escorts go to the helicopter. A person decides where to go, so there the CTs guard them (bt_escort.kv3). */
function follow(vip: CSPlayerPawn): void {
  const at = vip.GetAbsOrigin();
  marker(VIP, at, VIP_CLASS);
  marker(GOAL, Entities.FindByName(ENT.escape)[0]?.GetAbsOrigin() ?? at);
  if (vip.GetPlayerController()?.IsBot() === false) marker(PERSON, at, PERSON_CLASS);
  else noPerson();
}

const remove = (name: string): void => { for (const e of Entities.FindByName(name)) e.Remove(); };
const noPerson = (): void => remove(PERSON);

/** What a tree can't tell by itself: which bots are ahead of the VIP and should wait for it, and where one in its way can step aside. */
function guard(vip: CSPlayerPawn, cts: CSPlayerPawn[]): void {
  const goal = Entities.FindByName(ENT.escape)[0]?.GetAbsOrigin();
  if (!goal || vip.GetPlayerController()?.IsBot() !== false) return;
  const at = vip.GetAbsOrigin();
  for (const c of cts) {
    const player = c.GetPlayerController();
    if (c === vip || !player?.IsBot()) continue;
    const here = c.GetAbsOrigin(), apart = Math.hypot(here.x - at.x, here.y - at.y, here.z - at.z);
    const name = WAIT + player.GetPlayerSlot();
    if (apart > AHEAD_MIN && apart < AHEAD_MAX && flat(here, goal) < flat(at, goal)) marker(name, here, WAIT_CLASS);
    else remove(name);
    const aside = ASIDE + player.GetPlayerSlot();
    if (apart > IN_THE_WAY) { remove(aside); nextAside.delete(player.GetPlayerSlot()); continue; }
    const now = Instance.GetGameTime(), due = nextAside.get(player.GetPlayerSlot());
    if (due !== undefined && now < due) continue;
    nextAside.set(player.GetPlayerSlot(), now + TRY_ANOTHER_SECONDS);
    const to = freePlace(vip, c, due !== undefined);
    if (to) marker(aside, to, ASIDE_CLASS);
  }
}

/** A place to step aside to: away from the VIP, or off its path when it walks; free of walls and with ground below. */
function freePlace(vip: CSPlayerPawn, bot: CSPlayerPawn, again: boolean): Vector | undefined {
  const at = vip.GetAbsOrigin(), from = bot.GetAbsOrigin(), v = vip.GetAbsVelocity();
  let away = Math.atan2(from.y - at.y, from.x - at.x);
  if (Math.hypot(v.x, v.y) > 50) {
    const path = Math.atan2(v.y, v.x);
    away = path + (Math.sin(away - path) < 0 ? -1 : 1) * 1.2;
  }
  if (again) away += (Math.random() - 0.5) * 3;
  for (const turn of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) {
    const to = { x: from.x + STEP * Math.cos(away + turn), y: from.y + STEP * Math.sin(away + turn), z: from.z };
    const wall = Instance.TraceBox({ mins: { x: -16, y: -16, z: 20 }, maxs: { x: 16, y: 16, z: 70 }, start: from, end: to, ignorePlayers: true });
    if (wall.didHit) continue;
    const ground = Instance.TraceLine({ start: { ...to, z: to.z + 40 }, end: { ...to, z: to.z - 80 }, ignorePlayers: true });
    if (ground.didHit) return ground.end;
  }
  return undefined;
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
  lastSeen = undefined; patrolled = undefined; nextLook = 0; nextAside.clear();
  nextPatrol = Instance.GetGameTime() + PATROL_SECONDS;
  patrol();
  remove(`${WAIT}*`); remove(`${ASIDE}*`);
  if (vip) { follow(vip); return; }
  noPerson();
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

export function think(vip: CSPlayerPawn | undefined, ts: CSPlayerPawn[], cts: CSPlayerPawn[]): void {
  if (!vip) return;
  const now = Instance.GetGameTime();
  follow(vip);
  guard(vip, cts);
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
