# Assets

What the remake is made of. Paths are stock CS2 unless marked as ours. The generators are the source of truth:
`map/areas/palettes.mjs` (materials per area), `dressing.mjs`, `scenes.mjs` and the area files (props).

## Materials

**Three stock families only** (decisions.md), so the rig reads as one place:

| Family | Used for |
|---|---|
| Nuke's steel kit, `materials/metal/hr_metal/` (panels, walls, floors, corrugated `_001b_tint`, duct, grating) | Hull and interior walls, floors, deckhouse cladding, gratings, vents |
| Train's kit, `materials/de_train/hr_train_s2/` and `materials/models/props/de_train/hr_train_s2/train_steel/` (painted panelling, roof metal, concrete, treadplate, grate) | Painted linings, roofs, Middle's floor, decks |
| Cache's `materials/de_cache/metal/ch2_metal_diamondplate_*` | Rusted floors |

Outside the families: `train_cement_floor_01` (concrete), `hazardstrip001a` (caution stripes), rust, dirt and drain
decals for wear.

**Ours** (`addon/materials/`): `oilrig/` holds the sky, the sea and its far surface, the moon pool water, the lamp faces (`dev/make_lamp_face.py`), the helicopter's sheet and
`steel/`: painted steel in every colour (one white paint, tinted through a mask, so chips, primer and rust keep theirs), galvanised, rusted, and the
helideck's non-skid with its worn lines, all by `dev/make_steel.py`; `mcp/` the green deck lamps and the swimming sign; `mcp_decals/`
the stencilled place names.

**Texture scale** (`map/areas/materials.mjs`): every tiling material is shown at the tile size measured on Valve's own maps;
a new material needs a line there, or it falls back to the tool's 0.25 units per texel, up to 16 times too large.
**Ceilings**: Nuke's corrugated deck (`hr_metal_corrugated_002`), what Nuke itself uses most overhead; never floor tread.

The 1:1 reference copy's flat colours (`materials/mcp/ref_*`) are local only; `build.mjs` fails if the remake uses one.

Learnt the hard way:
- Mesh tint shows only on `hr_metal` panels and `hr_metal_corrugated_001b_tint`, multiplied over their own colour.
- Cache's red trim (`_wear_blend_01a`) has no second layer: no worn patches on it.
- Tinted copies of stock painted metal came out black.
- Floor-dirt decals on sunlit dark rust show as pale squares.
- Judge a material in game; the exported texture is unlit and often untinted.

## Models

| Where | Stock kits |
|---|---|
| Railings, pipes, ladders | Nuke `metal_railing_001`, `metal_pipe_001`, `metal_ladder_001`; Vertigo `railingstraight_128` |
| Lamps, exit signs | Nuke `nuke_light_fixture` (bell, fluorescent, twin spot), `nuke_office_exit_001b`, `sign_fire_exit_right_001`, Overpass `cage_light_wall_1_lit`, generic `fluorescent_light_wall_48_a` |
| Walls | Nuke electric panels, gas meter, vent slats, signs, clock, extinguishers; Overpass fuse boxes; generic electrical boxes and meters; Train blueprints |
| Standing | Nuke lockers, file cabinets, machinery, supercomputer, snack machine, crates; Overpass shelf and generator; Train barrels; Dust propane tanks; Cache table and chairs; generic cable drum |
| Roofs and outside | Train `acunit1`, generic antenna kit, Dust satellite dish, Nuke crane cab and life ring, `coop_inflatable_boat` |

**Ours:** the helicopter (`map/models/helicopter.py`) and the finished rooms' steelwork (`map/models/middle_steel.py`; Middle: lift masts and hoist,
open stairs, guardrails, column, lift deck, wall lettering, pipework with its valves, cable tray, safety cabinets, watertight door, louvre, repair plates, hatch, the hydraulic unit's gear, cargo straps and drip tray, the stairs' wall band and handrail; the Basement: pool guardrails, jib crane and hoist, riser tensioner, sea-water main). Built as meshes in the generators, since stock has none: derrick
lattice, crane pedestal and boom, flare boom, lifeboats and davits, helideck and its markings, moon pool riser,
windsock, supply ship, buoys.

**The VIP:** a CS2 agent reworked for the 1.6 VIP's outfit (`addon/models/oilrig/vip/`, `addon/materials/oilrig/vip/`).
It derives from Valve's model and textures, which stay Valve's.

**Gulls:** `models/props_critters/seagull_group.vmdl`, three birds on a looping flight, as Valve uses it on cs_italy.
CS2 has no other bird model but the chicken (de_anubis has only chickens and bird sounds).

**Radio call:** `cstrike/sound/radio/vip.wav` of CS 1.6, Valve's recording; CS2 ships no VIP call. Deploy copies it from
the local install, so it is not in this repository. CS2's own round-end announcer lines are the 1.6 recordings, cleaned.

## Outside sources

| Source | Licence | Used for |
|---|---|---|
| ambientCG EveningSkyHDRI030B | CC0 | The sky (`map/sky/grade_sky.py`) |

Rules for adding one: design.md §5.

## Never use

Broken stock files (magenta in game): `materials/de_nuke/hr_nuke/hazard_stripe_001b_trim.vmat`,
`materials/effects/metaltruss022b/c/d.vmat`, `materials/effects/metaldoor017a.vmat`,
`materials/concrete/hr_c/hr_conc_d_blend.vmat`, `materials/de_overpass/skybox/overpass_skydome_1.vmat`,
`materials/de_anubis/anubis_water_canal.vmat` and `anubis_water_coast.vmat` (the `materials/anubis/` copies work),
`materials/models/props/de_train/hr_t/fan_a/metal_grated_d.vmat`, `materials/de_nuke/nukmapa.vmat`,
`models/de_cache_s2/signs_04/sign_04.vmat`.

Wrong for this map: `pallet_barrels` (radiation marks); Train's lockers (purple); the news helicopter
`news_helicoptor_map1_intro_v1` (an intro-film model, no collision); every stock sky (none is a storm at sunset).
