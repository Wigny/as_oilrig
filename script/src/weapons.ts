// What the VIP may hold. There are no team weapon bans (owner decision 2026-12-18, docs/review-log.md).

export function isKnife(weapon: string): boolean {
  return weapon.startsWith('weapon_knife') || weapon === 'weapon_bayonet';
}

const GRENADES = ['weapon_hegrenade', 'weapon_flashbang', 'weapon_smokegrenade', 'weapon_molotov', 'weapon_incgrenade', 'weapon_decoy'];

export interface VipKit { primary: string; secondary: string; knife: boolean; grenades: boolean; taser: boolean }

export function vipMayHold(weapon: string, kit: VipKit): boolean {
  if (isKnife(weapon)) return kit.knife;
  if (weapon === kit.secondary || (kit.primary !== '' && weapon === kit.primary)) return true;
  if (weapon === 'weapon_taser') return kit.taser;
  if (GRENADES.includes(weapon)) return kit.grenades;
  return false;
}
