# Plan and decisions

How the mode works is in [mode.md](mode.md); what went wrong before is in [lessons.md](lessons.md). Superseded decisions are
removed; git history has them.

## Plan

The mode should run on many maps. **The first map is not decided.** In order:

1. **Choose the first map.** The owner decides, after seeing candidates in game. What makes a map fit:
   - CTs push into ground the Ts hold, as on hostage maps, over a long crossing.
   - At least two real routes with crossings between them, so the CTs can fake and the Ts can't watch everything.
   - An escape away from where the Ts start, with room and open sky for the helicopter.
   - CS2-quality art.
   - An author who can be asked for permission.
2. **Settle how it is published**: the author's permission for a combined map, or an item holding only the mode. The second is known to
   work for CS2's own maps (OrelStealth's items). Test it with a Workshop map, and solve the clash of sound event files (mode.md, "Still open").
3. **Attach the mode to that map**: entity file and settings in `maps/<map name>/`.
4. **Play it with people.** Bots play the objective, but say nothing about balance. Watch the share of CT wins (aim: 45-55 %), the round time (start at 2:30),
   the Ts' starts and the place of the escape.
5. **Publish**, once the owner approves. The upload is theirs.
6. **More maps**, by the same steps.

**Tried so far**, on private copies on one PC, nothing committed:

| Map | Result |
|---|---|
| Alpine (Workshop 3221491619, by Lukyvald), hostage | The mode works. Helicopter on the hotel's forecourt, Ts moved to the lobby and the spa, about 5700 units to cross. Awaits the owner's verdict |
| Wrecked (Workshop 3433040330), bomb | The mode works. Picked for its look; its escape was in the Ts' start. Dropped |
| Agency (Workshop 3339983232), hostage | Seen in game, mode not attached. The Ts' side is all indoors; the only open sky is the CTs' terrace, so the sides would have to swap |
| Insertion2 (Workshop 3236615060), hostage | Seen in game, mode not attached. Its rescue zone is a lot with two parked helicopters; its CTs pick their insertion point, which the mode would replace |
| Wild (Workshop 3300443462), hostage | The mode works (bot matches with escapes on foot, 2026-12-24 and 25). Helicopter in the Ts' cliff-top clearing, Ts moved to ten of the map's own deathmatch starts in the middle, CTs in their caves about 4900 units away. Awaits the owner's verdict |
| Matinee (Workshop 3643838992), hostage | Seen in game, mode not attached. The Ts' side is indoors, no place for the helicopter |
| Raid (Workshop 3494981432), hostage | Seen in game, mode not attached. The Ts start in a garage beside a yard; the author calls parts of its art uneven |

**Not tested, needs other people or settings:** the HUD running in other languages (the length of its texts was checked in all 29).

## Why the map was dropped

This repository held a CS2 remake of CS 1.6's as_oilrig, built by scripts, with the mode inside it. On 2026-12-23 the owner
walked through it, left 62 marks and judged that it did not look good enough. The causes were in the method, not in details that
more work would fix ([lessons.md](lessons.md)). Two replacements were tried the same evening:

- A port of the CS:GO as_oilrig (BARS and zephire): its textures don't match CS2's style.
- The mode on finished CS2 maps from the Workshop: this worked within hours, on maps far better than the remake.

The owner chose the second (2026-12-23), with maps judged by how they fit the mode, not by a likeness to an oil rig. On
2026-12-24 they had everything about the map removed, the repository reorganised round the mode and renamed.

**Removed:** the map's generators, measurements, textures, signs, sky, sea, grading, prefab, radar, map icon, screenshots, map
documents, area sounds and the elevator script. **Kept:** the script, HUD, VIP agent, helicopter, its rotor sound and the radio
call (since dropped). The last state with the map, unfinished rooms included, is commit `e14caed` on `main`.

## Working rules (owner)

- **Ask before every move** that deletes, renames, publishes or changes direction (2026-12-24).
- **The map is chosen for how it plays as VIP**, not for its theme (2026-12-23).
- **It must look like CS2's own**: nothing plastic-looking or off-style.
- **No fragile workarounds.** Before any, prove that the clean way (API, stock entities, convars, Valve's own modes)
  can't do it; prefer a slight change of course.
- **Prior work** (Valve's Rush, `cs_script_demo`, community VIP modes) is for study; none of it goes in the repository.
- The owner reviews, installs tools, playtests and publishes. Each download is asked first.
- **Documents**: README, CLAUDE.md, mode, decisions and lessons only, and they never disagree (2026-12-24).

## Decisions: the mode

- **Classic 1.6 rules, fixed** (owner, 2026-12-18 and 19): a random CT VIP with 200 armor and the USP, no buying or
  pickups, one escape zone open all round, timeout is a T win, eliminations win for both teams. No runtime settings:
  scripts can't create convars and script commands need `sv_cheats`.
- **No team weapon bans** (owner, 2026-12-18): no gameplay benefit, a reason the original was unpopular, and CS2 can't ban
  buys per team cleanly. Balance comes from the map and from where the Ts start.
- **The VIP's money is held for the round** (owner, 2026-12-18): CS2 can't block buying per player.
- **The VIP can't pick up weapons** (owner, 2026-12-19), done with the weapon's own pickup toggle.
- **Dust II is the test place of a fresh clone** (2026-12-24), because everyone has it and nothing of it needs copying. It is not the
  first map.
- **Bots play the objective** (owner, 2026-12-24, after Rush's example). This replaces "no custom bot VIP" of 2026-12-19, which rested
  on the belief that one tree for all bots can't give them different goals; it can. The VIP is any CT,
  person or bot alike, so a person also plays the escort (owner, 2026-12-26; until then a human CT came first). Around a person the CTs
  take the point and cover, and stay out of the way (owner, 2026-12-25). A bot VIP waits for its escort and leaves with the
  helicopter (owner, 2026-12-26).
- **HUD text is CS2's own translated strings** (owner, 2026-12-19): addons can't ship translations.
- **The HUD looks like Valve's Rush** (owner, 2026-12-22): its left tab, message box and centre panel. Its room pictures are left
  out: this mode has no rooms to show. The tab's icon is CS2's running figure (`rescue`).
- **No "Protect the VIP" radio call** (owner, 2026-12-26, after playing with it): 1.6's recording right after CS2's own "Let's go" doesn't fit
  the game. It had been brought back on 2026-12-22. With it go Valve's recording and the need for an installed CS 1.6.
- **Structure follows Valve's Rush script** (2026-12-18); every round end comes from an event, with no "VIP vanished" guess.
- **Round clock guard** (2026-12-22). After everyone goes to spectator and one player rejoins, the engine's clock reads 0
  until both teams have a player, and every round ended at once. The mode then runs on its own time. Tested in game.
- **The VIP is one generic character, not dressed for a map** (2026-12-22): the 1.6 VIP was the same on every as_ map.
  Its outfit is that VIP's: grey shirt, black vest with pouches, olive cargo trousers with a bandaged thigh, gloves, boots.
- **The VIP is built from a CS2 agent** (owner, 2026-12-22). Faces sculpted from scratch never fitted beside CS2's own.
  The base is the `agent_veteran` model, which had the better head and clothes, with its defects fixed, ragdoll
  joints added (a dead VIP stayed on its feet) and a black rim-light mask on the trousers (white gave a pale patch).
  The owner had it committed to this repository on the same day.

## Decisions: the repository

- **Everything stays in `main`'s history** (owner, 2026-12-24): no archive branch or tag. The unfinished rooms were committed first.
- **Renamed `cs2-assassination`** (owner, 2026-12-24): the mode's 1.6 name. Everything it adds to CS2 is named `assassination` too, so it
  can't clash with a map's own files.
- **Folders by purpose** (2026-12-24): `script/` is code, `addon/` is what CS2 loads, `art/` is the source of our own models. `mode/` was renamed, as
  the whole repository is now the mode.
- **The helicopter belongs to the mode** (owner, 2026-12-24): it lands and takes off with the round, and marks the escape on any map. It is our own
  model of a Wessex type: CS2's only helicopter is an intro-film model without collision.
- **The elevator script is gone** (2026-12-24): it served one lift on the old map.
- **Only one sound event remains**, the rotor (2026-12-26; two since 2026-12-24), without parent events, so there is less to clash with a map's own.
