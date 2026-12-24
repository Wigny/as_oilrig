// Outside massing (docs/design.md §3: "decks with visible edge beams, no flush box edges"): every open roof and raised
// platform edge above the main deck gets a steel fascia, a deep channel hung just under the top with a drip lip,
// and short knee brackets under it at most 160 apart, so the 1.6 boxes read as framed steel structures from the
// deck and from the sea. Found from the original's cells: a top face open to the sky whose edge drops at least 48 to
// air. Drawn only (no collision): the fascia sits 2 under the top and 6 out, so no standing area, perch or ledge is
// added, and bullets and players meet the same 1.6 box as before.
// Usage: imported by map/build.mjs → args_massing.json.
import fs from 'node:fs';
import path from 'node:path';
import { loadCells, solidAt } from './lining.mjs';
import { MAT } from './materials.mjs';

const BEAM = MAT.structural;
const VISUAL = { physicsType: 'none' };
const MIN_TOP = -120, STEP = 8, MIN_RUN = 64, DEPTH = 14, OUT = 6, BRACKET = 160;

export function massing({ cellsPath, carved = [], skip = [] }) {
  const cells = loadCells(cellsPath, carved);
  const solid = (p) => solidAt(cells, p);
  const skipped = (p) => skip.some((b) => p.every((v, k) => v > b.mins[k] && v < b.maxs[k]));   // rooms: a landing is no roof edge
  const ops = [], seen = new Set();
  const box = (name, lo, hi) => ops.push({ op: 'add_mesh', name, shape: { shape: 'box', mins: lo.map(Math.round), maxs: hi.map(Math.round) }, material: BEAM, options: VISUAL });
  for (const c of cells) {
    const top = c.hi[2];
    if (top < MIN_TOP || !c.world) continue;
    if (!c.planes.some(({ n }) => n[2] > 0.99)) continue;   // no level top: a sloped handrail is no roof
    // The four edges of the cell's top face: [axis along, fixed axis, fixed value, outward sign]
    for (const [ax, fx, fv, s] of [[0, 1, c.lo[1], -1], [0, 1, c.hi[1], 1], [1, 0, c.lo[0], -1], [1, 0, c.hi[0], 1]]) {
      const key = `${fx}:${fv}:${top}`;
      let run = null;
      const flush = () => {
        if (run && run[1] - run[0] >= MIN_RUN) {
          const k = `${key}:${run[0]}`; if (seen.has(k)) { run = null; return; } seen.add(k);
          const lo = [0, 0, top - DEPTH], hi = [0, 0, top - 2];
          lo[ax] = run[0]; hi[ax] = run[1];
          lo[fx] = s > 0 ? fv : fv - OUT; hi[fx] = s > 0 ? fv + OUT : fv;
          box('roof fascia', lo, hi);
          const lip = [...lo], lipHi = [...hi];   // drip lip: a thin strip proud of the fascia's bottom
          lip[2] = top - DEPTH - 2; lipHi[2] = top - DEPTH;
          if (s > 0) lipHi[fx] = fv + OUT + 2; else lip[fx] = fv - OUT - 2;
          box('roof fascia lip', lip, lipHi);
          const n = Math.max(1, Math.ceil((run[1] - run[0]) / BRACKET));
          for (let i = 0; i <= n; i++) {
            const a = run[0] + 4 + (run[1] - run[0] - 8) * i / n;
            const bl = [0, 0, top - DEPTH - 20], bh = [0, 0, top - DEPTH];
            bl[ax] = a - 2; bh[ax] = a + 2;
            bl[fx] = s > 0 ? fv : fv - OUT + 1; bh[fx] = s > 0 ? fv + OUT - 1 : fv;
            box('roof fascia bracket', bl, bh);
          }
        }
        run = null;
      };
      for (let t = c.lo[ax] + STEP / 2; t < c.hi[ax]; t += STEP) {
        const q = (dz, off) => { const p = [0, 0, top + dz]; p[ax] = t; p[fx] = fv + s * off; return p; };
        const open = !solid(q(8, -4)) && !solid(q(-8, 6)) && !solid(q(-48, 6)) && !solid(q(8, 6)) && !skipped(q(-4, 6));
        if (open) { if (!run) run = [t - STEP / 2, t + STEP / 2]; else run[1] = t + STEP / 2; }
        else flush();
      }
      flush();
    }
  }
  return ops;
}

export function write(outDir, opts) {
  const ops = massing(opts);
  fs.writeFileSync(path.join(outDir, 'args_massing.json'), JSON.stringify({ package: 'massing', needs: [], operations: ops }));
  return ops.filter((o) => o.name === 'roof fascia').length;
}
