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
| ~~VIP buys a FAMAS~~ | (buy detection removed the same day) | — |
| VIP chosen with $4000 | Money held: $0 during the round, buys fail | ✅ ("holding 4000"; HUD $0) |
| VIP escapes after hold | Stake back + $3500 + $2500 | ✅ ($10000) |
| VIP dies after hold | Stake back, then loss bonus | ✅ ($4000 back, next round held $5900) |
| `mp_restartgame` from round 0 with a hold | No extra money | ✅ (held $4000 again, not $8000) |
| VIP is given an AK | Dropped after the event, notice | ✅ |
| VIP walks through the dropped AK | No new pickup (it was re-picked repeatedly before the fix) | ✅ |
| HUD: VIP panel (as VIP) | Left edge, "VIP" + name, highlighted, Stratum2 | ✅ |
| HUD: escape banner (Brazilian client) | "O VIP ESCAPOU! / Vitória dos Contraterroristas!" | ✅ |
| HUD: non-VIP view, zone hint, scoreboard hiding | | not run (CS2 hung) |
| Deaths: enemy kill, fall, `hurtme`, `kill` | Kill event ends the round (no fallback) | ✅ |
| Dead CT takes over the VIP bot, escapes | Escape, bonus to the VIP bot | ✅ |
| Dead CT takes over the VIP bot, dies | Assassinated | ✅ |
| Last round's VIP respawns | Normal CT: P2000, no VIP kit or tag | ✅ (was re-equipped as VIP before the fix) |
| VIP leaves for 2 s, comes back | Gun reopened ("reopened … 440 units"), one pickup and drop | ✅ |
| ~~T buys a P90 (`classic`)~~ | (team bans removed later the same day) | — |
| T buys a P90, no team bans | Kept | ✅ ($16000 → $13650) |
| Match restart | VIP rotation reset | ✅ ("match restart detected") |
| `vip_set` / `vip_settings` / `vip_reset` | Validated, applied next round, saved | ✅ (needs `sv_cheats 1`) |
| HUD layout | Banner under the stock win panel, VIP tag under the radar | ✅ after moving both (Panorama px are 1080p-based) |

Not covered yet (needs the real map or more players): several CTs (VIP rotation avoiding last round's VIP,
CT elimination while the VIP lives), bots playing the objective, fire damage multiplier on the VIP, glow.
| 2026-12-19 | vip_lab | Water: 800-unit drop into an open water face (overpasswater) vs a closed water box, both 368 deep | Open face: died on the pool floor. Closed box: passed through the surface, landed with 100 HP. Water must be a closed volume. |
| 2026-12-19 | oilrig_ref / as_oilrig | 1:1 copy of the original from its BSP, with the mode | Builds with nav (1675 areas), loads, VIP chosen in CT spawn with kit and HUD. 3 ladder ends lack nav links (moon pool ladder into water, 516,-1292). |
| 2026-12-19 | as_oilrig | Remake with stock CS2 materials by family, and the rebuilt helipad (stair from the north strip, escape strip 120 × 300 west of the helicopter) | Escape in the new zone ends the round (`escaped winner=3`). Drop into the moon pool from the lower deck: sank to the bottom, 100 HP. CS2 hung twice in the session (MCP restarted it). |
| 2026-12-19 | as_oilrig | Moon pool stair (pool floor −1108 to the east ledge −772, 21 steps, rail cut at the top); VIP pick with 3 CT bots + 1 human | Walked from the pool floor out of the water onto the ledge with only +forward. The human was VIP two rounds running (bots skipped). |
