# as_oilrig for CS2

A Counter-Strike 2 Workshop remake of **as_oilrig**, MacMan's Assassination map from CS 1.6, with the VIP mode
rebuilt in cs_script. One CT is the VIP and must reach the helicopter on the helipad; the Terrorists must kill the
VIP first. The layout, routes and landmarks are the original's; the forms, art, light and sound are rebuilt in CS2
style.

![The rig from the south-east, in game](docs/img/overview_east.jpg)

| | |
|---|---|
| ![The rig from the south-west](docs/img/overview_west.jpg) | ![The rig from the north-east, at sunset](docs/img/overview_sunset.jpg) |
| The south-west side and the derrick | The north-east side at sunset |
| ![The helideck with the helicopter](docs/img/helideck.jpg) | ![The moon pool](docs/img/moonpool.jpg) |
| The helideck, where the VIP must get to | The moon pool, in the Basement |

**Middle**, the elevator hall, the Basement with its moon pool, the BackHall, the LongHall, the Ramp, the Stairwell and SideHall are in the new style; the other rooms still have the older one.

![Middle from the BackHall's door](docs/img/middle.jpg)

| | |
|---|---|
| ![Middle from the stairs](docs/img/middle_above.jpg) | ![The hydraulic unit and the laydown area](docs/img/middle_plant.jpg) |
| From the stairs | The hydraulic unit and the laydown area |
| ![The east wall with the lift operator's window](docs/img/middle_window.jpg) | ![The muster point](docs/img/middle_muster.jpg) |
| The east wall and the lift operator's window | The muster point |

The **Basement** and its moon pool:

| | |
|---|---|
| ![The moon pool from the upper landing](docs/img/moonpool_above.jpg) | ![The north walkway](docs/img/moonpool_walkway.jpg) |
| From the upper landing | The north walkway |

The **BackHall**, the south corridor between Middle and the Basement:

| | |
|---|---|
| ![The corridor from Middle's door](docs/img/backhall.jpg) | ![The tall end with the stair](docs/img/backhall_stair.jpg) |
| From Middle's door | The tall end, with the stair to the walkway |

The **LongHall**, the cable and pipe corridor on two levels, from CT spawn's side to the Basement:

| | |
|---|---|
| ![The lower level](docs/img/longhall.jpg) | ![The upper level](docs/img/longhall_upper.jpg) |
| The lower level | The upper level, open to CT spawn |

The **Ramp**, the open-air way up from the lower deck, and the **Stairwell** at main-deck level:

| | |
|---|---|
| ![The Ramp's second flight](docs/img/ramp.jpg) | ![The stair tower](docs/img/stairwell.jpg) |
| The Ramp, one rail up all three flights | The stair tower, its bands following the flights |

In-game screenshots, 2026-12-22 and 23.

**Status:** in development, not published. The map is built, lit and playable from end to end, and the VIP mode's
in-game tests pass. A release candidate is built and waits for the owner's walk-through. What is left:
[docs/decisions.md, "What is left to do"](docs/decisions.md#what-is-left-to-do).

## Documents

| File | What it holds |
|---|---|
| [docs/design.md](docs/design.md) | The map: the original's layout, landmarks, callouts and routes; what the remake fixes; style; real-rig reference; props; sound and animation; how it is built |
| [docs/mode.md](docs/mode.md) | The VIP mode: rules, round flow, HUD, map contract, API findings, prior work, test results |
| [docs/decisions.md](docs/decisions.md) | What is left to do, the working rules, and what was decided and why |
| [docs/assets.md](docs/assets.md) | The stock CS2 materials and models in use, our own and outside sources, and stock files to avoid |

## Repository

| Folder | Contents |
|---|---|
| `map/` | Generators that write the map: `build.mjs` (entry), `areas/` (one file per package or shared helper), `original/` (reads the 1.6 BSP and re-textures its structure), `data/` (moved spawns), `sky/` (grades the sky), `models/` (the helicopter, Middle's steelwork) |
| `mode/` | The VIP mode in TypeScript (`src/`), its deploy tools (`tools/`) |
| `addon/` | Files copied as they are into the CS2 addon: HUD, the VIP model, materials, grading, sound events, radar overview, map icon |
| `reference/` | Measurements of the original: nav areas, entities, routes, timings, its briefing text |
| `dev/` | `radar.py` (radar images), `check_props.mjs` (props that clip or float), `cover_spots.mjs` (where cover helps), `plan_slices.py` (floor plans), `make_sea_textures.py` (waves) |

Not in the repository: MacMan's artwork and geometry (and the 1:1 reference map `oilrig_ref` made from it), Valve's
own files, and generated images.

## Building

Needs CS2 with the Workshop Tools, [cs2-map-mcp](https://github.com/Rmgs123/cs2-map-mcp) (the
`cs2map` tools), Node.js, Blender 5.3, CS 1.6's `as_oilrig.bsp`, and a GPU with hardware ray tracing to bake light.
`.mcp.json` holds one PC's paths to the MCP: change them on another. Set the MCP's `addon` to `as_oilrig_dev`: its
release step creates the Workshop addon `as_oilrig` and refuses one it did not make. A running MCP server keeps the
addon it started with, so reconnect it after changing that.

**1. Map packages.** The two inputs hold MacMan's geometry, so they stay outside the repository:

```powershell
node map/original/bsp_extract.mjs <as_oilrig.bsp> <work>/oilrig_faces.json
```

```powershell
node map/original/bsp_cells.mjs <as_oilrig.bsp> <work>/oilrig_cells.json
```

```powershell
node map/build.mjs <work>/oilrig_faces.json <work>/oilrig_cells.json <cs2-map-mcp>/my/maps/as_oilrig
```

**2. Radar images**, which the HUD layout needs to compile: `dev/radar.py` (usage in its header).

**3. Mode, HUD and materials** (in `mode/`):

```powershell
npm install
```

```powershell
$env:CS2_ADDON='as_oilrig_dev'; npm run all
```

`npm run all` copies Valve's typings (not committed: they change with CS2), type-checks, bundles, copies `dist/` and
`addon/` into the CS2 addon and compiles them; a running CS2 hot-reloads the script. Set `CS2_PATH` if CS2 is not in
Steam's main library. `npm run deploy` repeats only the last step. It also takes the radio call "Protect the VIP, team"
from the installed CS 1.6 (Valve's recording, not in this repository; `HL_PATH` if Half-Life is not beside CS2) and warns
if it is missing: the mode then runs without the call.

**4. Models.** Helicopter: copy `map/models/helicopter.py` under `<cs2-map-mcp>/my/` and run the MCP's `actor_build`
with it, name `oilrig_helicopter`. The rooms' steelwork: run the MCP's `model_build` on `map/models/middle_steel.py` once per part, name
`rig_mid_<part>`, params `{"part": "<part>"}`, collision none; parts: rails, stairs1 to stairs5, mast, mast_base, hoist, column,
column_base, lift_deck, lift_sign, process, westpipes, cabletray, safety, gas_detector, door_leaf, splice, louvre, hatch, patch_a, patch_b, hpu, cargo, laydown, stairwall, top_feet. The
Basement's parts the same way, name `rig_base_<part>`: pool_rails, pool_deckrail, pool_jib, pool_tensioner, pool_main; and the BackHall's, name `rig_<part>`: hall_main, hall_rail; and the LongHall's, name `rig_hall_<part>`: long_low, long_up; and the Ramp's, name `rig_<part>`: ramp_rails, ramp_pipes, and SideHall's: side_rail, side_duct. The VIP is in `addon/models/oilrig/vip/`
(`vip.vmdl`); deploy copies and compiles it with the rest.

**5. The map.** `map_create` a map `as_oilrig` from the `basic` template, type competitive (not `empty`: `sky` and
`lighting` update the template's own entities by id). Apply the 37 packages with `map_edit`, in this order (copy
`addon/maps/prefabs/` into the addon first: `art` places those files):

`original0`, `entities`, `helipad`, `fixes`, `outside`, `interiors`, `side`, `ctspawn`, `basement`, `halls`,
`trim`, `kit`, `middle`, `moonpool`, `backhall`, `longhall`, `ramp`, `sidehall`, `lamps`, `exterior`, `roofs`, `massing`, `silhouette`, `seaview`, `sounds`, `sky`, `lighting`, `storm`,
`scenes`, `dressing`, `fill`, `art`, `signs`, `bulkhead`, `wear`, `gulls`, `probes`

Then `map_build` with `full` (baked light). In-game checks need the screen unlocked: CS2 draws nothing while it is
locked.

## Credits and permissions

Original map and textures by **MacMan** (Chris Ashton); the 1.6 helicopter model by **Agent Orange**. Their files are
not redistributed: the remake is new geometry and stock CS2 assets, built from measurements. MacMan's permission is to
be asked before publishing. The earlier CS2 port (Workshop 3104677430, hostage rescue) is not reused.

The sky is graded from [ambientCG's EveningSkyHDRI030B](https://ambientcg.com/view?id=EveningSkyHDRI030B) (CC0).
Valve's Rush script and OrelStealth's VIP Revamped were studied for reference only; nothing of them is in this
repository.
