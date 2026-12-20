// The topside buildings' cladding (docs/decisions.md 2026-12-19: not a metal box; every place distinguishable). Each
// wall of a deckhouse module that faces the open deck, a catwalk or the sea gets corrugated cladding in its building's
// colour (palettes.mjs BUILDINGS) over a rusted plinth band, with worn patches; openings stay as they are (lining.mjs
// samples the space in front). No wear decals: on sunlit rust they read as pale squares (my_notes decals-on-sunlit-rust).
// Usage: imported by map/build.mjs → args_exterior.json.
import fs from 'node:fs';
import path from 'node:path';
import { lineInteriors } from './lining.mjs';
import { buildingAt } from './palettes.mjs';

export const REGIONS = [];
// The open air around the buildings, deck to roofs, out over the sea.
const TOPSIDE = { mins: [-760, -1960, -150], maxs: [2160, 560, 420] };

export function write(outDir, { cellsPath, carved, skip }) {
  const ops = lineInteriors({ cellsPath, boxes: [TOPSIDE], skip, carved, decals: false,
    paletteAt: (front, back) => buildingAt(back)?.palette ?? null });
  fs.writeFileSync(path.join(outDir, 'args_exterior.json'), JSON.stringify({ package: 'exterior', needs: [], operations: ops }));
  return ops.length;
}
