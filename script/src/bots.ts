// Bots play the objective (docs/mode.md, "Bots"): a bot VIP goes to the helicopter, the CTs stay with the VIP, the Ts go to
// where one of them last saw it, and otherwise keep moving between their starts. The behaviour itself is
// addon/scripts/ai/assassination/bt_default.kv3; a behaviour tree can walk to a named entity, so this file only keeps
// a few markers in place.
import { Console, Entities, Instance, type CSPlayerPawn, type Entity, type Vector } from 'cs_script/point_script';
import { ENT, TEAM_T } from './constants';

const TREE = 'scripts/ai/assassination/bt_default.kv3';
const VIP_GOAL = 'assassination_bot_vip_goal'; // where a bot VIP goes
const POINT = 'assassination_bot_point';   // where the CTs that lead go
const COVER = 'assassination_bot_cover';   // where the other CTs go
const HUNT = 'assassination_bot_hunt';     // where the Ts go
const AHEAD = 500, CATCH_UP = 400;   // the lead waits this far ahead of the VIP, until the VIP is this near
const BEHIND = 200, TRAIL = 60;      // cover stays this far back on the VIP's own path; how many steps of it are kept
const IN_THE_WAY = 120, STEP = 250;  // a bot nearer than this moves this far off
const ASIDE_SECONDS = 1;
const HEAD_START_SECONDS = 4;            // a bot VIP lets the lead go first
const TOO_FAR = 700, TOGETHER = 450;     // it stops when its escort is farther than the first, and goes on when it is within the second
const PATIENCE_SECONDS = 5, ALONE_SECONDS = 10;  // or after this long, for this long: standing in the open gets it killed
const SEE_EVERY_SECONDS = 0.5;
const LOST_AFTER_SECONDS = 6;   // then the Ts search on, on the VIP's way to the helicopter
const PATROL_SECONDS = 15;      // how long the Ts stay around one place, so they never camp

let lastSeen: Vector | undefined;
let patrolled: Entity | undefined;
let nextLook = 0;
let nextPatrol = 0;
let leadWaits: Vector | undefined;   // where the lead waits now
let trail: Vector[] = [];            // the VIP's path, newest last
let asideUntil = 0;
let vipGoes = false;                 // a bot VIP walks, or waits for its escort
let vipGoesUntil = 0;                // until then it does not look for its escort
let vipWaitsUntil: number | undefined;
let turnedBack = false;              // the VIP walks back along its own path

export function useTree(): void { Console.SetConvar('mp_bot_ai_bt', TREE); }

function marker(name: string, at: Vector): void {
  const found: Entity | undefined = Entities.FindByName(name)[0];
  if (found) found.Teleport({ position: at });
  else Entities.Spawn([{ classname: 'info_target', origin: at, targetname: name }]);
}

const flat = (a: Vector, b: Vector): number => Math.hypot(a.x - b.x, a.y - b.y);
const apart = (a: Vector, b: Vector): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** Does a bot VIP go on, or wait? It wants a living CT with it, and every person among them. */
function escorted(vip: CSPlayerPawn, cts: CSPlayerPawn[]): boolean {
  const now = Instance.GetGameTime(), at = vip.GetAbsOrigin();
  const others = cts.filter((c) => c !== vip);
  if (others.length === 0) return true;
  const within = (range: number): boolean => {
    const near = others.filter((c) => apart(c.GetAbsOrigin(), at) <= range);
    return near.length > 0 && others.every((c) => c.GetPlayerController()?.IsBot() || near.includes(c));
  };
  if (vipWaitsUntil === undefined) { vipWaitsUntil = now + HEAD_START_SECONDS; return false; }
  if (vipGoes) {
    if (now > vipGoesUntil && !within(TOO_FAR)) { vipGoes = false; vipWaitsUntil = now + PATIENCE_SECONDS; }
  } else if (now > vipWaitsUntil) {
    vipGoes = true; vipGoesUntil = now + ALONE_SECONDS;
  } else if (vipGoesUntil > 0 && within(TOGETHER)) vipGoes = true;
  return vipGoes;
}

/**
 * Where the CTs go. The lead walks ahead towards the escape and waits there for the VIP, the others cover from behind and get
 * out of the way. A person who is the VIP decides where to go; a bot goes to the escape, with its escort.
 */
function guard(vip: CSPlayerPawn, cts: CSPlayerPawn[]): void {
  const at = vip.GetAbsOrigin(), goal = Entities.FindByName(ENT.escape)[0]?.GetAbsOrigin() ?? at;
  const botVip = vip.GetPlayerController()?.IsBot() !== false;
  const bots = cts.filter((c) => c !== vip && c.GetPlayerController()?.IsBot());
  if (leadWaits && apart(leadWaits, at) < CATCH_UP) leadWaits = undefined;
  leadWaits ??= bots.map((c) => c.GetAbsOrigin())
    .find((p) => apart(p, at) > AHEAD && apart(p, at) < 2 * AHEAD && flat(p, goal) < flat(at, goal));

  const last = trail[trail.length - 1];
  if (!last || apart(last, at) > 20) {
    // Walking back along its own path unwinds it, so the place retreats before the VIP.
    const back = trail.findIndex((p, i) => i < trail.length - 3 && apart(p, at) < 40);
    turnedBack = back >= 0;
    if (turnedBack) trail.length = back;
    trail.push(at);
    if (trail.length > TRAIL) trail.shift();
  }
  const behind = [...trail].reverse().find((p) => apart(p, at) > BEHIND) ?? trail[0] ?? at;
  marker(VIP_GOAL, !botVip ? behind : escorted(vip, cts) ? goal : at);
  // A lead that the VIP has walked away from comes back first.
  marker(POINT, !leadWaits ? goal : apart(leadWaits, at) > 2 * AHEAD ? behind : leadWaits);
  const now = Instance.GetGameTime();
  if (turnedBack) { marker(COVER, behind); return; }
  if (now < asideUntil) return;
  const inTheWay = bots.find((c) => apart(c.GetAbsOrigin(), at) < IN_THE_WAY);
  const aside = inTheWay && freePlace(vip, inTheWay);
  if (aside) asideUntil = now + ASIDE_SECONDS;
  marker(COVER, aside ?? behind);
}

/** A place to step aside to: away from the VIP, or off its path when it walks; free of walls and with ground below. */
function freePlace(vip: CSPlayerPawn, bot: CSPlayerPawn): Vector | undefined {
  const at = vip.GetAbsOrigin(), from = bot.GetAbsOrigin(), v = vip.GetAbsVelocity();
  let away = Math.atan2(from.y - at.y, from.x - at.x);
  if (Math.hypot(v.x, v.y) > 50) {
    const path = Math.atan2(v.y, v.x);
    away = path + (Math.sin(away - path) < 0 ? -1 : 1) * 1.2;
  }
  for (const turn of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) {
    const to = { x: from.x + STEP * Math.cos(away + turn), y: from.y + STEP * Math.sin(away + turn), z: from.z };
    const wall = Instance.TraceBox({ mins: { x: -16, y: -16, z: 20 }, maxs: { x: 16, y: 16, z: 70 }, start: from, end: to, ignorePlayers: true });
    if (wall.didHit) continue;
    const ground = Instance.TraceLine({ start: { ...to, z: to.z + 40 }, end: { ...to, z: to.z - 80 }, ignorePlayers: true });
    if (ground.didHit) return ground.end;
  }
  return undefined;
}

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
  leadWaits = undefined; trail = []; asideUntil = 0; turnedBack = false;
  vipGoes = false; vipGoesUntil = 0; vipWaitsUntil = undefined;
  nextPatrol = Instance.GetGameTime() + PATROL_SECONDS;
  patrol();
  if (vip) { guard(vip, []); marker(VIP_GOAL, vip.GetAbsOrigin()); return; }
  // No VIP (warmup, or no CT): the CTs go where the Ts are. Without its markers the tree fills the console with errors.
  const at = Entities.FindByName(HUNT)[0]?.GetAbsOrigin();
  if (at) for (const name of [VIP_GOAL, POINT, COVER]) marker(name, at);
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
