// Wear with a cause (docs/design.md §3): marks go where something made them, read from what the other packages placed.
// - Rust runs down the wall below whatever holds water or sweats: valves, gas meters, AC units and fans, life rings.
// - Oil and grime spread on the floor under machines, generators, drums, totes and barrels.
// The lining (lining.mjs) keeps only the wear every wall gets: grime above the kick band, dirt where floor meets wall.
// Usage: imported by map/build.mjs, last → args_wear.json.
import fs from 'node:fs';
import path from 'node:path';

const STREAKS = [
  'materials/decals/drainage_stain_01.vmat',
  'materials/decals/drainage_stain_03.vmat',
  'materials/shared_base/decals/leakage_rust_001/leakage_rust_001.vmat',
];
const OIL = 'materials/decals/dirt/dirt_dark2.vmat';
// Wall-mounted things that leak, and floor things that drip (by model file name).
const LEAKS = /transformer_valve|gas_meter|ac_street|ac_powerbox|transformer_fan|nuke_lifering|acunit/;
const DRIPS = /nuke_machinery|power_generator|ibc_1|barrel_a|barrel_group|barrel_single|cable_drum|propane_tank/;

const hash = (...v) => { let h = 2166136261; for (const c of v.join()) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };

export function wear({ pkgDir, factsPath }) {
  const facts = new Map();
  for (const l of fs.readFileSync(factsPath, 'utf8').trim().split('\n')) { const p = JSON.parse(l); facts.set(p.model, p); }
  const ops = [];
  const counts = { streaks: 0, oil: 0 };
  for (const file of fs.readdirSync(pkgDir).filter((n) => /^args_.*\.json$/.test(n) && !/^args_(wear|original0|probes)\.json$/.test(n))) {
    for (const o of JSON.parse(fs.readFileSync(path.join(pkgDir, file), 'utf8')).operations || []) {
      if (o.op !== 'add_model' || !o.origin) continue;
      const f = facts.get(o.model);
      if (!f) continue;
      const name = path.basename(o.model), yaw = (o.angles?.[1] || 0) * Math.PI / 180, [x, y, z] = o.origin;
      const r = hash(x, y, z);
      if (LEAKS.test(name) && f.lo[2] + z > -900) {
        // Facing out of the wall along the model's +x; the streak hangs from its bottom, on the wall behind it.
        const n = [Math.round(Math.cos(yaw) * 1000) / 1000, Math.round(Math.sin(yaw) * 1000) / 1000, 0];
        const back = f.lo[0];   // the model's back face, along its facing
        const length = 56 + Math.round(r * 40);
        const top = z + f.lo[2] + 4;
        ops.push({ op: 'add_decal', material: STREAKS[Math.floor(r * STREAKS.length)],
          origin: [Math.round(x + n[0] * back), Math.round(y + n[1] * back), Math.round(top - length / 2)], normal: n, size: [20 + Math.round(r * 10), length] });
        counts.streaks++;
      } else if (DRIPS.test(name)) {
        const w = Math.max(f.hi[0] - f.lo[0], f.hi[1] - f.lo[1]);
        const s = Math.round(w * (1.3 + r * 0.4));
        ops.push({ op: 'add_decal', material: OIL, origin: [Math.round(x + (r - 0.5) * 12), Math.round(y + (hash(r) - 0.5) * 12), Math.round(z + f.lo[2])], normal: [0, 0, 1], size: [s, s] });
        counts.oil++;
      }
    }
  }
  return { ops, counts };
}

export function write(outDir, opts) {
  const { ops, counts } = wear({ ...opts, pkgDir: outDir });
  fs.writeFileSync(path.join(outDir, 'args_wear.json'), JSON.stringify({ package: 'wear', needs: [], operations: ops }));
  console.log('wear:', JSON.stringify(counts));
}
