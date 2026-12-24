# What is left to do, and what was decided

Details live in [design.md](design.md), [mode.md](mode.md) and [assets.md](assets.md). Superseded decisions are
removed; git history has them.

## What is left to do

**1. The VIP model**: done, in `addon/models/oilrig/vip/`. Seen in game and good: standing, crouching, moving, jumping,
first-person hands with pistol and knife, the defuse kit, body shots, a one-bullet headshot, death, a bot match.

**2. The map**
- Owner's walk-through of the whole map (F8 at each problem, then Y, a note, Enter), then fix the marks.
- Balance: route times are computed and near the targets (design.md §2). To watch in real matches: the fastest Ts reach the
  Basement at about 10 s. The 45-55 % CT wins, round time (start at 2:30) and cover on the pad need people: bots can't play the VIP.
- Frame time on a low-end PC.
- The open points below.

### Open points of the visual overhaul

The aim (owner, 2026-12-23): the level of detail of Valve's own maps. Whoever works on the map reads this list first, adds what
they notice and leave, and removes a point only when it was seen fixed in game. IDs are the overhaul audit's findings.

**Rooms still in the old style** (S2, S3, P1, L1), one at a time in this order, Middle being the model:
- [ ] **SideHall**: whole room, and the striped sloped rail at (32..66, 126, -8..32).
- [ ] **CT spawn**: whole room; it is seen from the LongHall's upper level, whose finish stops at the opening.
- [ ] **Side**: whole room.

**Finished rooms, second pass** (they pass from a distance, and are plainer than Valve's close up):
- [ ] Ramp and Stairwell: to be seen in the next build: the strip taken off the wall beside the last flight, the ladder room without its
  purlin and with a band on its west wall. Then: the main deck's landing at the top is rust-brown beside the grey walkway; the diamond-plate reveals of the door
  to SideHall; the tower's flights have no handrail on their open side (the original has a solid stringer there).
- [ ] Large wall panels: flat paint between the ribs. Add seams, bolts, weld lines, stencils and edge wear at eye level.
- [ ] LongHall: the reveals of the windows to the Basement are bare diamond plate; the plate behind the shaft's ladder is blank
  and beige; the shaft's upper walls are plain; the flat square posts at the corners.
- [ ] Basement: the east rooms have almost no equipment.
- [ ] Ladders: all nine are models now, but only the LongHall's and the Stairwell's were climbed and looked at since. Climb and look at the other seven;
  the Tower's stands on a plate of caution stripes.
- [ ] Each room next to a Valve map (Nuke, Vertigo) at the same distance and angle: list what theirs has and ours lacks, then fix it.

**Light** (L1)
- [ ] Fill leaves 37 spots under the target, 12 of them under half (`map/build.mjs` prints them). The worst:
  Side (225 -1706 -212, 513 -1262 -308, 388 -1362 -196), the Basement (850 -925 -468, 163 -712 -728).
- [ ] Check every room's reflection probe for patches on metal ceilings (SideHall has some); the Ramp's now stands on its walkway.
- [ ] Judge the whole map once at release quality (lightmap 2048): `full` paints blotches on ribbed walls.

**Exterior** (X1: no clear focus)
- [ ] From the sea the rig's underside is a plain rusty block: no legs, braces or risers.
- [ ] One landmark that leads the eye, instead of many of the same weight; the process shed is bare inside.

**Performance**
- [ ] The map is built without visibility (`vis=false`), so everything is drawn from everywhere. Try it with visibility, and measure
  on a low-end PC. This PC, LongHall: 155 to 170 fps.

**Files** (audit findings, no effect in game)
- [ ] O1: shipping assets are split across tool-named folders (`models/mcp`, `mcp_decals`).
- [ ] O3: the boundary between generated and hand-made art is only partly drawn.
- [ ] O4: small mismatches in docs, names and files; `sky_storm.vmat` still names Valve's `sky_cbble_sunset`.

**3. Not tested, needs other people or settings**
- The CT-spawn ceiling boost (two players). It should be impossible with CS2's collision.
- The HUD running in other languages: only the length of its texts was checked, in all 29 (the longest fits).

**4. Release candidate** (built and tested 2026-12-22: mode, HUD, VIP model, escape and takeoff, sounds, a bot match)
- **Do not publish that build**: it has the VIP model's crash, the kill zone in BackHall's corner and the solid panels beside the
  Ramp's and Stairwell's flights, all fixed since.
- Rebuild it after the marks are fixed: `map_build("as_oilrig", "release", vis=false, bots=true)`; then start Workshop Tools
  on it and run `lighting_build("as_oilrig/as_oilrig", cubemaps_only=true)`, or it has no reflections.
- Workshop preview picture. Optional: a hand-painted radar, a loading screen picture.

**5. For the owner to decide**
- **Publishing**: MacMan's permission before any upload (the layout comes from their map), credit to MacMan and Agent
  Orange. The Workshop upload itself is the owner's.
- **The VIP model on the Workshop**: whether the uploaded map may carry a model reworked from a CS2 agent.
- **Helipad**: whether the net should let players fall (1.6 had
  rails on two sides); whether the second way up changes the feel too much (easy to move).

## Working rules (owner)

- **A faithful remake, not a redesign and not a 1:1 port.** Keep the layout, routes, levels, sightlines and every
  landmark ("Inferno would be a different map without Banana"); rebuild the forms in CS2 style ("CS2 maps aren't that
  squareish, vide Vertigo").
- **It must look like CS2's own**: models, materials and wear; nothing plastic-looking, off-style or tile-ish; every
  place distinguishable; not "a metal box".
- **Props must be placed right**: no clipping, no collision on overhead and small ones, no traps; a big prop on the floor
  only as cover with a purpose, like the car on Banana.
- **No fragile workarounds.** Before any, prove that the clean way (API, stock entities, convars, Valve's own modes)
  can't do it; prefer a slight change of course.
- **Prior work** (Valve's Rush, `cs_script_demo`, community VIP modes) is for study; none of it goes in the repository.
- Claude owns the port and decides; the owner reviews, installs tools, playtests and publishes. Each download is asked
  first.
- **Documents**: README, design, mode, decisions and assets only, and they never disagree.

## Decisions: the mode

- **Classic 1.6 rules, fixed** (owner, 2026-12-18 and 19): a random CT VIP with 200 armor and the USP, no buying or
  pickups, one escape zone open all round, timeout is a T win, eliminations win for both teams. No runtime settings:
  scripts can't create convars and script commands need `sv_cheats`.
- **No team weapon bans** (owner, 2026-12-18): no gameplay benefit, a reason the original was unpopular, and CS2 can't ban
  buys per team cleanly. Balance comes from the map.
- **The VIP's money is held for the round** (owner, 2026-12-18): CS2 can't block buying per player.
- **The VIP can't pick up weapons** (owner, 2026-12-19), done with the weapon's own pickup toggle.
- **No custom bot VIP** (owner, 2026-12-19): it means replacing every bot's behaviour tree. A human CT is VIP first.
- **HUD text is CS2's own translated strings** (owner, 2026-12-19): addons can't ship translations.
- **The HUD looks like Valve's Rush** (owner, 2026-12-22): its left tab, message box and centre panel. Its room pictures are left
  out: this mode has no rooms to show. The tab's icon is CS2's running figure (`rescue`).
- **1.6's "Protect the VIP, team" is back** (owner, 2026-12-22): each CT hears it 1.5 s after the freeze time ends, once CS2's
  own "Let's go" from a teammate is over. The Ts' call and the round-end announcer are CS2's own, so none is added.
- **Structure follows Valve's Rush script** (2026-12-18); every round end comes from an event, with no "VIP vanished" guess.
- **Round clock guard** (2026-12-22). After everyone goes to spectator and one player rejoins, the engine's clock reads 0
  until both teams have a player, and every round ended at once. The mode then runs on its own time. Tested in game.
- **The VIP is one generic character, not dressed for the rig** (2026-12-22): the 1.6 VIP was the same on every as_ map.
  Its outfit is that VIP's: grey shirt, black vest with pouches, olive cargo trousers with a bandaged thigh, gloves, boots.
- **The VIP is built from a CS2 agent** (owner, 2026-12-22). Faces sculpted from scratch never fitted beside CS2's own.
  The base is the `agent_veteran` model, which had the better head and clothes, with its defects fixed, ragdoll
  joints added (a dead VIP stayed on its feet) and a black rim-light mask on the trousers (white gave a pale patch).
  The owner had it committed to this repository on the same day.

## Decisions: layout and play

- **T spawns** (2026-12-19): the three inside the rig moved to the main deck; two on the Stairwell tower's roof top moved
  to the stair's top landing.
- **Vents** (2026-12-19): four crouch passages lifted to 64, since CS2 crouches at 54, and a 16-unit step into the Side
  upper duct.
- **Moon pool** (2026-12-19): real water that falls are survived in, and a stair from the water to the ledge.
- **Helipad** (2026-12-19): an offshore helideck with a net on all edges but the west, a steel stair as the second way up,
  and a 120 x 300 escape strip.
- **The window jump into CT spawn is closed by player size** (2026-12-19): its gaps are 32 and 36, a crouched CS2 player is
  54. It stays as a sightline.
- **The elevator backs off instead of crushing** (2026-12-19). A plain CS2 mover pinned the player under it, so the mode
  script runs the cycle and reverses like a lift's safety edge. Sound and an amber strobe only while it moves.
- **Cover by measurement** (2026-12-19): `dev/cover_spots.mjs` finds long lanes with room to spare. The Basement's generator
  splits its 1288-unit lane; two large crates on the VIP's last run each hide a crouched player from the Tower.
- **Ladders** (2026-12-21): all nine walk and nav-link. The nav builder takes a fixed side of the climbable box as its
  front, so only the ladder's front and top carry the ladder surface; two tight shafts have ladders 2 deep
  (`THIN_LADDERS`). The moon pool ladder lands on a pontoon at the waterline.
- **Nothing dressed adds a ledge or perch** (2026-12-21): roof fascias, the derrick crown and cladding are drawn only.
  Overhangs that would widen roofs stay out.
- **The gallery's low spot is no trap** (2026-12-21): it is the sloping hull's edge (x 914..1034, y -732..-692); a player
  backs out freely.

## Decisions: look

- **Every area has its own surfaces** (2026-12-19), from **three material families only** (2026-12-21): see assets.md.
- **Interiors are lined from the original's cells** (2026-12-19), not by hand: `lining.mjs` lines only faces that open onto
  a room, so every opening stays as it was. Side and CT spawn are rebuilt by hand.
- **No room left empty** (2026-12-20): stock props along every wall by the place's theme, 136 units free in front of
  standing ones, 224 in front of machines, none in the open.
- **Composed scenes, signs, wear with a cause** (2026-12-21): groups that tell what happened there; stencilled place names;
  rust under what leaks and oil under machines, instead of random stains.
- **Real rigs as reference** (owner asked, 2026-12-19): flare boom, crane, lifeboats, pipe runs, riser, all out of reach.
- **Our own helicopter, a Wessex type** (2026-12-22). CS2's only one is an intro-film model; CS:GO's lack CS2's texture
  maps and are other types. Proportions come from published drawings; nothing was copied.
- **Our own storm sky** (owner, 2026-12-22): sunset on one side, storm on the other, graded from a CC0 photo toward 1.6's
  `blue`. No stock sky is a storm at sunset. Retuned the same day against nine of Valve's skies: 3.5 stops from dark to bright
  instead of 4.8 (theirs: 1.7-3.6), a third less fine detail, the storm lifted, the red band stronger. 2026-12-23: the storm is
  steel blue, not 1.6's violet, which tinted every shaded wall; violet stays only in the gap opposite the sunset.
- **The owner's four tests for every art choice** (2026-12-23): looks and feels like an official CS2 map, doesn't hurt the gameplay,
  looks amazing, matches a real oil rig. Claude decides by them.
- **Helideck green, bleached** (2026-12-23): twice as light as the first dark green, so dark uniforms stand out on it; still green, as
  real painted helidecks are.
- **Under the main deck's roof every wall bay has a lamp** (2026-12-23): no sky reaches it; open walls keep one in every other bay.
- **The storm is flash and thunder only** (2026-12-21), as in Valve's de_train, far out at sea: no stock effect draws
  distant bolts or rain, and none on the rig would be fair to footsteps or low-end PCs.
- **Ship and buoys stand in the world, not in a 3D skybox** (2026-12-21): the sea and haze reach 14000, so a skybox ship
  would have no matching water.
- **A second sea surface under the water** (2026-12-22, `sea_far.vmat`): Valve's water shader fades itself out about
  10000 units from the origin on each axis, however the mesh is cut. The surface below had been bare concrete, the orange
  line on the storm-side horizon; it now carries our waves and reflections.
- **The sea** (2026-12-21) is Valve's water shader, opaque, with our own wave maps. No whitecaps or hull foam: stock ways
  showed nothing, and the waterline is out of sight.

- **Visual overhaul: four earlier rules changed** (owner, 2026-12-22). Work goes room by room, Middle first, then stops for
  the owner's review.
  - Hand-made final art is allowed, in separate prefabs a rebuild never overwrites. The generators keep the structure.
  - One neutral base (off-white and grey steel) on the whole rig and one accent colour per zone (doors, stripes, pipes,
    signs), instead of a full palette per area; the buildings topside are muted.
  - Fewer props, in groups with a purpose; some walls stay bare. This replaces "no room left empty".
  - The three stock families stay, plus one painted-steel set of our own with wear.
- **Texture scale is Valve's own** (2026-12-22): tile sizes measured on Nuke, Train and Cache (`materials.mjs`), wall panels
  starting on the lower band so seams line up round a room.
- **A flat wall has one owner** (2026-12-22, `ownership.mjs`): the area boxes cut across rooms, so paint changed mid-wall.
  Each continuous flat wall takes the area holding most of it; colour changes only at corners, columns and openings.
- **Hand-made art in prefabs** (2026-12-22): generators cannot place what looks casual, and hand edits in the map were lost on
  every rebuild. One prefab per room, referenced and never written by the build.
- **The kit is drawn over the cells, not built instead of them** (2026-12-22): modules that replaced the original's cells would
  change collision and timings. Nothing in it stands out more than 5, and no deck edge or purlin reaches into the elevator's shaft.
- **Fewer props, each with a reason** (2026-12-22): a finished room's standing props are groups that say what is done there,
  within 60 of a wall where a lane passes: the repair's cable reel stood in the lane to BackHall.
- **Finished rooms are lit near white** (2026-12-22): next to Nuke and Vertigo at eye height, 3300-4000 K lamps turned the white
  walls beige and the steel brown. Purposes still differ, between 4200 and 6500 K.
- **The elevator's button has a call panel** (2026-12-22): the wall's lining had covered the button, so nothing showed where to
  press and use could not reach it.
- **One rig, one accent per zone** (2026-12-22): panels, bands and steel are the same neutral set in every room; only the
  stripe, pipes and door frames change colour. Trim sheets never tile on a wall. Bare rust only below z -700.
- **Ceilings have their own material** (2026-12-22), and wall controls hang clear of the lower band's top at 48.

- **Middle's steel is modelled, on the original's collision** (2026-12-22). `middle.mjs` turns the original's bars, poles and stair
  slabs invisible but solid, and places drawn-only models over them. The lift is the centrepiece; hazard stripes stay at its edge only.
- **Stair sides are open again in finished rooms** (2026-12-22). `lining.mjs` lined the whole rectangle round a sloped side face, which
  walled up stairs that are open in 1.6 and blocked sight and shots. Skipped where the face fills under half its rectangle; the
  other rooms follow at their rollout.

- **Middle's floor is quiet, its lift is not** (2026-12-22). Grey non-skid with worn lanes from the two doors; the lift alone keeps
  treadplate, with a painted border and load, and "LIFT 1" on the wall behind it. Compared with Nuke, whose centrepieces and walls carry such marks.

- **Middle's walls are ribbed steel, not panels** (2026-12-22). Smooth cream panels read as an office; ribs, H-posts and girders read
  as a rig and give the light edges to catch. At most 7.4 proud and drawn only; ribs stop short of what hangs on the wall. The neutral
  went from off-white to a darker stone (`paint_bulkhead`), which off-white lamps had burnt out.
- **Props keep their places, their setting changes** (2026-12-22): Middle's crates and drum are cover, so they were not moved; floor
  paint, straps, slings and a drip tray make the row a laydown area.
- **Rust has a cause** (2026-12-22): it runs from the bolted plates, valves and pipe brackets, nowhere else on those walls.
- **The moon pool's hall is one room** (2026-12-22). Five zones painted parts of it, and its roof belonged to none and got rusty roof
  sheet; now it is one zone of the Basement, first in the list. Its centrepiece is working gear made from what 1.6 had there: the hook
  hangs from a jib crane, the block at the pool's edge carries the riser's tensioner. The caution bars, the hook and the lit strip keep
  their collision, but are drawn by the models.
- **Fewer props in the Basement** (2026-12-22): 113 random ones became 46, all on walls. The shelves and barrels among them were not in 1.6;
  the generator and the drums by the pool stay as cover.
- **Standing props are tested over their full height** (2026-12-22): three samples missed a ramp's thin slab, and a locker stood through it.
- **Stencils on the finished rooms' pale walls are dark** (2026-12-22), and a stencil's colour picture is one flat ink: a second colour round
  the letters turned them black at a distance.

## Decisions: light and sound

- **Our detailed steel models take their light from the probes** (2026-12-22), `bakelighting 0`: in the lightmap their small faces
  got a few texels each and showed pink and green noise.

- **A wall beside a stair keeps one level band** (2026-12-23, `flushWalls` in `lining.mjs`): the lining took every step for a
  floor and the band climbed with it in broken squares.
- **Kill volumes keep the original's outline** (2026-12-23, `outline` in `ref_ops.mjs`): as a bounding box, the one along the
  slanted hull wall reached into the BackHall's tall end and killed whoever walked in its corner.
- **The LongHall is one room** (2026-12-23): both levels, the shaft between them, the west lobby and the ramp share one finish,
  also where the nav calls it CT spawn. Its floors, solid steel under the original's grate texture, are painted deck
  (`plated` in `palettes.mjs`): the see-through grating showed the inside of the slab in patches.
- **No scattered floor dirt in finished rooms** (2026-12-23): on the grey deck the stock decal read as brown plates.
- **No lining on the side of a sloped slab** (2026-12-23): the Ramp and the Stairwell had 15 solid panels standing in the open
  beside their flights, where the original has only a rail. `dev/check_linings.mjs` finds such pieces.
- **Ramp and Stairwell** (2026-12-23) are in Middle's style. The band beside a flight is drawn whole along its slope (`slopes.mjs`), as steps read
  as broken geometry. It ends at doorways: `dev/check_linings.mjs` tests that too, as a first version crossed two of them.
- **Ladders are Nuke's models** (2026-12-23, `ladderModels` in `ref_ops.mjs`): the original painted them on flat plates, which
  the new materials left blank. The plates stay as invisible collision and the climb volumes are unchanged.
- **A reflection probe stands in the open space it lights** (2026-12-23, `lighting.mjs`): the LongHall's stood in the Basement
  and the Tower's in solid steel, which showed as black and brown patches on their ceilings.
- **Dark spots are also filled topside where covered** (2026-12-23, `fill.mjs`): the process shed and the Tower's cabin, a T
  spawn, showed players as black figures.

- **Judge light only at release quality** (2026-12-22): cs2map's `full` preset caps the lightmap at 512, which paints pink and green
  blotches on ribbed walls; at 2048 (`final`, `release`) they are gone. One room takes 11 minutes to bake at 2048.
- **Baked light with fill lamps** (2026-12-22). `fill.mjs` estimates the light on every indoor walkable spot and adds stock
  fittings where it is too dark.
- **Shade comes from the sky's picture** (2026-12-22): `skytexturescale` is the knob; `skycolor` and `skyintensity` do
  nothing with a sky texture. The sun is stationary, so players and the helicopter cast its shadow.
- **Gulls stay high and quiet** (2026-12-22): Valve's own gulls, no collision or shadow, never at a height where a moving
  shape could be taken for a player. No chickens: they do not belong on a rig.
- **Water needs its own probe volume** (2026-12-22), whose origin lies in open space; props turn black otherwise.
- **A room's light volume stops at its walls** (2026-12-22): Side's reached 21 units into Middle, and models there came out black.
- **Fog takes the sky's colour in each direction** (2026-12-22), so the sea ends in the sky.
- **Moving lights are server entities** (2026-12-21): CS2 lights are client-side by default and ignore inputs.
- **Parent sound events are named `mcp.amb.*`** (2026-12-22): the release step copies only parents that start with `mcp.`;
  under their old names (`amb.*`) they were left behind and every map sound was silent in the release.
- **Area sounds are quiet 3D loops** (2026-12-19): Workshop Tools plays no soundscape, and room loops switch for everyone.

## Decisions: tools

- **A map build starts from an empty folder** (2026-12-22): `build.mjs` deletes its old packages first. Dressing keeps clear of
  every package it finds, so leftovers from an earlier run moved props and two runs differed.
- **Radar in two layers** (2026-12-21), split at z -200 (`dev/radar.py`): one layer hid every room under the deck.
- **The release is built without visibility data** (2026-12-22): on a map open on all sides that step never finished (stopped
  after 30 and 10 minutes at the same point) and has little to hide: `map_build("as_oilrig", "release", vis=false, bots=true)`.
- **Working addon `as_oilrig_dev`** (2026-12-21): the release step makes `as_oilrig` and refuses one it did not make.
- **The original's geometry stays local** (2026-12-19): its cells are measurements and structure for the build, never
  committed, and `oilrig_ref` is never released.
