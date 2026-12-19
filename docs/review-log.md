# Review log

Decisions Claude made alone, and things found along the way, kept for the owner to review when available.
Newest first. Each entry: what, why, and what to look at if you disagree. Nothing here blocks the work.

## 2026-12-19

### Decision: the helipad rebuilt as an offshore helideck (first CS2-style area)
`tools/area_helipad.mjs` is rewritten in the CS2 style of remake-plan.md, keeping the original's outline, height
(−36), ramp, landing and escape side. The forms: a thin plate on I-beam girders and cross beams, three diagonal struts
to the hull, an edge beam, an outward-sloping safety net with green edge lights (real helidecks have both), painted
markings (perimeter line, yellow touchdown circle, white H), a plated skirt so nobody walks under the deck, a steel
stair with stringers and yellow handrails (clip ramp for collision, 38°), Nuke pipe railings on the landing and the
north strip, and a stand-in helicopter (fuselage, boom, fin, rotors, skids) in the original's spot, nose north.
The net is a player barrier (invisible clip, 64 high) on all edges but the west access side, so there are no falls
into the sea from the pad. New materials: `rig_deck_green`, `rig_paint_white`, `rig_paint_yellow`,
`rig_heli_orange`, `rig_light_green` (generated, no MacMan art). **For review:** the green deck colour (real
helidecks are green or grey) and whether the net should let players fall (1.6 had rails only on two sides).

### Decision: Outside, first CS2 pass (railings, steel frames, crates, braces, derrick)
`tools/area_outside.mjs` keeps every wall, floor and route of the main deck and changes how it reads:
- The 15 caution-bar railings (posts and bars, 33 cells) become the stock Nuke pipe railing, each run with one smooth
  42-high clip (still jumpable, as in 1.6).
- The deck buildings' outer walls get exposed steel: I-beam columns (at most 192 apart, 8 proud, solid) and a channel
  belt along the top edge (visual). Positions were measured: walls rising from the deck, open to the sky, with deck in
  front and nothing against them.
- The three deck crates become the stock Nuke crate (66 × 66 × 65, same spots, one still at 45°).
- Knee braces under the west walkway and two more struts under the south deck, beside the original's one.
- The derrick shaft gets corner legs and X-bracing on its open faces (sightlines unchanged; the ladder is inside).
- The 1.6 "pink texture on the tower roof" (an `aaatrigger` face) now takes the roof material; the lab-computer
  panels (`ref_tech`) take a stock painted panel.
**For review:** whether the building silhouettes need more than this (roof overhangs, chamfers) once seen lit in game;
that changes roof standing areas, so it waits for an in-game look.

### Decision: interiors, first CS2 pass (ceiling beams, stock crates)
`tools/area_interiors.mjs` adds 23 exposed I-beams under the ceilings of the tall rooms (CTSpawn, Middle, Basement,
BackHall, LongHall, under the moon-pool ledge), solid. Rule, measured on the original: only where the ceiling is at
least 160 above the floor (the beam leaves 148; a jumping player reaches 128), spanning wall to wall, and none within
64 of anything to stand on and jump higher from, so no jump or boost of 1.6 is lost. The six indoor crates (CTSpawn's
stack of four, Middle's two) become the stock Nuke crate in the same spots. Walls indoors are not framed yet:
pilasters would narrow corridors, so the interiors get their wall treatment area by area.

### Found: ladders end flush with their landing; the Side duct ladder has no nav
All 9 ladders of the original end exactly at the floor they lead to. In CS2 that's fine: 8 of 9 connect in the nav.
The exception is the Side duct ladder (x 516, y −1292, −352 to −224): both ends open into 64-high crouch-only ducts,
so the nav can't link it and bots won't use it (it's a T shortcut, so that's acceptable). Players should be able to
crouch off it; to check in game. Extending ladder tops was tried and reverted: not needed.

### Found: OrelStealth's helicopter is its own model (CS:GO's Black Hawk), animated in and out
Their VPK ships `models/helicopter/csgo_helicopter` with separate main and tail rotor parts, Black Hawk textures
(`blackhawk001`, `blackhawk_inside001`, apparently CS:GO's helicopter brought over), plus landing and take-off sound
events (`VIP.heli_landing`, `VIP.heli_takeoff`, L4D2 helicopter loops) and a HUD timer for when it arrives. Nothing of
theirs is copied. For the remake the helicopter stays the 1.6 one in spirit (a Wessex-like utility helicopter, parked,
rotors turning, the map's signature), as a model of our own built in Blender, which is not installed yet; the stock
CS2 news helicopter (`hybridphysx/news_helicoptor_map1_intro_v1`) is an intro-cinematic model with a far-off origin
and no collision, so it's only a fallback. Until then, the block-out stand-in stays.

### Found: the stock news helicopter works in game (the one the owner saw in a VIP map)
Owner's screenshot: a CS2 VIP map with the red-and-blue "TRS-TV" news helicopter. That is CS2's stock
`models/hybridphysx/news_helicoptor_map1_intro_v1.vmdl` (Agency itself isn't in CS2; only its map token is). Tested
in our map on 2026-12-19: it renders with its own textures and a blurred spinning rotor. It's an intro-cinematic
model, so its mesh sits about 6,000 units from its origin and its rest pose is a flying, tilted pose; placing it needs
an origin offset and a rotation (two tries didn't land it on the pad; mechanical, to finish). No collision: a clip box
does that. It can't be recoloured without the source mesh, so it would be a red/blue news helicopter, not 1.6's
orange SAR one. **Decision:** it becomes the stand-in's replacement as soon as it's placed (real model, real rotor,
no Blender needed); our own SAR helicopter with landing/take-off animation stays the goal for the art pass.

### Walk tests in game (2026-12-19, frames back)
Passed: main deck → new steel stair → pad → escape zone (4.5 s of movement); main deck → ramp foot → ramp → landing
→ pad → escape zone (8.1 s). Still to run: the duct crouch passages, the two ladders, the CT-spawn boost.

### To test in game: helipad walk, duct crouch, two ladders
CS2 stopped presenting frames while the screen was locked, so the walks are untested: ramp → landing → pad →
escape zone; main deck north strip → new stair → pad; the four duct/window crouch passages at 59–64 headroom;
the Side duct ladder (crouch off at both ends); the roof ladder by the escape zone (644, −456; 1.6 bug: Ts got stuck
at its top, between the roof rails). The nav builds and the offline views are fine. Run these first when the game
renders again.

## 2026-12-18

### Decision: the mode's HUD, done properly (problem 5)
Owner: placing our panels around the stock HUD is a workaround; it won't scale and won't work in other languages.
Tested in game (Brazilian client):
- **Addons can't ship their own translations.** None of `resource/as_oilrig_<lang>.txt`, `resource/addon_<lang>.txt`,
  `resource/localization/as_oilrig_<lang>.txt` or `resource/localization/as_oilrig/as_oilrig_<lang>.txt` loaded
  (English and Brazilian). A file named like CS2's own (`resource/csgo_<lang>.txt`) does load but **replaces all of
  CS2's text** (buy menu, team names, weapon names showed raw keys): unusable. Test files deleted.
- **CS2 still ships the VIP mode's strings, translated into every language**: `SFUI_Notice_VIP_Escaped`,
  `SFUI_Notice_VIP_Assassinated`, `SFUI_Notice_VIP_Not_Escaped`, `winpanel_end_vip_*`,
  `Cstrike_TitlesTXT_Hint_ct_vip_zone` / `_terrorist_vip_zone` (1.6's escape-zone hints), `VipRescueZone`, the
  VIP cash-award lines, plus `SFUI_Notice_CTs_Win` / `_Terrorists_Win` / `_Round_Draw`.
- **A `#token` works both in a layout and as a dialog-variable value** set from the script (the client translates it),
  as OrelStealth does with place names. Verified: "O VIP escapou!".
So the HUD now shows only CS2's translated tokens, player names and "VIP":
- Round-end banner: VIP outcome + winner, centred like Valve's Rush panel, 5 s. No banner for eliminations (the
  stock win panel already names them correctly).
- Who the VIP is, for everyone, on the middle of the left edge (free in the stock HUD); highlighted for the VIP.
- 1.6's escape-zone hints when a CT or T first enters the zone.
- Dropped (no stock text exists): the round-start role notices, "cannot pick up weapons", "your money is kept".
- Styles: CS2's `csgostyles.vcss` (blurred backdrop), font `Stratum2` with `'Arial Unicode MS'` fallback for
  scripts Stratum2 lacks. Everything hides while the scoreboard, buy, team or end-of-match screens or the team intro
  are up, using the engine's `HUD_*_VISIBLE` classes. No offsets against stock panels.
Verified: VIP panel and escape banner (screenshots, Brazilian). **Not verified yet** (CS2 hung three times on this
machine): the panel seen by a non-VIP, the zone hint, the hiding under the scoreboard, and other HUD scales, aspect
ratios and languages.

### Decision (delegated by owner): no "VIP gone" fallback, events only
The think-loop check that ended the round when the VIP's pawn vanished guessed from a symptom; Rush has no such net.
Removed after proving the events cover every case in game: enemy kill, suicide (`kill`), fall, world damage
(`hurtme`), `bot_kill`, kick, team change, and bot takeover (a dead CT taking over a VIP bot: the pawn stays found,
escape and death while controlled both end the round correctly; the escape bonus goes to the bot, the VIP).
- Found while testing: the VIP role lasted until the next `OnRoundStart`, but respawns come before it, so last
  round's VIP was re-equipped with the VIP kit and had the spawn pistol dropped as a normal CT. The role now ends in
  `OnBeginRoundRestart` (fires before every round's cleanup and respawns), and the pickup rule only runs in live rounds.

### Owner decision: the VIP still can't pick up weapons, done Valve's way
CS2 has no per-player pickup block. The pickup is now undone after the event with `QueueAfterThinks` (as Rush does its
follow-ups), with checks that the weapon and VIP are still valid. Testing found the feared loop was real: a drop throws
the gun ~100 units ahead, so a walking VIP picked it up again and again. Fix with documented means only: the dropped
weapon's own `CanBePickedUp` is switched off with its `ToggleCanBePickedUp` input, and back on once the VIP has stayed
160+ units away for 2 s (or is dead). Known, accepted: while the VIP stands by such a gun, teammates can't take it
either (OrelStealth's VIP Revamped lists the same issue, so it likely works the same way). Untested: a teammate trying
during that window (no way to drive a bot onto it); the toggle back on was verified by the VIP picking it up again.

### Owner decision: the VIP's money is held for the round
CS2 can block buying only per team or for everyone (buy zones, `info_map_parameters`, `mp_buy_allow_guns`,
`mp_items_prohibited`), never per player, and cs_script has no buy event. A VIP start point outside the buy zone
doesn't help either: the original's VIP start sits among the CT spawns. Prior work offers nothing cleaner
([prior-work.md](prior-work.md)). So when a player becomes VIP, the script takes their money (`AddMoneySpendableNow`
with a negative amount) and gives it back at round end; a match restart gives it back in `OnBeginRoundRestart`,
before the engine's own money reset. Plain documented calls only. Known, accepted: money the VIP earns during the
round is spendable during buy time. Verified in game (playtest log). The VIP can still be allowed to buy with
`vip_can_buy` (no hold then).
- Found while testing: Rush's restart detection (rounds played going down) misses a restart from round 0, which
  would have handed the VIP their stake twice. `OnBeginRoundRestart` replaced it for the money; the VIP rotation
  still uses the old check (worst case: last round's VIP may be picked again after a restart).

### Owner decision: no team weapon bans
The original's per-team bans (Ts: shotguns, MP5, P90, Scout, SG552, G3SG1, M249; CTs: Scout, AWP) are not ported. The
owner sees no gameplay benefit in them; the wiki names them as the first reason the original was unpopular; and CS2 has
no per-team buy ban, so porting them needed a fragile buy-detection trick. Balance comes from the map (routes, timings,
cover) instead. Removed: the `weapon_restrictions` setting and its code. Verified: a T keeps a bought P90.

### To do first: fragile-point audit of the mode
Rule from the owner: no fragile workarounds. Prove a thing can't be done cleanly (API, stock entities, stock convars,
Valve's modes) before using one, and prefer a slight change of course. Points in the MVP to prove or replace:
1. ~~**Buy vs pickup told apart by the money drop** for team bans~~ — **resolved by removing team weapon bans** (owner
   decision, below). The money check remains only for the VIP (item 2).
2. ~~**VIP blocked from buying** by the money-drop heuristic~~ — **resolved: the VIP's money is held for the round**
   (owner decision, below). No buy detection is left in the mode.
3. ~~**VIP pickup undone with `DropWeapon`** inside the pickup event~~ — **resolved** (owner chose option B, below).
4. ~~**"VIP pawn gone" fallback in the think loop**~~ — **removed** (decision below).
5. ~~**HUD offsets**~~ — **rebuilt** on CS2's own translated text, stock styles and free screen regions (below).
6. ~~**Settings console** needs `sv_cheats`~~ — **removed: fixed 1.6 rules** (owner decision, below).
7. **VIP look kept unique by switching a CT who owns the diver agent to the default CT model** — decided, to discuss (below).

### Done: mode MVP works on the test map
All round outcomes, the VIP kit, restrictions, money and the HUD pass on `vip_lab` ([playtest-log.md](playtest-log.md)).
Decisions taken while building it:
- **VIP model: `ctm_diver_varianta`** (SEAL frogman). No stock CT agent looks civilian like the 1.6 VIP; the diver has the most
  distinct silhouette (tanks, fins), still reads as CT, and fits a rig at sea. A CT who owns that agent is given the default
  CT model so the VIP stays unique. Setting `vip_model` changes it.
- **No VIP in warmup**; warmup keeps the stock rules (as Rush does).
- ~~Team restrictions apply to buying only~~ (superseded: no team bans). A buy is told
  apart from a pickup by the money drop at that moment.
- **The VIP can't pick up weapons**: the weapon is dropped back at their feet (not destroyed, so a teammate's AWP isn't lost).
- **`vip_glow 1` (teammates only) isn't possible**: `Glow` shows to everyone. It acts as 0.
- **Money**: team win $3500, the escaped VIP $2500 personally, loss bonus from the engine.
- Nit: a VIP who switches team is reported as "assassinated" (still a T win, as in 1.6).

### Decision: the mode follows Valve's Rush script structure
Rush (decompiled from the game files) is the only shipped mode that replaces the stock win rules with a script. The VIP
mode copies its structure: win rules off only in live rounds, own elimination check, one think loop for timeout, a
`roundOver` guard, restart detection, custom HUD driven per player. Details in [prior-work.md](prior-work.md).

### Found: crouch passages and ladders measured on the block-out (specs for the area rebuilds)
Crouch nav areas of the original with headroom under CS2's 54-unit crouch, measured from the geometry: Side upper
duct 47 (x 352–548, y −1344..−1240, floor −224), Side lower duct 58 (floor −352), Basement hull window 40 (x 896–912,
sill −616), deck walkway beam 48 (x 692–816, y −960, floor −100), Basement walkway 48 (x 925–1025, y −750..−700, floor
−512, sloped hull above; not fixed yet). The first four are lifted to 64 on the block-out (`tools/area_fixes.mjs`,
box reshapes); the CTSpawn and Basement "crouch" areas are stair undersides, not passages. Ladders: only the Basement
ladder (980, −1034) had room for a stair beside it (added). CT spawn floor link, Stairwell, LongHall east and the roof
ladder near the helicopter have no free footprint: their stairs come with the area rebuilds. The CT spawn ceiling
boost (1.6 clip-through) can't happen with CS2 mesh collision (ceilings 16–152 thick, closed); to confirm in a
multiplayer playtest. In-game crouch test of the ducts is still to do (CS2 hung during the attempt).

### Owner direction: a CS2-style recreation, not a 1:1 port
"cs2 maps aren't that squareish (vide vertigo) … We are making a recreation, not a 1 to 1 port." The remake plan now
keeps routes, timings, levels, sightlines and landmarks, and rebuilds every area's forms in CS2 style (section
"Style" in remake-plan.md). The helipad package, built earlier today as boxes on the original's outline, is redone first.

### Owner decision: no custom VIP bot behaviour; humans are VIP first
Asked: a bot VIP that waits for its team, never leads, waits for areas to be cleared, then goes to the helicopter,
and behaves differently when it is the last CT. Researched what CS2 offers:
- cs_script has no bot control (only `IsBot`, takeover events).
- The official hook is the `mp_bot_ai_bt` convar (Rush, Retakes and the Dust II training set it in their mode cfg).
  It swaps in one behaviour tree for **every** bot on both teams, so making only the VIP different means
  re-authoring all bot behaviour (buying, fighting, hunting). The tree format (`scripts/ai/**/bt_*.kv3`, nodes such as
  `action_move_to`, `condition_distance_less`, `decorator_bot_service`) is undocumented and changes with updates.
Owner: not worth it if it adds too much complexity, and it does, so it's not done. Instead the VIP is chosen among
human CTs first; a bot becomes VIP only when no human is on CT (the bot then plays as a normal CT). Revisit only if
Valve documents per-bot trees or exposes bot goals to cs_script.

### Decision: the helipad is the first area rebuilt (risk 1.2)
`tools/area_helipad.mjs` rebuilds the helipad from the original's measured footprint and heights (pad with chamfered
corners, top −36; the wide grated ramp from the west; two diagonal I-beam struts; 44-unit hazard rails) and replaces
those 17 original cells. Changes from 1.6, both from `gameplay-risks.md` 1.2: a stair from the main deck's north
strip up the pad's west face (a second way up, so Ts can't hold one choke), and a wider escape zone (120 × 300 strip
west of the helicopter instead of the original's 68 × 127 box). The helicopter is a block-out stand-in until a model
exists (needs Blender). Tested: escape in the new zone ends the round. **For review:** whether the second approach
changes the helipad's feel too much; the stair's position is easy to move.

### Found: moon pool layout and water
The moon pool opens in the **lower deck** (about x 250–750, y −700 to −450), not the main deck: the main deck above is
closed. Falling in from the lower deck is about 260 units. The water is a closed volume (surface −916, bottom −1108):
the player sinks to the bottom and keeps 100 HP. Deep water stops jumping, so the planned stair from the water to the
ledge is still needed (the only way out now is the ladder at 216, −500).

### To discuss: how the VIP's look stays unique (problem 7)
Now: the VIP wears the stock diver agent (`ctm_diver_varianta`); any other CT wearing that same agent (from their
inventory) is switched to the default CT model at spawn, so only the VIP looks like that. Uses documented calls
(`GetModelName`, `SetModel`) and nothing else, so it isn't fragile; the cost is that a player loses their equipped
agent on this map. OrelStealth uses the same diver agent. Alternatives: a custom VIP model (needs Blender and art
work; truest to 1.6's civilian VIP), or a stock model no player can own (none fits found yet). **Decision for now:**
keep it; revisit in the art pass when Blender is installed.
Owner asked (2026-12-19) whether the VIP will be in a black suit. Checked: CS2 has no stock player model in a suit;
the only civilian, `models/hostage/hostage.vmdl`, is a hostage rig, not a player character (untested as a player
model, likely won't animate). A suited VIP means a custom player model on CS2's player skeleton (Blender).

### Owner decision: fixed 1.6 rules, no runtime settings (problem 6)
Scripts can't create convars and script commands need `sv_cheats`, so server-side settings would need a workaround
(e.g. borrowing an unrelated stock convar for an admin list). The settings layer was my addition beyond 1.6, so it's
gone: the rules are fixed constants in `script/src/rules.ts` (VIP 100 HP, 200 armor + helmet, knife + USP-S with 2 spare
magazines, no buying or pickups, diver model, T win on timeout, eliminations win, $3500 team win, $2500 escape
bonus). Removed with it: `vip_set`/`vip_reset`/`vip_settings`, the save data, and the optional variants (buying VIP,
pickups, fire-damage multiplier, glow, other timeout results). Owner: a map config (`cfg/maps/<map>.cfg` via
`addoninfo.txt`, as OrelStealth does) only if it's simple; not added, since the script already sets the two stock
convars the mode needs. If variants are wanted later, map variants with presets add no fragile parts.
Verified in game: VIP kit and money hold unchanged.

### Found: cs_script API risk probes (vip_lab)
Full results in [api-probes.md](api-probes.md). Short version, and what it changes:
- **200 armor works** and survives damage (armor absorbs as usual). But every respawn resets armor, model and loadout, so the mode re-applies them in `OnPlayerReset`. That was the plan already.
- **VIP model**: `SetModel` works on a live pawn and is lost at respawn. Same fix as armor.
- **Buy restriction**: there is no buy event. `OnWeaponPickup` fires for bought weapons (also for the spawn loadout and for any pickup). Destroying the weapon there and refunding the price works. **Decision:** enforce restrictions in `OnWeaponPickup` (destroy + refund + message), which also stops the VIP picking up dropped guns, as in 1.6.
- **Reserve ammo is counted in magazines** by `Get/SetReserveAmmo`, not bullets (USP = 2, AK = 3), and can't exceed the weapon's default. The spec now has `vip_reserve_mags` (0–2, default 2 = 24 rounds, as in 1.6).
- **Round end** belongs to the script: `TerminateRound` + `AddTeamScore` work even with `mp_ignore_round_win_conditions 1`. **But** the HUD banner shows stock text ("eliminated the Terrorists") and team money with a stock reason. **Decision:** turn built-in win conditions off, end rounds from the script, and show the real reason ("VIP escaped", "VIP assassinated") in our own `custom_hud_layout` banner (tested, works).
- **Custom convars don't exist**: `Console.GetConvarNumber('vip_test')` warns "unknown convar". Settings can't be our own convars. **Decision:** settings come from a server-side save string / script inputs (see milestone 4); defaults are baked into the script.
- **Save data** (`SetSaveData`) persists across rounds within a session.
- **Damage hooks** work: `OnModifyPlayerDamage` can scale damage by type (tested fire x2). Useful for VIP rules and for the moon-pool water.
- `Entities.Spawn` refuses `game_text` and `env_hudhint`; placed in the map and fired, they showed nothing. **Decision:** all mode text goes through the custom HUD (`addon/panorama/...`).
- **Money:** `AddTeamMoney(team, NONE, amount)` prints a neutral line. **Decision:** CT/T win pays 3500 to the team, the escaped VIP gets 2500 personally (1.6), losses use the engine's loss bonus.

### Decision: scripts deployed by `npm run deploy`
`script/tools/deploy.mjs` copies `dist/*.js` into the addon under `maps/scripts/as_oilrig/` and compiles them with resourcecompiler, the same way the MCP does. Scripts hot-reload in a running CS2 (no map restart needed). The MCP's `script_write` stays unused for the mode.
