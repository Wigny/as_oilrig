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

## Stopping the VIP from buying: what prior work does (researched 2026-12-18)

- **CS2 itself:** buying is controlled only per team or for everyone: `func_buyzone` (`TeamNum`, Enable/Disable),
  `info_map_parameters.buying` (everyone / CT / T / nobody), `mp_buy_allow_guns`, `mp_items_prohibited`. Nothing per
  player, no buy event in cs_script. Rush and Arms Race scripts don't touch buying or money.
- **OrelStealth's VIP Revamped (CS2, cs_script, 7 maps):** the rules say the VIP "can't access buy menu", but the pages
  give no method and no source code; the item page now shows a removal notice. Its known issue that players "close to
  the VIP" may be unable to pick up some weapons suggests a zone around the VIP that interferes with weapons, i.e. a
  workaround we don't want to copy. Studying its script needs a live copy of one of its maps (collection 3708594216).
- **SourceMod / AMX Mod X (CS:GO, CS 1.6 plugins):** blocked VIP buys with a buy hook (`CS_OnBuyCommand`,
  `CS_OnBuy`) that denies the purchase. cs_script has no equivalent hook.
- **CS 1.6:** the game code itself denied the VIP's purchases.

## OrelStealth's VIP Revamped (Workshop 3711702590, "VIP | Vertigo"), studied 2026-12-19

Study only, nothing copied. Read from the item's files without running them: configs, Panorama layouts and styles,
and the string table of its script (`scripts/vscripts/orelstealth_dev.js`, 447 KB, obfuscated, so mechanisms are
inferred from names and API calls, not read line by line).

**How it's built**
- Not a map: an addon that runs on stock maps (Vertigo, Dust2, Inferno, ...). `addoninfo.txt` names the map and a
  `custom_cfg`; that cfg runs `spawn_group_load prefabs/vip_entities` to add its entities, then sets the mode's
  convars. **So a Workshop item can ship its own server config.** That answers our open "settings on servers" item.
- Convars in its cfg: `bot_controllable 0`, `mp_friendlyfire 1`, `mp_default_team_winner_no_objective 2`, round
  2:15, freeze 10 s, restart delay 5 s, `mp_give_player_c4 0`, `mp_items_prohibited 55,56` (defuse kit items),
  health shots (3 max, +25), `mp_spawnprotectiontime 0`.

**Their decisions next to ours**
| Topic | VIP Revamped | Ours | Take-away |
|---|---|---|---|
| VIP can't buy | Moves buy zones: per-player CT buy zones parented to the CTs (`buyzone_ct_player_`, `ParentBuyzone`, `move_buyzone`, `OnEndTouch CT buyzone`), plus an `IsBuyMenuOpen` check and the hint "Your gear is limited. You can't buy." | Money held for the round | Theirs moves map entities with players: more moving parts than ours. Keep ours. Their hint text is a good idea: tell the VIP why buying fails. |
| VIP pickup | `DisablePickup` / `EnablePickup` via `ToggleCanBePickedUp`, `pickup_delayed` | Same input, reopened when the VIP leaves | Confirms our approach and its known side effect. |
| Escape zone | A helicopter landing at a random spot, with a flight timer, a HUD bar and "intel" that reveals the spot early; `func_hostage_rescue` and hostage events are used (likely the zone or the round-end reason) | Fixed helipad trigger (as in 1.6) | Faithful remake keeps the fixed helipad. The helicopter *arrival* as a visual and sound event could fit our landmark. |
| Round end | `FireWinCondition` on the map parameters, `TerminateRound`, stock reasons including HOSTAGES_RESCUED | `TerminateRound` with CTS_WIN / TERRORISTS_WIN plus our banner | Worth testing whether a stock reason gives better stock win-panel text than "CTs won without killing Terrorists". |
| VIP look | Diver agent (`ctm_diver_variant a/b/c`), glow, VIP health shown to the team | Diver agent, glow setting | Same choice. Showing the VIP's health to CTs is worth considering. |
| VIP kit | Five-SeveN, Zeus, health shot, nades, 150 HP, heavy armor; double fire damage | USP, 200 armor, 1.6 rules | Theirs rebalances; ours is the 1.6 kit. |
| Bot takeover | Off (`bot_controllable 0`) | Allowed, tested working | Keep ours. |
| HUD | Several custom layouts (hint, alert, popup, team-intro card, helicopter bar). Builds on **Valve's own HUD stylesheets** (`csgostyles.vcss`, `hud/hudhinttext.vcss`) and stock class names (`hud-hint`, `hud-colorize-wash`). Anchored to screen edges/centre, no offsets against stock panels. Hides itself with `HUD_BUYMENU_VISIBLE`, `HUD_SCOREBOARD_VISIBLE`, `HUD_TEAMINTRO_VISIBLE`, ... | Own styles, pixel offsets against the radar and win panel | **Adopt:** Valve's stylesheets and classes, edge/centre anchoring, hiding with the engine's state classes. |
| Languages | Own text in English. Place names are passed as stock tokens (`#BombsiteA`, `#Middle`) into a dialog variable (`{s:popup_loc}`), so **a `#token` value of a dialog variable is shown localized** | English strings | Stock tokens work through dialog variables. Our own tokens still need an addon localization file: to test. |
| Intro | A team-intro card for the VIP ("You are the VIP!") during `mp_team_intro_time` | A short notice | A proper intro card in the stock team-intro moment fits. |

## Still to study

- The `ar_baggage` script (decompiled alongside Rush) for Arms Race weapon handling.
- Community VIP/Assassination ports for CS2 (Workshop), for what players expect; study only, no reuse.
