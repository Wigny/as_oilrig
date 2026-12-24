// Thin wrapper over the map's custom_hud_layout (addon/panorama/layout/custom_game/assassination_hud.xml).
// Panels: banner (round-end VIP outcome, everyone), hint (per player), vip_info (who the VIP is, everyone).
// Text is always a CS2 localization token (`#...`, translated by each client) or a player name: addons can't ship
// their own localization, and English strings would not follow the player's language.
// Colour classes are `true` or left unset, never `false`: in a freshly started game, a class whose first value is `false`
// ignores its first `true` (seen 2026-12-23).
import { CustomHudLayout, Entities, Instance } from 'cs_script/point_script';
import { ENT, TEAM_CT, TEAM_T } from './constants';

/** CS2's own localization tokens the mode uses (all present in every language CS2 ships). */
export const TOKEN = {
  vipEscaped: '#SFUI_Notice_VIP_Escaped',
  vipAssassinated: '#SFUI_Notice_VIP_Assassinated',
  vipNotEscaped: '#SFUI_Notice_VIP_Not_Escaped',
  ctsWin: '#SFUI_Notice_CTs_Win',
  tsWin: '#SFUI_Notice_Terrorists_Win',
  draw: '#SFUI_Notice_Round_Draw',
  zoneHintCt: '#Cstrike_TitlesTXT_Hint_ct_vip_zone',
  zoneHintT: '#Cstrike_TitlesTXT_Hint_terrorist_vip_zone',
} as const;

const BANNER_SECONDS = 5;

let layout: CustomHudLayout | undefined;
function hud(): CustomHudLayout | undefined {
  if (layout && layout.IsValid()) return layout;
  const [e] = Entities.FindByName(ENT.hud);
  layout = e instanceof CustomHudLayout ? e : undefined;
  return layout;
}

let bannerToken = 0;
export function showBanner(title: string, body: string, team: number): void {
  const h = hud(); if (!h) return;
  const token = ++bannerToken;
  h.SetDialogVariableString('banner_title', 'title', title);
  h.SetDialogVariableString('banner_body', 'body', body);
  h.SetHasClass('banner', 'CT', team === TEAM_CT || undefined);
  h.SetHasClass('banner', 'T', team === TEAM_T || undefined);
  h.SetHasClass('banner', 'Hidden', false);
  Instance.Delay(BANNER_SECONDS).then(() => { if (bannerToken === token) hud()?.SetHasClass('banner', 'Hidden', true); });
}

const hintToken = new Map<number, number>();
/** Shows a hint to one player for `seconds`; a newer hint replaces it. */
export function hint(slot: number, text: string, seconds = 5): void {
  const h = hud(); if (!h) return;
  const token = (hintToken.get(slot) ?? 0) + 1;
  hintToken.set(slot, token);
  h.SetDialogVariableStringForPlayer(slot, 'hint_text', 'text', text);
  h.SetHasClassForPlayer(slot, 'hint', 'Hidden', false);
  Instance.Delay(seconds).then(() => {
    if (hintToken.get(slot) === token) hud()?.SetHasClassForPlayer(slot, 'hint', 'Hidden', true);
  });
}

/** The VIP tab's colours for one player: light for a T, dark for anyone else. */
export function setVipSide(slot: number, team: number): void {
  hud()?.SetHasClassForPlayer(slot, 'vip_info', 'Enemy', team === TEAM_T || undefined);
}

/** Shows who the VIP is to everyone (highlighted for the VIP, light for the Ts), or hides it with `undefined`. */
export function setVip(vip: { slot: number; name: string } | undefined): void {
  const h = hud(); if (!h) return;
  if (!vip) { h.SetHasClass('vip_info', 'Hidden', true); return; }
  h.SetDialogVariableString('vip_name', 'name', vip.name);
  h.SetHasClassForPlayer(vip.slot, 'vip_info', 'Self', true);
  for (const c of Instance.GetAllPlayerControllers()) setVipSide(c.GetPlayerSlot(), c.GetTeamNumber());
  h.SetHasClass('vip_info', 'Hidden', false);
}

export function resetHud(): void { bannerToken++; hud()?.Reset(); hintToken.clear(); }
