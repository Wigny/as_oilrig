export const TAG = 'AS_OILRIG';
export const TEAM_NONE = 0;
export const TEAM_SPECTATOR = 1;
export const TEAM_T = 2;
export const TEAM_CT = 3;

/** Map entity names the script relies on (see docs/mode.md, "Map contract"). */
export const ENT = {
  hud: 'as_oilrig_hud',          // custom_hud_layout -> panorama/layout/custom_game/as_oilrig_hud.vxml
  escape: 'vip_escape',          // trigger_multiple on the helipad
  escapeRadar: 'vip_escape_radar', // radar_element over the escape zone
  helicopter: 'helicopter',      // prop_dynamic on the helipad (clips landing, idle, takeoff)
  elevator: 'elevator',          // func_movelinear, the west elevator's car
  elevatorMotor: 'elevator_motor', // point_soundevent riding the car
  radioVip: 'radio_vip',         // point_soundevent, 1.6's "Protect the VIP, team"
  elevatorBeacon: 'elevator_beacon', // server-side light_omni2 at the lower landing, on while the car moves
} as const;

export const THINK_SECONDS = 0.1;
export const DEFAULT_CT_MODEL = 'agents/models/ctm_sas/ctm_sas.vmdl';
