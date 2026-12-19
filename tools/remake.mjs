// Regenerates every package of the remake map: the rebuilt areas, the fixes, and what is left of the original
// (cells inside any area's region are carved out). Then apply them all with map_edit.
// Usage: node tools/remake.mjs <faces.json> <cells.json> <out dir>
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const [, , facesPath, cellsPath, outDir] = process.argv;
if (!outDir) throw new Error('usage: node tools/remake.mjs <faces.json> <cells.json> <out dir>');

const regions = [];
const helipad = await import('./area_helipad.mjs');
regions.push(helipad.REGION);
execFileSync(process.execPath, [path.join(here, 'area_helipad.mjs'), outDir], { stdio: 'inherit' });
const fixes = await import('./area_fixes.mjs');
regions.push(...fixes.REGIONS, ...fixes.RESHAPES);
console.log(`fixes: ${fixes.write(outDir)} ops`);
const outside = await import('./area_outside.mjs');
regions.push(...outside.REGIONS);
console.log(`outside: ${outside.write(outDir)} ops`);
const interiors = await import('./area_interiors.mjs');
regions.push(...interiors.REGIONS);
console.log(`interiors: ${interiors.write(outDir)} ops`);

const replaced = path.join(outDir, 'replaced.json');
fs.writeFileSync(replaced, JSON.stringify(regions));
execFileSync(process.execPath, [path.join(here, 'ref_ops.mjs'), facesPath, cellsPath, outDir, replaced, 'original', path.join(here, '..', 'data', 'spawn_fixes.json')], { stdio: 'inherit' });
