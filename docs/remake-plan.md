# How the rig is rebuilt (milestone 2)

Decided 2026-12-19. Builds on [landmarks.md](../landmarks.md) (what must stay), [gameplay-risks.md](gameplay-risks.md)
(what gets fixed) and [art-direction.md](art-direction.md) (the look).

## 1. The reference copy: `oilrig_ref` (local only)

The original 1.6 map rebuilt 1:1 in CS2 from its BSP file, with collision, so every measurement is the original's:

- `tools/bsp_cells.mjs` walks the BSP tree. Each solid leaf is a convex cell, the same volumes MacMan's brushes made
  (1046 cells, 80 % plain boxes). Each cell face takes the texture of the visible face on it.
- `tools/bsp_extract.mjs` reads the entities. `tools/ref_ops.mjs` writes cs2map packages: one closed mesh per cell
  in a flat colour per texture family, plus spawns, the 9 ladders, the elevator and its button, the sea kill zone,
  the escape trigger, buy zones, the mode's script and HUD.
- The packages live in the MCP's local `my/maps/oilrig_ref/`. They are MacMan's geometry: **never committed and never
  released**. The map `oilrig_ref` stays out of every release.
- Result: it builds (nav: 1675 areas), loads, and the VIP mode runs on it. Scale is 1:1: CS2 and 1.6 share the 72-unit
  player and the 250 u/s run speed.

What the copy is for: tracing the remake, measuring routes and sight lines, and comparing the remake with the original
side by side from the same camera positions.

## 2. The remake: `as_oilrig`

New CS2 geometry on the original's footprint, built area by area. Each area is one cs2map package, made by a
generator in `tools/` from data in the repo (dimensions, not MacMan's files):

| Package | Area (callouts) |
|---|---|
| `structure` | Hull, legs, decks and floor plates: the rig's frame at every level |
| `ctspawn` | CTSpawn, both floors, the VIP start |
| `basement` | Basement, moon pool ledge and water, BackHall |
| `middle` | Middle, the elevator shaft and stairs, LongHall |
| `ramp` | Ramp, SideHall, Ducts |
| `side` | Side half-level, Stairwell |
| `outside` | Main deck, catwalks, crane, diagonal bridge |
| `helipad` | Helipad, helicopter, escape zone |
| `roofs` | Roofs, southwest platform, Tower and its ladder |
| `sea` | Sea, 3D skybox (supply ship, distant rig), sky, sun, fog |
| `gameplay` | Spawns, buy zones, ladders, clips, nav, the mode's entities |

Rules for every area:

- **Same footprint, heights and openings** as the reference, checked by overlaying the two maps. A change is allowed
  only for a fix listed in `gameplay-risks.md`, and is logged.
- **CS2 detail**: bevelled edges, trims, stock industrial props and materials (see `asset-survey.md`), pipes and
  railings as models with smooth clip.
- **Playable after each package**: the map builds, loads and runs the mode at every step.

## 3. Order

1. `structure` + `gameplay` as a clean block-out of the whole rig (dev materials), checked against the reference:
   routes, heights, ladders, elevator, kill zone.
2. Movement check in CS2: every jump, ladder and drop of the original's routes, crouch spaces at CS2's 54 units.
3. The fixes from `gameplay-risks.md` that change shape (T spawns, helipad approaches, vents, ladders to stairs).
4. Art, area by area, starting with the helipad (the signature), then Outside, then the interiors.
5. Sea, sky and light. Lighting builds need a ray-tracing GPU (environment item for the owner).

## 4. Open technical questions

- **Water (tested 2026-12-19 on vip_lab):** a **closed mesh volume** whose faces carry a `materials/liquids/`
  water material is real water: a player dropped from 800 units above it fell through the surface to the floor
  368 units down and kept 100 HP. A single open water face (what Valve's wiki describes, and what the MCP's
  `add_water_body` makes) only renders: the same drop killed. Valve's wiki adds that deep water stops jumping, so
  "Ensure players are able to walk out". **Moon pool decision:** a closed water volume at the original's level
  (surface −916, bottom −1108), so a fall from the deck is survived as in 1.6, plus a stair from the water up to the
  ledge next to the original ladder, so nobody is trapped (the old "bots drown" problem).
- **Helicopter:** CS2 has no stock helicopter that fits; a custom model needs Blender (environment item).
- **Elevator sound:** the original plays it even when idle; the remake ties the sound to movement.
