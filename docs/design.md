# Map design

What as_oilrig is, what the remake keeps, what it fixes, how it should look and sound, and how it is built.
Coordinates are the original's units (+x east, towards the helipad; +z up). Reasons and open work are in
[decisions.md](decisions.md); materials and models in [assets.md](assets.md).

## 1. The original (CS 1.6, MacMan)

Measured from the original files (`reference/`: entities, routes, timings, the CZ nav).

**The story the layout tells.** The VIP starts inside the rig, below deck, and must go topside to the helicopter on
the east helipad ("Escort him topside to the helicopter"). Ts start spread over the upper decks and roofs, so CTs fight
upwards through ambushes. This bottom-to-top climb is the map's identity.

**Levels**

| Level | z | What |
|---|---|---|
| Sea / moon pool water | −1108 (surface −916) | Open water under the centre of the rig |
| Moon pool ledge | −772 | Ledge just above the water, inside the shaft |
| Lower deck | −656 | Largest interior floor; half the CTs spawn here |
| Mid deck | −384 / −368 / −272 | VIP and the other CTs spawn here (north) |
| Main deck | −144 | Biggest open floor; T ground |
| Helipad | −36 | East end, x 1408 to 2032 |
| Roofs and upper structures | 16 to 224 | Rooftops, catwalks, derrick top; many T spawns |

Footprint about 2900 × 2500, 1570 tall. 9 ladders. Spawns: 15 CT (two groups below deck), 21 T (topside).

**Landmarks (must stay recognisable)**

1. **Helipad with the helicopter** (a Wessex, `models/orange.mdl`, at 1760, −400, nose north, rotor sound
   `apache/ap_rotor4.wav`). Escape zone beside it (x 1588–1656, y −492 to −365). The map's signature.
2. **The moon pool**: an open shaft in the lower deck (x 250–750, y −700 to −450) down to the water; a ledge near the
   water, one ladder back up. The main deck above is closed: falls in are about 260 units.
3. **The elevator** (west, x −448 to −88, y −1192 to −848) between the lower and main decks, called by a button. Crushes
   for 200.
4. **The crane groans**: three indoor triggers play metal groans (`rocket_groan1..3`).
5. **The tall derrick ladder** (south) up to the derrick top, z 200, a T spawn and sniper post.
6. **Perimeter catwalks** around the main deck, and the diagonal ramp to the helipad.
7. **The north block / CT start**, where the VIP starts (144, 104, −344).
8. **The south-west platform**, raised (z 72), with T spawns.
9. **Falling off the rig kills** (everything outside the rig below −624).
10. **The look**: MacMan's rusty hull plating, gratings, caution stripes, oily concrete, red paint, a stormy sunset
    sky; wind topside, dripping below.

Signature details: the "56" stencil (the rig's number), the "ATTENTION – SWIM AT YOUR OWN RISK – NOT PATROLLED BY
LIFEGUARDS" sign at the moon pool, the "map and textures by MacMan" plaque, blue-grey riveted hatches, X-braced rusty
girders with moss at their feet, roll-up shutters.

**Callouts** (Valve's CZ nav names 14 places; the remake uses them for callouts and CS2 nav places)

| Callout | Where | z |
|---|---|---|
| CTSpawn | North block, two floors (VIP on the upper) | −656 / −384 |
| Basement | Lower deck round the moon pool, and the ledge | −656 / −772 |
| BackHall | South corridor of the lower deck | −656 / −512 |
| LongHall | East–west corridor between lower and main deck | −384 / −272 |
| Middle | West core: elevator shaft and stairs | −656 to −144 |
| Ramp | West ramp from the lower deck towards the main deck | −512 to −256 |
| Side | South-east half-level | −352 / −224 |
| SideHall | North corridor at main-deck level, above CT spawn | −128 / 0 |
| Ducts | Vents from SideHall down to CTSpawn and LongHall (T shortcut) | −256 to −144 |
| Stairwell | Stair core from the main deck to the roofs | −272 to 64 |
| Outside | Main deck, catwalks, helipad, escape zone | −144 / −36 |
| Roof | Rooftops (T spawns, some only by boosting) | 32 to 96 |
| Tower | Derrick top, highest point, reached by the long ladder | 200 to 232 |
| Water | Moon pool water | −1108 |

**Routes, CT spawn to helicopter** (`reference/routes_ct_to_outside.txt`). All drop into the Basement first, then:
1. **Middle (west):** BackHall or LongHall, Middle, up by the elevator or stairs to the main deck. Fastest, but the
   elevator is heard.
2. **Ramp (north-west):** BackHall, Ramp, SideHall, out on the north main deck (a branch through the Ducts). The VIP's
   quick pistol-round route.
3. **The finish:** east across the main deck, catwalks and ramp to the helipad, overlooked by Tower, Roof, Stairwell.

**From the wiki** (counterstrike.fandom.com/wiki/Oilrig): shipped in beta 6.0 with the mode; the Wessex replaced an
Apache in 6.5. Dark, many camping spots, one easily guarded zone, the only official map with weapon restrictions,
rarely played. Basement: heavy fighting, players jump into the water to avoid fall damage, the one ladder out is a kill
spot. Ts climb the stairwell into a vent sniper nest and jump through a window into CT spawn. The elevator is fastest
but noisy. Deaths: falls, the sea, drowning in the moon pool, the elevator.

## 2. What the remake keeps, and what it fixes

**Keep the shape, fix the play.** Kept: routes and their lengths and timings, the levels and how they connect, the
sightlines that matter, every landmark. Rebuilt: the forms, in CS2 style (section 3). Scale is 1:1: CS2 and 1.6
share the 72-unit player and the 250 u/s run, so timings carry over. CS2 movement: crouch 54, step 18, jump reach
about 128, walkable slope about 45°.

Timings below are from the CZ nav at 250 u/s (`reference/timings.txt`).

| Problem in the original | In the remake |
|---|---|
| **Ts spawn next to CTs**: 6 of 21 T spawns inside the rig; a T reaches CT spawn in 6.5 s | Three inside spawns moved to the main deck, 15-17 s from CT spawn (`map/data/spawn_fixes.json`). The window jump into CT spawn is closed by player size (gaps of 32 and 36, a crouched CS2 player is 54); the window stays as a sightline |
| **One zone Ts reach first**: VIP 34 s, nearest T 6.6 s, 7 T spawns within 9 s | A wider zone (a 120 × 300 strip beside the helicopter) and a second way up, a steel stair from the north strip |
| **Ts hold all the high ground**: Tower to zone about 2000 units, one AWP covers the finish | The Tower stays. Two large crates on the approach each hide a crouched VIP from it (line of sight tested) |
| **Too dark, camping nooks** | Baked light with fill lamps on every dim walkable spot (`fill.mjs`); a few duct mouths and corners stay dim |
| **Vents built for 1.6's 36-unit crouch** | Four passages lifted to 64, and a step into the upper duct (`fixes.mjs`) |
| **Nine ladders** (slow, kill spots) | The Basement ladder has a stair beside it; no other is on a main route. All nine walk and nav-link |
| **Snagging** on rails, grates, pipes | One smooth clip per railing; small and overhead props don't collide; no step over 18 on a route |
| **Jumps and boosts differ in CS2** | The CT-spawn ceiling boost should be impossible with CS2's collision (untested) |
| **Moon pool trap**: bots and players drown | Real water that falls are survived in, a stair from the water to the ledge, a pontoon at the ladder |
| **Falls off the rig** | The lethal sea stays; the helipad has a net barrier |
| **Spawns that need a boost to leave** | Every T spawn walks or drops to the deck. Two on the Stairwell tower's roof top moved down to its top landing |
| **The elevator** crushes, and its sound plays when idle | The mode script runs it: it backs off from a player under it; motor sound and amber strobe only while it moves |
| **Pink texture on the tower roof** (1.6 bug) | Gone |
| Ts stuck at the top of the roof ladder by the zone (644, −456) | Up, off and down work |

Balance targets, and the times computed on the original's nav at 250 u/s with the remake's spawns (2026-12-23; a walk with jumps and
fights is slower):

| Target | Computed |
|---|---|
| VIP to zone 30–40 s by the fastest route | 32 s from the lower spawns, 37 s from the upper ones |
| Helipad approaches within 25 % of each other | Ramp 37 s, Middle 40 s: 6 % |
| No T at the CT spawn's exits within 12 s | Nearly: 11.3 s to the stair's foot, 10.3 s into the Basement (from the Stairwell landing; eight T spawns get there within 12 s) |
| 45–55 % CT wins; round time starting at 2:30 | Needs people |

**Bots** play full rounds on CS2's generated nav, with no gaps known. They have no VIP behaviour: a human CT is VIP
first (decisions.md).

## 3. Style: a CS2 map, recognisably as_oilrig

**Goal:** it looks like it shipped with CS2, and anyone who played the original recognises it at first sight.
Readability first.

**The CS2 look** (reference: Vertigo, seen in game). Depth and structure, not texture: exposed steel frames overhead
with diagonal braces and gaps to the sky; walls as panels at several depths; overhangs on knee braces; cover made of
props; coloured columns and safety rails as accents; hard sun shadows patterned by the structure. CS2 maps aren't
square. For the rig:
- Overhead: I-beams, trusses and pipe racks instead of flat ceilings; open bays where light falls in.
- Walls: plated panels in steel frames, setbacks, framed doors, hazard-painted edges.
- Decks: treadplate and grating with visible edge beams, kerbs, bevels; no flush box edges.
- Cover: machinery, tanks, valves, cable drums, containers, crates (stock props).
- Silhouette: chamfered and angled forms (octagonal helideck, struts, derrick lattice, crane, flare boom).
- Circulation: steel stairs with stringers and tube handrails; ladders only where iconic. In Middle these are modelled
  (`middle.mjs`): open treads between channels, round rails with bent corners, a built-up bolted column, and the cargo lift as the
  room's centrepiece (four red lattice masts, a yellow hoist under the shaft's roof).
- Machinery rooms' walls are ribbed steel in a visible frame of posts, girders and braces (`bulkhead.mjs`), with the process pipes
  on them: lagged mains with flanges, valves, handwheels and line numbers, red fire water, cable trays. Louvres, repair plates, a
  hatch and the lift operator's window break the ribs up (`FITTINGS` in `middle.mjs`), and the rib profile differs between the long and
  the short walls. Beside stairs the painted band runs as one slope with a handrail, never as steps.

**Models.** Everything must look like CS2's shipped assets: stock first; anything new (made by us, or free) must match
that look (CS2's PBR materials and wear). Plastic-looking or off-style models are not used.

**Palette** (original, by share of surface → remake)

| Original | Colour | Share | Remake |
|---|---|---|---|
| Grey hull plating, non-skid deck | #908d8b … #646266 | 36 % | Grey steel with real wear (edge rust, chips, streaks) |
| Dark weathered panels | #584e45, #5f5c58 | 21 % | Same, darker steel |
| Pale gravel roofs | #aba294, #bab1aa | 15 % | Dark roof metal with rusted patches |
| Water | #001b25 | 15 % | Storm-dark sea with a slow swell; darker water in the moon pool |
| Gratings | #434249 | 8 % | Modelled grating (limit see-through sightlines) |
| Moss on wet steel | #4f620b | 5 % | Rusted steel; no stock moss blend exists |
| Rust-red steel and floors | #543b27, #663921 | 8 % | Bare rust only in the splash zone and at leaks; painted or galvanised steel elsewhere |
| Caution stripes | #6a3c15 | <1 %, iconic | Clean hazard paint at edges, ladders, the elevator, stairs |

Real-rig practice adds: grey or white modules, yellow cranes, rails and stairs, orange survival craft.

**Light and sky.** The 1.6 sky (`skyname blue` = `cstrike/gfx/env/blue*`, confirmed in the game files) is a storm at
sunset: dark purple-blue clouds all round, the sun on the horizon in the `ft` face with a red-orange band into `rt`, a
purple glow in `lf`, sea painted below. Too low-res to reuse.

Ours (`map/sky/grade_sky.py`, graded from a CC0 photo) has silver-lit cloud over a red band and the sun on one
side, closed steel-blue storm with one violet gap on the other (1.6's was violet all round). Its contrast and cloud detail stay within what Valve's own skies
have, so players and the rig read in front of it. The sun follows it (`sky.mjs`): yaw 154, 12° up, warm
(255 176 120), stationary, so long shadows run east; the shade takes its colour from the sky's picture. Fog takes the
sky's colour in each direction, so the sea ends in the sky (`lighting.mjs`). Below deck: work lights at 4300 K; in finished
rooms by purpose (`lamps.mjs`): exits brightest and neutral (5000 K), work places the same (5200 K), elevators cool (6500 K),
stairs warm (4000 K) and dimmer, so the exits and the lift stand out. In Middle, spots under the shaft's roof make a pool on the lift;
the moon pool's hall has six high bays (5600 K) under its roof and lamps under its ledges, over the water.
One light probe volume per room and deckhouse, one over the rig, one each for the sea and the moon pool.

**Readability rules** (override decoration)
- Players stand out: no large surfaces near player colours on main sightlines.
- No light or dark traps: every corner, ladder top and doorway lit enough to see a player.
- Grates: see-through sightlines only where deliberate; elsewhere plate the floor.
- Clutter on walls and above head height; route floors clean; simple collision on anything that blocks.
- Wayfinding by colour (`palettes.mjs`): one neutral base everywhere (off-white panels, dark steel band, grey steel) and one accent
  per zone on the band's stripe, pipes and door frames. Topside, muted cladding: stair tower yellow, quarters white, elevator block orange, process shed
  blue, south module with the derrick green, helideck bleached green with a yellow circle and white H. Inside: Middle
  red, BackHall orange, LongHall olive, ramp and stairs yellow, SideHall sky blue, Basement teal, CT spawn blue, Side green.
  A stripe takes the zone of the floor it runs along, a door frame that of the room it faces. The moon pool's hall is one zone, roof included.
  Signs (`signs.mjs`): stencilled place names (MOON POOL, CREW QUARTERS, LOWER DECK, PUMP ROOM,
  HELIDECK, MAIN DECK), the rig's "56" on the derrick, the moon pool's swimming notice.
- Radar: two layers, topside and below deck (`dev/radar.py`).

## 4. Real oil rigs as reference

Real-rig features go where they change no gameplay: outside the play space, on walls, overhead, or as dressing.

| Real feature | On a real rig | In the remake |
|---|---|---|
| Moon pool under the derrick | On semi-subs the moon pool opens under the derrick [1][2] | Original has them apart; layout stays. A riser with flanges rises from the pool floor |
| Derrick | Tallest lattice tower [3] | Legs and X-bracing on the shaft, sightlines unchanged |
| Flare boom | Lattice boom at the far end, burning gas continuously on production platforms [3] | Boom off the west end with a flame, out of reach; a second skyline landmark |
| Pedestal crane | Revolving cranes at the deck edge [4] | South-east hull: pedestal, stock cab, our lattice boom and hook. Explains the groans |
| Quarters, lifeboats under them | Quarters away from process; lifeboats beneath them [3][5] | North block reads as quarters: two orange lifeboats on davits |
| Pipe racks | Pipes run between modules [6] | Two pipe runs on brackets along the 7 longest deck walls, above head height |
| Helideck | Green perimeter lights, lit yellow touchdown circle, H, safety net [7][8] | Green edge lights, yellow circle, white H, perimeter line, sloping net |

Sources: [1] [USCG MODU types](https://www.dco.uscg.mil/OCSNCOE/MODU/Types-of-MODUs/) ·
[2] [PSU PNG 301](https://www.e-education.psu.edu/png301/node/909) ·
[3] [Gullfaks A](https://gullfaks.industriminne.no/en/where-is-what-on-gullfaks-a/) ·
[4] [ESRU platform intro](https://www.esru.strath.ac.uk/EandE/Web_sites/98-9/offshore/platintr.htm) ·
[5] [Piper B design](https://www.ogj.com/general-interest/companies/article/17237706/safety-central-to-piper-b-platform-design) ·
[6] [FPSO layout](https://www.identecsolutions.com/fpso-industry-knowledge-hub) ·
[7] [CAA Paper 2004/01](https://caa.co.uk/publication/download/12708) ·
[8] [CAP 437](https://www.scribd.com/document/412335409/CAP437)

## 5. Props

Gameplay first: a prop on a walkable floor replaces cover the original had (same size and place) or stands against a
wall, above head height or out of reach. No new cover in a fight lane without a decision logged.

| Area | Props |
|---|---|
| All interiors, deckhouse walls (`dressing.mjs`) | By the place's theme: panels, fuse boxes, meters, signs, clocks, plans and extinguishers on the walls; lockers, cabinets, shelves and barrels against them; machinery only in big rooms' corners |
| Main deck (`outside.mjs`) | Crates where 1.6 had them and two as cover, pipe runs, caged bulkhead lamps |
| Middle (`scenes.mjs`) | Three groups: the elevator's hydraulic unit with its cooling-water main (CW-101, round the east and north walls), switchgear and valve; cargo waiting by the lift; the workshop under the stairs. Small touches: the operator's station, a marked laydown area (strapped crate, slings, a drum on its drip tray), the crew's lockers beside the muster point (lifejackets, breathing sets, fire hose), the BackHall's watertight door folded back. The rest stays empty |
| Basement | The generator (cover), the drums at the pool's south-east corner; small wall gear, few of it. The rest stays empty |
| Moon pool (`moonpool.mjs`) | The original's hook as a jib crane with a wire hoist, the riser's tensioner on the block at the pool's edge, the sea-water main (SW-201) round the north and east walls, tube guardrails on the ledge and the upper landing, two life rings, painted edge and walkway lines; moored rescue boat, floor hatch, pontoon |
| BackHall (`backhall.mjs`) | The diesel main (DO-301) and two thinner lines along the south wall, down through the floor at the tall end; tube rail on the stair; a walked lane on the floor; small wall gear only, nothing stands in the corridor |
| LongHall (`longhall.mjs`) | The rig's cable and pipe corridor. Lower level: a cable tray along the south wall, the lube oil line (LO-411) with its valve along the north one, a walked lane. Upper level: the two headers (LO-410) under the ceiling, tube rail in the opening to CT spawn. The band follows the east ramp's slope. Small wall gear only: the cabinets and lockers that narrowed it are gone |
| Ramp and Stairwell (`ramp.mjs`) | The open-air way up. One yellow tube rail winds up all three flights to the main deck, round columns hold the decks, the fuel gas line (FG-510) runs along the wall over the lower walkway. Beside every flight the wall's band follows the slope (`slopes.mjs`), in the stair tower too. The room at the ladder's foot is lit |
| SideHall (`sidehall.mjs`) | The crew's hall and the corridor under it. A tube rail round the stairwell, a handrail and a band that follow the stair, the ventilation duct along the corridor, the instrument air line (IA-610) on both floors, the crew's lockers and snack machine in the hall's west end |
| CTSpawn (`ctspawn.mjs`) | Crew lockers, mess table, shelving, a changing corner |
| Roofs (`roofs.mjs`) | AC units where 1.6 had vent blocks; dishes and a mast on the tower top, out of reach |
| Derrick (`silhouette.mjs`) | Lattice crown, aircraft-warning lamps, three floodlights on the deck |
| Helideck (`helipad.mjs`) | Lights, net, markings, fire station at the approach, windsock, the helicopter |
| Rails and hull | Life rings; crane, flare boom, lifeboats (section 4) |
| Sea (`seaview.mjs`) | A supply ship about 9000 out, three buoys |

After adding any, run `dev/check_props.mjs` (props that clip or float). `dev/camera_views.mjs` gives the fixed cameras for before
and after pictures.

**Where props come from:** stock first. Where stock has nothing, in this order: a free model that looks like CS2's
own (CC0 first, CC-BY with credit; licence checked, imported through ModelDoc), a Workshop asset only with its
author's permission and the same look rule (shipped inside our addon, nothing mounted from other items), or our own
model in Blender in CS2's style. Nothing ripped from other games or maps. Each download is asked of the owner first.

## 6. Sound and animation

Nothing may change the gameplay or hide footsteps: ambience stays quiet; moving things never block or crush.

| What | How |
|---|---|
| Helicopter | Lands at each round start (down at 11.4 s, inside the 15 s freeze time) and takes off when the VIP escapes; rotors always turn. The zone is open from the first second, as in 1.6. The flight is an animation on a `prop_dynamic`; its collision is a fixed clip where it parks. The rotor sound rides it: the zone's beacon |
| Elevator | Moves only when pressed; motor sound and amber strobe only while moving; reverses from a player under it |
| Crane | Boom still, hook sways 2° |
| Flare | Burns all the time; light on the boom tip only; a low gas roar near the west edge |
| Sea | Moving water with sunset glitter; waves heard under the deck |
| Topside | Wind loops at the helipad, Tower top and roofs |
| Interiors | Machine hum at the pump skid, the Basement and CT spawn's hold; ventilation in LongHall and BackHall; drips at the moon pool |
| Groans | 1.6's three trigger boxes: metal creaks 2 s later, every 10 s at most |
| Storm | Every 25-60 s the haze flashes far out at sea, quiet thunder 5-6 s later; never on the rig (`storm.mjs`) |
| Radio | 1.6's "Protect the VIP, team", to the CTs only, as the freeze time ends (`docs/mode.md`) |
| Gulls | Three groups of three, in wide circles round the derrick, the west edge and the north side, above every place a player can stand and clear of the helicopter; one quiet call every 25-70 s (`gulls.mjs`) |

Every source is a quiet 3D loop with falloff (`sounds.mjs`; events `mcp.oil_*` in `addon/soundevents/`), so each player
hears where they stand.

## 7. How the map is built

`map/build.mjs` writes 32 packages of map operations; README.md gives the steps and the order.

**Who owns what.** Generators own structure, linings, kit, lamps and prop groups: change the generator and rebuild, never
edit those in the map. Hand-made art (cables, hoses, floor markings, things people left) lives in one prefab per finished
room, `addon/maps/prefabs/e_art_<room>.vmap`: edit it in Hammer, or rebuild it with cs2map (`prefab_save`). `art.mjs` only
places it; no script writes it.

**Finished rooms** (`FINISHED` in `palettes.mjs`: Middle, the Basement, BackHall, LongHall, Ramp, Stairwell and SideHall so far) also get `trim.mjs` (skirting, band
cap, ceiling joint, bay strips, corner posts, door frames) and `kit.mjs` (stair cleats and stringers, deck-edge channels,
purlins, column casings), and `bulkhead.mjs` (ribs, posts, girders, braces and the rust under them) in place of the bay strips. All are worked out from the cells and drawn only, so collision and routes stay the original's.

- **The original's structure.** `map/original/bsp_cells.mjs` turns each solid BSP leaf into a convex cell (1046), and
  `ref_ops.mjs` places those that no rebuilt area replaces, in stock materials by area (`palettes.mjs`: walls, floor, ceiling), with the
  spawns, ladders, elevator, kill zone, escape trigger, buy zones and the mode's entities.
- **`oilrig_ref`**, the 1:1 reference copy, is built the same way with flat colours, for measuring. Local only, never
  committed or released: its geometry is MacMan's work.
- **Materials.** `materials.mjs` names every material by what the surface is (`MAT.structural`, `MAT.deckPlate`…); paths
  appear only there and in `palettes.mjs`. `ownership.mjs` gives each flat wall to one area; `materials.mjs` sets every material's scale in a last pass
  over the packages. `dev/check_palettes.mjs` fails if a flat wall changes colour.
- **Water** is a closed mesh with a water material (a fall into it is survived); a single face only renders.

| Area | How it is made |
|---|---|
| Helipad | Rebuilt: thin deck on girders and struts, net, lights, markings, ramp, steel stair |
| Outside | Original structure; stock pipe railings with one clip each, steel columns and belts, pipe runs; each deckhouse clad in its own colour (`exterior.mjs`); steel fascia on every roof and platform edge (`massing.mjs`, drawn only) |
| Side | Rebuilt: a pump room above, a walkway with a pump skid below, in the original's rooms, doors and footprints |
| CTSpawn | Rebuilt as crew quarters: hold, deck, ramps, ladder, strip and catwalk unchanged |
| Basement, Middle, BackHall, LongHall, Ramp, Stairwell, SideHall | Original structure; walls lined, lamps hung (`lining.mjs`, `basement.mjs`, `halls.mjs`), ceiling beams where 160 or more is free (`interiors.mjs`) |
| Roofs | Original structure in worn roof metal |
| Fixes | Moon pool stair and pontoon, Basement ladder stair, the four vents, the duct step |
| Sea, sky, light | Sections 3 and 6; `sky.mjs`, `lighting.mjs`, `fill.mjs` |

**Performance:** the open sea is opaque and cheap, there is no 3D skybox, and no rain or volumetric fog. Frame time on a
low-end PC is still to be checked.
