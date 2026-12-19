// The mode's rules: fixed, as in CS 1.6 (docs/mode-spec.md). No runtime settings: scripts can't create convars and
// script commands need sv_cheats, so server-side settings would need workarounds (owner decision 2026-12-19,
// docs/review-log.md, problem 6). Stock rules (round time, freeze time, ...) stay the server's own convars.
export const RULES = {
  vipHealth: 100,
  vipArmor: 200,                                   // 1.6: 200 armor with helmet
  vipHelmet: true,
  vipPistol: 'weapon_usp_silencer',                // 1.6: USP
  vipReserveMags: 2,                               // 1.6: 12 + 24 rounds; the API counts spare magazines
  vipModel: 'agents/models/ctm_diver/ctm_diver_varianta.vmdl',
  vipEscapeBonus: 2500,                            // 1.6: $2500 to the VIP who escapes
  winMoney: 3500,                                  // team money for a round win
} as const;
