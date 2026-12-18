# Playtest log

## 2026-12-18 — mode MVP on `vip_lab` (1 human + 1 bot, listen server, `-dx11`)

`vip_lab` now has the mode's map contract: `vip_escape` (`trigger_multiple`, clients only), `vip_escape_radar`
(`radar_element`), `as_oilrig_hud` (`custom_hud_layout`) and the `point_script` running
`maps/scripts/as_oilrig/vip_mode.vjs`.

| Case | Expected | Result |
|---|---|---|
| Round start, human CT | Human picked as VIP; knife + USP-S 12+2, 100 HP, 200 armor + helmet; VIP tag; role notice | ✅ |
| Round start, bot CT | Bot picked; diver model; USP-S | ✅ |
| Round start, no CT | No VIP, logged, round plays as elimination | ✅ ("no CT alive: no VIP this round") |
| VIP enters `vip_escape` | CT win, banner "The VIP has escaped", +$3500 team, +$2500 VIP | ✅ ($800 → $6800) |
| VIP dies (suicide / killed by bot command) | T win, banner "assassinated" | ✅ |
| Last T dies | CT win "Terrorists eliminated" | ✅ |
| Timer reaches 0 | T win (timeout_result t_win); stock HUD also says "Ts won by TIME" | ✅ |
| VIP leaves (bot kicked) | T win "VIP has left the rig" | ✅ |
| VIP switches team | T win | ✅ but labelled "assassinated" (the team change kills the pawn first) — text nit, logged |
| VIP buys a FAMAS | Refunded, notice | ✅ |
| VIP is given an AK | Dropped at their feet, notice, no pickup loop | ✅ |
| T buys a P90 (`classic`) | Refunded, "P90 is restricted for your team on this map" | ✅ ($16000 kept) |
| T buys an AK | Allowed | ✅ ($16000 → $13300) |
| Match restart | VIP rotation reset | ✅ ("match restart detected") |
| `vip_set` / `vip_settings` / `vip_reset` | Validated, applied next round, saved | ✅ (needs `sv_cheats 1`) |
| HUD layout | Banner under the stock win panel, VIP tag under the radar | ✅ after moving both (Panorama px are 1080p-based) |

Not covered yet (needs the real map or more players): several CTs (VIP rotation avoiding last round's VIP,
CT elimination while the VIP lives), bots playing the objective, fire damage multiplier on the VIP, glow.
