# Decisions and open items

The decisions behind the map and the mode, newest first, with who made them. Details live in
[design.md](design.md) and [mode.md](mode.md); this file says what was decided and why, and what is still open.
Superseded decisions are removed (git history has them).

## Working rules (owner)

- **A faithful remake, not a redesign and not a 1:1 port.** Keep the layout, routes, levels, sightlines and every
  landmark ("Inferno would be a different map without Banana"); rebuild the forms in CS2 style ("CS2 maps aren't that
  squareish, vide Vertigo").
- **No fragile workarounds.** Before any workaround, prove the clean way (API, stock entities, stock convars, Valve's
  own modes) can't do it; prefer a slight change of course.
- **Use prior work** (Valve's Rush and `cs_script_demo`) as the reference.
- **Models must look like CS2's shipped ones**, whoever makes them; no plastic-looking or off-style assets.
- Claude owns the port and decides; the owner reviews this file. The owner only installs tools, configures the
  environment, playtests, and publishes.

## Open for the owner

1. **VIP look.** The 1.6 VIP's outfit (shirt, black armour vest, cargo trousers, gloves) redone in CS2's style. Not
   dressed for the rig: CS2's characters aren't map-based (players pick their agents), and the 1.6 VIP was the same
   on every as_ map, so the VIP is one generic character that could serve any VIP map. Our own model on CS2's
   skeleton (`map/models/vip`), with a sculpted, bearded face. Open only to confirm.
2. **Helipad**: the deck colour (green; real helidecks are green or grey); whether the net should let players fall (1.6
   had rails on two sides); whether the second way up (the stair) changes the feel too much (easy to move).
3. **Publishing**: MacMan's permission and credit (MacMan, and Agent Orange for the 1.6 helicopter); the existing
   port 3104677430's files are not reused.

## Pending in-game tests

The CT-spawn ceiling boost (multiplayer); other HUD scales and languages (mode.md); the flare's glare at sunset. Passed on
2026-12-19: both ways up the helipad; the Side upper duct (walk up the new step, crouch in, along, drop down the ladder
shaft), the Side lower duct both ways, the Side duct ladder climbed crouched into the upper duct, the Basement hull
window and the deck window (crouch-jump over the sill, both ways), the roof ladder by the escape zone up, off onto the
roof and back down (the 1.6 stuck spot is gone). The Basement "walkway" at 48 headroom is the sloping hull's edge, not a passage or a trap (log, 2026-12-21).

## Log

### 2026-12-22

- **The VIP's face sculpted again** (owner: the first one didn't fit CS2; Claude: how). Beside CS2's Professionals the
  first face was a smooth mannequin with its details painted on. Now the character is in the shape: heavy knitted brow,
  hooded eyes, cheekbones, folds, square jaw, a short beard greying at the chin and a faded crop. The game head has about
  6,000 points instead of 2,100 and one texture island. No headset: it hid the face's outline.
- **`vip.vmdl` isn't committed** (Claude). Its hitboxes, constraints and skeleton have to equal the game's own, so it is
  written from Valve's decompiled agent on this machine; our meshes, textures and scripts are committed.
- **Our own storm sky** (Claude; the owner: sunset on one side, storm on the other). Graded to 1.6's `blue` from a CC0 photo
  (ambientCG EveningSkyHDRI030B), replacing Cobblestone's sunset. Seen in game on a baked build. Open: a faint orange line on
  the storm-side sea horizon; lowering and widening the sea's probe did not remove it.
- **First baked light, and fill lamps where it was black** (Claude). The bake takes about 2 minutes here (probes, lightmap
  volume round the rig, cubemaps). SideHall, the lower Stairwell and the CT corridor came out nearly black: the hanging
  lamps sit on a grid that misses narrow rooms. `map/areas/fill.mjs` now estimates the direct light on 1161 indoor
  walkable spots and adds stock ceiling fittings where a spot gets too little: 490 dim spots became 53 with 38
  fittings, the rest duct mouths and corners. Work lamps went from 3800 K to 4300 K and 1000 to 1600 lumens (rust
  turned every room orange), the sun from 1.8 to 2.4.
- **Round clock guard in the mode** (Claude). After everyone goes to spectator mid-match and one player joins again, the
  engine's round clock reads 0 until both teams have a player, and the mode ended every round at once as a T win. The mode
  now remembers when the round is due and runs on its own time while the engine's clock reads 0. Tested in game: full
  round, real timeout, back to the engine's clock once both teams are filled.
- **Sea and horizon under baked light** (Claude). Water takes its light and reflections only from a probe volume: the
  open sea and the moon pool have their own now (in the rig's volume the water reflected the yellow LongHall and looked
  like sand). A volume fills from its origin, so that must lie in the open space it is for, or props turn black. Distance
  fog now takes the sky's colour in each direction, so the sea ends in the sky, not in a pale band. The helideck's edge
  lights were ten times too bright (white blobs) and are green again.
- **Map icon** (Claude): a derrick over the sea, our own drawing (`addon/panorama/images/map_icons`).
- **Sun and sky** (Claude). Shade on the deck is lit by the sky's own picture (`skytexturescale` 2.2; `skycolor` and
  `skyintensity` do nothing with a sky texture). The sun is stationary, so players and the helicopter cast its shadow.
- **Checked on the baked build** (Claude): all nine ladders walked up and off (the Side duct one crouched, as in 1.6), a
  real VIP escape by the pad's stair (CT win, the helicopter flies off), a competitive bot playtest without errors.
- **Overlapping faces** (Claude; from `check_map`). The roof fascia was also drawn inside the stairwell tower (a landing
  is no roof edge), belts and door frames shared planes with the cladding, and one SideHall lamp hung twice in the
  same place. Fixed in the generators.
- **The helicopter: our own model rather than a CS:GO one** (Claude, after the owner asked; the owner can overrule).
  CS2 ships one helicopter, the news one already ruled out. CS:GO had two more, by Valve's file lists:
  `props_vehicles/helicopter_rescue` (animated) and Danger Zone's `props_survival/helicopter/blackhawk`. The shapes
  would import, but not the CS2 look: each has about one 1024 texture for the whole airframe and no roughness or
  metalness maps, so every material would be redone; the Black Hawk is a military type, not the original's Wessex; the
  files need an old CS:GO install; and no Valve rule on reusing them was found. Judged from file lists, not from the
  models themselves. Ours is `map/models/helicopter.py`, a Blender script: a Wessex-type rescue helicopter, about
  25,000 triangles. Seen in CS2 on 2026-12-22 (parked, landing, taking off) and it holds up: it replaced the block-out.
- **The helicopter's flight** (Claude). In from the south-east sea, clear of the crane, down on the pad at 11.4 s of a 12 s
  clip; away to the north-east over the sea in 14 s. Three bones (airframe and two rotors), built with `actor_build` from
  the same script. Sampled every 0.1 s against the boxes of all our packages: only the pad itself is touched. The rotor
  turns whole turns in every clip, so the clips join without a jump. `actor_build` marks every clip as looping, so the mode
  script plays `landing` (round start) and `takeoff` (VIP escape) once, and the prop falls back to its idle
  (`mode/src/helicopter.ts`). Its solid parts are fixed invisible boxes where it parks: it is down 11.4 s into the round, inside
  the 15 s freeze time, so nobody meets them without the helicopter. The rotor sound rides its bone.
- **The helicopter's surface** (Claude; owner: "cs2 look, not plastic-y"). One 4096 texture sheet baked from the model by
  the same script into `addon/materials/oilrig/helicopter/` (colour, normal, roughness; metalness and occlusion at
  half size): panel seams and rivets, dented sheet, chips to primer and metal, soot behind the exhausts, streaks and
  grime, gloss that varies. Bake again after any change of shape.
- **The helicopter's shape** (Claude; the owner supplied the references). Two Sketchfab Wessex models were looked at in
  the site's viewer for proportions only: "Wessex" by manilov.ap (CC Attribution) and "Westland Wessex HCC.4" by mgg8
  (CC0, whose page says it was made with AI help and is approximate). Then two sheets of Wessex drawings (the-blueprints.com 84761
  and 80573, looked at on the page in its small public size) gave the measurements, scaled by the 12 ft wheel track.
  Nothing was downloaded or copied. Ours now has the drawings' hull (about 575 long, 76 wide, roof at 146), cockpit just
  ahead of the mast, wide low intake, ribbed grille behind the mast, splayed main gear, walkway, stacked exhausts, low
  tapering boom and swept fin. Ours alone: the livery, the winch and the cabin door on the left, the escape zone's side.
- **The GPU machine** (Claude). Radeon RX 6600 (hardware ray tracing), so the lighting can be baked here. The MCP stays on
  upstream e1be853 without `dev/cs2-map-mcp-renderer.patch`: the patch only adds the dx11 fallback the laptop needed.
  Working addon `as_oilrig_dev`. The map inputs were made again from this machine's CS 1.6 and all 23 packages
  generate. The nav build here has 4165 areas and no unconnected ladder, and bots play full rounds (`competitive_ok`).

### 2026-12-21

- **Working addon `as_oilrig_dev` on the next PC** (Claude, 2026-12-21). The MCP's `map_build(name, "release")` writes
  the Workshop addon to `content/csgo_addons/<map>` and refuses an addon it did not make; the laptop's working addon is
  also `as_oilrig`, so the release would fail there. The GPU machine starts with `as_oilrig_dev` (README, Building).

- **Basement, Middle and quarters dressing finished** (Claude). The Basement's frame carries two pipe racks on hanger
  rods (yellow and white lines, ~170 over the floor) and a fluorescent fitting every 192 under each girder (stock wall
  fitting turned to face down, no collision); gas-bottle clusters join its and Side's standing kit. Middle was dressed
  like an office (supercomputers); its plan is a machine hall, so its standing kit is now shelves, gas bottles, barrels
  and cabinets, and a three-line pipe bundle with a valve runs along its south wall, 116 to 140 over the floor, visual
  only. No machine goes into the middle of a hall: the dressing rule (224 free in front of a corner machine) stays,
  because a machine in the open is new cover in a fight lane. The quarters (CT spawn) were already furnished by
  ctspawn.mjs; the table said "crates done" only.
- **The gallery's "48 headroom walkway" is not a trap** (Claude). Measured on the cells: it is the sloping hull's
  edge at the gallery's north end (x 914..1034, y -732..-692), headroom falling from 68 to 38 over 40 units; the same
  wedge runs along the Basement's south and east hull at -656. Walked: crouching in, the slope stops a player at
  y -736; backing out is free. Nav doesn't go there. Left as it is.
- **All nine ladders walked; two were unclimbable** (Claude). Walking each one up and off its top (route tests) found:
  (1) with only the front face climbable a climber hangs 0.14 under a floor flush with the ladder top and catches its
  lip (the Side duct): the top face is climbable again, and nav still links all nine. (2) The corridor ladder west of
  Middle and the Tower's tall ladder had never worked in CS2: 1.6's ladder volume was not solid, so a player stood
  inside it; ours is, and 12 deep it left 24 (Tower shaft, a wall 36 from the backing) or a 32 gap beside a ceiling
  edge (corridor) for a 32-wide player. Those two are now 2 deep (`THIN_LADDERS` in ref_ops.mjs). All nine pass.

- **The two nav ladder warnings, both fixed** (Claude). Ladder #1 (moon pool) ended 4 over open water (surface
  -916): no floor at its foot. A steel pontoon landing at the waterline (fixes.mjs, 1b) gives it one, with a nav seed.
  Ladder #3 (Side duct) was a tool problem, not the ducts. My first explanation (CS2's nav skips crouch-only spaces)
  was wrong, and was withdrawn after testing on a scratch map: nav runs through 56 x 64 crouch ducts. The real cause:
  `add_ladder` puts the ladder surface on all six faces of its box, and the nav builder then takes the box's +x (thin
  in x) or -y (thin in y) face as the front, whatever side the wall is on. Ladders facing -x or +y were linked on
  their wall side, and the build reported the wall face as their end. Measured: a -x-facing ladder in an open room fails;
  the same ladder with the surface on its front face only (invisible solid on the other five) links. ref_ops.mjs now
  builds every ladder that way. The nav build reports no unconnected ladder.
- **The elevator's warning light works** (Claude). CS2 lights are client-side entities by default
  (`clientSideEntity` 1), so no input ever reached them; the earlier parked-mover lamp drew nothing. An amber
  strobe on an alarm fitting over the lower landing is made a server entity (`clientSideEntity` 0, dynamic, starting
  disabled) and the mode script enables it with the motor sound (seen in game: Middle pulses amber while the car moves).
- **More scenes and fittings** (Claude). The moon pool: the rescue boat moored in the pool's east half (clear of the
  ladder), an inspection hatch, two drums in the south-east corner. The helideck's fire station at the foot of the
  approach (hose reel, break-glass sign, extinguisher cabinet and extinguisher). Caged bulkhead lamps on the
  deckhouse walls, every other bay, 130 over the deck (21, each with a small warm light). A windsock outside the
  helideck net. Ventilation loops in LongHall and BackHall. The derrick's tall ladder runs inside the tower shaft, so
  no cage (it would never be seen); life rings were already on the rails.
- **Composed scenes in the hero spots** (Claude; from the audit). Hand-placed groups that tell what happened there, in
  `map/areas/scenes.mjs`, each checked by a validator (no prop in a wall, another prop or the floor; every foot
  supported): Middle's electrical repair (open ladder, lockbox, cable spool, cones, a safety lamp on a cone) and its
  control seat; the quarters' changing corner (locker, cooler, mugs and a radio on the bench). The Basement's
  chemical store shrank to one drum: its closet holds ladder #8's foot, and an IBC and a drum group there left under
  32 units in front of it (the nav build lost the ladder). Not done: the moon pool and the helipad approach.
- **Wear with a cause** (Claude). The random rust leaks are gone; `map/areas/wear.mjs` puts a rust streak on the wall
  under every leaking fitting (valves, meters, AC units, transformer fans, life rings) and an oil stain under every
  machine, generator, IBC, barrel group, cable drum and gas tank (57 streaks, 23 stains). Grime at wall bases stays.
- **Three material families** (Claude). Nuke's hr_metal, Train's hr_train_s2 and Cache's trims and diamond plate;
  the CS:GO legacy plates (metalhull003a, metalwall031a, rusty_metal_1, steel_ground_plate_1, roof_metal_painted_1,
  rush diamond, the Italy rust band, Overpass trims, nuke_metalfloor_01) are swapped for their nearest member. Middle's
  floor is Train concrete. The moon pool gets its own dark water (`moonpool_water.vmat`, a sea variant for indoors).
- **The elevator drew a developer texture** (Claude): `add_mover` reads `texture`, not `material`, and ignored
  the field silently (reported to the MCP's author). It is diamond plate now; like every moving part it stays dark
  until the lighting bake (it is lit by probes).
- **Signage** (Claude): stencil names on the walls where a player asks "where am I": MOON POOL, CREW QUARTERS,
  LOWER DECK, PUMP ROOM, HELIDECK, MAIN DECK, each placed by marching to the wall and checked in game; the rig's
  "56" big on the derrick shaft over the main deck, and the 1.6 swimming notice as a red-on-cream plate at the moon
  pool (`map/areas/signs.mjs`; artwork from `decal_create`, in `addon/materials/mcp_decals` and `mcp`).
  A CONTROL sign was dropped (the overhead platform hides it; the seat and panels say it).
- **Silhouette** (Claude): a real derrick's tapering lattice crown on the tower roof (to z 700, out of reach, drawn
  only), red aircraft-warning lamps at its top and mid-height, and three floodlights on it aimed at the main deck
  (`map/areas/silhouette.mjs`).
- **Outside massing** (Claude; open item 3 settled without changing standing areas): every open roof and platform
  edge found in the 1.6 cells gets a steel fascia under its top with a drip lip and knee brackets
  (`map/areas/massing.mjs`, 97 runs). Drawn only, 2 under the top: no ledge, perch or new collision. Overhangs that
  would widen roofs stay out (they would change standing areas).
- **A supply ship and buoys, in the world, not a 3D skybox** (Claude). The world's sea and haze reach 14000; a
  skybox ship would sit past the sea's edge with no matching water or fog. So a platform supply vessel (no stock
  ship exists: a few prisms in the classic shape, bridge forward, containers and pipes aft, mast lights) stands
  ~9000 units east-south-east in the same haze, and three navigation buoys float nearer in (`map/areas/seaview.mjs`).
  The 3D skybox recipe stays logged below for the storm bolts.
- **Radar in two layers** (Claude): topside and below deck, split at z −200, like Nuke
  (`dev/radar.py` → `addon/resource/overviews/as_oilrig.txt` and two images compiled through a hidden HUD
  reference). Drawn from the 1.6 cells and the remake's solid meshes, height-shaded with walls and steps outlined.
  The MCP's one-layer radar hid every room under the deck. A hand-painted radar can replace it before release.

- **The sea moves** (Claude; the owner asked about waves). It was a still ripple print. Now Valve's water shader
  (`csgo_water_fancy`) on the settings of Anubis's skybox water, which has no refraction, so its deep-water colour keeps
  it opaque (nothing under it shows) and it is cheap: our own `addon/materials/oilrig/sea_storm.vmat`, storm colours,
  large slow swell, and a sunset glitter path that moves. Valve's wave images aren't installed and a compiled
  `.vtex` can't be referenced, so the wave maps are ours (`dev/make_sea_textures.py`: tileable swell and chop).
  Not done, after tests: whitecaps (this shader's foam showed nothing on open sea; it seems to follow water depth,
  which the opaque variant lacks), foam at the hull (stock foam effects showed nothing there, and the deck hides that
  waterline from every play space), and 3D swells (CS2 water can't displace; moving a plane would be a workaround).
  Seen straight down the water is a calm dark gradient: this variant reflects a flat sky colour, so waves show only
  as glitter; judge again with baked cubemaps.

- **No visible bolts or distant rain: the storm stays flash and thunder** (Claude). Valve's own de_train storm (its
  Pulse script, read with ValveResourceFormat) has no bolts either: thunder sounds plus lamps switched to the
  "lightning" light style. Its `train_lightning` effect is unused. Lamps flashing would light players, so we flash
  only the sea haze. Distant rain shafts were tried in a 3D skybox: five stock rain effects, with and without an end
  point at sea level, loaded in game (`ent_find`) but drew nothing; they are made to fall around the camera. A
  convincing rain curtain would need our own particle; not worth it for a far detail. **Recipe kept for the ship and
  buoys:** a second map with a `sky_camera` (scale 16) and its own `env_sky` (else the sky draws black), linked by a
  `skybox_reference` (`targetMapName` maps/<name>.vmap, `worldGroupID` skyboxWorldGroup0); both build fast. Removed
  from the map until it has content.

- **A distant storm, out at sea only** (Claude; the owner asked whether a real storm fits). It does: the 1.6 sky is a
  storm, and a storm adds life without touching play. Every 25-60 s a strike flashes the sea haze twice; quiet distant
  thunder (stock `thunder_distant_01..08`, event `mcp.oil_thunder`) follows 5-6 s later (`map/areas/storm.mjs`). No
  screen flash, no light on the rig or players, thunder quiet and short (footsteps stay audible), no rain on the rig
  (noise, and particle cost on low-end PCs). The visible bolts wait for the 3D skybox: the six stock lightning
  effects (de_train's and the rain_fx storm set) are made for skybox scale and draw as specks in the 1:1 world (tested
  at 2200 units, with and without an end point). Rain curtains on the horizon go there too.
- **Sea haze and grading** (Claude; `map/areas/lighting.mjs`). A gradient fog in the sky's horizon purple-grey
  (84 70 104): nothing within 1500, about 12 % across the rig, opaque by 13000, so the sea ends in haze instead of an
  edge at the world's limit. It renders in this fast build (checked with a loud magenta test, then the real colour).
  The template's stub post-process volume is disabled; one master volume covers the map with our own grading file
  (`addon/postprocess/as_oilrig.vpost`, Valve's template with gentler bloom), exposure 0.8-1.2.
- **Light probes written but not applied** (Claude). Probe volumes per room and one over the rig are generated as
  `args_probes.json`, kept out of the package list until a baked build: unbaked, they turned every shadow and interior
  black in the fast build (seen in game). Apply them with the first lighting build on the ray-tracing PC.
- **The 1.6 lamp strips dimmed** (Claude). The `light1` faces (196) used an emissive material at brightness 40: a
  white void that bloomed (the "white triangle" in the Basement). Now 3 (`addon/materials/mcp/ref_light/`, deployed by
  `npm run deploy`); they read as lamp panels.

- **The "official look" audit checked** (Claude; the owner passed on an outside audit of `abc1930` and asked whether
  it holds). Mostly true: no cubemaps or light probes; geometry still the 1.6 boxes (2 bevels in all generators); the
  dressing is generated, not composed; materials come from six maps plus legacy CS:GO plates and flat custom paints;
  the helicopter is a block-out; no 3D skybox; little wayfinding; no radar, loading screen or thumbnail. Wrong or
  inexact: (1) the "pink blocks under the hull" are the offline renderer's flat colour for a material it has no
  colour for; in game the basin and hull underside are dark steel (looked from the sea, three angles). (2) It says
  there is no fog or post-process: the map has both, from the map template, untuned: an `env_cubemap_fog` (height fog
  capped at 2000) and a `post_processing_volume` that is a 32-unit box off the map's north edge and not master, so in
  effect nothing is graded. (3) It counts 341 dressing props: `abc1930` has 424, each model used about evenly with
  a random gap, not an even spacing. Taken on: lighting infrastructure (cubemaps, probes, a real post-process and
  the fog tuned toward the storm), composed scenes in the hero spots, wear with a cause, fewer material families,
  signage. Its constraint list matches ours.
- **Dressing:** the pallet of barrels is dropped (its drums carry radiation marks: wrong for an oil rig).
- **No room left empty: set dressing along every wall** (Claude, after the owner pointed at the CS:GO port by BARS and
  zephire, Workshop 2551679105: "no ambient never looks empty … when props don't hurt the gameplay"). That port is a
  reference for density only (its rooms carry lockers, control panels, shelves, papers, signs; nothing of it is used).
  `map/areas/dressing.mjs` walks every wall a walkable floor runs along (nav area edges with a wall just beyond) and
  places stock props in the theme of the place: control panels and machinery in Middle and the Basement, lockers and
  plans in the halls, lockers, a snack machine and a clock in the crew quarters. Gameplay rules: flush to a solid
  wall, never across an opening, clear of spawns, ladders, buttons, the elevator and other props; mounted items
  anywhere, standing ones only where 136 of floor stays free in front, machinery only in corners of big rooms with
  224 free. 341 props. Not on the topside decks yet (next, with the walkway markings).
- **Train's sky is no storm** (owner asked). Tried in game: `sky_de_train03` is a hazy pale-blue day. Other stock
  candidates by name (`sky_overcast_01`, `sky_rain_night_01`) are overcast or night, not a storm at sunset; the tinted
  sunset stays.
- **Every area its own surfaces, not one global texture swap** (Claude, after the owner: "on official cs2 maps … every
  place is unique and distinguishable"; "I don't want to play inside a metal box"). Before, each 1.6 texture family took
  one CS2 material everywhere (one rust on 630 faces, one hull plate on 492) and every interior had the same lining.
  Now `map/areas/palettes.mjs` is the one source: each hall and the Basement have their own wall and floor materials
  and lining; each topside building is clad (`exterior.mjs`) in tintable corrugated sheet in its own colour (yellow
  stair tower, white quarters, orange elevator block, blue process shed, green south module), as real platforms paint
  their modules; decks and roofs take worn plate. Blend materials get worn patches by vertex paint (bottom, corners,
  noise). Tested on a material test map first: mesh tint shows on Nuke's hr_metal panels and the tintable corrugated
  sheet only (multiplied over their own colour); Cache's red trim (01a) has no second layer, so no wear on it and no
  area uses it. Still to do: the geometry is the 1.6 boxes (columns, beams, overhangs to break them), ceilings,
  floor markings, and a look after a baked build (preview lighting turns everything blue-purple).
- **Toward the 1.6 storm sky** (Claude, after the owner's references: heavy purple-grey storm clouds over a low
  sunset band). No stock CS2 sky is a storm at sunset (all compared in game or by name; Rush's is plain daytime), and
  CC0 libraries checked so far (Poly Haven, part of ambientCG) have overcast evenings but no storm sunset. For now the
  Cobblestone sunset is darkened and pulled to purple-grey with the env_sky tint. Gradient fog (to hide the sea's edge
  at the world limit and add haze) showed no effect in a fast build, so it is not kept. Open: a storm sky of our own
  from a CC0 panorama (needs the owner's OK for the download), and the sea's visible far edge.

### 2026-12-19

- **A real sea; the 1.6 sky shell made invisible** (Claude). 1.6 painted the sea into its sky and sealed the map in
  sky brushes, with blocks under the hull. In CS2 a sky face shows the sky texture, which is black below the horizon,
  and the compiler cuts a render mesh where it passes inside a solid. So: sky faces are `nodraw` (solid as before),
  the 12 sky-only blocks below the kill planes are dropped, and the moon pool basin's undrawn outside gets its own
  steel. The sea is an opaque `add_water_body` (`far`) 2 units under the moon pool water, out to ±14000. Seen from the
  water: no black holes. Sunlight on the deck is unchanged.
- **Sky: Cobblestone's sunset, sun low in the west-south-west** (Claude). The stock skies were compared in game from
  the helipad. `sky_cbble_sunset` is the one that matches 1.6's `blue` (purple-blue clouds, a red-orange band, open
  horizon); no new sky had to be built. The sun sits on the sky's bright spot, so the main west sightlines are
  backlit, as in 1.6's sunset. (design.md §3)
- **The elevator backs off instead of crushing or pinning** (Claude). Design.md §2 says "no crushing", but a CS2
  mover with no block damage that comes down onto a player pins them inside the car (tested: 100 health, stuck, could
  not walk out), a trap. So the mode script runs the cycle (`mode/src/elevator.ts`, the button sends
  `RunScriptInput elevator_call`): the 1.6 timing (up 3 s after the press, 5 s at the top), the motor sound only while
  moving, and while the car goes down, a living player under it sends it back up; it tries again 3 s later, like a real
  lift's safety edge. Tested: it reversed at 95 units with a player under it, then came down once they left.
- **The elevator warning light is open** (Claude). A switchable lamp (`add_light` with `start_off`) moved into place
  but drew no light in game, even at 2400 lumens 8 units from a wall. A likely cause is that its carrier parks 6000 units
  below, far outside the world bounds (z −1172 to 454). Reported to the tool's author. The motor sound is the cue
  meanwhile, as in 1.6.
- **Area sounds are 3D loops** (Claude). Workshop Tools plays no soundscape, and switching a global loop per room is
  wrong with several players, so every bed is a quiet point source with falloff (`map/areas/sounds.mjs`, events
  `mcp.oil_*` in `addon/soundevents/`). The groans use the 1.6 trigger boxes. The rotor idle is the stock `hel1` looped.

- **Big props are cover with a purpose; every prop is checked for clipping.** The owner, seeing a gas cylinder clip:
  props must sit correctly, and props that are not small details against walls must be useful for play, like the car
  on Inferno's banana. `dev/check_props.mjs` tests every placed model against the original's cells, our meshes and
  other models (sinking in, or standing on nothing). `dev/cover_spots.mjs` finds open floor with room on every side
  on a long unbroken sightline: where a big prop splits a lane and leaves passages. In the Basement and the halls it
  finds one strong spot, outside the CT-spawn door on the 1288-unit lane west of the moon pool, so the generator
  stands there along the lane, about 128 free on each side. The corner filler (a cable spool, two Nuke machines,
  propane tanks) is gone. Wall panels stay as dressing. Wear decals on the linings are placed by a hash of the
  position, so rebuilds keep them in place.
  On the main deck the finder's one open lane (y -944, x 900..1200) is the VIP's last run to the helipad. design.md §2
  already asks for cover there (the Tower sees the whole finish), so it gets two large Nuke crates, placed by a
  line-of-sight test from the Tower: 96 tall (a 50-tall piece hides nothing from 420 above; 96 cannot be jumped onto),
  300 apart, each hiding a crouched player on its ramp side. The Tower still sees the ramp and the gaps.
- **Interiors lined from the original's cells, not by hand.** Lining every wall by hand takes hours per area and misses faces. `map/areas/lining.mjs` samples just outside each axis-aligned wall face of the original, every 8 units, and lines only the parts that face open space inside an area's box. Glass, grates, vents, ducts, ladders, trims and doors are skipped, so every opening stays as it was. The same module hangs lights on a grid from the real ceiling. Rooms rebuilt by hand (Side, CT spawn) are excluded; SideHall's and the upper Stairwell's boxes are cut to their own walls, so the outdoor faces of those buildings stay as the Outside pass made them. Faces with less than a player's width open in front (cracks between cells) are left bare, and a check reports any lined spot that leaves under 34 units free; the few left are slots nobody can walk into. A lamp hangs at most 256 below its ceiling, so tall voids get no long cables. `dev/plan_slices.py` draws top-down plans of the cells, to read an area before working on it.

- **CT spawn rebuilt as crew quarters, structure kept.** Its cells carry play (two floors, two ramps, a ladder, the two-level strip), so only the boxy parts were replaced: the square pillars by H-section columns on the same footprints, the flat rails by railings. Walls got linings with every door and window kept; furniture stands against walls, clear of all 15 CT spawns; chairs, the bench, pipes, lights and signs are non-solid. The train lockers are purple in CS2, so grey cabinets are used. **The window jump from the catwalk is closed in CS2 by player size**: the slot has a hazard bar across it, leaving gaps of 32 and 36, which a 36-tall crouched 1.6 player fit and a 54-tall CS2 player does not. That is the fix design.md asked for, so the window stays unchanged, as a sightline.

- **Side's lower walkway rebuilt; the machine is a pump skid.** The 1.6 block becomes a motor, a coupling guard and a pump casing on a steel skid, within the block's footprint and top (-288), so every jump onto it still works; the pipe north keeps the 1.6 beam's walkable top (-312), with a flat clip so it is not a round trap. Stock worn materials only: tinted copies of stock painted metal came out black in CS2, so the flat `rig_paint_yellow` stays only on thin walkway lines. Walked: the walkway end to end, the lower duct mouth crouched, onto the pipe, out and back, up onto the casing.
- **Surfaces and prop collision** (owner): the final map must not look tile-ish, and props must be placed right with
  collision that never traps: overhead and small props are visual only; floor and wall props collide as plain,
  smooth shapes off the routes.
- **Side rebuilt first** (Claude): the area best measured after the duct tests. The upper compartment is a pump room;
  the original's rooms, doors (64 wide, as in 1.6) and duct mouth are kept to the unit.
- **Repo reorganised** (owner): folders by purpose, one README and four docs that don't disagree.
- **Side upper duct mouth** (Claude): the 32-unit ledge into it (a crouch-jump in 1.6) gets a 16-unit step, so it's
  walk up and crouch in (no step over 18 on a route).
- **VIP look reference** (Claude, owner asked): the 1.6 VIP (`models/player/vip/vip.mdl`), not a suit: short-haired
  man, light grey long-sleeved shirt, black armour vest with pouches, dark olive cargo trousers with a bandaged thigh,
  black gloves, boots. GameBanana mod 228741 ("CS 1.6 Improved VIP") is the same design at higher resolution, a good
  picture of the details; nothing is taken from it (no licence stated). Our model keeps that outfit and silhouette,
  modelled and textured like CS2's agents.
- **Helicopter** (owner): don't spend time placing the stock news helicopter if it will be replaced; the stand-in stays
  until our own model. Checked: the stock `hybridphysx/news_helicoptor_map1_intro_v1` (the red-and-blue "TRS-TV" one
  seen in a community VIP map; Agency itself isn't in CS2) renders with a spinning rotor, but it's an intro-cinematic
  model (mesh about 6000 units from its origin, tilted flying rest pose, no collision, can't be recoloured).
  OrelStealth's helicopter is CS:GO's Black Hawk brought over.
- **Outside models** (owner): free models and Workshop assets only if they look like CS2's own; Workshop assets only
  with their author's permission, shipped inside our addon. Each download asked first. (design.md §5)
- **Sound and animation** (Claude, owner asked): the helicopter lands each round and takes off on escape, without
  changing the 1.6 rule that the zone is open all round; the original's sounds kept with CS2 equivalents; the flare
  burns all the time. (design.md §6)
- **Real rigs as reference** (owner asked): flare boom, pedestal crane, lifeboats, pipe runs, moon-pool riser, all
  out of reach; the original's derrick and moon pool stay apart. (design.md §4)
- **Props plan** (Claude, owner asked). (design.md §5)
- **Interiors first pass** (Claude): ceiling beams only where no jump or boost of 1.6 is lost; stock crates in the
  original's crate spots; walls area by area.
- **Outside first pass** (Claude): stock railings with one smooth clip per run (still jumpable as in 1.6), steel
  columns and belts on deck walls, stock crates, braces, derrick bracing.
- **Helipad rebuilt as an offshore helideck** (Claude), with a net barrier on all edges but the west access side, a
  steel stair as the second way up, and a 120 × 300 escape strip. Walked in game: both ways up reach the zone.
- **Ladders** (Claude): all 9 end flush with their floor; fine in CS2, all nav-linked since 2026-12-21 (see the log). Extending ladder tops was tried and reverted.
- **Bot VIP behaviour** (owner): not done; too complex (it means replacing every bot's behaviour tree). A human CT is
  VIP first.
- **Recreation in CS2 style** (owner). The helipad was redone first.
- **The sky is 1.6's stormy sunset** (`cstrike/gfx/env/blue*`, found in the game files), rebuilt in CS2 quality; the
  sun follows it. (design.md §3)
- **Fixed Classic 1.6 rules, no runtime settings** (owner): settings would need workarounds; the settings layer was
  an addition beyond 1.6. A map cfg only if simple: not needed.
- **HUD on CS2's own translated strings** (owner: placing panels around the stock HUD is a workaround). (mode.md)
- **No "VIP vanished" fallback** (delegated by owner): events cover every case, proven in game.
- **The VIP still can't pick up weapons** (owner), done with the weapon's own pickup toggle. (mode.md)
- **Moon pool**: a closed water volume (falls survived, as in 1.6) and a stair from the water to the ledge.
- **T spawns**: the three inside the rig moved to the main deck.
- **Vents**: four crouch passages lifted to 64 headroom on the block-out (specs for the rebuilds).

### 2026-12-18
- **The VIP's money is held for the round** (owner): CS2 can't block buying per player; prior work offers nothing
  cleaner. (mode.md)
- **No team weapon bans** (owner): no gameplay benefit, the first reason the original was unpopular, and CS2 can't
  ban buys per team cleanly. Balance comes from the map.
- **Classic 1.6 rules** (owner): random CT VIP with 200 armor and the USP, no buying or pickups, one fixed escape zone;
  timeout is a T win; eliminations win for both teams.
- **The mode follows Valve's Rush script structure** (Claude). (mode.md)
- **Scripts deployed by `npm run deploy`** (Claude): they hot-reload in a running CS2.
