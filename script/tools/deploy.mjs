// Deploys the mode into the CS2 addon and compiles it:
//   - bundled scripts dist/*.js -> maps/scripts/assassination/*.js (-> .vjs_c)
//   - every file under ../addon -> same path in the addon content folder; layouts, styles, materials, models
//     and sound events are compiled
//   - bot behaviour (*.kv3), which CS2 reads as text: also copied into the game folder
//   node tools/deploy.mjs [name ...]      (default: vip_mode; addon files always)
// Each dist/<name>.js becomes content/csgo_addons/<addon>/maps/scripts/assassination/<name>.js, which a point_script
// entity references as cs_script "maps/scripts/assassination/<name>.vjs".
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { basename, dirname, join, relative } from 'node:path';
import { ADDON, compiler, cs2, gameBin, root } from './cs2.mjs';

const contentRoot = join(cs2, 'content/csgo_addons', ADDON);
const destDir = join(contentRoot, 'maps/scripts/assassination');
const compiledDir = join(cs2, 'game/csgo_addons', ADDON, 'maps/scripts/assassination');

const wanted = process.argv.length > 2 ? process.argv.slice(2) : ['vip_mode'];
const files = wanted.map((n) => `${n}.js`);
if (!files.every((f) => existsSync(join(root, 'dist', f)))) { console.error('nothing to deploy: run npm run build first'); process.exit(1); }

mkdirSync(destDir, { recursive: true });
const targets = files.map((f) => { const d = join(destDir, f); copyFileSync(join(root, 'dist', f), d); return d; });
function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]);
}
/**
 * CS2 loads one soundevents_addon.vsndevts per addon, and a map can have its own. Only the mode's events are replaced or
 * added; the map's stay as they are.
 */
function mergeSoundEvents(ours, theirs) {
  const mine = ours.replaceAll('\r\n', '\n').match(/^\tassassination\.\w+ = *\n\t\{\n[\s\S]*?^\t\}\n/gm);
  const rest = theirs.replaceAll('\r\n', '\n').replace(/^\t"?assassination\.\w+"? = *\n\t\{\n[\s\S]*?^\t\}\n/gm, '');
  const end = rest.lastIndexOf('}');
  if (!mine || end < 0) throw new Error('soundevents_addon.vsndevts: not the expected text format');
  return rest.slice(0, end) + mine.join('') + rest.slice(end);
}
const addonSrc = join(root, '..', 'addon');
for (const f of walk(addonSrc)) {
  const d = join(contentRoot, relative(addonSrc, f));
  mkdirSync(dirname(d), { recursive: true });
  if (basename(f) === 'soundevents_addon.vsndevts') {
    const compiled = join(cs2, 'game/csgo_addons', ADDON, `${relative(addonSrc, f)}_c`);
    if (existsSync(d)) writeFileSync(d, mergeSoundEvents(readFileSync(f, 'utf8'), readFileSync(d, 'utf8')));
    else if (existsSync(compiled)) {
      console.error(`${compiled} exists without its text file. Decompile it to ${d} first, or the map loses its sounds.`);
      process.exit(1);
    } else copyFileSync(f, d);
  } else copyFileSync(f, d);
  if (f.endsWith('.kv3')) {
    const g = join(cs2, 'game/csgo_addons', ADDON, relative(addonSrc, f));
    mkdirSync(dirname(g), { recursive: true });
    copyFileSync(f, g);
  }
  if (/\.(xml|css|vmat|vmdl|vsndevts)$/.test(f)) targets.push(d);   // images and includes are resolved by the compiler
  console.log(`copied: ${relative(addonSrc, f).replaceAll('\\', '/')}`);
}
const started = Date.now();
const argv = ['-threads', '0', '-nop4', '-retail'];
for (const t of targets) argv.push('-i', t);
argv.push('-f');
try {
  const log = execFileSync(compiler, argv, { cwd: gameBin, encoding: 'utf8' });
  const summary = log.split(/\r?\n/).filter((l) => /OK:|FAILED|ERROR/i.test(l));
  console.log(summary.join('\n'));
} catch (e) {
  console.error(e.stdout ?? e.message);
  process.exit(1);
}
for (const f of files) {
  const c = join(compiledDir, basename(f, '.js') + '.vjs_c');
  const fresh = existsSync(c) && statSync(c).mtimeMs >= started - 1000;
  console.log(`${fresh ? 'deployed' : 'NOT COMPILED'}: maps/scripts/assassination/${basename(f, '.js')}.vjs`);
  if (!fresh) process.exitCode = 1;
}
