// Regenerates every package of the remake map: the rebuilt areas, the fixes, and what is left of the original
// (cells inside any area's region are carved out). Then apply them all with map_edit.
// Usage: node map/build.mjs <faces.json> <cells.json> <out dir>
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const [, , facesPath, cellsPath, outDir] = process.argv;
if (!outDir) throw new Error('usage: node map/build.mjs <faces.json> <cells.json> <out dir>');

// Start empty: dressing.mjs keeps clear of every package it finds here, so one left by an earlier run would move props.
fs.mkdirSync(outDir, { recursive: true });
for (const f of fs.readdirSync(outDir)) if (/^args_.*\.json$/.test(f)) fs.rmSync(path.join(outDir, f));

const regions = [];
const helipad = await import('./areas/helipad.mjs');
regions.push(helipad.REGION);
execFileSync(process.execPath, [path.join(here, 'areas', 'helipad.mjs'), outDir], { stdio: 'inherit' });
const fixes = await import('./areas/fixes.mjs');
regions.push(...fixes.REGIONS, ...fixes.RESHAPES);
console.log(`fixes: ${fixes.write(outDir)} ops`);
const outside = await import('./areas/outside.mjs');
regions.push(...outside.REGIONS);
console.log(`outside: ${outside.write(outDir)} ops`);
const interiors = await import('./areas/interiors.mjs');
regions.push(...interiors.REGIONS);
console.log(`interiors: ${interiors.write(outDir)} ops`);
const side = await import('./areas/side.mjs');
regions.push(...side.REGIONS);
console.log(`side: ${side.write(outDir)} ops`);
const ct = await import('./areas/ctspawn.mjs');
regions.push(...ct.REGIONS);
console.log(`ctspawn: ${ct.write(outDir)} ops`);
// Areas lined from the original's cells (lining.mjs): never inside the rooms rebuilt by hand.
const { handBuilt: handRooms, wallOwner } = await import('./areas/ownership.mjs');
const { loadCells } = await import('./areas/lining.mjs');
const handBuilt = handRooms(side.REGIONS);
const carved = regions.filter((r) => !r.cell);
const owner = wallOwner(loadCells(cellsPath, carved), handBuilt);
const basement = await import('./areas/basement.mjs');
console.log(`basement: ${basement.write(outDir, { cellsPath, carved, skip: handBuilt, owner })} ops`);
const halls = await import('./areas/halls.mjs');
console.log(`halls: ${halls.write(outDir, { cellsPath, carved, skip: [...handBuilt, basement.BOX], hand: handBuilt, owner })} ops`);
const { AREAS, FINISHED } = await import('./areas/palettes.mjs');
const trim = await import('./areas/trim.mjs');
console.log(`trim: ${trim.write(outDir, { cellsPath, carved, areas: FINISHED })} pieces`);
const lamps = await import('./areas/lamps.mjs');
console.log(`lamps: ${lamps.write(outDir, { rooms: FINISHED })} ops`);
const exterior = await import('./areas/exterior.mjs');
console.log(`exterior: ${exterior.write(outDir, { cellsPath, carved, skip: [...handBuilt, ...AREAS] })} ops`);
const roofs = await import('./areas/roofs.mjs');
regions.push(...roofs.REGIONS);
console.log(`roofs: ${roofs.write(outDir)} ops`);
const massing = await import('./areas/massing.mjs');
console.log(`massing: ${massing.write(outDir, { cellsPath, carved, skip: halls.BOXES })} fascia runs`);
const seaview = await import('./areas/seaview.mjs');
console.log(`seaview: ${seaview.write(outDir)} ops`);
const silhouette = await import('./areas/silhouette.mjs');
console.log(`silhouette: ${silhouette.write(outDir)} ops`);
const sounds = await import('./areas/sounds.mjs');
console.log(`sounds: ${sounds.write(outDir)} ops`);
const sky = await import('./areas/sky.mjs');
console.log(`sky: ${sky.write(outDir)} ops`);
const lighting = await import('./areas/lighting.mjs');
console.log(`lighting: ${lighting.write(outDir)} ops`);
const storm = await import('./areas/storm.mjs');
console.log(`storm: ${storm.write(outDir)} ops`);

const replaced = path.join(outDir, 'replaced.json');
fs.writeFileSync(replaced, JSON.stringify(regions));
execFileSync(process.execPath, [path.join(here, 'original', 'ref_ops.mjs'), facesPath, cellsPath, outDir, replaced, 'original', path.join(here, 'data', 'spawn_fixes.json')], { stdio: 'inherit' });

// The kit keeps clear of the elevator, which the original's entities above place.
const kit = await import('./areas/kit.mjs');
console.log(`kit: ${kit.write(outDir, { cellsPath, carved })} pieces`);

const middle = await import('./areas/middle.mjs');
console.log(`middle: ${middle.write(outDir)}`);
const moonpool = await import('./areas/moonpool.mjs');
console.log(`moonpool: ${moonpool.write(outDir)}`);
const backhall = await import('./areas/backhall.mjs');
console.log(`backhall: ${backhall.write(outDir)}`);
const longhall = await import('./areas/longhall.mjs');
console.log(`longhall: ${longhall.write(outDir)}`);
const ramp = await import('./areas/ramp.mjs');
console.log(`ramp: ${ramp.write(outDir)}`);
const sidehall = await import('./areas/sidehall.mjs');
console.log(`sidehall: ${sidehall.write(outDir)}`);
console.log(`ctspawn: ${ct.finish(outDir)}`);

// Composed scenes, then set dressing: each reads the packages before it to keep clear of what they place.
const scenes = await import('./areas/scenes.mjs');
const factsPath = path.join(outDir, '..', '..', '..', 'src', 'cs2map', 'data', 'props', 'facts.jsonl');
console.log(`scenes: ${scenes.write(outDir, { cellsPath, carved, factsPath })} props`);
const dressing = await import('./areas/dressing.mjs');
dressing.write(outDir, { cellsPath, carved, navPath: path.join(here, '..', 'reference', 'nav_areas.json'),
  factsPath });
const fillLamps = await import('./areas/fill.mjs');
fillLamps.write(outDir, { cellsPath, carved, navPath: path.join(here, '..', 'reference', 'nav_areas.json') });
const art = await import('./areas/art.mjs');
console.log(`hand-made art: ${art.write(outDir, { addonDir: path.join(here, '..', 'addon'), rooms: FINISHED })} prefabs`);
const signs = await import('./areas/signs.mjs');
console.log(`signs: ${signs.write(outDir, { cellsPath, carved })}`);
// The finished rooms' ribbed walls, cut round whatever hangs on them.
const bulkhead = await import('./areas/bulkhead.mjs');
console.log(`bulkhead: ${bulkhead.write(outDir, { cellsPath, carved, factsPath })}`);
// Wear with a cause, from everything placed above.
const wear = await import('./areas/wear.mjs');
wear.write(outDir, { factsPath });
const gulls = await import('./areas/gulls.mjs');
console.log(`gulls: ${gulls.write(outDir)} ops`);
const { fitScales } = await import('./areas/materials.mjs');
console.log(`texture scales: ${fitScales(outDir)} meshes`);
// The 1:1 reference copy's flat colours (materials/mcp/ref_*) never belong in the remake.
for (const f of fs.readdirSync(outDir).filter((x) => /^args_/.test(x))) {
  const hit = fs.readFileSync(path.join(outDir, f), 'utf8').match(/materials\/mcp\/ref_\w+/);
  if (hit) throw new Error(`${f} uses the reference copy's ${hit[0]}`);
}
