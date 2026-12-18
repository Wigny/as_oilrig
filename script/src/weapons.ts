// Weapon rules: team buy restrictions (docs/mode-spec.md, "Weapon restrictions") and what the VIP may hold.
import { TEAM_CT, TEAM_T } from './constants';

const STRICT_T = ['weapon_nova', 'weapon_xm1014', 'weapon_mp5sd', 'weapon_p90', 'weapon_ssg08', 'weapon_sg556', 'weapon_g3sg1', 'weapon_m249'];
const CLASSIC_EXTRA_T = ['weapon_sawedoff', 'weapon_mp7', 'weapon_negev'];
const STRICT_CT = ['weapon_ssg08', 'weapon_awp'];

export type RestrictionMode = 'off' | 'classic' | 'classic_strict';

export function isRestrictedForTeam(weapon: string, team: number, mode: RestrictionMode): boolean {
  if (mode === 'off') return false;
  if (team === TEAM_T) return STRICT_T.includes(weapon) || (mode === 'classic' && CLASSIC_EXTRA_T.includes(weapon));
  if (team === TEAM_CT) return STRICT_CT.includes(weapon);
  return false;
}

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
