# as_oilrig: landmarks and layout to keep

Taken from the original CS 1.6 files on 2026-12-18 (map `as_oilrig.bsp` by MacMan, helicopter by Agent Orange). The raw data is in `reference/`: `entities_summary.txt`, `floor_levels.txt`, `overview.png` and `textures.txt`.

The remake keeps everything below recognisable. Coordinates are in GoldSrc units. +x is east, where the helipad is.

## The story the layout tells

The VIP starts **inside the rig, below deck**, and must go **topside** to a helicopter on the **east helipad**. The briefing says so too: "Escort him topside to the helicopter." The Ts start **spread all over the upper decks and roofs**, so CTs fight upwards through ambushes. This bottom-to-top climb is the map's identity.

## Vertical levels (floor heights)

| Level | Height (z) | What it is |
|---|---|---|
| Sea / moon pool water | −1108 (surface about −916) | Open water under the centre of the rig |
| Moon pool ledge | −772 | Ledge just above the water, inside the shaft |
| **Lower deck** | −656 | Largest interior floor. Half the CTs spawn here. |
| **Mid deck** | −384 / −368 / −272 | The VIP and the other half of the CTs spawn here (north side). |
| **Main deck** | −144 | Biggest open floor of the map. Mainly T ground. |
| **Helipad** | −36 | East end, x 1408 to 2032 |
| Upper structures and roofs | 16 to 224 | Rooftops, catwalks and the top of the derrick. Many T spawns. |

## Landmarks (must stay)

1. **Helipad with the helicopter (Westland Wessex)**, at the east end. The escape zone is a small box beside the helicopter (x 1588 to 1656, y −492 to −365). The rotors are animated and make sound. This is the map's signature. Measured: the model (`models/orange.mdl`, a `cycler_sprite`) stands at (1760, −400, 134), facing north (+y), on the deck at z −36; its rotor loop `apache/ap_rotor4.wav` plays from (1760, −448, 156).
2. **The moon pool**: two large open shafts through the middle of the main deck, down to the sea (the two dark rectangles in the overview). A ledge runs near the water, and one ladder climbs back up to the lower deck. Measured from the geometry (2026-12-19): the open shaft is in the **lower deck**, about x 250–750, y −700 to −450, from the lower deck (−656) down to the water (−916); the main deck above it is closed, so falls into the pool are about 260 units. *Known problem to fix: players and bots get stuck down there.*
3. **The elevator**: a platform on the west side (x −448 to −88, y −1192 to −848) that links the lower deck and the main deck. A button on the lower deck calls it. It crushes for 200 damage.
4. **The crane**: in the middle-south area. Walking under or near it plays metal groaning sounds (three triggers).
5. **The tall derrick ladder** on the south side climbs from z −256 to the highest point of the map, the top of the derrick at z 200, where Ts spawn.
6. **Perimeter catwalks**: grated walkways around the edge of the main deck, plus a diagonal ramp-bridge towards the helipad (seen in the overview).
7. **The north building / CT start**: the enclosed block where the VIP starts (144, 104, −344).
8. **The southwest platform**: a large raised deck on the west side at z 72, with T spawns.
9. **Falling off the rig kills you.** Everything outside the rig below z −624 deals lethal damage, so there's no swimming in the open sea.
10. **The look**: MacMan's custom texture set, with rusty hull plating (`tshull*`), floor gratings, caution stripes, oily concrete and red paint, under a stormy sunset sky (the skybox is named `blue`, but its faces show a storm at sunset: see `docs/art-direction.md`). Ambient sounds are wind topside (three `ambience/wind2.wav` emitters high above the deck) and dripping water below (`ambience/drips.wav` in the moon pool). Only three point lights: warm (255 249 128) on the main deck east and south, cold blue (0 153 244) down in the moon pool; the sun is `light_environment` pitch −35, yaw 78, colour 38 56 130 (a dim blue sky light, so the map is dark).

## Other numbers worth keeping

- 9 ladders. The routes between levels depend on them, so the remake keeps them all, either as ladders or as CS2-friendly stairs where ladders hurt the flow.
- Spawns: 15 CT (two groups below deck) and 21 T (scattered topside). Valve's guidance for the mode is at least 13 CT and 10 T.
- Footprint: about 2900 × 2500 units, and 1570 units tall from sea to the top of the derrick.

## Official callouts (from the Condition Zero bot nav file)

Valve's CZ nav file (`czero/maps/as_oilrig.nav`, 614 areas) names 14 places. The remake uses these names for its callouts and for the CS2 nav places. Data: `reference/place_graph.txt`.

| Callout | Where | Height (z) |
|---|---|---|
| CTSpawn | North block, two floors (VIP start on the upper one) | −656 / −384 |
| Basement | Lower deck around the moon pool, plus the ledge just above the water | −656 / −772 |
| BackHall | South corridor of the lower deck | −656 / −512 |
| LongHall | East–west corridor between the lower and main decks | −384 / −272 |
| Middle | West core: the elevator shaft and stairs from the lower deck to the main deck | −656 to −144 |
| Ramp | West ramp climbing from the lower deck towards the main deck | −512 to −256 |
| Side | South-east half-level | −352 / −224 |
| SideHall | North corridor at main-deck level, above the CT spawn | −128 / 0 |
| Ducts | Vents from SideHall down to CTSpawn and LongHall: the T "vent" sniper shortcut | −256 to −144 |
| Stairwell | Stair core from the main deck up to the roofs | −272 to 64 |
| Outside | Main deck, catwalks and helipad. The escape zone is here. | −144 / −36 |
| Roof | Rooftops above the main deck (T spawns, some reachable only by boosting) | 32 to 96 |
| Tower | Derrick tower, the highest point and a T sniper post, reached by the long ladder | 200 to 232 |
| Water | The moon pool water | −1108 |

## Routes from the CT spawn to the helicopter

From the nav mesh's one-way links, plus ladders and the elevator (`reference/routes_ct_to_outside.txt`). Every route starts by dropping from CTSpawn into the **Basement**, then splits:

1. **Middle route (west):** Basement, then BackHall or LongHall, then **Middle**, then up by the **elevator** or the stairs onto the west side of the main deck. It's the fastest way up, but Ts hear the elevator and camp the top.
2. **Ramp route (north-west):** Basement, BackHall, **Ramp**, **SideHall**, then out onto the north side of the main deck. One branch exits through the **Ducts**. The wiki calls the Ramp the VIP's quick pistol-round route, and bots rush through it.
3. **The finish, on the Outside deck:** cross the main deck east, over the grated catwalks and the diagonal bridge, to the **helipad**. The **Tower** (sniper), the **Roof** and the **Stairwell** roofs overlook all of it.

Caveat: the CZ nav file may lack jump-up links (for example from the top of the Ramp straight onto the deck), so the routes will be checked again against the geometry during block-out.

## Gameplay notes from the wiki

From counterstrike.fandom.com/wiki/Oilrig and its Guide page:

- MacMan's map shipped in beta 6.0 together with the Assassination mode itself. In beta 6.5 the Wessex helicopter replaced an Apache model.
- It is the only official map with weapon restrictions. It is dark, has lots of camping spots and a single, easily guarded escape zone, and was rarely played.
- **Basement:** heavy fighting, and T snipers pin down CTs. Players jump into the water to avoid fall damage, and the single ladder out is a kill spot.
- **The vent sniper nest:** Ts climb from the stairwell into a vent sniper nest, and from there jump through a window to reach the CT spawn.
- **Elevator:** the fastest way up for the VIP, but the noise gives it away.
- **Tower:** the highest position, with one T spawn. A sniper there covers the outside and the escape zone. There's a risky ledge beside it.
- **Ramp:** the VIP's quick route in pistol rounds, avoided in later rounds.
- **Environmental deaths:** falling, falling off the map (trigger_hurt), drowning in the moon pool, and being crushed by the elevator.

Known problems to fix in the remake:

- Bots drown in the moon pool: CT bots take the ladder into the pool and can't get out. T bots fall off the map.
- Ts get stuck at the top of a ladder near the escape zone.
- The elevator sound plays even when the elevator isn't moving.
- A double boost lets CTs clip through the spawn ceiling up to near the escape zone.
- Missing pink textures on the tower roof. Fix this, don't copy it.
