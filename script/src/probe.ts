// Tests of what the script API can do (docs/mode.md, "API findings"). Not part of the mode: `npm run probe` deploys it, for a
// point_script of its own on a test map.
// Every probe is a cheat command (sv_cheats 1) that prints "PROBE <name> ..." lines.
import {
  Instance, Console, GameRules, Entities, CustomHudLayout, CSRadarPoint, CSRoundEndReason, CSPlayerPawn, CSDamageTypes, CSTeamMoneyReason, CSGrenadeType,
} from 'cs_script/point_script';

const out = (name: string, msg: string): void => Instance.Msg(`PROBE ${name} ${msg}`);

function hostPawn(): CSPlayerPawn | undefined {
  const c = Instance.GetPlayerController(0);
  return c?.GetPlayerPawn();
}

function weaponsOf(p: CSPlayerPawn): string {
  const names: string[] = [];
  for (let slot = 0; slot <= 12; slot++) {
    const w = p.FindWeaponBySlot(slot);
    if (w) names.push(`${slot}:${w.GetData().GetName()}`);
  }
  return names.join(',') || '(none)';
}

// --- 1. armor above 100 -------------------------------------------------------------------------
Instance.RegisterCheatCommand('probe_armor', (args) => {
  const p = hostPawn(); if (!p) return out('armor', 'no pawn');
  const want = Number(args.trim() || '200');
  p.SetArmor(want); p.SetHasHelmet(true);
  out('armor', `set=${want} read_now=${p.GetArmor()} helmet=${p.HasHelmet()}`);
  Instance.Delay(1).then(() => { if (p.IsValid()) out('armor', `read_after_1s=${p.GetArmor()}`); });
});

// --- 2. model across respawn --------------------------------------------------------------------
let wantedModel = '';
Instance.RegisterCheatCommand('probe_model', (args) => {
  const p = hostPawn(); if (!p) return out('model', 'no pawn');
  wantedModel = args.trim();
  out('model', `before=${p.GetModelName()}`);
  p.SetModel(wantedModel);
  out('model', `after_set=${p.GetModelName()}`);
});

// --- 3. loadout control -------------------------------------------------------------------------
Instance.RegisterCheatCommand('probe_loadout', () => {
  const p = hostPawn(); if (!p) return out('loadout', 'no pawn');
  out('loadout', `before=${weaponsOf(p)}`);
  p.DestroyWeapons();
  p.GiveNamedItem('weapon_knife', false);
  p.GiveNamedItem('weapon_usp_silencer', true);
  const usp = p.FindWeapon('weapon_usp_silencer');
  if (usp) { usp.SetReserveAmmo(24); }
  out('loadout', `after=${weaponsOf(p)} usp_clip=${usp?.GetClipAmmo()} usp_reserve=${usp?.GetReserveAmmo()}`);
});

// --- 4. pickup / buy interception ----------------------------------------------------------------
let blockPickups = false;
Instance.RegisterCheatCommand('probe_block', (args) => {
  blockPickups = args.trim() !== '0';
  out('block', `pickups_blocked=${blockPickups}`);
});
Instance.OnWeaponPickup(({ weapon }) => {
  const owner = weapon.GetOwner();
  const name = weapon.GetData().GetName();
  const money = owner?.GetPlayerController()?.GetMoneySpendableNow();
  const buying = owner?.IsBuyMenuOpen();
  out('pickup', `weapon=${name} price=${weapon.GetData().GetPrice()} owner_team=${owner?.GetTeamNumber()} money_now=${money} buymenu=${buying}`);
  if (blockPickups && owner && name !== 'weapon_knife' && name !== 'weapon_usp_silencer') {
    const ctrl = owner.GetPlayerController();
    owner.DestroyWeapon(weapon);
    ctrl?.AddMoneySpendableNow(weapon.GetData().GetPrice());
    out('pickup', `destroyed ${name}; refunded=${weapon.GetData().GetPrice()} money_after=${ctrl?.GetMoneySpendableNow()} now_has=${weaponsOf(owner)}`);
  }
});

// --- 5. script-owned round end ------------------------------------------------------------------
Instance.RegisterCheatCommand('probe_win', (args) => {
  const team = args.trim() === 't' ? 2 : 3;
  const reason = team === 3 ? CSRoundEndReason.CTS_WIN : CSRoundEndReason.TERRORISTS_WIN;
  out('win', `before ct=${GameRules.GetTeamScore(3)} t=${GameRules.GetTeamScore(2)}`);
  GameRules.AddTeamScore(team, 1);
  GameRules.TerminateRound(reason, 3);
  GameRules.AddTeamMoney(team, CSTeamMoneyReason.WIN_BY_HOSTAGE_RESCUE);
  out('win', `after ct=${GameRules.GetTeamScore(3)} t=${GameRules.GetTeamScore(2)}`);
});
Instance.OnRoundEnd(({ winningTeam, reason }) => out('roundend', `winner=${winningTeam} reason=${reason}`));

// --- 6. convars, timer, save data ----------------------------------------------------------------
Instance.RegisterCheatCommand('probe_rules', () => {
  Console.SetConvar('mp_ignore_round_win_conditions', true);
  out('rules', `ignore_win=${Console.GetConvarBoolean('mp_ignore_round_win_conditions')} roundtime=${Console.GetConvarNumber('mp_roundtime')}`);
  out('rules', `custom_convar vip_test=${String(Console.GetConvarNumber('vip_test'))}`);
  out('rules', `remaining=${GameRules.GetRoundRemainingTime()} warmup=${GameRules.IsWarmupPeriod()} freeze=${GameRules.IsFreezePeriod()}`);
  GameRules.SetRoundRemainingTime(8);
  out('rules', `remaining_after_set=${GameRules.GetRoundRemainingTime()}`);
});
Instance.RegisterCheatCommand('probe_save', (args) => {
  const before = Instance.GetSaveData();
  Instance.SetSaveData(JSON.stringify({ probe: args.trim() || 'x', at: Instance.GetGameTime() }));
  out('save', `before=${before} after=${Instance.GetSaveData()}`);
});

// --- 7. glow, damage -----------------------------------------------------------------------------
Instance.RegisterCheatCommand('probe_glow', () => {
  const p = hostPawn(); if (!p) return out('glow', 'no pawn');
  p.Glow({ r: 255, g: 200, b: 0 });
  out('glow', `glowing=${p.IsGlowing()}`);
});
let fireMult = 1;
Instance.RegisterCheatCommand('probe_firemult', (args) => { fireMult = Number(args.trim() || '2'); out('dmg', `fire_mult=${fireMult}`); });
Instance.OnModifyPlayerDamage((e) => {
  out('dmg', `victim_team=${e.player.GetTeamNumber()} dmg=${e.damage} types=${e.damageTypes} burn=${(e.damageTypes & CSDamageTypes.BURN) !== 0}`);
  if ((e.damageTypes & CSDamageTypes.BURN) !== 0 && fireMult !== 1) return { damage: e.damage * fireMult };
});
Instance.OnPlayerDamage((e) => out('dmg', `taken=${e.damage} hp=${e.player.GetHealth()} armor=${e.player.GetArmor()}`));

// --- events that matter for the mode -------------------------------------------------------------
Instance.OnPlayerReset(({ player }) => {
  out('reset', `team=${player.GetTeamNumber()} hp=${player.GetHealth()} armor=${player.GetArmor()} model=${player.GetModelName()} weapons=${weaponsOf(player)}`);
  if (wantedModel && player.GetPlayerController()?.GetPlayerSlot() === 0) {
    out('model', `after_reset_model=${player.GetModelName()} wanted=${wantedModel}`);
  }
});
Instance.OnPlayerKill(({ player, attacker }) => out('kill', `victim_team=${player.GetTeamNumber()} attacker=${attacker?.GetClassName()}`));
Instance.OnPlayerDisconnect(({ playerSlot }) => out('disconnect', `slot=${playerSlot}`));
Instance.OnRoundStart(() => out('round', `start players=${Instance.GetAllPlayerControllers().length}`));

// --- 8. ammo after give, fire damage --------------------------------------------------------------
Instance.RegisterCheatCommand('probe_ammo', (args) => {
  const p = hostPawn(); if (!p) return out('ammo', 'no pawn');
  const [wname, wantArg] = args.trim().split(/\s+/);
  const usp = p.FindWeapon(wname || 'weapon_usp_silencer');
  if (!usp) return out('ammo', `no ${wname}`);
  out('ammo', `clip=${usp.GetClipAmmo()} reserve=${usp.GetReserveAmmo()} max_clip=${usp.GetData().GetMaxClipAmmo()} max_reserve=${usp.GetData().GetMaxReserveAmmo()}`);
  const want = Number(wantArg || '24');
  usp.SetReserveAmmo(want);
  out('ammo', `set_reserve=${want} read_now=${usp.GetReserveAmmo()}`);
  Instance.Delay(0.5).then(() => { if (usp.IsValid()) out('ammo', `read_after=${usp.GetReserveAmmo()}`); });
});
Instance.RegisterCheatCommand('probe_fire', () => {
  const p = hostPawn(); if (!p) return out('fire', 'no pawn');
  const at = p.GetAbsOrigin();
  Instance.SpawnGrenadeProjectile({ type: CSGrenadeType.MOLOTOV, position: { x: at.x, y: at.y, z: at.z + 8 } });
  out('fire', `molotov at feet; hp=${p.GetHealth()} mult=${fireMult}`);
});

// --- 9. message channels ------------------------------------------------------------------------
Instance.RegisterCheatCommand('probe_msg', (args) => {
  const text = args.trim() || 'The VIP has escaped!';
  out('msg', `found text=${Entities.FindByName('probe_text').length} hint=${Entities.FindByName('probe_hint').length}`);
  Instance.EntFireAtName({ name: 'probe_text', input: 'SetText', value: text });
  Instance.EntFireAtName({ name: 'probe_hint', input: 'SetMessage', value: text });
  Instance.EntFireAtName({ name: 'probe_text', input: 'Display' });
  Instance.EntFireAtName({ name: 'probe_hint', input: 'ShowHudHint' });
  Instance.ServerCommand(`say [VIP] ${text}`);
  GameRules.AddTeamMoney(3, CSTeamMoneyReason.NONE, 3500);
  out('msg', 'fired game_text Display, env_hudhint ShowHudHint, say, AddTeamMoney(NONE,3500)');
});

// --- 10. custom HUD -----------------------------------------------------------------------------
Instance.RegisterCheatCommand('probe_hud', (args) => {
  const [hud] = Entities.FindByName('assassination_hud');
  if (!(hud instanceof CustomHudLayout)) return out('hud', `no layout (found ${hud?.GetClassName()})`);
  const [title, body] = (args.trim() || 'VIP escaped|The VIP reached the helicopter').split('|');
  hud.SetDialogVariableString('banner_title', 'title', title ?? '');
  hud.SetDialogVariableString('banner_body', 'body', body ?? '');
  hud.SetHasClass('banner', 'Hidden', false);
  hud.SetHasClass('banner', 'CT', true);
  hud.SetDialogVariableStringForPlayer(0, 'notice_text', 'text', 'The VIP cannot use that weapon');
  hud.SetHasClassForPlayer(0, 'notice', 'Hidden', false);
  hud.SetDialogVariableStringForPlayer(0, 'vip_hint', 'hint', 'Reach the helicopter');
  hud.SetHasClassForPlayer(0, 'vip_tag', 'Hidden', false);
  out('hud', 'banner + notice + vip_tag shown');
  const radar = Entities.FindByName('probe_radar')[0];
  out('hud', `radar=${radar?.GetClassName()} is_radar_point=${radar instanceof CSRadarPoint}`);
  if (radar instanceof CSRadarPoint) { radar.SetVisibleToTeam(3, true); radar.SetVisibleToTeam(2, true); }
});
Instance.RegisterCheatCommand('probe_hud_off', () => {
  const [hud] = Entities.FindByName('assassination_hud');
  if (hud instanceof CustomHudLayout) { hud.Reset(); out('hud', 'reset'); }
});

out('loaded', 'ok');
