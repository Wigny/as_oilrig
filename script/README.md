# VIP mode script (cs_script, TypeScript)

The as_oilrig VIP mode is written in TypeScript and bundled into **one** ES module per entry point, because CS2 rejects relative imports at runtime. `cs_script/point_script` stays an external import, which CS2 provides.

```powershell
npm install        # once: typescript + esbuild
npm run all        # copy Valve's typings, type-check, bundle to dist/, deploy into the addon and compile
npm run deploy     # deploy only (after npm run build)
```

- `types/point_script.d.ts` is Valve's file, copied from `content/csgo_addons/cs_script_demo/maps/scripts/` by `npm run typings`. It isn't committed, since it changes with CS2 updates. Re-run the copy after a CS2 update and fix any type errors.
- `npm run deploy` (`tools/deploy.mjs`) copies `dist/<name>.js` to `maps/scripts/as_oilrig/<name>.js` in the `as_oilrig` addon and every file under `../addon/` (Panorama HUD layout and styles) to the same path in the addon, then compiles them with the Workshop Tools' resourcecompiler. A `point_script` entity runs `maps/scripts/as_oilrig/<name>.vjs`. A running CS2 hot-reloads the script.
- Entry points: `src/vip_mode.ts` (the mode) and `src/probe.ts` (API risk probes, test map only; results in `../docs/api-probes.md`).
- The rules to implement are in `../docs/mode-spec.md`; the structure follows Valve's Rush script (`../docs/prior-work.md`).
