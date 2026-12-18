# Tooling: what Claude uses to build as_oilrig, and why

Reviewed on 2026-12-18. Status: ✅ ready · ⏳ to install · ➖ deliberately skipped.

## Core

| Tool | Status | Used for |
|---|---|---|
| CS2 and CS2 Workshop Tools (Hammer 5, Material Editor, ModelDoc, Asset Browser, VConsole) | ✅ | Everything. Launch with `scripts/launch-tools.ps1`, never the launcher's buttons (they add `-gpuraytracing`, which crashes the Iris Xe GPU). |
| Intel graphics driver 32.0.101.7095 | ✅ | The 2022 driver crashed inside its Vulkan code. |
| Git, GitHub remote (Wigny/as_oilrig) | ✅ | Versioning. Commits are authored by Claude and pushed after every commit. |
| Node.js | ✅ | TypeScript build of the cs_script. The MCP also uses it for offline script checks. |
| PowerShell 7 | ✅ | Scripts, MCP setup. |

## CS2 Map MCP (github.com/Rmgs123/cs2-map-mcp): primary

**Verdict: install it, with the local patch below.** It's young (20 commits, v1.5.1, 2026-11-16), but its code is careful, and it covers almost every step of this project:

- Map and entity editing (VMAP files written directly), prefabs and FGD entity info.
- Compiling with resourcecompiler, plus static checks (`check_map`), visual checks, `route_test` and `playtest(kind="timings"/"competitive")`. These are exactly the checks `gameplay-risks.md` needs.
- Launching CS2, console commands, screenshots, crash-dump reading, and real-input playtests.
- Materials, decals, models (Blender to .vmdl), lighting builds and measurements, sounds, cs_script writing, game-mode setup, nav.
- Release packaging for the Workshop. Uploading stays manual, with you.

Review findings (source read, not only the README):

- **Blocker, patched:** `game.py` hard-coded `-gpuraytracing` on its only CS2 launch. Our patch adds a `renderer` setting (`raytracing` | `vulkan` | `dx11`). We'll use `dx11`. The patch lives on a local branch `as-oilrig-iris-xe` in `C:\Users\wigny\Workspace\cs2-map-mcp`, with a copy in `tooling/cs2-map-mcp-renderer.patch` for other PCs (`git am` it onto upstream e1be853).
- **Processes:** it kills only a CS2 that it launched itself. Restarting a hung session is opt-in, and refused while Hammer has unsaved edits. A plain CS2 game is never touched.
- **Input:** it sends real keyboard and mouse input to CS2 for playtests. With `game_focus: input_only`, the window takes focus only for those steps and gives it back. Don't use the PC during those tests.
- **Network:** the server only talks to localhost (VConsole port, and an optional status page on 127.0.0.1:8717). Setup downloads Blender and Source2Viewer-CLI only after you say yes, from official sources, with SHA-256 checks. A dependency-audit tool queries osv.dev and PyPI only when run by hand.
- **System:** no registry writes, no admin rights, no scheduled tasks, no PATH changes. Python lives in a venv inside its own folder.
- **Registration:** its setup registers Claude Code in *its own* folder's `.mcp.json`, plus Claude Desktop and Codex by default. We run it with `-Clients claude-code` only, and add the `cs2map` entry to this project's `.mcp.json` so it loads when working here.
- **Settings for this project:** `addon: as_oilrig`, `renderer: dx11`, `game_focus: input_only`, `build_priority: low`, `restart_hung_cs2: true` (only for sessions it launched), `panel: false`.

**Installed 2026-12-18.** Setup ran with `-Clients claude-code`. The patched settings load (`renderer dx11`), `status` reports CS2 and the Workshop Tools found and Source2Viewer-CLI present, and the server is registered in this project's `.mcp.json` (absolute paths, so other PCs need the same folders or an edit).

**Hard limit found by `status`: this PC can't bake lighting.** CS2's light baker needs a GPU with hardware ray tracing, and the Iris Xe has none. On this PC we build with the `fast` and `nav` presets (no baked light), which covers the block-out, scripting, bots and gameplay tests. Final lighting (`map_build full/final`, `lighting_build`) needs one of: a PC with an RTX 20-series or newer, Radeon RX 6000 or newer, or Intel Arc. That's only needed in milestone 2's art pass, not before.

## Supporting tools

| Tool | Status | Why |
|---|---|---|
| Python 3.14 (python.org, 64-bit) | ⏳ you install it | The MCP's runtime. The current `python.exe` is only the Microsoft Store placeholder. |
| Blender 4.5–5.x (Steam app 365670) | ⏳ you install it | The MCP's model pipeline: the SAR helicopter, the "56" hull plates, signature props. Steam keeps it updated. |
| Source2Viewer CLI 20.1 (ValveResourceFormat, MIT) | ⏳ via MCP setup | Decompiles Valve's Rush map and script (reference for cs_script) and stock assets for the asset survey. Also reads the old CS2 port (3104677430) for study only, never reuse. |
| TypeScript (npm, project-local) | ⏳ Claude installs it in milestone 1 | Type-checks the cs_script against Valve's `point_script.d.ts`. |
| GitHub CLI (`gh`) | optional | Lets Claude read GitHub without the browser. Not needed for pushing. |
| Hammer-MCP (EpicMorg) | ➖ | Can only read Source 2 maps, and CS2 Map MCP already does that. |
| Hammer5Tools (dertwist) | ➖ for now | Smart-prop and sound helpers. The MCP lists it as optional. Revisit during the art pass if needed. |

## Order

1. You: install Python 3.14.
2. You: install Blender from Steam.
3. Claude: run the MCP setup in dry-run mode, then you run `setup.ps1 -Apply -Clients claude-code` (it asks a few y/N questions; the answers are listed above). Claude adds the server to this project's `.mcp.json`.
4. You: restart this Claude session so the `cs2map` tools load. Claude then runs `status` and starts milestone 1.
