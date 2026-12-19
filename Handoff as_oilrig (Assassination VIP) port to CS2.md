# Handoff: port as\_oilrig (Assassination/VIP) to CS2

For Claude Code. Goal, verified findings, plan and risks, so work can start without re-researching.

## Goal

Ship a CS2 Steam Workshop map, as\_oilrig, with the Assassination (VIP) mode fully functional. One CT is the VIP and must reach the escape zone (helicopter). Terrorists must kill the VIP first. All mode logic is written in cs\_script (JavaScript) on a point\_script entity in the map.

Design direction (updated 2026-12-18): a faithful remake. Keep the original layout, routes and landmarks recognisable, and rebuild the art, lighting and detail natively for CS2. See the Decisions log and `landmarks.md`.

## Current state

- No complete port exists. The existing CS2 port, workshop item 3104677430 (as\_oilrig, CS 1.6 port), replaces the VIP with hostage rescue because the author had no scripting. Its availability is unclear: the stored copy of its page shows a removal banner, but the same banner appears on OrelStealth’s active, regularly updated VIP maps, so it is probably a capture artifact. Check the Workshop before relying on it. Comments report broken bots in the lower part of the map and a moon-pool bug.
- CS:GO original: workshop item 165683043 (Source 1, not CS2 compatible). Its VIP mode was a community script, not native.
- Original map by MacMan (Chris Ashton), helicopter model by Agent Orange. Confirm permission and credit before publishing, and do not reuse the existing port’s files without its author’s OK.
- CS2 has no native Assassination mode. cs\_script is now sufficient to build it. Valve’s own Rush mode (Sep 22, 2026) is implemented entirely in cs\_script, which proves the approach.

## Original rules (checked against sources)

- Ts: eliminate the VIP before he escapes. CTs: escort the VIP to the single escape zone at the helicopter.
- Expected outcomes: VIP escapes means CT win. VIP killed means T win. Timer expiry is probably a T win (VIP not escaped) in shipped CS 1.6 sources. A beta-era Valve level-design page says draw instead. Decide with the user.
- Weapon restrictions in the original: Ts cannot use M3, XM1014, MP5, P90, Scout, SG552, G3SG1, M249. CTs cannot use Scout or AWP. Map these to CS2 weapon names (TODO).

* CTs also win by eliminating every T (Wikipedia, StrategyWiki). StrategyWiki states that a wiped-out team loses, so all CTs dead should be a T win; this is inferred, not stated for assassination specifically.
* The VIP is a random CT each round, with 200 armor, only the standard CT pistol (USP) plus spare magazines (sources differ: one or two), a unique skin, and no buying or picking up other firearms. A 150% speed figure appears in one Wikipedia mirror only and is unconfirmed.
* Valve’s level-design page for the mode asks for at least one escape zone (two preferred), 13 CT and 10 T spawns, more than one route, sniper roosts and open spaces, and no hostage entities. The original as\_oilrig has a single escape zone.
* CS2 prior art: OrelStealth’s VIP Revamped Maps, a Workshop collection of 11 maps (collection 3708594216, posted Apr 2026, updated Nov 2026; the Dust II item 3711705283 shows about 10,700 subscribers). The mode runs from scripts inside each map: the item page warns that enabling bot control can break the scripts. That is the same workshop-only approach planned here. Its rules differ from the classic ones: the helicopter lands at a random place, VIPs cannot use the buy menu, the VIP loadout is 150 HP, heavy armor, a Five-SeveN, a Taser, a health shot and grenades, VIPs take double fire damage, no weapons are restricted, several VIPs can exist, CTs win when a VIP is rescued and Ts win when all VIPs die. Listed known issues: weapon pickup near the VIP can fail, and bots cannot be controlled. A commenter asked for an Oilrig remake. The scripts were not inspected: subscribe, decompile with Source 2 Viewer to study the patterns, and decide whether to follow the classic rules or this adaptation.

## API mapping (cs\_script, import from cs\_script/point\_script)

- Pick VIP at round start: Instance.OnRoundStart, Instance.GetAllPlayerControllers(), controller.GetTeamNumber(), GetPlayerPawn().
- VIP setup: pawn.SetModel, SetHealth, SetMaxHealth, SetArmor, DestroyWeapons, GiveNamedItem. Re-apply in Instance.OnPlayerReset because respawn may reset it. Use Instance.Precache for custom models (experimental).
- Escape zone: a trigger entity in Hammer, listened to with Entities.ConnectOutput (OnStartTouch). Check that the activator is the VIP pawn.
- VIP death: Instance.OnPlayerKill, compare the pawn to the stored VIP.
- Own the win conditions: Console.SetConvar(‘mp\_ignore\_round\_win\_conditions’, 1) at live round start (Rush does this). End rounds with GameRules.AddTeamScore(team, 1) then GameRules.TerminateRound(CSRoundEndReason.CTS\_WIN or TERRORISTS\_WIN, delay). Alternative used by Rush: FireWinCondition input on an info\_map\_parameters entity.
- Round timer: GameRules.GetRoundRemainingTime / SetRoundRemainingTime. Implement T-eliminated and CT-eliminated checks in the script because engine checks are off.
- Weapon restrictions: Instance.OnWeaponPickup plus pawn.DestroyWeapon. No documented way to block buying, so test whether purchases fire OnWeaponPickup.
- VIP visibility and HUD: BaseModelEntity.Glow for the VIP. custom\_hud\_layout (experimental) for VIP status text.
- Bots: custom behavior tree. Set mp\_bot\_ai\_bt to a path under scripts/ai/ shipped in the addon, then mp\_bot\_ai\_bt\_clear\_cache. Bots also need a nav mesh.

## Open risks (test these first)

1. Whether SetModel on a player persists across respawn and renders arms and viewmodel correctly.
2. Whether buy-menu purchases can be restricted per team.
3. No VIP-specific round-end reasons exist (only CTS\_WIN and TERRORISTS\_WIN), so the win text needs a custom HUD or chat message. No documented API fires the vip\_escaped and vip\_killed game events.
4. Experimental APIs (Precache, Entities.Spawn, custom\_hud\_layout, custom camera) may change.
5. VIP-aware bot behavior is custom work, and 36 behavior-tree node types are documented as unconfirmed in behavior.
6. Importing legacy geometry: a Dec 2023 community note said the import tools could not read CS:GO vpks. Re-check whether this is still true.

## Environment and tooling (Windows)

- CS2 plus CS2 Workshop Tools (Hammer 5, Material Editor, ModelDoc). Launch tools mode with -tools.
- Addon folder: Counter-Strike Global Offensive/content/csgo\_addons/\<addon>. Scripts live under maps/scripts.
- **Launching the tools on this PC (Intel Iris Xe), verified 2026-12-18:** never use the Workshop Tools launcher's buttons. They add `-gpuraytracing`, which times out the GPU (Windows TDR 0x141) and crashes with VK\_ERROR\_DEVICE\_LOST, and they ignore Steam launch options. Use `scripts/launch-tools.ps1 -Addon <addon> [-Map <map>]` instead, which runs `cs2.exe -addon <addon> -tools -steam -retail -dx11`. GPU path-traced lighting previews are unavailable as a result. The Intel driver was updated to 32.0.101.7095 the same day (the old 2022 driver crashed in its Vulkan code).
- Valve typings and demo: content/csgo\_addons/cs\_script\_demo/maps/scripts/point\_script.d.ts and cs\_script\_demo.vmap. Copy the d.ts and tsconfig.json next to the scripts.
- TypeScript scaffolds: github.com/Nyx000/cs2-typescript-addon-template and github.com/Source2ZE/cs\_script\_boilerplate.
- MCP options: github.com/Rmgs123/cs2-map-mcp (edits VMAP directly, compiles with resourcecompiler, in-game playtest with screenshots, packages for the workshop, F8 player marks) and github.com/EpicMorg/Hammer-MCP (live Hammer editing for Source 1, read-level support for Source 2). CS2 Map MCP is built for generating new maps, so importing a legacy map is untested.
- Porting reference: the S2ZE (Source 2 Zombie Escape) Map Porting Guide, github.com/Source2ZE.

## Autonomy setup (what Claude Code needs to run with minimal intervention)

On the user’s Windows PC:

- Claude Code with the MCP servers below registered. Read each repo README for install and config, since versions change.
- CS2 and CS2 Workshop Tools installed through Steam. Steam running and logged in as the account that will own the workshop item.
- Node.js and Git (TypeScript build of the cs\_script), plus PowerShell for the MCP setup scripts.
- An unlocked desktop session where the CS2 window can stay in the foreground, because automated playtests use screenshots and simulated input.

Tools and MCPs, in order of use:

1. CS2 Map MCP (github.com/Rmgs123/cs2-map-mcp), primary. Edits VMAP/DMX files directly, compiles with Valve’s resourcecompiler, launches CS2, takes in-game screenshots, simulates input, analyzes crash dumps and packages the addon. Fits the remodel decision, since it is built to generate new maps. Setup runs through its setup.ps1, which can enable automatic restart of a hung Workshop Tools session.
2. Hammer-MCP (github.com/EpicMorg/Hammer-MCP), secondary. For Source 2 it reads maps only: list and inspect entities, check I/O connections against csgo.fgd, summarize the map. Do not rely on it for live edits in CS2.
3. CS2 Workshop Manager (CLI and library, documented on the Valve Developer Community wiki). Publishes and updates the workshop item from the command line. Needs the addon compiled under game/csgo\_addons/\<addon> and Steam running and logged in.
4. cs\_script toolchain: the TypeScript template and Valve’s point\_script.d.ts (see Environment), plus Source 2 Viewer (s2v.app) to decompile Valve’s Rush map and script (maps/scripts/rush\_001 in pak01\_dir.vpk) as a reference implementation.
5. Web access to the documentation links above, so the API can be re-checked during work.

Self-verification loop per milestone: compile, launch, run the scripted checks, review screenshots, read console errors, fix, repeat. Escalate to the user only at the gates below.

Human gates that cannot be automated reliably:

- First-time installs, Steam login and Steam Guard.
- Visual and gameplay approval: layout feel, VIP balance and playtests with real players.
- Final publish decision, workshop legal acceptance, and original-author credit.
- Any stall where CS2 hangs or the PC is in use during an automated playtest.

Caveat: none of these MCPs was tested here. Generation quality for a map as complex as an oil rig, and the open risks above, are unverified. Fully unattended delivery is not guaranteed.

## Documentation links

- cs\_script API: https://www.source2.wiki/Scripting/Counter-Strike%202/cs\_script/functionList
- Intro and setup: https://www.source2.wiki/Scripting/Counter-Strike%202/cs\_script/introduction
- Rush mode (reference implementation): https://www.source2.wiki/Scripting/Counter-Strike%202/rush
- Bot behavior trees: https://www.source2.wiki/Scripting/Counter-Strike%202/bot-behavior-trees
- info\_map\_parameters: https://www.source2.wiki/Entities/info\_map\_parameters

## Configurable behavior (console settings)

> **Superseded 2026-12-19:** the mode has fixed Classic 1.6 rules and no runtime settings (Decisions log). Scripts can't create convars and script commands need `sv_cheats`, so settings would need workarounds. Kept below as history.

Requirement: the mode’s rules must be adjustable at runtime, with defaults set to the rule set chosen with the user. No rule is hard-coded: every rule below is one named setting in a single settings object in the script.

How settings can be exposed (checked against the API docs):

- Console commands through Console.RegisterCheatCommand. They work only while sv\_cheats is on. Use them as the main interface, for example `vip_set <name> <value>`, `vip_get <name>` and `vip_settings` (prints every setting, its value and its default).
- Chat commands through Instance.OnPlayerChat, for example `!vip knife 0`. They work without sv\_cheats, but the docs show no admin check. Restrict them to the host, and confirm how to identify the host (unconfirmed).
- Persistence through Instance.SetSaveData and GetSaveData, which store one string per workshop addon. Check where it is stored and whether it survives map changes.
- Real convars: Console.GetConvar and SetConvar read and set existing engine convars (for example round time). The docs do not show a way for a script to define new convars, so test that before promising `vip_*` convars. If it fails, the cheat-command and chat interface is the fallback.

Settings to implement (defaults are decided with the user):

| Setting | Meaning | Implementation note |
| --- | --- | --- |
| vip\_pickup\_weapons | VIP may pick up dropped weapons | OnWeaponPickup, then DestroyWeapon or DropWeapon. Check whether pickup can be blocked or only undone. |
| vip\_spawn\_knife | VIP spawns with a knife | DestroyWeapons, then GiveNamedItem per the setting. Check that the engine does not re-give the knife on respawn. |
| vip\_buy\_grenades, vip\_buy\_taser | VIP may buy these items | Depends on buy control, which is unconfirmed. Fallback: VIP cannot buy, and vip\_give\_grenades and vip\_give\_taser add them to the loadout. |
| vip\_can\_buy | VIP may use the buy menu at all | Same dependency on buy control. |
| vip\_health, vip\_armor, vip\_helmet | VIP durability | SetHealth, SetMaxHealth, SetArmor, SetHasHelmet. |
| vip\_primary, vip\_secondary, vip\_healthshot | VIP loadout | GiveNamedItem with weapon class names. |
| vip\_fire\_damage\_mult | Damage multiplier from fire | OnModifyPlayerDamage, matching the burn damage type. |
| vip\_count | Number of VIPs (classic is 1) | Pick several CTs at round start. T win when all VIPs are dead. |
| vip\_glow | Glow on the VIP | BaseModelEntity.Glow. |
| escape\_mode | Fixed zone or random helicopter spot | Needs several escape trigger zones in Hammer. |
| weapon\_restrictions | Off or classic as\_oilrig lists | OnWeaponPickup and DestroyWeapon. |
| timeout\_result | T win, draw or CT win on timer expiry | GameRules.TerminateRound with the matching reason. |
| elimination\_wins | Win by eliminating the other team | Script-side checks, since engine checks are off. |

A VIP movement-speed setting is not in the documented API, so it is out unless a way is found.

Rules for the settings layer:

- One schema (name, type, default, min and max). Commands reject invalid values and print the current value.
- Changes apply at the next round start, so a round never changes rules midway.
- Provide `vip_help` listing every setting, and document them in a README.
- Test every setting with each value, including combinations that conflict (for example no buying plus vip\_buy\_taser on).

## Milestones

1. Setup: install tools, create addon, scaffold the TypeScript project, copy the d.ts, confirm a hello-world point\_script runs in tools mode.
2. Design and geometry: do not import the old BSP as the final map. Agree a design brief with the user (what stays from the original, what changes), block out the new layout in Hammer 5, then detail it with new CS2 assets and lighting. Use the original only as reference for scale, routes and landmarks. Avoid the known problems of the old port: moon pool trap, broken lower-level bot paths. Build the nav mesh.
3. Mode MVP: VIP pick, VIP loadout, escape trigger, win and loss handling, round timer, convar ownership. Test with sv\_cheats debug commands (Instance.RegisterCheatCommand or Console.RegisterCheatCommand).
4. Rules polish and settings layer: weapon restrictions, glow, HUD text, round-end messaging, and the console-configurable settings described above.
5. Bots: nav mesh, custom behavior tree (escort VIP, assassinate VIP).
6. Test pass, package the addon, user publishes to the Workshop.

## Acceptance criteria

- Exactly one CT is VIP each round, with distinct model, health and loadout.
- VIP reaching the zone ends the round as a CT win. VIP death ends it as a T win. Timer expiry and eliminations behave as decided in milestone 3.
- Scores and rounds advance correctly across at least 5 consecutive rounds and a match restart.
- Weapon restrictions enforced (or documented as not possible).
- Works with bots and with humans on a listen server. No console errors.

* The map is a new CS2-native design (own layout, art and lighting) that keeps the as\_ identity, not a copy of the CS 1.6 layout.

- ~~Every setting in the Configurable behavior section works~~ (superseded: fixed rules).

## Decisions log

- 2026-12-18: Default rule set is **Classic 1.6**. One random CT is the VIP with 200 armor and the USP only. The VIP can't buy or pick up weapons. There is one fixed helicopter escape zone, and the classic weapon restrictions are on. All of these remain adjustable through the vip\_\* settings.
- 2026-12-18: timeout\_result defaults to **T win**, as in CS 1.6.
- 2026-12-18: elimination\_wins defaults to **on for both teams**. All Ts dead is a CT win, and all CTs dead is a T win.
- 2026-12-18: **The map is a faithful remake, not a redesign.** This replaces the earlier "redesign the layout" direction. Keep the original layout, routes and every remarkable landmark so the map is recognisable as as\_oilrig, the way Inferno is recognisable by Banana. The new parts are CS2-native art, lighting, detail and fixes: the moon-pool trap, bot paths, and the scale and clipping changes CS2 movement needs. The user doesn't remember the map, so Claude builds the landmark inventory from the original files (`landmarks.md`) for the user to check.
- 2026-12-18: **No team weapon bans.** The original's per-team bans are not ported; balance comes from the map. Supersedes the "Classic 1.6" weapon_restrictions default.
- 2026-12-18: **The VIP's money is held for the round** (CS2 has no per-player buy block).
- 2026-12-19: **The VIP still can't pick up weapons**; a dropped gun stays closed to pickup until the VIP walks away.
- 2026-12-19: **No "VIP disappeared" fallback**; the game's events end every round (bot takeover included).
- 2026-12-19: **HUD uses only CS2's own translated VIP strings** (addons can't ship translations), stock styles, free screen regions.
- 2026-12-19: **Fixed Classic 1.6 rules, no runtime settings.** Supersedes the Configurable behavior section and milestone 4's settings layer.
- 2026-12-19: **The sky is CS 1.6's stormy sunset (`gfx/env/blue*`)**, rebuilt in CS2 quality; the sun light follows it.

## Progress

- **Milestone 1 done (2026-12-18).** The `as_oilrig` addon exists. The test map `vip_lab` (fast build, 3 CT + 3 T spawns, buyzones, a nav seed) runs the TypeScript cs_script bundle from `script/`, and CS2 printed its `OnRoundStart` and `OnPlayerReset` messages. Pipeline: `npm run all`, then MCP `script_write` + `add_script`, then `map_build fast`, then `game_launch`. Open risks are unchanged; milestone 3 tests them.

- 2026-12-18: **API risks probed** ([docs/api-probes.md](docs/api-probes.md)) and **mode MVP working** on `vip_lab` ([docs/playtest-log.md](docs/playtest-log.md)): VIP selection and kit, escape, assassination, elimination, timeout, buy restrictions, money, custom HUD. Structure follows Valve's Rush script ([docs/prior-work.md](docs/prior-work.md)). Decisions to review: [docs/review-log.md](docs/review-log.md).

- 2026-12-19: **Fragile-point review with the owner, problems 1–6 resolved** (review log): no team bans, money hold, deferred pickup drop with reopen, events-only round end, HUD on CS2's translated strings, fixed rules. OrelStealth's VIP Revamped studied ([docs/prior-work.md](docs/prior-work.md)). Next: milestone 2, the rig.

## Working agreement

- Claude Code can write and edit the scripts, entity setups and behavior trees, and run compile steps through the MCP or CLI.
- The user must do: first-time tool installation and Steam login, in-game playtesting feedback, and the Workshop upload.
- Report which open risks were resolved after each milestone, and record decisions in this document.
