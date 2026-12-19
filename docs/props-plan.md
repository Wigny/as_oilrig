# Props plan

Which props fit an oil rig, and where they go. The stock candidates and their sizes are in `asset-survey.md`; the real-rig
reasons are in `real-rig-reference.md`. Rule for every prop: **gameplay first**. Props that stand where a player can walk
either replace cover the original already had (same size, same place) or are against walls, above head height or out of
reach. New cover is never added in a fight lane without a note in `review-log.md`.

Status: **placed** = in the map now; **planned** = next passes; **needs model** = no stock prop, made in Blender later.

| Area | Real-rig reason | Props | Status |
|---|---|---|---|
| Main deck (Outside) | Cargo landed by the crane, stored on deck | The original's 3 crates → stock Nuke crates | placed |
| Main deck walls | Piping runs between modules | Two pipe runs on brackets above head height | placed |
| Main deck walls | Wall services | Bulkhead lamps (Nuke wall light), outdoor vents, extinguisher cases, cable runs, location signs | planned |
| Main deck corners | Drums of oil and chemicals | Oil drums and a barrel pallet tucked into dead corners (no new sightline blockers) | planned |
| Building roofs | Air handling, comms | Roof AC units with fans, antennas and dishes on the quarters' roof (out of reach, silhouette) | planned |
| Derrick | Drilling tower, lit at night | Twin floodlights, red aircraft warning light at the top, ladder cage | planned |
| Helideck | CAP 437 | Green edge lights, net, markings | placed |
| Helideck | Fire cover on helidecks | Fire monitor and extinguisher station by the stair; windsock on a mast | planned (windsock needs model) |
| Helicopter | The VIP's escape | Stand-in block-out | needs model |
| Crane (south-east) | Pedestal crane | Pedestal, Nuke cab, our lattice boom, hook | placed |
| Flare boom (west) | Burns off gas | Our lattice boom, flame effect | placed |
| Quarters (north block, CT/VIP start) | Lifeboats under the accommodation | Two lifeboats on davits | placed |
| Quarters inside (CT spawn) | Living quarters, stores | The original's crates → stock crates; lockers, a table, notice board, first-aid box against walls | crates placed; rest planned |
| Middle | Process area | The original's crates → stock crates; Nuke machinery and pumps against walls, pipe bundles, valves | crates placed; rest planned |
| Machine rooms / Basement | Generators, pumps | Generators, Nuke machinery, tanks, cable drums, fluorescent tubes on the ceiling beams | planned |
| Moon pool | Drill riser to the sea floor | Riser with flanges | placed |
| Moon pool | Diving and work access | Inflatable boat on the water, hazard barrels at the edge, floor hatch | planned |
| Sea / 3D skybox | Supply traffic | Supply ship, buoys, a distant rig on the horizon | needs model |
| Rig hull | Life-saving equipment | Life rings on railings | needs model |

## Order

1. Walls and lights (lamps, vents, signs): no gameplay effect, and lights are needed for the lighting build.
2. Machinery against walls in Middle and the Basement, checked so no doorway or lane gets narrower.
3. Roof and derrick dressing (silhouettes).
4. Models that need Blender: helicopter, windsock, life rings, skybox ship and rig.

Every stock prop still needs a look before it is placed (`prop_preview` needs Blender), or an in-game look.

## Free models from outside

Where stock has nothing (helicopter, windsock, life rings, lifeboat, supply ship), free models count before making our
own: CC0 first (Poly Haven, Kenney, ambientCG for materials, CC0 models on Sketchfab), then CC-BY with credit in a
`CREDITS.md`. Every one is checked for its licence (Workshop use allows redistribution only under those), polygon
count and look before use, and comes in through ModelDoc (FBX/OBJ). Nothing is ripped from other games or Workshop
maps. Each download is asked of the owner first (file, source, size, licence).
