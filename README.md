# CS2 Assassination

The **Assassination (VIP) mode** of Counter-Strike 1.6, rebuilt for Counter-Strike 2 in `cs_script`. One CT is the VIP
and must reach the rescue helicopter; the Terrorists must kill the VIP first.

The mode is meant to run on many maps. It is a script, a HUD, a VIP agent, a helicopter and two sounds, attached to a map
by a small file of entities, so the map itself is not edited.

**Status:** in development, not published. The mode works in game. The first map is not chosen yet: see
[the plan](docs/decisions.md#plan).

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
| `script/` | The mode in TypeScript. `src/vip_mode.ts` is the entry; `rules.ts` holds the rules, `constants.ts` the entity names, `weapons.ts` what the VIP may hold, `hud.ts`, `helicopter.ts` and `bots.ts` their parts; `probe.ts` tests the script API and is not part of the mode (`npm run probe`). `tools/` copies Valve's typings and deploys to CS2 |
| `addon/` | Files CS2 loads, in the folders CS2 expects: `panorama/` (HUD), `models/assassination/` and `materials/assassination/` (VIP agent, helicopter textures), `scripts/ai/assassination/` (bot behaviour), `soundevents/` |
| `art/` | Source of our own art: `helicopter.py`, the Blender script that makes the helicopter, its textures and its flight |
| `maps/de_dust2/` | The mode's entities and settings for testing on Dust II (below). Nothing of Dust II itself |
| `docs/` | The documents above |

Everything the mode adds to CS2 is named `assassination`. Each map's entity file and settings go in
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
| `CS2_ADDON` | To deploy into another addon. If it has its own `soundevents_addon.vsndevts`, that must be there as text: deploy adds the mode's events to it |
| `CS2_PATH` | CS2 is not in Steam's main library |
| `HL_PATH` | Half-Life is not beside CS2. The radio call "Protect the VIP, team" is copied from the installed CS 1.6 (Valve's recording, not in this repository); without it the mode runs silently |

## Trying it

A clone can be played on **Dust II**, which comes with CS2. It is a test place, not the mode's map: the VIP starts with the CTs and
escapes at the Ts' usual start, and the Ts start in the middle.

1. In Steam, turn on the **Workshop Tools** DLC of CS2, and install [Node.js](https://nodejs.org). CS2 must be closed.
2. Clone the repository, then in `script/`:

   ```powershell
   npm install
   ```

   ```powershell
   npm run all
   ```

   ```powershell
   npm run test-map
   ```

   The last one ends with `ready`. `npm run all` takes a minute or two.
3. Start CS2 with the addon. Change the path if CS2 is elsewhere:

   ```powershell
   & "C:\Program Files (x86)\Steam\steamapps\common\Counter-Strike Global Offensive\game\bin\win64\cs2.exe" -addon assassination_dev -tools -steam -retail -gpuraytracing -novid +sv_steamauth_enforce 0
   ```
4. In the console:

   ```
   map de_dust2
   ```

   When the map has loaded:

   ```
   exec assassination_test
   ```

   Run `exec` once per map load: a second time would load the entities twice.
5. Pick a team. Nine bots join and play the objective. **As the only person on the CTs you are the VIP** from the next round on:
   reach the zone marked on the radar. On the Ts, or as a spectator, a bot is the VIP.

`vip_status` in the console prints the mode's state. After changing the script, `npm run build` and `npm run deploy` update a running game.

What a clone lacks: the helicopter's model (built apart, next paragraph; the test place has no helicopter) and, without CS 1.6 installed,
the radio call. To attach the mode to another map, see [docs/mode.md](docs/mode.md#attaching-the-mode-to-a-map).

**The helicopter** is built apart, with Blender 5.3 and [cs2-map-mcp](https://github.com/Rmgs123/cs2-map-mcp): set its addon to
`assassination_dev`, copy `art/helicopter.py` under its `my/` folder and run `actor_build` with the name
`assassination_helicopter`.

## Credits

- The rules are those of CS 1.6's Assassination maps. The project began with **MacMan**'s as_oilrig; none of its geometry or
  textures is here.
- The VIP is a CS2 agent reworked into the 1.6 VIP's outfit. It derives from Valve's model and textures, which stay Valve's.
- The helicopter is our own model of a Wessex-type rescue helicopter.
- Valve's Rush script and OrelStealth's VIP Revamped were studied; nothing of them is in this repository.
