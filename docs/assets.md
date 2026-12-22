# Stock CS2 assets

The stock models and materials that fit the rig, by section (design.md §5 says which props go where). Surveyed
2026-12-19 with `asset_search`; all paths are stock CS2.
**Top pick** in each table is marked ★.

**In use since 2026-12-21: three material families only** (Nuke `hr_metal`, Train `hr_train_s2`, Cache trims and
diamond plate; decisions.md). The legacy CS:GO and Overpass picks below (`metalhull003a`, `metalwall031a`,
`rusty_metal_1`, `steel_ground_plate_1`, `roof_metal_painted_1`, `nuke_metalfloor_01`, the Italy and Overpass trims)
were replaced by their nearest family member; the tables stay as the survey.
There is no stock ship or buoy: the supply ship and buoys are our own meshes (`map/areas/seaview.mjs`).

How the assets were judged:
- **Materials:** I exported each colour texture (`material_preview texture=true`, which does not start the game) and looked at contact sheets.
  These are flat, unlit textures. Some materials are tinted in their `.vmat`. Their base texture is white or grey (for example
  `hr_metal_corrugated_001*`, `hazard_stripe_001*`), so check the real colour in the game before final use.
- **Props:** I could NOT look at them. `prop_preview` needs Blender, and Blender is not installed (the `blender` setting in
  `cs2-map-mcp/config/settings.json` is empty). The game fallback was off-limits for this survey. The prop rows come from names,
  measured sizes, the source map and, for a few key props, their colour textures. **Look at every prop before placing it**
  (`prop_preview` once Blender is installed, or in game).
- **Skies** are cubemaps, so the offline export refuses them. They were not seen.
- Sizes are X×Y×Z in inches (72 = player height). "origin off" means use `anchor` when placing.

Broken stock paths (magenta in game). **Never use:** `materials/de_nuke/hr_nuke/hazard_stripe_001b_trim.vmat`,
`materials/effects/metaltruss022b/c/d.vmat`, `materials/effects/metaldoor017a.vmat`, `materials/concrete/hr_c/hr_conc_d_blend.vmat`,
`materials/de_overpass/skybox/overpass_skydome_1.vmat`, `materials/de_anubis/anubis_water_canal.vmat`,
`materials/de_anubis/anubis_water_coast.vmat`, `materials/models/props/de_train/hr_t/fan_a/metal_grated_d.vmat`,
`materials/de_nuke/nukmapa.vmat`, `models/de_cache_s2/signs_04/sign_04.vmat`.
(Use the `materials/anubis/...` water copies, not the `de_anubis` ones.)

## 1. Hull walls (grey steel, rust)

| Asset | Looks like | Where on the rig |
|---|---|---|
| ★ `materials/metal/metalhull003a.vmat` | Grey steel plate with chipped paint and rust flecks. Legacy CS:GO material: weaker PBR | Main grey hull walls. Closest to 1.6's grey hull. |
| `materials/metal/metalwall031a.vmat` | Light galvanised grey sheet with red-rust chips | Lighter walls, upper-deck buildings |
| `materials/shared_base/metal/metal_rust_001.vmat` | Full orange-brown rust sheet, modern PBR | Rusted zones, low hull near the waterline, the legs |
| `materials/de_overpass/metal/rusty_metal_1.vmat` | Very dark, almost black, oily steel | Below-deck walls, machine rooms, under-deck shadows |
| `materials/de_cache/metal/ch2_metal_corrugated_rusted_01a_blend.vmat` | Rust-brown corrugated sheet (a blend: paint and rust) | Container-style sheds, deck huts |
| `materials/metal/hr_metal/hr_metal_corrugated_001_*.vmat` (`_blue`, `_grey`, `_orange`) | Clean corrugated sheet. The base texture is white and the colour is a tint | Accommodation block cladding, painted huts |
| `materials/de_overpass/concrete/painted_concrete_1_red.vmat` | White concrete with a red painted band | Red-painted base walls (lower band) |
| `materials/de_nuke/nuke_metaldoor_01.vmat` | Pale-grey panelled steel roll-up door texture | Big hangar/store doors (as a brush face) |
| Addon (ours): `materials/mcp/ref_hull_dark`, `ref_hull_light`, `ref_rust` | Made earlier from references | Compare against the stock picks before choosing |

## 2. Floors and gratings

| Asset | Looks like | Where on the rig |
|---|---|---|
| ★ `materials/models/props/de_train/hr_train_s2/train_steel/train_steel_treadplate_01.vmat` | Grey diamond treadplate in large panels with seams, modern PBR | Main deck floor (steel decks, helipad edge) |
| `materials/de_nuke/nuke_metalfloor_01.vmat` | Dark worn diamond plate, small pattern | Interior corridors, machine rooms |
| `materials/de_overpass/metal/steel_ground_plate_1.vmat` | Patchy grey/black diamond plate with heavy wear | Dirty, oily deck areas |
| `materials/shared_base/metal/metal_diamondplate_001.vmat` | Clean light diamond plate | Catwalk tops, stair landings |
| `materials/rush_001/metal_diamondplate_rust_dust_blend.vmat` | The same plate blended with rust/dust (vertex paint) | Paint rust patches onto the deck |
| ★ grate: `materials/models/props/de_train/hr_train_s2/train_steel/train_steel_grate_rusted_01.vmat` | Fine rusty bar grating with an alpha mask | Catwalk floors, gratings over the moon pool |
| `materials/de_nuke/nuke_metalgrate_01.vmat` (+ `_translucent`) | Square open grid, grey bars, see-through | Floor hatches, vents, grates you can see through |
| `materials/shared_base/grates/grate_base_01.vmat` | Expanded-metal diamond mesh, rusty | Fences, stair treads, small grates |
| `materials/models/props/de_train/hr_train_s2/train_steel/train_steel_walkways_rusted_01.vmat` | Trim sheet: rusty walkway planks, bolts and edges | Walkway edges and kerbs |

## 3. Caution and hazard

| Asset | Looks like | Where on the rig |
|---|---|---|
| ★ `materials/props/hazardstrip001a.vmat` | Classic diagonal yellow/black stripes, small and low-res, but reads well | Deck edges, step edges, crane bases |
| `materials/de_train/train_cautionstripe.vmat` | Yellow/black vertical stripes with worn dark edges (a strip) | Kerbs, door frames, column bands |
| `materials/de_nuke/hr_nuke/hazard_stripe_001.vmat` / `_trim` / `_trim_metal` / `_metal_railing` | Modern Nuke stripe. The texture is a grey mask, so the colour comes from the vmat | Railings, trims and metal edges in CS2 quality (check the colour in game) |
| `materials/de_nuke/hr_nuke/floor_tape_001.vmat` | Floor tape strip (white base, tinted) | Walkway lines inside machine rooms |
| `materials/ar_baggage/baggage_hazard_stripe_01.vmat` | A strip with a normal map; the colour export failed | Unverified, skip |
| `materials/de_cache/misc/ch2_caution_stripe_001.vmat` | Flat 4×4 colour, not a stripe | Do not use for stripes |

## 4. Concrete (oily deck concrete)

| Asset | Looks like | Where on the rig |
|---|---|---|
| ★ `materials/de_train/train_cement_floor_01.vmat` | Mid-grey stained cement with dark oily patches | Concrete deck pads, storage areas |
| `materials/concrete/concrete_floor_04.vmat` | Light beige-grey cement with light stains | Interior floors, CT block |
| `materials/concrete/hr_c/hr_concrete_floor_05.vmat` | Smooth grey trowelled concrete, modern | Clean interior floors |
| `materials/de_overpass/concrete/dirty_striped_concrete_1.vmat` | Dark grey brushed concrete, dirty | Outdoor pads, under the derrick |
| `materials/concrete/hr_c/hr_concrete_wall_painted_001.vmat` | White painted concrete wall (tintable) | Accommodation interior walls |

## 5. Roofs

| Asset | Looks like | Where on the rig |
|---|---|---|
| ★ `materials/de_overpass/buildings/roof_metal_painted_1.vmat` | Dark grey painted roof panels with seams | Flat roofs of deck buildings |
| `materials/metal/metal_corrugated03a.vmat` | Pale corrugated sheet with rust running down from the bottom edge | Shed roofs and walls with weathering |
| `materials/de_nuke/nukroofa.vmat` | Flat stained concrete/tar roof | Concrete roofs |
| `materials/de_vertigo/vertigo_metal_corrugated_001.vmat` | Clean white corrugated sheet (tinted) | Clean modern roofs |

## 6. Trims and beams

| Asset / prop | Looks like | Where | Size |
|---|---|---|---|
| ★ `materials/trim/trim_metal_rusted_01.vmat` | Grey-brown rusty metal trim sheet with ribbed strips | Edges, frames, deck lips | – |
| `materials/trim/trim_metal_painted_rusty_01.vmat` | The same trim sheet in pale paint with rust | Painted frames |
| `materials/models/props/de_train/hr_train_s2/train_steel/train_steel_beams_rusted_01.vmat` | Rusty beam/flange trim sheet with bolt plates | Brush I-beams, derrick members |
| `materials/metal/vertigo_ibeam.vmat` | Galvanised grey (legacy detail texture only) | Low-quality fallback |
| ★ prop `models/props/de_vertigo/ibeam_horizontal_large_high.vmdl` (+ `_02` 512, `_03` 794, `_04` 416) | Vertigo steel I-beam | Deck beams, under-deck structure | 16×256×32 |
| prop `models/props/de_vertigo/ibeam_vertical_large_high.vmdl` / `_medium` | Vertical I-beam column | Columns, derrick legs | 32×32×288 / 192 |
| prop `models/props/de_vertigo/ibeam_plate_*` (side, joint, footer, bigbolt) | Bolt plates for the I-beams, no collision | Joints | small |
| prop `models/props/de_train/hr_t/i_beam_b/c/d.vmdl` | Long Train I-beams | Long spans, crane rails | 976 long |
| prop `models/de_overpass/industrial/beams/metal_beam_1.vmdl` | Thin metal beam | Bracing | 198×12×12 |

## 7. Railings, catwalks, stairs, ladders

| Prop | Looks like (from name/texture) | Where | Size |
|---|---|---|---|
| ★ `models/props/de_nuke/hr_nuke/metal_railing_001/metal_railing_001_{8..512}.vmdl` | Nuke modern pipe railing. Full kit: `_capped`, `_end`, `_corner_001_*`, `_stairs_12..144`, `_bent` | All perimeter catwalks and deck edges | 42 tall; 8 to 512 long |
| `materials/de_nuke/hr_nuke/hr_metal_railing_001_card_yellow.vmat` | Yellow railing card (2D railing texture) | Far railings, cheap railings on brushes | – |
| `models/props/de_vertigo/railingstraight_96/128.vmdl`, `railingstairs_80_r`, `_112_l/_r` | Vertigo construction railings | Second style, stairs | 54 tall |
| ★ `models/props/de_nuke/hr_nuke/nuke_catwalk/nuke_catwalk_128.vmdl` | Nuke catwalk floor section | Perimeter catwalk segments | 128×69×7 |
| `models/props/de_nuke/hr_nuke/catwalk_support_001/catwalk_support_001{,b,c,d}.vmdl` | Wall bracket under a catwalk | Hangs catwalks off the hull | 3×66–114×38 |
| `models/props/de_nuke/catwalk_support_b/c.vmdl` | Old Nuke catwalk truss | Long catwalk runs | 84×516 / 956×66 |
| `models/props/de_vertigo/scaffolding_walkway_01/02/03/05.vmdl` | Scaffold grate planks | Temporary walkways on the derrick | 98×43 to 184×144 |
| ★ stairs `models/props/de_nuke/hr_nuke/nuke_railing_stairs/nuke_railing_stairs_01/02.vmdl` | Complete Nuke metal stair with railings | Deck-to-deck stairs | 211×242×170 / 185×160×123 |
| `models/props/de_train/hr_t/small_stairs/small_stairs.vmdl` | Short metal step | Door sills, small level changes | 42×154×18 |
| ★ ladder `models/props/de_nuke/hr_nuke/metal_ladder_001/metal_ladder_001_{16,32,64,128,256}.vmdl` | Modular Nuke wall ladder; stack it for the Tower's long ladder | The derrick ladder, hatches | 3×26×(16–256) |
| `models/props/de_vertigo/ladderaluminium_tall.vmdl`, `models/props/cs_assault/ladderaluminium128.vmdl` | Aluminium ladders | Short climbs | 186 / 128 tall |
| `models/props/de_vertigo/vertigo_ladder.vmdl` | Caged/tall ladder assembly | Option for the Tower | 119×92×330 |
| `models/de_overpass/overpass_ladder/overpass_ladder.vmdl` | Wall ladder, **no collision** | Visual only; needs a ladder brush | 274 tall |

## 8. Pipes, tanks, machinery, vents

| Prop | Looks like (from name) | Where | Size |
|---|---|---|---|
| ★ smartprop `smartprops/pipes/nuke_pipe_kit_01.vsmart` | Nuke pipe kit drawn along a path | Pipe racks, pipes along walls | path |
| `models/props/de_nuke/hr_nuke/metal_pipe_001/*` (valve, b/c/d valve, frame, noose, wallcap, gauge, endcap) | Nuke pipe parts in 4 diameters (`c` small … `d` 40-inch) | Valves and wall exits on the pipe racks | valve_d 70×44×84 |
| smartprops `models/generic/pipe_kit_01_10_inch/…vsmart`, `pipe_kit_01_04_inch`, `pipe_kit_01_hvac` (+ `_rust` vmats) | Generic pipe kits with rust variants | Below-deck pipe runs | path |
| `models/props_pipes/pipeset08d_{64,128,256}_001a.vmdl`, `models/props_mill/pipeset08d_128_001a.vmdl` | Bundles of parallel pipes | Pipe racks | 12×28 cross-section |
| ★ `models/props/de_nuke/hr_nuke/nuke_machinery/nuke_machinery_01..05(_big).vmdl` | Big industrial machines (pumps/turbines) | Machine rooms below deck | 62×62×78 to 123×613×150 |
| `models/props/de_nuke/hr_nuke/nuke_water_tank/nuke_water_tank02.vmdl` | Large vertical tank | Storage tanks on deck | 325×325×448 |
| `models/props/de_nuke/hr_nuke/nuke_machinery/nuke_tank_backdrop.vmdl` | Tank cluster for backdrops | Edges, the 3D skybox | 147×147×217 |
| `models/props_wasteland/coolingtank02.vmdl` | Tall cylindrical tank (legacy) | Tank farm | 113×96×408 |
| `models/de_overpass/overpass_generator/overpass_generator.vmdl`, `models/props/ar_dizzy/dizzy_generator/dizzy_generator_full.vmdl` | Generators | Generator room, deck | 61×146×74 / 116×108×90 |
| `models/props/de_vertigo/hvac_duct_straight_64/128_01.vmdl`, `hvac_duct_curved90deg_64_01`, `hvac_duct_transition_01`, `vent_cluster006` | Vertigo HVAC ducts | Duct runs on roofs and ceilings | 37×128×51 etc. |
| `models/props/de_vertigo/hvac_controller_with_fan_01.vmdl`, `models/props/de_nuke/hr_nuke/nuke_roof_ac/nuke_roof_ac_fan.vmdl` | Roof AC units with fans | Roofs of deck buildings | 140×118×177 / 114×114×60 |
| `models/props/de_nuke/hr_nuke/nuke_ventilation_exhaust/nuke_outdoor_vent(_small).vmdl` | Wall vents | Exterior walls | 112×8×32 |
| `models/props/de_nuke/hr_nuke/nuke_floor_hatch/nuke_floor_hatch_32/64.vmdl` (+ `_flat`) | Floor hatches | Deck hatches, moon-pool access | 64×64×7 |
| `models/props/de_nuke/hr_nuke/metal_door_001/metal_door_001..005.vmdl` | Steel doors | Interior doors | 11×60×110 |
| `models/props/de_nuke/hr_nuke/nuke_industrial_props/nuke_industrial_electrical_panel_*` | Electrical cabinets | Machine rooms | ~27×53 / 93 |
| `models/generic/cable_drum_kit_01/cable_drum_01.vmdl`, `models/props/props_utilities/hr_cables_{32,64,128}.vmdl` | Cable drum; wall cable runs (no collision) | Deck clutter, walls | 52×68×68 |

## 9. Crane

| Prop | Looks like | Where | Size |
|---|---|---|---|
| `models/props/dust_massive/barge/crane_arm.vmdl` | Texture: tan/yellow worn industrial crane parts (a barge crane arm). Not used: its shape couldn't be checked and its bounds may reach over the deck; the crane has our own lattice boom | – | 521×148×519, origin off |
| ★ `models/props/de_nuke/hr_nuke/nuke_crane_cab/nuke_crane_cab.vmdl` (used) | Crane operator cab (white/grey panels) | Cab on the pedestal | 67×79×104 |
| `models/props/de_nuke/craneb.vmdl` | Old Nuke gantry crane with a walkway | Gantry over the moon pool or a loading bay | 540×265×366 |
| `models/props/de_train/hr_train_s2/train_crane/crane_03_hook/rope/motor/beams.vmdl` | Hook, rope, motor and beams | Hook hanging from the boom | hook 9×25×36, rope 100 |
| `models/props/hr_vertigo/vertigo_crane/vertigo_crane_base/bottom.vmdl` | Yellow lattice tower crane (texture: yellow lattice with a ladder) | 3D skybox or far background | 2720 tall |
| `models/props/de_overpass/crane.vmdl` | Big construction crane, **no collision** | Skybox / far background only | 1364×1034 |

## 10. Helicopter and helipad

| Asset | Looks like | Where | Size |
|---|---|---|---|
| `models/hybridphysx/news_helicoptor_map1_intro_v1.vmdl` | Red-and-blue "TRS-TV" news helicopter (texture `helicopter_news2`), seen in game: renders, rotor spins. Intro-cinematic asset: mesh about 6000 units from its origin in a tilted flying pose, **no collision**, can't be recoloured. Not used (owner: our own model replaces the stand-in) | – | 970×258×970 |
| Helipad material | **None in stock** (no "H" or helipad marking) | Make it with `decal_create` (H + circle) on the treadplate | – |

## 11. Sea and water

| Asset | Looks like | Where |
|---|---|---|
| ★ `materials/anubis/anubis_water_coast.vmat` | Anubis coastal water (not seen offline; the `de_anubis` copy is broken) | Open sea around the rig, to test first |
| `materials/liquids/overpasswater.vmat` | Overpass canal water with debris/foam (colour = sewer foam) | Moon pool (dark, dirty water) |
| `materials/liquids/nuke_water.vmat`, `materials/de_nuke/hr_nuke/hr_river_water_001.vmat` | Nuke water / river water (not seen) | Moon-pool alternative |
| `materials/anubis/anubis_water_coast_skybox.vmat` | Cheap water for the 3D skybox | Far sea in the skybox |
| Our own `material_create(kind="water")` | Tunable colour, murk and flow | Likely best for the dark teal #001b25 sea |
| Particles: `particles/water_impact/boat_foam.vpcf`, `particles/water_fx/water_wake_slow.vpcf`, `water_splash_01..03` | Foam and wake | Foam at the rig legs, splashes |

## 12. Sky and fog

| Asset | Looks like | Where |
|---|---|---|
| ★ `materials/skybox/sky_cbble_sunset.vmat` | Cobblestone sunset sky (cubemap, not seen) | First candidate for the stormy sunset |
| `materials/skybox/light_test_sky_sunset.vmat`, `_sunset_2`, `_sunset_light` | Valve lighting-test sunset skies | Candidates (test skies, may be plain) |
| `materials/skybox/sky_rain_night_01.vmat`, `sky_overcast_01.vmat`, `rush_cloudy_01a.vmat`, `sky_csgo_cloudy01.vmat` | Stormy, overcast and cloudy skies | Storm mood if no sunset fits |
| `materials/skybox/sky_de_vertigo.vmat` | Vertigo high-altitude sky | Fallback |
Fog: no asset is needed. Use `env_volumetric_fog_controller` / `env_cubemap_fog` entities. Compare the skies in one in-game session later.

## 13. Signs and decals

| Asset | Looks like | Where | Size |
|---|---|---|---|
| ★ `models/props/de_nuke/hr_nuke/signs/sign_caution_*`, `sign_fire_ladder_*`, `sign_fire_extinguisher_*` (+ `_small`) | Nuke plate signs (CAUTION overhead crane, heavy machinery, etc.) | Walls, railings | 32×12 / 12×12 |
| `models/props/de_nuke/hr_nuke/nuke_signs/nuke_sign_crane.vmdl`, `nuke_sign_catwalk`, `nuke_sign_craneaccess` | Nuke location labels | Callout labels at junctions | 62×8 |
| `materials/decals/decalsigndanger001a.vmat` | Red/white "DANGER CRANE OVERHEAD" sign | Under the crane | – |
| `materials/de_vertigo/safety_sign.vmat` | Orange jobsite "YOUR SAFETY…" board | Accommodation, near the helipad | – |
| `materials/decals/train_warning_signs.vmat` | Atlas of hazard pictograms (Russian text) | Needs UV cropping; only the pictograms are usable | – |
| ★ `materials/shared_base/decals/leakage_rust_001/leakage_rust_001.vmat` | Rust streaks running down | Under bolts, pipes and deck edges on hull walls | – |
| `materials/de_cache/overlays/ch2_leakage_001.vmat`, `materials/cs_italy/decals/concrete_leak_decal_1.vmat` | Leak and grime streaks | Concrete and walls | – |
| Our own `decal_create(text=…)` | Deck names, "HELIDECK →", the "H" | Big painted callout signs | – |

## 14. Lights

| Prop | Looks like (from name) | Where | Size |
|---|---|---|---|
| ★ `models/props/de_nuke/hr_nuke/nuke_light_fixture/nuke_light_fixture_wall.vmdl` | Industrial wall bulkhead lamp | Hull walls, catwalks | 18×15×26 |
| `models/props/de_nuke/hr_nuke/nuke_light_fixture/nuke_fluorescent_light_64.vmdl` (+ cables) | Fluorescent tube | Corridors, machine rooms | 11×64×9 |
| `models/props/de_nuke/hr_nuke/nuke_light_fixture/nuke_bell_light.vmdl` (+ `_cable8..64`) | Hanging bell lamp | Big interior halls | 29×29×41 |
| `models/props/de_nuke/hr_nuke/nuke_light_fixture/nuke_twin_spot.vmdl` | Twin floodlight | The derrick, crane, helipad | 23×31×18 |
| `models/props/de_train/floodlight.vmdl`, `models/props/cs_assault/floodlight01.vmdl` | Small floodlights | Deck edges | ~12×32×13 |
| `models/props/hr_massive/floodlight_pole_1/floodlight_pole_1.vmdl` | Very tall floodlight mast | Top of the derrick / background | 1011 tall |
| `models/props/de_nuke/light_red1/2.vmdl`, `models/props/de_nuke/hr_nuke/nuke_fire_emergency/nuke_fire_alert_light.vmdl` | Red warning lights | Derrick top, helipad edge (aircraft lights) | small |

## 15. Small props

| Prop | Looks like (from name) | Where | Size |
|---|---|---|---|
| ★ `models/props/containers/barrels/steel_drum_barrel_01a/01b.vmdl` | Steel oil drums | Everywhere on deck | 30×30×47 |
| `models/props/de_vertigo/barrel_group_tintable_01.vmdl`, `models/props/de_train/pallet_barrels.vmdl` | Barrel groups, barrels on a pallet | Cover clusters | ~60×60×50 |
| `models/props/hr_vertigo/warning_barrel/warning_barrel.vmdl` | Hazard-striped barrel | Edges, near the moon pool | 27×27×42 |
| ★ `models/props/hr_massive/cargo_container/cargo_container_closed/open.vmdl` (+ doors) | Shipping container | Deck cargo, cover | 386×129×128 |
| `models/props/de_nuke/crate_large/small/extrasmall.vmdl` | Nuke crates | Cover | 96³ / 66³ / 48³ |
| `models/props/de_vertigo/pallet_stack01.vmdl`, `pallet_01.vmdl`, `pallet_cinderblock01.vmdl` | Pallets and stacks | Storage areas | 54–71 wide |
| `models/de_overpass/construction/propane_tank/propane_tank_1.vmdl`, `models/props/de_dust/hr_dust/dust_propane_tanks/*cluster*` | Gas bottles | Next to machinery | 15–66 |
| `models/props/de_nuke/hr_nuke/nuke_fire_extinguisher/nuke_fire_extinguisher.vmdl`, `models/de_overpass/misc/fire_extinguisher_case/…` | Extinguisher and case | Walls | 8×14×29 |
| `models/generic/antenna_kit_01/*`, `models/props_rooftop/antenna01a/02a.vmdl` | Antennas and dishes | Roofs of the accommodation block | up to 259 |
| `models/props/coop_cementplant/coop_inflatable_boat/coop_inflatable_boat.vmdl` | Inflatable boat | Moon pool / sea | 113×242×49 |

## Gaps (need custom models or own materials later)

What stock lacks, and how it is covered (design.md §5 for where outside models may come from):

1. **Derrick:** no lattice derrick in stock. Built from our own I-beam meshes on the original's shaft (done).
2. **SAR helicopter:** our own model (`map/models/helicopter.py`: textures baked, landing, idle and take-off animated); a block-out stands in until it has been seen in CS2.
3. **Helipad markings:** none in stock; painted as our own materials on meshes (done).
4. **Offshore crane:** no pedestal crane; built from a pedestal, the Nuke cab and our own lattice boom (done).
5. **Flare boom, lifeboats and davits:** none in stock; our own meshes (done). **Buoys, a supply ship, a windsock:** our
   own meshes (done). **Life rings:** the stock Nuke one (done). **A distant rig:** none; not made.
6. **Moon-pool riser:** our own cylinder with flanges (done).
7. **Sea surface:** no open-ocean material made for CS2 is confirmed. Test `anubis_water_coast` against our own `material_create(kind="water")`.
8. **Stormy sunset sky:** our own, from ambientCG's EveningSkyHDRI030B (CC0), graded by `map/sky/grade_sky.py` (done; design.md §3).
9. **Moss/algae on wet steel near the water:** no stock blend found. Make a `material_variant`/blend.
   **Our own VIP** (`map/models/vip`) starts from CC0 work: Blender Studio's human base meshes (the realistic male) and,
   for the skin's soft tones, the MakeHuman community's base mesh and skins02 (jartur69's middle-aged Slavic male).
10. **Prop look checks:** every prop above still needs a look before it is placed.
