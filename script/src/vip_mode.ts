// Assassination (VIP) mode. Rules: docs/mode.md. Structure follows Valve's Rush script
// (docs/mode.md): stock win rules off in live rounds, own elimination check, one think loop for the timer,
// a roundOver guard, restart detection, and a custom HUD driven per player.
import {
  Instance, Console, GameRules, Entities, CSPlayerController, CSPlayerPawn, CSRoundEndReason, CSTeamMoneyReason,
  CSRadarPoint, CSPrecache, CSWeaponBase, type Vector,
} from 'cs_script/point_script';
import { DEFAULT_CT_MODEL, ENT, TAG, TEAM_CT, TEAM_T, THINK_SECONDS } from './constants';
import { RULES } from './rules';
import { vipMayHold } from './weapons';
import * as hud from './hud';
import * as helicopter from './helicopter';
import * as bots from './bots';

const log = (msg: string): void => Instance.Msg(`${TAG} ${msg}`);

// ---- round state ---------------------------------------------------------------------------------------------------
let vipSlot: number | null = null;       // controller slot of this round's VIP
let previousVipSlot: number | null = null;
let roundOver = false;
let lastRoundsPlayed = 0;
let roundEndsAt: number | null = null;    // game time this round runs out, once its clock has been read
let clockFixed = false;                   // the engine's clock was found at 0 too early this round
let escapeOutputs: number[] = [];
let pendingBanner: { title: string; body: string; team: number } | null = null;
// The VIP can't buy (1.6 rule). CS2 has no per-player buy block, so the VIP's money is held for the round:
// taken when the VIP is chosen, given back when the round ends (docs/decisions.md).
const zoneHinted = new Set<number>();
let heldMoney: { slot: number; amount: number } | null = null;
// Weapons the VIP dropped, closed to pickup (the weapon's own CanBePickedUp, via ToggleCanBePickedUp) until the VIP
// has stayed out of reach for a while (a drop throws the gun ~100 units ahead, right where the VIP is walking), so
// walking on doesn't pick it up again and again. Teammates can't take it meanwhile. Value: game time the VIP left reach.
const closedWeapons = new Map<CSWeaponBase, number | null>();
const REACH = 160;
const REOPEN_AFTER_SECONDS = 2;
const RADIO_DELAY = 1.5; // CS2 has a CT say "let's go" as the freeze time ends; its longest such line lasts 1.5 s
let modelPrecache: CSPrecache | undefined;
let radioCalled = false;                  // this round's "Protect the VIP, team" has gone out

// ---- helpers -------------------------------------------------------------------------------------------------------
const controllersOf = (team: number) => Instance.GetAllPlayerControllers().filter((c) => c.IsConnected() && c.GetTeamNumber() === team);
const livingPawn = (c: CSPlayerController) => { const p = c.GetPlayerPawn(); return p && p.IsValid() && p.IsAlive() ? p : undefined; };

/** Rush's rule: a team with no players is never eliminated. */
function isTeamEliminated(team: number): boolean {
  const players = controllersOf(team);
  return players.length > 0 && players.every((c) => !livingPawn(c));
}

/** A team can also run out of living players when one leaves, with no kill. Checked once the engine has finished the change. */
function checkEliminationAfterLeaving(teams: number[]): void {
  Instance.QueueAfterThinks(() => {
    if (!isLive()) return;
    if (teams.includes(TEAM_CT) && isTeamEliminated(TEAM_CT)) endRound('ct_eliminated');
    else if (teams.includes(TEAM_T) && isTeamEliminated(TEAM_T)) endRound('t_eliminated');
  });
}

function vipController(): CSPlayerController | undefined {
  return vipSlot === null ? undefined : Instance.GetPlayerController(vipSlot);
}
function vipPawn(): CSPlayerPawn | undefined {
  const c = vipController(); return c ? livingPawn(c) : undefined;
}
function slotOfPawn(p: CSPlayerPawn | undefined): number | undefined {
  return p?.GetOriginalPlayerController()?.GetPlayerSlot();
}

function isLive(): boolean {
  return !GameRules.IsWarmupPeriod() && !roundOver;
}

// ---- round end -----------------------------------------------------------------------------------------------------
type Outcome = 'escaped' | 'assassinated' | 'vip_left' | 'ct_eliminated' | 't_eliminated' | 'timeout';

// Banner text is CS2's own localized tokens. Eliminations get no banner: the stock win panel already names them.
const OUTCOME_TEXT: Record<Exclude<Outcome, 'timeout'>, { title: string; body: string; team: number }> = {
  escaped:       { title: hud.TOKEN.vipEscaped, body: hud.TOKEN.ctsWin, team: TEAM_CT },
  assassinated:  { title: hud.TOKEN.vipAssassinated, body: hud.TOKEN.tsWin, team: TEAM_T },
  vip_left:      { title: hud.TOKEN.vipNotEscaped, body: hud.TOKEN.tsWin, team: TEAM_T },
  ct_eliminated: { title: '', body: '', team: TEAM_T },
  t_eliminated:  { title: '', body: '', team: TEAM_CT },
};

function endRound(outcome: Outcome): void {
  if (roundOver) return;
  let winner: number;
  let text: { title: string; body: string; team: number };
  if (outcome === 'timeout') {
    winner = TEAM_T;   // 1.6: the VIP not escaping in time is a T win
    text = { title: hud.TOKEN.vipNotEscaped, body: hud.TOKEN.tsWin, team: winner };
  } else {
    text = OUTCOME_TEXT[outcome];
    winner = text.team;
  }
  roundOver = true;
  pendingBanner = text.title ? text : null;
  log(`round end: ${outcome} winner=${winner}`);

  const reason = winner === TEAM_CT ? CSRoundEndReason.CTS_WIN : CSRoundEndReason.TERRORISTS_WIN;
  GameRules.AddTeamScore(winner, 1);
  GameRules.AddTeamMoney(winner, CSTeamMoneyReason.NONE, RULES.winMoney);
  if (outcome === 'escaped') { vipController()?.AddMoneySpendableNow(RULES.vipEscapeBonus); helicopter.takeOff(); }
  GameRules.TerminateRound(reason, Console.GetConvarNumber('mp_round_restart_delay') ?? 7);
  if (pendingBanner) hud.showBanner(text.title, text.body, text.team);
}

// ---- the VIP -------------------------------------------------------------------------------------------------------
function precacheModel(): void {
  modelPrecache?.Release();
  modelPrecache = Instance.Precache({ resources: [RULES.vipModel] });
}

function equipVip(p: CSPlayerPawn): void {
  p.DestroyWeapons();
  p.GiveNamedItem('weapon_knife', false);
  p.GiveNamedItem(RULES.vipPistol, true);
  const pistol = p.FindWeapon(RULES.vipPistol);
  if (pistol) pistol.SetReserveAmmo(Math.min(RULES.vipReserveMags, pistol.GetReserveAmmo()));
  p.SetMaxHealth(RULES.vipHealth);
  p.SetHealth(RULES.vipHealth);
  p.SetArmor(RULES.vipArmor);
  p.SetHasHelmet(RULES.vipHelmet);
  void dressVip(p);
}

/**
 * The model goes on only once every client has it: a round can start seconds after the map loads, and a player whose
 * model is still loading crashes CS2 (docs/mode.md). Until then the VIP keeps the CT look.
 */
async function dressVip(p: CSPlayerPawn): Promise<void> {
  let waited = false;
  while (!modelPrecache?.IsLoadedForAll()) {
    if (!modelPrecache) precacheModel();
    if (!waited) log('VIP model still loading: waiting');
    waited = true;
    await Instance.Delay(0.1);
    if (!p.IsValid() || !p.IsAlive() || slotOfPawn(p) !== vipSlot) return;
  }
  p.SetModel(RULES.vipModel);
  if (waited) log('VIP model loaded: put on');
}

/**
 * Random CT, avoiding last round's VIP when someone else can take the role. Humans come first:
 * a bot is VIP only when no human CT is.
 */
function pickVip(): CSPlayerController | undefined {
  const alive = controllersOf(TEAM_CT).filter((c) => livingPawn(c));
  if (alive.length === 0) return undefined;
  const humans = alive.filter((c) => !c.IsBot());
  const cts = humans.length > 0 ? humans : alive;
  const fresh = cts.filter((c) => c.GetPlayerSlot() !== previousVipSlot);
  const pool = fresh.length > 0 ? fresh : cts;
  return pool[Math.floor(Math.random() * pool.length)];
}

function announceRoles(): void {
  const vip = vipController();
  hud.setVip(vip ? { slot: vip.GetPlayerSlot(), name: vip.GetPlayerName() } : undefined);
}

/** 1.6's radio call to the CTs as the freeze time ends. The Ts' call and the round's result are CS2's own voices. */
function callProtectVip(): void {
  if (radioCalled) return;
  radioCalled = true;
  if (vipSlot === null) return;
  for (const c of controllersOf(TEAM_CT)) {
    if (c.IsBot() || !c.IsConnected()) continue;
    Instance.EntFireAtName({ name: ENT.radioVip, input: 'StartSoundOnSingleClient', value: c.GetPlayerSlot(), delay: RADIO_DELAY });
  }
  log('radio: protect the VIP');
}

function holdVipMoney(c: CSPlayerController): void {
  const amount = c.GetMoneySpendableNow();
  heldMoney = { slot: c.GetPlayerSlot(), amount };
  if (amount > 0) c.AddMoneySpendableNow(-amount);
  log(`holding ${amount} of the VIP's money; now ${c.GetMoneySpendableNow()}`);
}

/** Bots know the VIP as the CT without money (bots.ts), so what a bot VIP earns by a kill is held as well. */
function holdBotVipEarnings(): void {
  const c = vipController();
  if (!heldMoney || !c?.IsBot()) return;
  const earned = c.GetMoneySpendableNow();
  if (earned <= 0) return;
  c.AddMoneySpendableNow(-earned);
  heldMoney.amount += earned;
}

function releaseVipMoney(): void {
  if (!heldMoney) return;
  const c = Instance.GetPlayerController(heldMoney.slot);
  if (c && c.IsValid() && heldMoney.amount > 0) c.AddMoneySpendableNow(heldMoney.amount);
  log(`gave back ${heldMoney.amount} to slot ${heldMoney.slot}; now ${c?.GetMoneySpendableNow()}`);
  heldMoney = null;
}

// ---- escape zone ---------------------------------------------------------------------------------------------------
function connectEscape(): void {
  for (const id of escapeOutputs) Instance.DisconnectOutput(id);
  escapeOutputs = [];
  const zones = Entities.FindByName(ENT.escape);
  if (zones.length === 0) { log(`no ${ENT.escape} trigger in the map`); return; }
  for (const zone of zones) {
    const id = Instance.ConnectOutput(zone, 'OnStartTouch', ({ activator }) => {
      if (!isLive() || !(activator instanceof CSPlayerPawn)) return;
      const slot = slotOfPawn(activator);
      if (slot === vipSlot && activator.IsAlive()) { endRound('escaped'); return; }
      // 1.6's escape-zone hints, once per player per round.
      if (slot === undefined || zoneHinted.has(slot)) return;
      zoneHinted.add(slot);
      const team = activator.GetTeamNumber();
      if (team === TEAM_CT || team === TEAM_T) hud.hint(slot, team === TEAM_CT ? hud.TOKEN.zoneHintCt : hud.TOKEN.zoneHintT);
    });
    if (id !== undefined) escapeOutputs.push(id);
  }
  for (const r of Entities.FindByName(ENT.escapeRadar)) {
    if (r instanceof CSRadarPoint) { r.SetVisibleToTeam(TEAM_CT, true); r.SetVisibleToTeam(TEAM_T, true); }
  }
}

// ---- events --------------------------------------------------------------------------------------------------------
Instance.OnActivate(() => { precacheModel(); bots.useTree(); log('vip_mode: activated'); });

// Fires before every round's cleanup and respawns (also on mp_restartgame, which has no round end).
// The VIP role ends here, so last round's VIP respawns as a normal CT (not re-equipped, spawn pistol kept),
// and a held stake goes back before the engine's own money reset.
Instance.OnBeginRoundRestart(() => {
  releaseVipMoney();
  if (vipSlot !== null) previousVipSlot = vipSlot;
  vipSlot = null;
});

Instance.OnRoundStart(() => {
  const played = GameRules.GetRoundsPlayed();
  const restarted = played < lastRoundsPlayed;
  if (restarted) { previousVipSlot = null; log('match restart detected'); }
  lastRoundsPlayed = played;

  roundOver = false;
  roundEndsAt = null;
  clockFixed = false;
  radioCalled = false;
  helicopter.land();
  pendingBanner = null;
  hud.resetHud();
  zoneHinted.clear();
  if (GameRules.IsWarmupPeriod()) {
    Console.SetConvar('mp_ignore_round_win_conditions', false);
    return;
  }
  Console.SetConvar('mp_ignore_round_win_conditions', true);
  Console.SetConvar('mp_default_team_winner_no_objective', TEAM_T);

  connectEscape();
  const vip = pickVip();
  if (vip) {
    vipSlot = vip.GetPlayerSlot();
    const p = livingPawn(vip);
    if (p) equipVip(p);
    holdVipMoney(vip);
    log(`VIP is ${vip.GetPlayerName()} (slot ${vipSlot})`);
  } else {
    log('no CT alive: no VIP this round');
  }
  announceRoles();
  bots.roundStart(vipPawn());
  Instance.SetNextThink(Instance.GetGameTime() + THINK_SECONDS);
});

function reopenWeapons(): void {
  if (closedWeapons.size === 0) return;
  const vip = vipPawn();
  const now = Instance.GetGameTime();
  for (const [w, leftAt] of closedWeapons) {
    if (!w.IsValid()) { closedWeapons.delete(w); continue; }
    if (vip && distance(vip.GetAbsOrigin(), w.GetAbsOrigin()) < REACH) { closedWeapons.set(w, null); continue; }
    if (vip && leftAt === null) { closedWeapons.set(w, now); continue; }
    if (vip && now - (leftAt as number) < REOPEN_AFTER_SECONDS) continue;
    Instance.EntFireAtTarget(w, 'ToggleCanBePickedUp');
    closedWeapons.delete(w);
    log(`reopened ${w.GetData().GetName()} at ${vip ? Math.round(distance(vip.GetAbsOrigin(), w.GetAbsOrigin())) : '-'} units from the VIP`);
  }
}

const distancesFrom = (vip: CSPlayerPawn, team: number) => controllersOf(team).flatMap((c) => livingPawn(c) ?? [])
  .filter((p) => p !== vip).map((p) => Math.round(distance(p.GetAbsOrigin(), vip.GetAbsOrigin()))).join(',');
function distance(a: Vector, b: Vector): number { return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); }

Instance.OnRoundEnd(({ winningTeam, reason }) => {
  if (!roundOver) log(`round ended outside the mode: winner=${winningTeam} reason=${reason}`);
  roundOver = true;
  releaseVipMoney();
  const p = vipPawn();
  if (p) p.Unglow();
  hud.setVip(undefined);
  if (pendingBanner) hud.showBanner(pendingBanner.title, pendingBanner.body, pendingBanner.team);
});

Instance.OnPlayerReset(({ player }) => {
  const slot = slotOfPawn(player);
  if (slot === undefined) return;
  if (slot === vipSlot && player.GetTeamNumber() === TEAM_CT) { equipVip(player); return; }
  // Keep the VIP look unique: last round's VIP goes back to the default CT model.
  if (player.GetTeamNumber() === TEAM_CT && player.GetModelName() === RULES.vipModel) player.SetModel(DEFAULT_CT_MODEL);
});

Instance.OnPlayerKill(({ player }) => {
  if (!isLive()) return;
  if (slotOfPawn(player) === vipSlot) { endRound('assassinated'); return; }
  if (isTeamEliminated(TEAM_CT)) endRound('ct_eliminated');
  else if (isTeamEliminated(TEAM_T)) endRound('t_eliminated');
});

Instance.OnPlayerDisconnect(({ playerSlot }) => {
  if (!isLive()) return;
  if (playerSlot === vipSlot) { vipSlot = null; endRound('vip_left'); return; }
  const team = Instance.GetPlayerController(playerSlot)?.GetTeamNumber();
  checkEliminationAfterLeaving(team === TEAM_CT || team === TEAM_T ? [team] : [TEAM_CT, TEAM_T]);
});

Instance.OnPlayerTeamChanged(({ player, oldTeam }) => {
  const changed = slotOfPawn(player);
  if (changed !== undefined) hud.setVipSide(changed, player.GetTeamNumber());
  if (!isLive()) return;
  if (oldTeam === TEAM_CT && changed !== undefined && changed === vipSlot) { endRound('vip_left'); return; }
  // Only the team that was left: a player joining an empty team mid-round is not an elimination.
  checkEliminationAfterLeaving([oldTeam]);
});

Instance.OnWeaponPickup(({ weapon }) => {
  if (vipSlot === null || !isLive()) return;
  const owner = weapon.GetOwner();
  if (!owner || slotOfPawn(owner) !== vipSlot) return;
  const name = weapon.GetData().GetName();
  if (vipMayHold(name)) return;
  const slot = vipSlot;
  log(`VIP picked up ${name}: dropping it after this think`);
  // Act after the event, not inside it (Valve's Rush does follow-up changes with QueueAfterThinks too).
  Instance.QueueAfterThinks(() => {
    if (!weapon.IsValid() || !owner.IsValid() || weapon.GetOwner() !== owner || slotOfPawn(owner) !== slot) return;
    owner.DropWeapon(weapon);
    if (!closedWeapons.has(weapon)) Instance.EntFireAtTarget(weapon, 'ToggleCanBePickedUp');
    closedWeapons.set(weapon, null);
  });
});

/**
 * Has the round run out? The engine's round clock can't be trusted alone: when everyone has left mid-match and someone
 * joins again, it reads 0 until both teams have a player, and every round would end at once as a T win (seen in game,
 * docs/decisions.md 2026-12-22). Then the round runs on the mode's own time.
 */
function roundTimeIsUp(): boolean {
  const now = Instance.GetGameTime();
  const remaining = GameRules.GetRoundRemainingTime();
  if (remaining > 0) { roundEndsAt = now + remaining; return false; }
  if (roundEndsAt === null) roundEndsAt = now + (Console.GetConvarNumber('mp_roundtime') ?? 2) * 60;
  const left = roundEndsAt - now;
  if (left <= 1) return true;
  if (!clockFixed) {
    clockFixed = true;
    GameRules.SetRoundRemainingTime(left);
    log(`engine round clock at 0 with ${left.toFixed(1)} s left: using the mode's own`);
  }
  return false;
}

Instance.SetThink(() => {
  if (isLive() && !GameRules.IsFreezePeriod()) {
    callProtectVip();
    holdBotVipEarnings();
    bots.think(vipPawn(), controllersOf(TEAM_T).flatMap((c) => livingPawn(c) ?? []));
    if (roundTimeIsUp()) endRound('timeout');
  }
  reopenWeapons();
  Instance.SetNextThink(Instance.GetGameTime() + THINK_SECONDS);
});

// ---- console (test servers: cheat commands need sv_cheats 1, see docs/decisions.md) -------------------------------
Console.RegisterCheatCommand('vip_status', () => {
  log(`live=${isLive()} roundOver=${roundOver} vip=${vipController()?.GetPlayerName() ?? 'none'} slot=${vipSlot} ` +
      `remaining=${GameRules.GetRoundRemainingTime().toFixed(1)} escape_zones=${Entities.FindByName(ENT.escape).length}` +
      (vipPawn() ? ` vip_pos=${[vipPawn()!.GetAbsOrigin().x, vipPawn()!.GetAbsOrigin().y, vipPawn()!.GetAbsOrigin().z].map(Math.round).join(' ')}` +
        ` from_vip: ct=${distancesFrom(vipPawn()!, TEAM_CT)} t=${distancesFrom(vipPawn()!, TEAM_T)}` : ''));
});

log('vip_mode: loaded');
