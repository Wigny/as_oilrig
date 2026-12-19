// What the VIP may hold: a knife and the VIP pistol (1.6). There are no team weapon bans
// (owner decision 2026-12-18, docs/review-log.md).
import { RULES } from './rules';

export function isKnife(weapon: string): boolean {
  return weapon.startsWith('weapon_knife') || weapon === 'weapon_bayonet';
}

export function vipMayHold(weapon: string): boolean {
  return isKnife(weapon) || weapon === RULES.vipPistol;
}
