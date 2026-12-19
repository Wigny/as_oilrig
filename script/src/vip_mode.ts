// as_oilrig VIP (Assassination) mode. Rules: docs/mode-spec.md. Structure follows Valve's Rush script
// (docs/prior-work.md): stock win rules off in live rounds, own elimination check, one think loop for the timer,
// a roundOver guard, restart detection, and a custom HUD driven per player.
import {
  Instance, Console, GameRules, Entities, CSPlayerController, CSPlayerPawn, CSRoundEndReason, CSTeamMoneyReason,
  CSDamageTypes, CSRadarPoint, CSPrecache, CSWeaponBase, type Vector,
} from 'cs_script/point_script';
import { DEFAULT_CT_MODEL, ENT, TAG, TEAM_CT, TEAM_NONE, TEAM_T, THINK_SECONDS } from './constants';
import { SCHEMA, SettingName, SettingsStore, parse } from './settings';
import { vipMayHold, type VipKit } from './weapons';
import * as hud from './hud';

const log = (msg: string): void => Instance.Msg(`${TAG} ${msg}`);
const settings = new SettingsStore();
const S = () => settings.active;

// ---- round state ---------------------------------------------------------------------------------------------------
let vipSlot: number | null = null;       // controller slot of this round's VIP
let previousVipSlot: number | null = null;
let roundOver = false;
let lastRoundsPlayed = 0;
let escapeOutput: number | undefined;
let pendingBanner: { title: string; body: string; team: number } | null = null;
// The VIP can't buy (1.6 rule). CS2 has no per-player buy block, so the VIP's money is held for the round:
// taken when the VIP is chosen, given back when the round ends (docs/review-log.md, problem 2).
let heldMoney: { slot: number; amount: number } | null = null;
// Weapons the VIP dropped, closed to pickup (the weapon's own CanBePickedUp, via ToggleCanBePickedUp) until the VIP
// has stayed out of reach for a while (a drop throws the gun ~100 units ahead, right where the VIP is walking), so
// walking on doesn't pick it up again and again. Teammates can't take it meanwhile. Value: game time the VIP left reach.
const closedWeapons = new Map<CSWeaponBase, number | null>();
const REACH = 160;
const REOPEN_AFTER_SECONDS = 2;
let modelPrecache: CSPrecache | undefined;

// ---- helpers -------------------------------------------------------------------------------------------------------
const controllersOf = (team: number) => Instance.GetAllPlayerControllers().filter((c) => c.GetTeamNumber() === team);
const livingPawn = (c: CSPlayerController) => { const p = c.GetPlayerPawn(); return p && p.IsValid() && p.IsAlive() ? p : undefined; };

/** Rush's rule: a team with no players is never eliminated. */
function isTeamEliminated(team: number): boolean {
  const players = controllersOf(team);
  return players.length > 0 && players.every((c) => !livingPawn(c));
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

const OUTCOME_TEXT: Record<Exclude<Outcome, 'timeout'>, { title: string; body: string; team: number }> = {
  escaped:       { title: 'The VIP has escaped', body: 'Counter-Terrorists win', team: TEAM_CT },
  assassinated:  { title: 'The VIP has been assassinated', body: 'Terrorists win', team: TEAM_T },
  vip_left:      { title: 'The VIP has left the rig', body: 'Terrorists win', team: TEAM_T },
  ct_eliminated: { title: 'Counter-Terrorists eliminated', body: 'Terrorists win', team: TEAM_T },
  t_eliminated:  { title: 'Terrorists eliminated', body: 'Counter-Terrorists win', team: TEAM_CT },
};

function endRound(outcome: Outcome): void {
  if (roundOver) return;
  let winner: number;
  let text: { title: string; body: string; team: number };
  if (outcome === 'timeout') {
    const r = S().timeout_result;
    winner = r === 't_win' ? TEAM_T : r === 'ct_win' ? TEAM_CT : TEAM_NONE;
    text = { title: 'The VIP did not escape in time', body: winner === TEAM_T ? 'Terrorists win' : winner === TEAM_CT ? 'Counter-Terrorists win' : 'Round draw', team: winner };
  } else {
    text = OUTCOME_TEXT[outcome];
    winner = text.team;
  }
  roundOver = true;
  pendingBanner = text;
  log(`round end: ${outcome} winner=${winner}`);

  const reason = winner === TEAM_CT ? CSRoundEndReason.CTS_WIN : winner === TEAM_T ? CSRoundEndReason.TERRORISTS_WIN : CSRoundEndReason.DRAW;
  if (winner !== TEAM_NONE) {
    GameRules.AddTeamScore(winner, 1);
    if (S().win_money > 0) GameRules.AddTeamMoney(winner, CSTeamMoneyReason.NONE, S().win_money);
  }
  if (outcome === 'escaped' && S().vip_escape_bonus > 0) vipController()?.AddMoneySpendableNow(S().vip_escape_bonus);
  GameRules.TerminateRound(reason, Console.GetConvarNumber('mp_round_restart_delay') ?? 7);
  hud.showBanner(text.title, text.body, text.team);
}

// ---- the VIP -------------------------------------------------------------------------------------------------------
function kit(): VipKit {
  return { primary: S().vip_primary, secondary: S().vip_secondary, knife: S().vip_spawn_knife, grenades: S().vip_give_grenades, taser: S().vip_give_taser };
}

function precacheModel(): void {
  modelPrecache?.Release();
  modelPrecache = Instance.Precache({ resources: [S().vip_model] });
}

function equipVip(p: CSPlayerPawn): void {
  const s = S();
  p.DestroyWeapons();
  if (s.vip_spawn_knife) p.GiveNamedItem('weapon_knife', false);
  if (s.vip_primary) p.GiveNamedItem(s.vip_primary, false);
  p.GiveNamedItem(s.vip_secondary, true);
  if (s.vip_give_taser) p.GiveNamedItem('weapon_taser', false);
  const pistol = p.FindWeapon(s.vip_secondary);
  if (pistol) pistol.SetReserveAmmo(Math.min(s.vip_reserve_mags, pistol.GetReserveAmmo()));
  p.SetMaxHealth(s.vip_health);
  p.SetHealth(s.vip_health);
  p.SetArmor(s.vip_armor);
  p.SetHasHelmet(s.vip_helmet);
  if (s.vip_model) p.SetModel(s.vip_model);
  if (s.vip_glow === 2) p.Glow({ r: 242, g: 106, b: 27 }); else p.Unglow();
}

/** Random CT, avoiding last round's VIP when someone else can take the role. */
function pickVip(): CSPlayerController | undefined {
  const cts = controllersOf(TEAM_CT).filter((c) => livingPawn(c));
  if (cts.length === 0) return undefined;
  const fresh = cts.filter((c) => c.GetPlayerSlot() !== previousVipSlot);
  const pool = fresh.length > 0 ? fresh : cts;
  return pool[Math.floor(Math.random() * pool.length)];
}

function announceRoles(): void {
  const vip = vipController();
  const name = vip?.GetPlayerName() ?? '';
  for (const c of Instance.GetAllPlayerControllers()) {
    const slot = c.GetPlayerSlot();
    if (slot === vipSlot) hud.notify(slot, heldMoney && heldMoney.amount > 0
      ? `You are the VIP. Reach the helicopter. Your ${heldMoney.amount} is kept until the round ends.`
      : 'You are the VIP. Reach the helicopter on the helipad.', 6);
    else if (c.GetTeamNumber() === TEAM_CT) hud.notify(slot, vip ? `Escort ${name} to the helicopter` : 'No VIP this round', 6);
    else if (c.GetTeamNumber() === TEAM_T) hud.notify(slot, vip ? `Assassinate the VIP, ${name}` : 'No VIP this round', 6);
  }
}

function holdVipMoney(c: CSPlayerController): void {
  if (S().vip_can_buy) return;
  const amount = c.GetMoneySpendableNow();
  heldMoney = { slot: c.GetPlayerSlot(), amount };
  if (amount > 0) c.AddMoneySpendableNow(-amount);
  log(`holding ${amount} of the VIP's money; now ${c.GetMoneySpendableNow()}`);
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
  if (escapeOutput !== undefined) Instance.DisconnectOutput(escapeOutput);
  escapeOutput = undefined;
  const zones = Entities.FindByName(ENT.escape);
  if (zones.length === 0) { log(`no ${ENT.escape} trigger in the map`); return; }
  for (const zone of zones) {
    escapeOutput = Instance.ConnectOutput(zone, 'OnStartTouch', ({ activator }) => {
      if (!isLive() || !(activator instanceof CSPlayerPawn)) return;
      if (slotOfPawn(activator) === vipSlot && activator.IsAlive()) endRound('escaped');
    });
  }
  for (const r of Entities.FindByName(ENT.escapeRadar)) {
    if (r instanceof CSRadarPoint) { r.SetVisibleToTeam(TEAM_CT, true); r.SetVisibleToTeam(TEAM_T, true); }
  }
}

// ---- events --------------------------------------------------------------------------------------------------------
Instance.OnActivate(() => { precacheModel(); log('vip_mode: activated'); });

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

  const modelBefore = S().vip_model;
  settings.applyPending();
  if (S().vip_model !== modelBefore) precacheModel();

  roundOver = false;
  pendingBanner = null;
  hud.resetHud();
  if (GameRules.IsWarmupPeriod()) {
    Console.SetConvar('mp_ignore_round_win_conditions', false);
    return;
  }
  Console.SetConvar('mp_ignore_round_win_conditions', true);
  const tr = S().timeout_result;
  Console.SetConvar('mp_default_team_winner_no_objective', tr === 't_win' ? TEAM_T : tr === 'ct_win' ? TEAM_CT : -1);

  connectEscape();
  const vip = pickVip();
  if (vip) {
    vipSlot = vip.GetPlayerSlot();
    const p = livingPawn(vip);
    if (p) equipVip(p);
    holdVipMoney(vip);
    hud.setVipTag(vipSlot, true, 'Reach the helicopter on the helipad');
    log(`VIP is ${vip.GetPlayerName()} (slot ${vipSlot})`);
  } else {
    log('no CT alive: no VIP this round');
  }
  announceRoles();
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

function distance(a: Vector, b: Vector): number { return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); }

Instance.OnRoundEnd(({ winningTeam, reason }) => {
  if (!roundOver) log(`round ended outside the mode: winner=${winningTeam} reason=${reason}`);
  roundOver = true;
  releaseVipMoney();
  const p = vipPawn();
  if (p) p.Unglow();
  if (vipSlot !== null) hud.setVipTag(vipSlot, false);
  if (pendingBanner) hud.showBanner(pendingBanner.title, pendingBanner.body, pendingBanner.team);
});

Instance.OnPlayerReset(({ player }) => {
  const slot = slotOfPawn(player);
  if (slot === undefined) return;
  if (slot === vipSlot && player.GetTeamNumber() === TEAM_CT) { equipVip(player); return; }
  // Keep the VIP look unique: a CT who owns the VIP agent gets the default CT model.
  if (player.GetTeamNumber() === TEAM_CT && S().vip_model && player.GetModelName() === S().vip_model) player.SetModel(DEFAULT_CT_MODEL);
});

Instance.OnPlayerKill(({ player }) => {
  if (!isLive()) return;
  if (slotOfPawn(player) === vipSlot) { endRound('assassinated'); return; }
  if (!S().elimination_wins) return;
  if (isTeamEliminated(TEAM_CT)) endRound('ct_eliminated');
  else if (isTeamEliminated(TEAM_T)) endRound('t_eliminated');
});

Instance.OnPlayerDisconnect(({ playerSlot }) => {
  if (isLive() && playerSlot === vipSlot) { vipSlot = null; endRound('vip_left'); }
});

Instance.OnPlayerTeamChanged(({ player, oldTeam }) => {
  if (isLive() && oldTeam === TEAM_CT && slotOfPawn(player) === vipSlot) endRound('vip_left');
});

Instance.OnWeaponPickup(({ weapon }) => {
  if (vipSlot === null || !isLive() || S().vip_pickup_weapons) return;
  const owner = weapon.GetOwner();
  if (!owner || slotOfPawn(owner) !== vipSlot) return;
  const name = weapon.GetData().GetName();
  if (vipMayHold(name, kit())) return;
  const slot = vipSlot;
  log(`VIP picked up ${name}: dropping it after this think`);
  // Act after the event, not inside it (Valve's Rush does follow-up changes with QueueAfterThinks too).
  Instance.QueueAfterThinks(() => {
    if (!weapon.IsValid() || !owner.IsValid() || weapon.GetOwner() !== owner || slotOfPawn(owner) !== slot) return;
    owner.DropWeapon(weapon);
    if (!closedWeapons.has(weapon)) Instance.EntFireAtTarget(weapon, 'ToggleCanBePickedUp');
    closedWeapons.set(weapon, null);
    hud.notify(slot, 'The VIP cannot pick up weapons');
  });
});

Instance.OnModifyPlayerDamage((e) => {
  if (slotOfPawn(e.player) !== vipSlot || S().vip_fire_damage_mult === 1) return;
  if ((e.damageTypes & CSDamageTypes.BURN) !== 0) return { damage: e.damage * S().vip_fire_damage_mult };
});

Instance.SetThink(() => {
  if (isLive() && !GameRules.IsFreezePeriod()) {
    if (GameRules.GetRoundRemainingTime() <= 0) endRound('timeout');
  }
  reopenWeapons();
  Instance.SetNextThink(Instance.GetGameTime() + THINK_SECONDS);
});

// ---- console (test servers: cheat commands need sv_cheats 1, see docs/review-log.md) -------------------------------
Console.RegisterCheatCommand('vip_settings', () => {
  for (const k of Object.keys(SCHEMA) as SettingName[]) {
    const pending = settings.pendingValue(k);
    log(`${k} = ${String(S()[k])}${pending !== undefined ? ` (next round: ${String(pending)})` : ''}  [default ${String(SCHEMA[k].def)}] ${SCHEMA[k].help}`);
  }
});
Console.RegisterCheatCommand('vip_set', (args) => {
  const [name, ...rest] = args.trim().split(/\s+/);
  if (!name || !(name in SCHEMA)) { log(`vip_set: unknown setting "${name ?? ''}"; see vip_settings`); return; }
  const r = parse(name as SettingName, rest.join(' '));
  if ('error' in r) { log(`vip_set: ${r.error}`); return; }
  settings.queue(name as SettingName, r.value);
  log(`vip_set: ${name} = ${String(r.value)} from the next round`);
});
Console.RegisterCheatCommand('vip_reset', (args) => {
  const name = args.trim();
  if (name && !(name in SCHEMA)) { log(`vip_reset: unknown setting "${name}"`); return; }
  settings.reset(name ? (name as SettingName) : undefined);
  log(`vip_reset: ${name || 'all settings'} back to default from the next round`);
});
Console.RegisterCheatCommand('vip_status', () => {
  log(`live=${isLive()} roundOver=${roundOver} vip=${vipController()?.GetPlayerName() ?? 'none'} slot=${vipSlot} ` +
      `remaining=${GameRules.GetRoundRemainingTime().toFixed(1)} escape_zones=${Entities.FindByName(ENT.escape).length}` +
      (vipPawn() ? ` vip_pos=${[vipPawn()!.GetAbsOrigin().x, vipPawn()!.GetAbsOrigin().y, vipPawn()!.GetAbsOrigin().z].map(Math.round).join(' ')}` : ''));
});

log('vip_mode: loaded');
