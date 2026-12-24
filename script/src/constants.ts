export const TAG = 'ASSASSINATION';
export const TEAM_NONE = 0;
export const TEAM_SPECTATOR = 1;
export const TEAM_T = 2;
export const TEAM_CT = 3;

/** Map entity names the script relies on (see docs/mode.md, "Attaching the mode to a map"). */
export const ENT = {
  hud: 'assassination_hud',         // custom_hud_layout -> panorama/layout/custom_game/assassination_hud.vxml
  escape: 'vip_escape',          // trigger_multiple beside the helicopter
  escapeRadar: 'vip_escape_radar', // radar_element over the escape zone
  helicopter: 'helicopter',      // prop_dynamic at the escape (clips landing, idle, takeoff)
  radioVip: 'radio_vip',         // point_soundevent anywhere, 1.6's "Protect the VIP, team"
} as const;

export const THINK_SECONDS = 0.1;
export const DEFAULT_CT_MODEL = 'agents/models/ctm_sas/ctm_sas.vmdl';
