# Prior work used as reference

What existing scripted modes already solve, and what the VIP mode takes from them. Valve's code is read for
study only (decompiled with Source2Viewer-CLI into a scratch folder, never copied into this repo).

## Valve: Rush (`maps/scripts/rush_001.vjs_c` in `game/csgo/pak01_dir.vpk`)

The only shipped round-based mode that replaces the stock win rules with a script, so it is the template for ours.

| Rush does | VIP mode takes it as |
|---|---|
| Sets `mp_ignore_round_win_conditions` **true at each live round start and false in warmup**, so warmup keeps stock behaviour. | Same. |
| Own elimination check in `OnPlayerKill`: a team is eliminated when it has controllers and none has a living pawn; an empty team never counts as eliminated. | Same `IsTeamEliminated`, plus the VIP check. |
| One think loop (`SetThink` / `SetNextThink`, 0.1 s) ends the round when `GetRoundRemainingTime() <= 0`, only while `IsInActiveRound()` (not warmup, not freeze, not already over). | Same loop; timeout → `timeout_result`. Also sets `mp_default_team_winner_no_objective` to the timeout winner as a safety net. |
| `EndRound(team)`: `AddTeamScore(team, 1)` then `TerminateRound(reason, Console.GetConvarNumber('mp_round_restart_delay'))`; DRAW for no winner. A `_roundOver` flag set in `OnRoundEnd` guards double ends. | Same, matches our probe (TerminateRound doesn't score). |
| Detects a match restart when `GetRoundsPlayed()` drops below the last value, and resets its state. | Same (resets the VIP rotation). |
| HUD: a `custom_hud_layout` (`rush_ui`) driven with `SetHasClass[ForPlayer]` and `SetDialogVariableString[ForPlayer]`; per-team text with `#token` localization keys; `async` sequences that wait on `IsFreezePeriod()` with `await Instance.Delay(0)`. | Same pattern in `as_oilrig_hud`. English text first; `#tokens` once localization for addons is confirmed. |
| Sounds are map-placed sound entities fired with `StartSound`, or `StartSoundOnSingleClient` with the player slot to play for one team (bots skipped). | VIP escape / assassination stingers the same way. |
| Radar: `radar_element` entities are `CSRadarPoint`; it moves them with `Teleport` and recolours them with `SetColor`. | Mark the escape zone on the radar for both teams. |
| Moves spawn entities with `Teleport` to marker entities each round. | Not needed (fixed spawns), but available for a VIP spawn point. |
| Ends the match early with `mp_maxrounds = GetRoundsPlayed()`. | Not needed. |
| Finds prefab entities with a `*name` wildcard fallback. | Same helper, since the escape zone may live in a prefab. |

## Valve: `cs_script_demo` addon (Workshop Tools, `content/csgo_addons/cs_script_demo`)

- `setup.js` + `panorama/layout/custom_game/welcome.xml`: the custom HUD recipe (layout + CSS under
  `panorama/.../custom_game/`, a `custom_hud_layout` entity, classes toggled per player).
- `mdlchange.js`: `Instance.Precache({ resources: [model] })`, then wait for `IsLoadedForAll()` before
  `SetModel`. The VIP model is precached the same way.

## Still to study

- The `ar_baggage` script (decompiled alongside Rush) for Arms Race weapon handling.
- Community VIP/Assassination ports for CS2 (Workshop), for what players expect; study only, no reuse.
