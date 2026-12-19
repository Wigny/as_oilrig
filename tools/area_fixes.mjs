// Shape fixes from docs/gameplay-risks.md that are not part of a rebuilt area (docs/remake-plan.md, step 3).
// Each fix lists the original cells it replaces (REGIONS) and the operations that take their place.
// Usage: node tools/area_fixes.mjs <out dir>   → args_fixes.json
import fs from 'node:fs';
import path from 'node:path';

const M = {
  stair: 'materials/de_nuke/nuke_metalfloor_01.vmat',
  hazard: 'materials/props/hazardstrip001a.vmat',
  clip: 'materials/tools/toolsplayerclip.vmat',
};
const ops = [];
export const REGIONS = [];

// 1. Moon pool: a stair out of the water (deep water stops jumping; the only way out was one ladder).
// The opening is x 204..756, y -744..-416; the ledge around it is the sub-deck at -772, with a rail 40 above it.
// The stair runs along the opening's south edge from the pool floor (-1108) up to the east ledge (x 760).
ops.push({ op: 'add_mesh', name: 'moon pool stair', shape: { shape: 'stairs', mins: [300, -744, -1108], maxs: [756, -680, -772], steps: 21, rise: '+x' }, material: M.stair });
// The east rail is cut at the stair's top: the original bars are replaced by one shorter bar, leaving y -744..-680 open.
REGIONS.push({ name: 'moon pool east rail', mins: [750, -750, -740], maxs: [770, -540, -720] });
ops.push({ op: 'add_mesh', name: 'moon pool east rail', shape: { shape: 'box', mins: [756, -680, -732], maxs: [764, -416, -728] }, material: M.hazard });
ops.push({ op: 'add_mesh', name: 'moon pool east rail post', shape: { shape: 'box', mins: [756, -684, -772], maxs: [764, -676, -728] }, material: M.hazard });
ops.push({ op: 'add_mesh', name: 'moon pool east rail clip', shape: { shape: 'box', mins: [756, -680, -772], maxs: [764, -416, -708] }, material: M.clip });

export function write(outDir) {
  fs.writeFileSync(path.join(outDir, 'args_fixes.json'), JSON.stringify({ package: 'fixes', needs: [], operations: ops }));
  return ops.length;
}
if (process.argv[1] && process.argv[1].endsWith('area_fixes.mjs') && process.argv[2]) console.log(`fixes: ${write(process.argv[2])} ops`);
