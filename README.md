# CS2 Assassination

The **Assassination (VIP) mode** of Counter-Strike 1.6, rebuilt for Counter-Strike 2 in `cs_script`. One CT is the VIP
and must reach the rescue helicopter; the Terrorists must kill the VIP first.

The mode is meant to run on many maps. It is a script, a HUD, a VIP agent, a helicopter and two sounds, attached to a map
by a small file of entities, so the map itself is not edited.

**Status:** in development, not published. The mode works in game. The first map is not chosen yet: see
[the plan](docs/decisions.md#plan).

This repository was `as_oilrig` until 2026-12-24: a remake of the CS 1.6 map with this mode in it. The map was dropped and
the mode kept. [Why](docs/decisions.md#why-the-map-was-dropped), and [what went wrong](docs/lessons.md). The map's last
state is commit `e14caed`.

## Documents

| File | What it holds |
|---|---|
| [docs/mode.md](docs/mode.md) | The mode: rules, round flow, HUD, sounds, how to attach it to a map, what the CS2 script API can and can't do, tests |
| [docs/decisions.md](docs/decisions.md) | The plan, why the map was dropped, the working rules, and what was decided and why |
| [docs/lessons.md](docs/lessons.md) | Claude's limits and mistakes on this project, and what to do instead |
| [CLAUDE.md](CLAUDE.md) | The short rules Claude reads at the start of every session |

## Repository

Files are grouped by what they are for:

| Folder | Contents |
|---|---|
| `script/` | The mode in TypeScript. `src/vip_mode.ts` is the entry; `rules.ts` holds the rules, `constants.ts` the entity names, `weapons.ts` what the VIP may hold, `hud.ts` and `helicopter.ts` their parts; `probe.ts` tests the script API. `tools/` copies Valve's typings and deploys to CS2 |
| `addon/` | Files CS2 loads, in the folders CS2 expects: `panorama/` (HUD), `models/assassination/` and `materials/assassination/` (VIP agent, helicopter textures), `soundevents/` |
| `art/` | Source of our own art: `helicopter.py`, the Blender script that makes the helicopter, its textures and its flight |
| `docs/` | The documents above |

Everything the mode adds to CS2 is named `assassination`. When a map is chosen, its entity file and settings go in
`maps/<map name>/`.

## Building

Needs CS2 with the Workshop Tools, and Node.js. In `script/`:

```powershell
npm install
```

```powershell
npm run all
```

`npm run all` copies Valve's typings (not committed: they change with CS2), type-checks, bundles, then copies `dist/` and
`addon/` into the CS2 addon `assassination_dev` and compiles them. A running CS2 hot-reloads the script. `npm run deploy`
repeats only the last step.

| Variable | When to set it |
|---|---|
| `CS2_ADDON` | To deploy into another addon. It must not hold its own `soundevents_addon.vsndevts`: deploy overwrites that file |
| `CS2_PATH` | CS2 is not in Steam's main library |
| `HL_PATH` | Half-Life is not beside CS2. The radio call "Protect the VIP, team" is copied from the installed CS 1.6 (Valve's recording, not in this repository); without it the mode runs silently |

**The helicopter** is built apart, with Blender 5.3 and [cs2-map-mcp](https://github.com/Rmgs123/cs2-map-mcp): set its addon to
`assassination_dev`, copy `art/helicopter.py` under its `my/` folder and run `actor_build` with the name
`assassination_helicopter`.

## Credits

- The rules are those of CS 1.6's Assassination maps. The project began with **MacMan**'s as_oilrig; none of its geometry or
  textures is here.
- The VIP is a CS2 agent reworked into the 1.6 VIP's outfit. It derives from Valve's model and textures, which stay Valve's.
- The helicopter is our own model of a Wessex-type rescue helicopter.
- Valve's Rush script and OrelStealth's VIP Revamped were studied; nothing of them is in this repository.
