# as_oilrig for CS2

A Counter-Strike 2 Workshop remake of **as_oilrig**, MacMan's Assassination map from CS 1.6, with the VIP mode
rebuilt in cs_script. One CT is the VIP and must reach the helicopter on the helipad; the Terrorists must kill the
VIP first. The layout, routes and landmarks are the original's; the forms, art, light and sound are rebuilt in CS2
style.

![The helideck and Outside, offline preview](docs/img/real_rig_offline.jpg)

**Status:** in development, not published. The VIP mode works and its in-game tests pass. Every area has its CS2 pass
(structure, linings, props, signs, wear, scenes), with sky, storm, sea, sounds and the radar; all nine ladders walk
and nav-link; bots play full rounds. Our own helicopter lands and takes off. Not yet: the baked lighting, our own VIP model, the owner's open points in docs/decisions.md, publishing.

## Documents

| File | What it holds |
|---|---|
| [docs/design.md](docs/design.md) | The map: the original's layout, landmarks, callouts and routes; what the remake fixes; style; real-rig reference; props; sound and animation; how it's built |
| [docs/mode.md](docs/mode.md) | The VIP mode: rules, round flow, HUD, API findings, prior work, test results |
| [docs/decisions.md](docs/decisions.md) | What was decided and why, open items for the owner, pending in-game tests |
| [docs/assets.md](docs/assets.md) | Stock CS2 models and materials that fit the rig |

## Repository

| Folder | Contents |
|---|---|
| `map/` | Generators that write the map: `build.mjs` (entry), `areas/` (each rebuilt area), `original/` (reads the 1.6 BSP and keeps what isn't rebuilt yet), `data/` |
| `mode/` | The VIP mode in TypeScript, bundled to one cs_script per entry point |
| `addon/` | Files copied as they are into the CS2 addon (the Panorama HUD, the sound events) |
| `reference/` | Data measured from the original map (entities, levels, nav places, routes, timings, textures). MacMan's images stay local (gitignored) |
| `dev/` | Development helpers: the Workshop Tools launcher, a patch for the map MCP, top-down plans of the cells (`plan_slices.py`), the prop clipping check (`check_props.mjs`) and the cover-spot finder (`cover_spots.mjs`) |
| `docs/` | The documents above |

## Building

Needs CS2 with the CS2 Workshop Tools, Node.js, and the [cs2-map-mcp](https://github.com/Rmgs123/cs2-map-mcp) server
(registered in `.mcp.json`; it writes the `.vmap`, compiles, launches CS2 and runs in-game tests).

**The mode** (`mode/`):

```powershell
npm install        # once: typescript + esbuild
npm run all        # copy Valve's typings, type-check, bundle, deploy into the addon and compile
npm run deploy     # deploy only (after npm run build)
```

The HUD layout needs the two radar images, which are generated: run `dev/radar.py` (usage in its header) once the map
packages below exist, before the first deploy.

`types/point_script.d.ts` is Valve's file, copied from `content/csgo_addons/cs_script_demo/maps/scripts/` by
`npm run typings`; it isn't committed (it changes with CS2 updates: re-copy and fix type errors after one).
`npm run deploy` copies `dist/<name>.js` to `maps/scripts/as_oilrig/` in the `as_oilrig` addon and everything under
`addon/` to the same path, then compiles them with resourcecompiler; a running CS2 hot-reloads the script. Entry
points: `src/vip_mode.ts` (the mode) and `src/probe.ts` (API probes, test map only).

**The map** (`map/`): `node map/build.mjs <faces.json> <cells.json> <out dir>` writes the cs2map packages
(`args_*.json`), which are applied in order with the MCP's `map_edit` and built with `map_build`. The two inputs are
read from the original BSP by `map/original/bsp_cells.mjs` and `bsp_extract.mjs`; they contain MacMan's geometry, so
they and the 1:1 reference map `oilrig_ref` stay on the development PC and are never committed or released. Make them
on a new PC from CS 1.6's `cstrike/maps/as_oilrig.bsp` (the output is identical byte for byte):

```powershell
node map/original/bsp_extract.mjs <as_oilrig.bsp> <work>/oilrig_faces.json
node map/original/bsp_cells.mjs <as_oilrig.bsp> <work>/oilrig_cells.json
node map/build.mjs <work>/oilrig_faces.json <work>/oilrig_cells.json <cs2-map-mcp>/my/maps/as_oilrig
```

Then apply the 24 packages in this order (`original0`, `entities`, `helipad`, `fixes`,
`outside`, `interiors`, `side`, `ctspawn`, `basement`, `halls`, `exterior`, `roofs`, `massing`, `silhouette`,
`seaview`, `sounds`, `sky`, `lighting`, `storm`, `scenes`, `dressing`, `fill`, `signs`, `wear`; for a baked build also `probes`, last) with `map_edit` on a map
`as_oilrig` made with `map_create`'s `basic` template (not `empty`: `sky` and `lighting` update the template's own
sky, sun, fog and post-process volume by id) in the working addon, and build. On a new PC name the working addon `as_oilrig_dev` (MCP setting `addon`,
and `CS2_ADDON=as_oilrig_dev` for `npm run deploy`): the MCP's release step writes the Workshop addon `as_oilrig`. The materials the map made with the MCP (`materials/mcp/*`: the rig
paints, deck green, sea, water, glass, lights) are in `addon/`, so `npm run deploy` in `mode/` puts them in place.
The helicopter's model is made once per PC, after the deploy: copy `map/models/helicopter.py` under `<cs2-map-mcp>/my/` and
run the MCP's `actor_build` with it, name `oilrig_helicopter`.
`.mcp.json` holds this PC's paths to the MCP: change them on another PC.

**Workshop Tools on the laptop** (Intel Iris Xe): start them with `dev/launch-tools.ps1 -Addon as_oilrig [-Map as_oilrig]`
(`-dx11`), never with the launcher's buttons: they add `-gpuraytracing`, which crashes this GPU. The MCP runs with the
patch in `dev/cs2-map-mcp-renderer.patch` (a `renderer: dx11` setting; `git am` onto upstream e1be853) and the settings
`addon: as_oilrig`, `renderer: dx11`, `game_focus: input_only`, `build_priority: low`, `restart_hung_cs2: true`. This
PC can only make `fast` and `nav` builds: baking light needs a GPU with hardware ray tracing (RTX 20 or newer, Radeon
RX 6000 or newer, Intel Arc). CS2 renders nothing while the screen is locked, so in-game tests need it unlocked.

**The GPU machine** (Radeon RX 6600, Blender 5.3) bakes the light and builds the models; its MCP runs unpatched. A
running MCP server keeps the addon it started with: after changing `addon`, reconnect it.

## Credits and permissions

Original map and textures by **MacMan** (Chris Ashton); the 1.6 helicopter model by **Agent Orange**. Their files are
not redistributed: the remake is new geometry and stock CS2 assets, built from measurements. MacMan's permission is to
be asked before publishing. The earlier CS2 port (Workshop 3104677430, hostage rescue) is not reused. Valve's Rush
script and OrelStealth's VIP Revamped were studied for reference only; nothing of them is in this repository.
