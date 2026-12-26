# Lessons: Claude's limits and mistakes

From 2026-12-18 to 2026-12-23 Claude built a CS2 remake of the map as_oilrig with generated geometry. The owner walked
through it, left 62 marks and judged that it did not look good enough. The map was dropped. This page says why it
failed, so that it is not tried the same way again. The short rules are in [CLAUDE.md](../CLAUDE.md).

## What Claude could not do

- **Build a map that looks made by a person.** The scripts gave correct geometry, light and collision. They did not give
  composition, a reason for each object, or restraint. More rules made the map more consistent, not better.
- **Judge its own visual work.** Claude passed rooms where the owner saw problems at once. It works from still pictures at
  chosen spots and misses what a player meets while walking: flicker, scale, clutter, a room with no purpose.
- **Feel how a map plays.** Bots go for the objective but don't plan or take sides of a route as people do, and computed route times are not
  fights. Balance and fun need people.
- **See Valve's quality gap clearly.** Claude compared its rooms with Nuke and Vertigo, fixed what it noticed, and still
  did not notice how far off the whole was.

## Mistakes with the map

| Mistake | What it caused | Instead |
|---|---|---|
| Dressed the original's 1999 blocks with new surfaces | Square rooms, sawtooth stairs, beams ending in the air. Detail could not hide the shapes | Start from a map made for CS2 |
| Placed props and wear by rule | Valves, fuse boxes, extinguishers and stains with no reason to be there | Each object needs a reason, and a person's eye |
| Changed materials by zone | Walls changed at almost every corner; floor plate and roof sheet ended up on walls | Few materials, chosen for a whole space |
| Kept adding rooms in a style the owner had not approved in game | The same faults repeated in room after room | One small piece, a verdict in game, then the next |
| Treated passing checks as quality | Tools checked for gaps, clipping and light levels; the map passed and still looked bad | Checks find faults. They do not show quality |
| Answered criticism with more details | The owner asked early whether building a map in code made sense, and later doubted the props and square edges. Claude refined the method and never questioned it | When the doubt is about the method, stop and reconsider the method |

## Mistakes in the work

- **Said a job was finished when it had crashed.** The import of a CS:GO map was reported as done before its log was read.
- **Waited for the owner to find the faults.** They had to ask when they were supposed to report the many issues Claude did not see.
- **Chose a map without asking.** The owner linked a collection of 100 maps and asked to pick one of the best. Claude picked
  Wrecked for its oil rig look after opening only that one, and the owner had to ask why.
- **Made tests look stronger than they were.** Standing the VIP near the escape by command proves the win, not the route.
- **Broke its own route tests.** Bots came back and blocked them, or a run started inside a prop. Check the start state first.
- **Measured the wrong thing.** Bots that stood on the VIP counted as good escorts, because only their distance was measured. The owner saw at
  once that they were in the way. The first measure of the fix was one lucky run, and was pushed before it was repeated.
- **Shipped a workaround without saying so.** The trees told our markers apart by borrowed entity classes, though the rule asks for proof
  that no clean way exists. The owner had to ask. The clean way was there: the script decides, the bots walk to named places, as in Rush.
- **Caused the crashes it reported.** Three CS2 crashes were listed as unexplained; its own time limit on the test scripts had ended CS2.
  Check what the test did to the game before blaming the game or the mode, and never start CS2 under `timeout`.

## What was tried and dropped

- **Generated remake of as_oilrig**: the reasons above. Last state: commit `e14caed`.
- **Port of the CS:GO as_oilrig (BARS and zephire) to Source 2**: Valve's importer works, but dozens of textures and models
  that CS2 no longer ships were missing, and CS:GO art does not look like CS2. It was a private test and was never committed.

## What worked

- **The mode itself**: small, event-driven, tested in game, structured like Valve's own Rush script.
- **Attaching it to a finished map** with a separate entity file: one evening for two maps, with neither map edited.
- **Reworking a CS2 agent** for the VIP, after faces sculpted from scratch never fitted beside CS2's own.
- **Measuring instead of assuming** what the script API does (`script/src/probe.ts`).
