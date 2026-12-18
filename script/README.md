# VIP mode script (cs_script, TypeScript)

The as_oilrig VIP mode is written in TypeScript and bundled into **one** ES module, because CS2 rejects relative imports at runtime. `cs_script/point_script` stays an external import, which CS2 provides.

```powershell
npm install        # once: typescript + esbuild
npm run all        # copy Valve's typings from the CS2 install, type-check, bundle -> dist/vip_mode.js
```

- `types/point_script.d.ts` is Valve's file, copied from `content/csgo_addons/cs_script_demo/maps/scripts/` by `npm run typings`. It isn't committed, since it changes with CS2 updates. Re-run the copy after a CS2 update and fix any type errors.
- Deploy (Claude, through CS2 Map MCP): `script_write(name="vip_mode", code=<dist/vip_mode.js>)`. This compiles to `maps/scripts/mcp/vip_mode.vjs` in the `as_oilrig` addon, where a `point_script` entity runs it.
- The rules to implement are in `../docs/mode-spec.md`.

Verified 2026-12-18 on the test map `vip_lab`. The bundle loads, and `OnRoundStart` and `OnPlayerReset` fire. Console output:

```
AS_OILRIG vip_mode: player reset team=3
AS_OILRIG vip_mode: round started
```
