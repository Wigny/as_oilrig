// Thin wrapper over the map's custom_hud_layout (addon/panorama/layout/custom_game/as_oilrig_hud.xml).
// Panels: banner (round-end reason, everyone), notice (short message, per player), vip_tag (VIP only).
import { CustomHudLayout, Entities, Instance } from 'cs_script/point_script';
import { ENT, TEAM_CT, TEAM_T } from './constants';

let layout: CustomHudLayout | undefined;
function hud(): CustomHudLayout | undefined {
  if (layout && layout.IsValid()) return layout;
  const [e] = Entities.FindByName(ENT.hud);
  layout = e instanceof CustomHudLayout ? e : undefined;
  return layout;
}

export function showBanner(title: string, body: string, team: number): void {
  const h = hud(); if (!h) return;
  h.SetDialogVariableString('banner_title', 'title', title);
  h.SetDialogVariableString('banner_body', 'body', body);
  h.SetHasClass('banner', 'CT', team === TEAM_CT);
  h.SetHasClass('banner', 'T', team === TEAM_T);
  h.SetHasClass('banner', 'Hidden', false);
}

export function hideBanner(): void { hud()?.SetHasClass('banner', 'Hidden', true); }

const noticeToken = new Map<number, number>();
/** Shows a notice to one player for `seconds`; a newer notice replaces it. */
export function notify(slot: number, text: string, seconds = 4): void {
  const h = hud(); if (!h) return;
  const token = (noticeToken.get(slot) ?? 0) + 1;
  noticeToken.set(slot, token);
  h.SetDialogVariableStringForPlayer(slot, 'notice_text', 'text', text);
  h.SetHasClassForPlayer(slot, 'notice', 'Hidden', false);
  Instance.Delay(seconds).then(() => {
    if (noticeToken.get(slot) === token) hud()?.SetHasClassForPlayer(slot, 'notice', 'Hidden', true);
  });
}

export function setVipTag(slot: number, shown: boolean, hint = ''): void {
  const h = hud(); if (!h) return;
  if (hint) h.SetDialogVariableStringForPlayer(slot, 'vip_hint', 'hint', hint);
  h.SetHasClassForPlayer(slot, 'vip_tag', 'Hidden', !shown);
}

export function resetHud(): void { hud()?.Reset(); noticeToken.clear(); }
