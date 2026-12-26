# VIP mode (cs_script)

CS2 has no Assassination mode. This one runs from a `point_script` entity (`script/src/vip_mode.ts`, bundled to
`maps/scripts/assassination/vip_mode.vjs`), on the stock casual/competitive rules. The rules are fixed Classic 1.6 rules
in `script/src/rules.ts`: no runtime settings (scripts can't create convars and script commands need `sv_cheats`).
Stock rules (round time, freeze time, friendly fire, ...) stay the server's or the map's own convars.

## Rules

| Rule | Value |
|---|---|
| VIP | 1 random living CT per round, person or bot alike, not last round's VIP when another CT can take it. No VIP in warmup |
| VIP kit | 100 HP, 200 armor + helmet, knife + USP-S with 2 spare magazines (the API counts magazines and can't exceed the default) |
| VIP limits | Can't buy (money held), can't pick up weapons |
| VIP look | `models/assassination/vip/vip.vmdl`, a CS2 agent reworked for the 1.6 VIP's outfit (in `addon/`); last round's VIP goes back to the default CT model |
| Escape | Fixed zone beside the helicopter, open all round: the VIP touching `vip_escape` → CT win |
| VIP killed | T win (any cause: enemy, fall, world, team-kill, disconnect, team change) |
| Elimination | Wiping the other team wins, also when its last living player leaves (an empty team never counts as eliminated) |
| Time runs out | T win |
| Money | Team win $3500 (neutral reason), the escaped VIP $2500; loss bonus from the engine |
| Team weapon bans | None (the original's are not ported) |

## Round flow

```
round start (OnRoundStart, live rounds only)
  mp_ignore_round_win_conditions 1, mp_default_team_winner_no_objective = T
  pick the VIP; hold their money; apply the kit (again in OnPlayerReset: respawn resets armor, model, loadout)
live
  VIP touches vip_escape ──► CT win          VIP dies (OnPlayerKill) ──► T win
  all Ts dead ───────────► CT win          all CTs dead ───────────► T win
  think loop (0.1 s): round time is up ──► T win
round end
  AddTeamScore + TerminateRound(reason, mp_round_restart_delay); one end per round (roundOver guard)
  money handed back; VIP role ends in OnBeginRoundRestart (before cleanup and respawns)
```

- **Money hold.** CS2 can block buying only per team or for everyone, and cs_script has no buy event. So the VIP's
  money is taken when chosen (`AddMoneySpendableNow` negative) and given back at round end, or in
  `OnBeginRoundRestart` on a match restart (before the engine's money reset). Accepted: money earned during the round
  is spendable during buy time.
- **No pickups.** No per-player pickup block exists. A picked-up weapon is dropped after the event
  (`QueueAfterThinks`, as Rush does its follow-ups); the dropped gun's `ToggleCanBePickedUp` closes it until the VIP
  has been 160+ units away for 2 s (or is dead), which stops the re-pickup loop. Accepted: while the VIP stands by
  it, teammates can't take that gun either (OrelStealth's mode has the same issue).
- **Events only.** Every end comes from game events (kill, suicide, fall, world damage, kick, team change, bot
  takeover); no "VIP vanished" guess.
- **Round clock.** The mode remembers when the round is due and uses its own time when the engine's clock wrongly reads 0
  (decisions.md, 2026-12-22).
- **Helicopter** (`helicopter.ts`): plays `landing` at round start and `takeoff` on the escape. The landing takes 11.4 s, so
  a freeze time of 15 s has it down before anyone arrives. Its clips are marked as looping in the model, so the script plays them once.
  It comes down and goes up straight over the pad and flies sideways only above 1200 units, so walls around the pad don't matter.
- **The VIP flies off with it.** From the escape to the next round the script moves the VIP each tick (`Move`) to a seat in the cabin, by the
  open door: a person sees the flight from there. The seat is an entity spawned with `parentname` and `parentAttachmentName`, the only way
  found that follows the clip. A player can't be parented to it: that threw them under the map, into the next round too.
- **Bots** play the objective (`bots.ts` and `addon/scripts/ai/assassination/bt_default.kv3`). As in Valve's Rush, the script sets
  `mp_bot_ai_bt`, and the tree walks the bots to named markers. The script decides where the markers are; the tree senses nothing of ours.
  - **CTs:** two have the role "point", the others "cover", each with its own marker.
  - **A bot is the VIP:** it has its own marker. It lets the lead go first (4 s), walks to the escape zone, and stops while no CT is within
    700 units, or while a person among the CTs is farther than that. It goes on when they are within 450, or after 5 s. The tree knows
    the VIP by its money: the mode holds it, so its `AccountBalance` is 0. A CT that has spent its last dollar walks with the VIP too.
  - **The escort** is the same for a person and a bot, also after a person takes over the bot: 1.6's "You take the point" and "Cover me". The point marker is on the
    helicopter, until one of the bots is 500 units ahead: then it stays there until the VIP is near. The cover marker is 200 units back on the
    VIP's own path, and retreats along it when the VIP turns back. When a bot is within 120 units of the VIP, it moves for a second to a
    free place beside it, found with traces. Teammates stay as solid as the server has them (`mp_solid_teammates` is not touched).
  - The Ts go to where one of them last saw the VIP. Otherwise they move to another of their starts every 15 s, so they don't camp;
    once they have seen the VIP, only to starts nearer to the helicopter than it was, or to the helicopter.
  - Senses, fighting and skill are CS2's own files, loaded by path. The tree format is not documented, so a CS2 update can break it.
- **Console.** None for players or servers. `vip_status` (cheat command, test servers) prints the mode's state.

## HUD

`addon/panorama/layout/custom_game/assassination_hud.xml` and `.css`, shown by the `custom_hud_layout` entity
`assassination_hud`, driven per player with `SetHasClass[ForPlayer]` and `SetDialogVariableString[ForPlayer]`.

- **Text is CS2's own translated strings only.** Addons can't ship translations: none of the addon file names load,
  and a file named like CS2's own (`resource/csgo_<lang>.txt`) replaces all of CS2's text. But CS2 still ships the VIP
  mode's strings in every language (`SFUI_Notice_VIP_Escaped`, `_Assassinated`, `_Not_Escaped`, `winpanel_end_vip_*`,
  `Cstrike_TitlesTXT_Hint_ct_vip_zone` / `_terrorist_vip_zone`, `VipRescueZone`, `SFUI_Notice_CTs_Win` ...), and a
  `#token` works in a layout and as a dialog-variable value.
- **Panels, in the look of Valve's Rush** (`panorama/styles/hud/hudrush.vcss`): the round-end banner (VIP outcome and winner,
  centred, 5 s, the winner's colour fading in from below, as in its room list; none for eliminations, the stock panel names
  those right); who the VIP is, for everyone, a rounded tab on the left edge where Rush says who owns the tower (dark
  for the CTs, light for the Ts, orange for the VIP); 1.6's escape-zone hints when a CT or T first enters the zone, below the crosshair like its countdown box.
- **Styles:** CS2's `csgostyles.vcss` (team colours, blur), font Stratum2 with an Arial Unicode MS fallback; anchored to free screen edges
  and centre (no offsets against stock panels); hidden with the engine's `HUD_*_VISIBLE` classes (scoreboard, buy,
  team, end of match, team intro).
- **Colour classes** are set to `true` or left unset, never `false`: in a freshly started game a class whose first value is
  `false` ignores its first `true`.
- The escape zone shows on the radar (`radar_element` `vip_escape_radar`).

## Attaching the mode to a map

The mode's entities live in their own small map file, loaded on top of the untouched map. Tried on 2026-12-23 on private copies of
two Workshop maps, one bomb map and one hostage map.

**1. The entity file**, compiled in the addon as `maps/<name>.vpk`. Names are in `script/src/constants.ts`.

| Entity | Class | Needed | Notes |
|---|---|---|---|
| `vip_mode_script` | `point_script` | yes | `cs_script` = `maps/scripts/assassination/vip_mode.vjs` |
| `assassination_hud` | `custom_hud_layout` | yes | `layout` = `panorama/layout/custom_game/assassination_hud.vxml`, `observable` 1 |
| `vip_escape` | `trigger_multiple` | yes | `spawnflags` 1 (players), `wait` 0.1. The escape zone |
| `vip_escape_radar` | `radar_element` | no | In the middle of the zone, `element_type` 0, `element_color` 6 |
| `helicopter` | `prop_dynamic` | no | `models/mcp_n/assassination_helicopter/assassination_helicopter.vmdl`, idle clip `idle` looping, `AnimateOnServer` 1. It needs flat ground of about 600 x 650 units and open sky straight above |
| `helicopter_rotor` | `point_soundevent` | no | `assassination.rotor`, parented to the helicopter's `root` attachment |

The helicopter model has no collision. Where players can reach it, add invisible boxes round its body.

`maps/de_dust2/` is a working example without the helicopter (README, "Trying it").

**2. The map's settings**, `cfg/maps/<map>.cfg`, named as `custom_cfg` in `addoninfo.txt`:

```
spawn_group_load <entity file>;
mp_give_player_c4 0;        // bomb maps
mp_hostages_max 0;          // hostage maps
mp_roundtime 2.5;           // also mp_roundtime_defuse or mp_roundtime_hostage
mp_freezetime 15;
mp_round_restart_delay 7;
mp_default_team_winner_no_objective 2;
```

CS2 runs the file when the map loads. Running it again by hand loads the entities twice.

**3. Where the Ts start.** They should stand between the VIP and the escape, not on it. Add `info_player_terrorist` entities to the
entity file with `priority` -5: lower numbers are used first, so the map's own starts are left alone and unused. Each new place
also needs a `func_buyzone` with `TeamNum` 2, spelled so: with `teamnum` beside an empty `TeamNum`, CS2 keeps the empty one.

The Ts' bots patrol the starts named `vip_t_spawn`, or all of the map's T starts when none has that name.

**Still open**
- **Bots.** Not tested in a published item: the behaviour file (`.kv3`, not compiled). Another item (3289507717) does carry such files.
- **Sound events.** CS2 loads one `soundevents_addon.vsndevts` per addon, and many maps ship their own. In a combined addon
  `npm run deploy` adds the mode's events to the map's file (as text) and keeps the map's own. An item holding only the
  mode has no such way: the script can't load a second file (see the API findings), and CS2's stock helicopter events
  are short fly-bys, not a rotor. How the two files behave together is not tested.
- **Publishing.** How a Workshop item holding only the mode can run on another author's Workshop map is not tested.
  OrelStealth's items do it for stock maps.

**What a player needs in CS2** (units): standing 72, crouched 54, step 18, jump reach about 128, running 250 a second.
A moving light that the script switches must be server-side: CS2 lights are client-side by default and ignore inputs.

## API findings (probed 2026-12-18, `script/src/probe.ts`, `npm run probe`, cheat commands `probe_*`)

Re-run after a CS2 update that touches cs_script.

| Question | Result |
|---|---|
| `SetArmor(200)` | Holds and absorbs normally; helmet via `SetHasHelmet` |
| Armor, model, loadout at respawn | All reset → the kit is applied in `OnPlayerReset` |
| `SetModel` on a player | Works on a live pawn, but only once `CSPrecache.IsLoadedForAll()` is true: a round can start seconds after the map loads, and a model still loading crashes every client (`Serialized nonresident asset`). The mode waits, and the VIP keeps the CT look until then |
| Replace the loadout | `DestroyWeapons` + `GiveNamedItem` |
| Reserve ammo | Counted in magazines; can be lowered, not raised past the default |
| Buy event | None. `OnWeaponPickup` fires for bought, spawn and picked-up weapons; `IsBuyMenuOpen` was false at buy time |
| Round end | `TerminateRound` ends it, `AddTeamScore` scores it; works with win conditions off. The stock win panel shows stock text, hence our banner |
| Team money | `AddTeamMoney(team, NONE, n)` prints a neutral line; stock reasons print stock text |
| Custom convars | Don't exist (`GetConvarNumber('vip_test')` → unknown) |
| A second sound event file | `Instance.Precache` takes `.vmdl`, `.vpcf`, `.vsnd`; it refuses `.vsndevts`, `.vrman`, `.vdata`, and a particle or model drops a reference to one (2026-12-24) |
| Bot goals | No script call steers a bot. A behaviour tree can: `action_move_to` takes a named entity, `condition_is_equal` reads `TeamName` and `AccountBalance`, `decorator_sensor` finds entities by class and `decorator_picker_nearby` keeps the near ones. A bot looks for enemies again only when its action ends, so a walk runs beside a `decorator_wait_success` that ends it when an enemy is noticed. `action_buy` fails when nothing is bought. A bot doesn't push through teammates that stand still: escorts that waited for the VIP blocked it for good (2026-12-24). `decorator_token_service` gives bots lasting roles. `condition_distance_less` takes only what a bot has sensed, not a named entity: with a name it is never true (2026-12-26). Radio calls (`coverme`, `followme`) move bots only while no tree is set; `takepoint` and `holdpos` did nothing visible even then (2026-12-25) |
| Save data | `SetSaveData` keeps a string across rounds in a session |
| Messages | `game_text`, `env_hudhint` show nothing (and `Entities.Spawn` refuses them) → HUD via `custom_hud_layout` |
| Damage hook | `OnModifyPlayerDamage` sees damage type flags and can change damage |
| Reload | Redeploying a `.vjs` hot-reloads it in the running map |
| Glow | `Glow(color)` works but shows to everyone (not used) |
| Cheat commands | Ignored without `sv_cheats` |

## Prior work used (study only; nothing copied into this repo)

**Valve's Rush** (`maps/scripts/rush_001.vjs_c` in `pak01_dir.vpk`, decompiled with Source2Viewer): the only shipped
round mode that replaces the stock win rules with a script, so the structure is copied: win rules off only in live
rounds; own elimination check; one think loop for the timer; `AddTeamScore` + `TerminateRound`; a round-over guard;
match-restart detection; a `custom_hud_layout` driven per player with `#tokens`; sounds from map entities with
`StartSound[OnSingleClient]`; `radar_element` points; prefab lookup with a `*name` fallback.

**Valve's `cs_script_demo`**: the custom HUD recipe (`setup.js` + `welcome.xml`) and model precaching (`mdlchange.js`).

**OrelStealth's VIP Revamped** (Workshop 3711702590, collection 3708594216; configs, layouts and the obfuscated
script's strings read, not run):
- An addon that runs on stock maps; `addoninfo.txt` names a `custom_cfg` that loads a prefab of entities and sets the
  convars. So a Workshop item can ship its own server cfg; ours uses the same way in.
- VIP can't buy: per-player CT buy zones moved with the players (more moving parts than our money hold). VIP pickup:
  the same `ToggleCanBePickedUp` input as ours. HUD: Valve's stylesheets and classes, edge anchoring, engine state
  classes, stock `#tokens` through dialog variables (adopted). VIP: the diver agent. Bot takeover off (ours on).
- Their rules differ from 1.6 (several VIPs, Five-SeveN and heavy armor, random helicopter landing with a timer before
  escape is possible); the remake keeps the 1.6 rules.
- Their helicopter is CS:GO's Black Hawk brought over, flying in and out, with L4D2 helicopter sounds.

**Buy blocking elsewhere:** SourceMod and AMX Mod X used a buy hook that denies the purchase; 1.6's game code denied the
VIP's purchases. cs_script has neither.

## Verification (in game)

Until 2026-12-23 on the test map `vip_lab` and on the old as_oilrig remake (1 human + bots, listen server):

- Passed: VIP pick (then human first, a rule dropped on 2026-12-26; bot when no human CT, none when no CT); the kit; escape → CT win with the money; VIP
  death by enemy, fall, `hurtme`, `kill` → T win; last T dead → CT win; timeout → T win; VIP kicked or switching team
  → T win; money hold (bought nothing, stake back on escape, death and match restart, no double hand-back from round
  0); VIP pickup dropped and not re-picked, reopened after leaving; bot takeover (escape and death both end the
  round); last round's VIP respawns as a normal CT; a T keeps a bought P90; match restart resets the VIP rotation;
  HUD VIP panel and escape banner (Brazilian client); escape in the remake's wider zone. On 2026-12-21: the HUD seen
  by a T (VIP panel names the VIP), the zone hint for a T in the zone, both hidden under the scoreboard; three CTs
  with the two non-VIP CTs killed (round runs on to the timeout, T win), and the VIP passing to the next CT.
  On 2026-12-22: the round clock guard (full round, real timeout, back to the engine's clock once both teams fill), and
  an escape by the pad's stair with the helicopter flying off; the radio call with 7 bots (heard by a CT after the teammate's
  line, not by a T), and CS2's own announcer for both winners.
  On 2026-12-23: the HUD at CS2's smallest and largest scale and with a narrow safe zone; its colours in a freshly started game.
- Attached to private copies of two Workshop maps: on 2026-12-23 VIP pick, HUD, escape (the VIP was placed near the zone by a command,
  not walked there), and short 5v5 bot matches; on 2026-12-24, after the renaming, VIP pick, radio call and escape again on one of them.
- On 2026-12-24, on the Alpine copy: the last living T kicked with the others dead ends the round (before, it ran on to the
  timeout); a T or CT leaving with a teammate alive does not; the last T killed still does; escape again, by command.
- On 2026-12-24, on a private copy of Wild: VIP pick, radio call, escape by command, two finished 5v5 bot rounds (the VIP was
  killed in both). `npm run deploy` into that addon kept all 219 of the map's sound events and added the mode's 2 (compared as
  text, not listened to).
- Not yet: the whole walk to the escape on an attached map, matches with several people, the HUD running in more languages (the
  texts' lengths are checked in all 29).
- Bots with the objective, on 2026-12-24 and 25, on the Wild copy and on Dust II from a fresh clone, 5v5 at 4 times normal speed: rounds
  end by escape on foot, assassination or elimination. In 24 round starts on Dust II and the matches after them no VIP got stuck.
  Escorts were mostly about 200 units from the VIP, and CT bots came to a human VIP. With the VIP hidden for a whole round the Ts kept
  moving. On the next map `mp_bot_ai_bt` was empty again. Not a measure of balance.
- On 2026-12-25, after a cleanup: a person who takes over the bot VIP keeps the escorts; 60 bot rounds at 4 times normal speed (4 minutes
  each on Dust II and the Wild copy) without a crash, an error or growing memory, and CS2 closed cleanly with `quit`.
- The escort of a person, on 2026-12-25 and 26 on the Wild copy, teammates solid: a human VIP steered by script with the walking keys, seven
  stretches there and back with stops. Share of samples in which a bot touching the VIP stopped it: forward 3 % (23 of 791, three runs),
  turning back 16 % (61 of 384), mostly single jams in narrow places. With bots that walked to the VIP's own spot: 26 % and 59 % (one run).
  The nearest bot of a standing VIP was mostly 190 to 510 units away (once 47), before 32 to 55. Taking over a bot VIP on Dust II, three
  times: twice a bot went ahead, all kept 70 units or more away. No fights in this test, and not yet judged by a player.
- The escort of a bot VIP, with fights, on Wild: no escort within 600 units in 0 and 1 % of the samples (two runs of a minute). The VIP
  escaped in 23 of 32 rounds, with the design before it in 19 of 34: no difference that this many rounds could show.
- The VIP pick with one person and five bots on CT, 16 rounds on Wild (2026-12-26): the person 3 times, each bot 1 to 4, never twice in a row.
- On 2026-12-26, on Wild after the owner's play test. Boarding as a person: seen in pictures from the seat, normal start in the next round.
  Landing and takeoff: seen in pictures, and a box of rotor size touched nothing once it was off the ground. The bot VIP, watched for one
  round without fights: it waited, the lead went first, and it arrived with escorts 70 to 130 units away.
- What the bot VIP's waiting costs (bot matches): Wild 5 escapes in 10 rounds, one timeout; Dust II 8 in 27, one timeout. When it wanted half of
  the CTs near it: Wild 2 in 6, Dust II 4 in 23. Before it waited at all: Wild 23 in 32, Dust II 8 in 21. A lead only 250 units ahead was worse (4 in 37).
- The CS2 crashes of 2026-12-24 and 25 were not the mode's. The test scripts ran under Git Bash's `timeout`, which ends CS2 from outside;
  CS2 then crashes while it shuts down (`client.dll`, clearing its game coordinator data). Repeated on plain Dust II without the mode.
