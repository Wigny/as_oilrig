# Map design

What as_oilrig is, what the remake keeps, what it fixes, how it should look and sound, and how it is built.
Coordinates are the original's units (+x east, towards the helipad; +z up). Decisions with dates are in
[decisions.md](decisions.md); stock asset paths are in [assets.md](assets.md).

## 1. The original (CS 1.6, MacMan)

Measured from the original files (`reference/`: entities, floor levels, overview, textures, the CZ nav).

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

Timings below are from the CZ nav at 250 u/s (`reference/timings.txt`), to re-measure in CS2.

| Problem in the original | Fix | Status |
|---|---|---|
| **Ts spawn next to CTs**: 6 of 21 T spawns inside the rig; a T reaches CT spawn in 6.5 s | All T spawns topside, each at least ~12 s from the CT spawn exits; cut or slow the window jump into CT spawn | 3 inside spawns moved to the main deck (`map/data/spawn_fixes.json`); window jump: closed in CS2 by player size (the slot's gaps are 32 and 36, a crouched CS2 player is 54); the window stays as a sightline |
| **One zone Ts reach first**: VIP 34 s, nearest T 6.6 s, 7 T spawns within 9 s | Wider zone (a 120 × 300 strip beside the helicopter); a second way up so one angle can't hold it; cover on the pad; tune `mp_roundtime` (start at 2:30) | Wider zone and a steel stair from the north strip done (both walked in game); cover and round time: playtests |
| **Ts hold all the high ground**: Tower to zone about 2000 units, one AWP covers the finish | Keep the Tower; cover on the helipad and approach so it sees part of the route; give CTs a way up to at least one roof; every T spawn reachable by CTs | Approach: two large crates hide a crouched VIP from the Tower at two stops (line-of-sight tested); the rest with the roof pass |
| **Too dark, camping nooks** | CS2 lighting readability: no pitch-black corners, lights at corners and ladder tops; cut dead-end nooks or give them a second way in | Lighting pass (needs a ray-tracing GPU) |
| **Vents built for 1.6's 36-unit crouch** | Rebuild at 64 headroom, same routes | Four passages lifted to 64 and a step into the upper duct (`map/areas/fixes.mjs`); all walked crouched in game |
| **Nine ladders** (slow, kill spots) | Keep the Tower and one moon-pool ladder; stairs beside or instead of the ones on main routes | Done: the Basement ladder has a stair beside it; no other ladder is on a main route (both CT routes run by stairs and the elevator); all nine walked up and off and nav-linked (2026-12-21) |
| **Snagging** on rails, grates, pipes | Smooth clip over thin geometry; no step over 18 on a route; catwalks at least 96 wide, main routes 128 | Railings have one smooth clip each; ongoing |
| **Jumps and boosts differ in CS2** | Clip roofs not meant to be reached; check every intended jump | CT-spawn ceiling boost can't happen with CS2 mesh collision (to confirm in multiplayer) |
| **Moon pool trap**: bots and players drown | Pool stays; real water you survive falling into; a stair from the water to the ledge; nav avoids water | Closed water volume and the stair done (walked out in game) |
| **Falls off the rig** | Keep the lethal sea; rails or a lip on main-route edges; nav blockers at edges | Sea kill zone kept; helipad has a net barrier |
| **Spawns that need a boost to leave** | Every spawn reachable and leavable on foot | Checked on the nav: every T spawn walks or drops to the deck (the Tower ones by its ladder). The two on the Stairwell tower roof top (224, no way up, a perch over the finish) moved one floor down to the stair's top landing (`map/data/spawn_fixes.json`) |
| **The elevator**: crushes, sound plays when idle | Keep it; warning light and sound only while moving; no crushing | Done: the script runs the cycle, motor sound only while moving, and the car backs off from a player under it (no crush, no pinning; tested). Warning light open (a switchable lamp drew no light) |
| **Pink texture on the tower roof** (1.6 bug) | Fix, don't copy | Done |
| Ts stuck at the top of the roof ladder by the zone (644, −456) | Check; stair with the area rebuild | Up, off and down work in CS2 |

Targets for the block-out, checked in game: VIP to zone 30–40 s by the fastest route; no T at the CT spawn exits
within 12 s; helipad approaches within 25 % of each other; 45–55 % CT wins over bot matches.

**Bots.** A hand-checked CS2 nav. No custom VIP bot behaviour: a human CT is VIP first (decisions.md). Known nav
gaps: none; all 9 ladders are nav-linked (the moon-pool ladder lands on a pontoon at the waterline).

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
- Circulation: steel stairs with stringers and tube handrails; ladders only where iconic.

**Models.** Everything must look like CS2's shipped assets: stock first; anything new (made by us, or free) must match
that look (CS2's PBR materials and wear). Plastic-looking or off-style models are not used.

**Palette** (original, by share of surface → remake)

| Original | Colour | Share | Remake |
|---|---|---|---|
| Grey hull plating, non-skid deck | #908d8b … #646266 | 36 % | Grey steel with real wear (edge rust, chips, streaks) |
| Dark weathered panels | #584e45, #5f5c58 | 21 % | Same, darker steel |
| Pale gravel roofs | #aba294, #bab1aa | 15 % | Roof membrane / gravel |
| Water | #001b25 | 15 % | CS2 sea with waves, foam at the legs; darker water in the moon pool, lit blue |
| Gratings | #434249 | 8 % | Modelled grating (limit see-through sightlines) |
| Moss on wet steel | #4f620b | 5 % | Algae and grime blends near the waterline, fading upwards |
| Rust-red steel and floors | #543b27, #663921 | 8 % | Red-oxide primer on beams, derrick and CT block |
| Caution stripes | #6a3c15 | <1 %, iconic | Clean hazard paint at edges, ladders, the elevator, stairs |

Real-rig practice adds: grey or white modules, yellow cranes, rails and stairs, orange survival craft.

**Light and sky.** The 1.6 sky (`skyname blue` = `cstrike/gfx/env/blue*`, confirmed in the game files) is a storm at
sunset: dark purple-blue clouds all round, the sun on the horizon in the `ft` face with a red-orange band into `rt`, a
purple glow in `lf`, sea painted below. Too low-res to reuse; rebuilt in CS2 quality (a stock sunset sky if one fits,
otherwise built from a CC0 photo). The CS2 sun follows that sky: low (10–15°), warm orange, long shadows, against a
deep blue-purple ambient (1.6: 38 56 130). Open: which world direction `ft` faces (check in 1.6 with `cl_showpos 1`).
No main sightline looks straight into the sun. Below deck: dark, a cyan-blue light (0 153 244) in the moon pool, warm
work lights elsewhere. Status: sky `sky_cbble_sunset` (Cobblestone's sunset: purple-blue clouds, a pink-orange band
over an open horizon), picked in game against five other stock skies; sun at yaw 154 (the sky's bright spot), 12° up,
warm (255 176 120), ambient 96 104 176 (`map/areas/sky.mjs`). Seen in preview lighting only; to judge again in a
baked build.

**Readability rules** (override decoration)
- Players stand out: no large surfaces near player colours on main sightlines.
- No light or dark traps: every corner, ladder top and doorway lit enough to see a player.
- Grates: see-through sightlines only where deliberate; elsewhere plate the floor.
- Clutter on walls and above head height; route floors clean; simple collision on anything that blocks.
- Wayfinding by colour: Tower red derrick, Ramp yellow hazard, moon pool blue light, CT block white accommodation,
  helipad green deck with a yellow circle and white H; big painted signs at junctions.
  Signs done (`map/areas/signs.mjs`): stencilled place names (MOON POOL, CREW QUARTERS, LOWER DECK, PUMP ROOM,
  HELIDECK, MAIN DECK), the rig's "56" on the derrick, the moon pool's swimming notice.
- Radar: two layers, topside and below deck (`dev/radar.py`).

## 4. Real oil rigs as reference

Real-rig features go where they change no gameplay: outside the play space, on walls, overhead, or as dressing.

| Real feature | On a real rig | In the remake | Status |
|---|---|---|---|
| Moon pool under the derrick | On semi-subs the moon pool opens under the derrick [1][2] | Original has them apart; layout stays. A riser with flanges rises from the pool floor | Done |
| Derrick | Tallest lattice tower [3] | Legs and X-bracing on the shaft, sightlines unchanged | Done |
| Flare boom | Lattice boom at the far end, burning gas continuously on production platforms [3] | Boom off the west end with a flame, out of reach; a second skyline landmark | Done |
| Pedestal crane | Revolving cranes at the deck edge [4] | South-east hull: pedestal, stock cab, our lattice boom and hook. Explains the groans | Done |
| Quarters, lifeboats under them | Quarters away from process; lifeboats beneath them [3][5] | North block reads as quarters: two orange lifeboats on davits | Done |
| Pipe racks | Pipes run between modules [6] | Two pipe runs on brackets along the 7 longest deck walls, above head height | Done |
| Helideck | Green perimeter lights, lit yellow touchdown circle, H, safety net [7][8] | Green edge lights, yellow circle, white H, perimeter line, sloping net | Done |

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

| Area | Props | Status |
|---|---|---|
| Interiors (all halls, Basement, quarters) | Wall dressing by place: panels, fuse and power boxes, signs, clocks, plans, extinguishers on the walls; lockers, cabinets, shelves, computers, barrels, a snack machine against them; machinery, drums and a generator in big rooms' corners (`dressing.mjs`) | Done (424 props, interiors and the deckhouses' outer walls; each model used about evenly). Composed scenes (`scenes.mjs`) in Middle (electrical repair, control seat), the quarters (changing corner) and the Basement (one drum in the closet: the rest of it holds ladder #8's foot); the moon pool (moored boat, hatch, drums) and the helideck's fire station |
| Main deck | Original's 3 crates → stock Nuke crates; pipe runs; lamps, vents, extinguishers, cable runs, signs on walls; drums in dead corners | Done: crates, pipes, wall dressing, 21 caged bulkhead lamps |
| Roofs | AC units, antennas and dishes on the quarters (silhouette, out of reach) | Done: radio gear on the tower top; the 1.6 vent blocks are AC units on curbs |
| Derrick | Floodlights, red aircraft warning light, ladder cage | Done: lattice crown on the tower roof, three warning lamps, three floodlights on the deck (`silhouette.mjs`). No ladder cage: the ladder is inside the shaft |
| Helideck | Lights, net, markings; fire monitor and extinguisher station; windsock | Done (fire station at the approach, windsock outside the net) |
| Helicopter | Block-out stand-in until our own model (`map/models/helicopter.py`) | Modelled, textured and animated; not seen in CS2 yet |
| Crane, flare boom, lifeboats, riser | See section 4 | Done |
| CTSpawn (quarters) | Original's crates → stock; lockers, table, notice board, first-aid box against walls | Done: crates, crew lockers, mess table, shelving, pipes, signs (`ctspawn.mjs`) |
| Middle | Original's crates → stock; machinery, pumps, pipe bundles, valves against walls | Done: crates, a three-line pipe bundle with a valve along the south wall, machine-room kit on the walls (shelves, gas bottles, drums; no corner wide enough for a machine with 224 free in front) |
| Basement, machine rooms | Generators, machinery, tanks, cable drums, fluorescent tubes on the beams | Done: the generator (cover), girders and purlins, pipe racks on hanger rods, fluorescent fittings under the girders, gas bottles, drums and machinery where a corner leaves 224 free |
| Moon pool | Inflatable boat, hazard barrels at the edge, floor hatch | Done (`scenes.mjs`) |
| Sea | Supply ship, buoys | Done in the world, not a skybox (`seaview.mjs`; decisions.md): a mesh supply vessel ~9000 out, three buoys |
| Rails | Life rings | Done (stock Nuke life ring, by `dressing.mjs`) |

Order: wall props and lights first (no gameplay effect, needed for lighting); machinery in Middle and the Basement
(no lane narrowed); roof and derrick dressing; models last. Every stock prop gets a look before placing (prop preview
needs Blender, or in game).

**Where props come from:** stock first. Where stock has nothing, in this order: a free model that looks like CS2's
own (CC0 first, CC-BY with credit; licence checked, imported through ModelDoc), a Workshop asset only with its
author's permission and the same look rule (shipped inside our addon, nothing mounted from other items), or our own
model in Blender in CS2's style. Nothing ripped from other games or maps. Each download is asked of the owner first.

## 6. Sound and animation

Nothing may change the gameplay or hide footsteps: ambience stays quiet; moving things never block or crush.

| What | Plan | Status |
|---|---|---|
| Helicopter | Lands on the pad at each round start (about 12 s, before the VIP can arrive at ~34 s even with no freeze time); takes off when the VIP escapes; rotors always turn. The zone is open from the first second (1.6 rule; not OrelStealth's timed arrival). The flight is an animation in our own model on a `prop_dynamic` (stock behaviour, no script movement); the moving model has no collision, a fixed clip box where it parks always does | Model and clips done (`landing` 12 s, `idle`, `takeoff` 14 s); to place and trigger once CS2 is here |
| Flare | Burns all the time (stock `fire_large`), light on the boom tip only; check it dazzles nobody at sunset | Done (light check pending) |
| Elevator | Moves only when pressed; warning light, motor sound only while moving | Done: mover, motor sound (`mcp.oil_elevator`), checker-plate car, safety reversal, amber strobe while moving |
| Crane | Boom still; hook sways slightly | Done: line and block are two rotating doors hinged on the boom tip, 2° at 0.8°/s, looped by their own end outputs and restarted each round |
| Sea | Waves | Done: moving water (Valve's water shader, our wave maps), sunset glitter; wave sounds under the deck. No whitecaps or hull foam (tested: no stock way, and the hull's waterline is out of sight) |
| Topside | Wind gusts, waves (`nuke.roof.wind`, `light_waves_lp_01` / `tuscan_waves_01`) | Done: wind loops at the helipad, Tower top and roofs; waves under the deck on all four sides |
| Helipad | Rotor idle, louder close by: the zone's beacon as in 1.6 (`hel1`/`hel2` or a CC0 recording) | Done with `hel1` looped (`mcp.oil_rotor`); to follow the helicopter's flight later |
| Flare boom | Low gas roar near the west edge (`fire_med_loop1` pitched down) | Done |
| Interiors | Machinery hum, ventilation | Hum at the pump skid, the Basement and CT spawn's hold; a vent loop in LongHall and BackHall (`mcp.oil_vent`) |
| Moon pool, Basement | Drips, water lapping (`overpass.Inside.Drips1`, `drip_loop1`) | Drips done |
| Groan triggers | Metal creaks at the original's three places | Done: the 1.6 trigger boxes, `metal_stress1..5` at the pump skid 2 s later, every 10 s at most |
| Storm | Lightning far out at sea, thunder after it; never on the rig | Done: haze flashes every 25-60 s, quiet distant thunder 5-6 s later (`map/areas/storm.mjs`). As Valve's de_train: no visible bolts; no stock effect draws distant rain |

Every source is a quiet 3D loop with distance falloff (`map/areas/sounds.mjs`, events `mcp.oil_*` in `addon/soundevents/`), so each player hears the bed of where they stand: Workshop Tools plays no soundscape, and switching room loops is global, wrong for multiplayer. Stock sound names are candidates, to listen
to in game.

## 7. How the map is built

- **Reference copy `oilrig_ref` (local only, never committed or released).** The original rebuilt 1:1 from its BSP
  (`map/original/bsp_cells.mjs`: each solid BSP leaf is a convex cell, 1046 cells; `bsp_extract.mjs`: entities), with
  collision, so every measurement is the original's. Its geometry is MacMan's work: it stays on this PC.
- **The remake `as_oilrig`.** `map/build.mjs` writes cs2map packages: the rebuilt areas (`map/areas/*.mjs`), the
  original's remaining cells minus every rebuilt area's region, re-textured with stock materials by texture family
  (`map/original/ref_ops.mjs`), and the entities (spawns with `map/data/spawn_fixes.json`, 9 ladders, elevator and
  button, sea kill zone, escape trigger and radar point, buy zones, the mode's script and HUD). The original's cells
  are a temporary block-out until each area is rebuilt; patches on them are specs for the rebuild.
- **Water**: a closed mesh volume with a `materials/liquids/` material is real water (an 800-unit drop survived); a
  single water face only renders (the drop killed). Deep water stops jumping, hence the moon-pool stair.
- **Playable after each package**: it builds, loads and runs the mode at every step.

| Area | Status |
|---|---|
| Helipad | Rebuilt as an offshore helideck (thin deck on girders and struts, net, lights, markings, skirt, ramp, steel stair, stand-in helicopter) |
| Outside | First pass: stock pipe railings with clip, steel columns and belts on the deck walls, crates, braces, derrick bracing, pipe runs, the real-rig pieces; roof and platform edges framed by a steel fascia (`massing.mjs`, drawn only). Overhangs that widen roofs: not done (they change standing areas) |
| Interiors | First pass: 23 ceiling I-beams in the tall rooms (only where the ceiling is 160+ above the floor and nothing to jump from within 64), stock crates. Walls are treated area by area (pilasters would narrow corridors) |
| Side | Rebuilt (`map/areas/side.mjs`). Upper compartment: a pump room with the same rooms, doors and duct mouth; lined walls (dark lower band, painted panels), steel columns, ceiling ribs, door frames, a pipe run with a valve, an electrical cabinet, fluorescent lights, walkway lines, rust and dirt decals. Lower walkway: lined walls, columns, I-beams, bell lights, a hazard band at the open edge; the 1.6 machine is now a pump skid (motor, coupling guard, casing) in the same footprint and height, its pipe north over the Basement walkable as the 1.6 beam was. All routes walked in game |
| Fixes | Moon-pool stair, Basement ladder stair, four vents lifted to 64, a step into the upper duct |
| CTSpawn | Rebuilt (`map/areas/ctspawn.mjs`) as crew quarters on the original's structure: hold, deck, ramps, ladder, strip and catwalk unchanged. H-section steel columns, lined walls with every opening kept, Vertigo railings on the deck edge, a ramp handrail, fluorescent and bell lights, grey lockers, a mess table, shelving, a clad vent housing, pipes, wear. Ramps, ladder, strip doors and the Basement door walked in game |
| Basement | Original structure; every wall facing into it lined by `map/areas/lining.mjs` (band and panels, openings kept, checked for narrowed passages), bell lights on cables hung from the real ceiling on a 230 grid; wear decals; a generator as cover outside the CT-spawn door, splitting the lane west of the moon pool |
| Halls: Middle, BackHall, LongHall, Ramp, Stairwell, SideHall | Original structure, lined and lit the same way (`map/areas/halls.mjs`, boxes cut to each area's own walls so the outdoor deck stays bare). Lamps hang at most 256 below the ceiling; wear decals; electrical panels on walls. No lane here wants cover (`dev/cover_spots.mjs`) |
| Roofs | Original structure. Radio gear on the Stairwell tower's roof top, now out of reach: a satellite dish and a mast with two dishes and a red obstruction light (`map/areas/roofs.mjs`). The three 1.6 vent blocks (plain duct_wall03 boxes) are stock AC units (de_train `acunit1`) on 6-unit steel curbs with the blocks' footprints: the cover stays where it was and about as high. Roof surfaces are stock painted metal (`roof_metal_painted_1`). A bot round logged a `CNavMesh::TestRayToMesh` ray warning after the deck crates and the generator went in; the round after the sea and roof changes logged none (an intermittent engine message from bot sight rays; watched in later rounds). Stock floor-dirt decals were tried on the roofs and dropped: on sunlit dark rust they show as pale squares |
| Sea and skybox | Done: sky (stock sunset tinted toward the storm), sun, an open sea that moves (opaque, render only; the kill planes are unchanged), and a purple-grey sea haze that hides the sea's far edge (`map/areas/lighting.mjs`). The moon pool basin under the hull reads as a steel caisson in the water. Open: a real storm sky (own, from a CC0 panorama), the 3D skybox (ship, buoys; recipe in decisions.md) |

Order: the remaining areas; then sea, sky and light (lighting builds need a ray-tracing GPU).

**Performance** (integrated-GPU dev PC): fog and distance fade on the sea, detail props fade out, no 3D skybox;
check frame time in every playtest.
