// Deploys the mode into the CS2 addon and compiles it:
//   - bundled scripts dist/*.js -> maps/scripts/as_oilrig/*.js (-> .vjs_c)
//   - every file under ../addon -> same path in the addon content folder; layouts, styles, materials, models, post-processing
//     and sound events are compiled, resource/ also goes to the game folder
//   node tools/deploy.mjs [name ...]      (default: every dist/*.js; addon files always)
// Each dist/<name>.js becomes content/csgo_addons/<addon>/maps/scripts/as_oilrig/<name>.js, which a point_script
// entity references as cs_script "maps/scripts/as_oilrig/<name>.vjs".
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { relative } from 'node:path';
import { execFileSync, execSync } from 'node:child_process';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const ADDON = process.env.CS2_ADDON ?? 'as_oilrig';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function steamPath() {
  try {
    const out = execSync('reg query "HKCU\\Software\\Valve\\Steam" /v SteamPath', { encoding: 'utf8' });
    const m = out.match(/SteamPath\s+REG_SZ\s+(.+)/);
    if (m) return m[1].trim();
  } catch { /* fall through */ }
  return 'C:/Program Files (x86)/Steam';
}

const cs2 = process.env.CS2_PATH ?? join(steamPath(), 'steamapps/common/Counter-Strike Global Offensive');
const gameBin = join(cs2, 'game/bin/win64');
const compiler = join(gameBin, 'resourcecompiler.exe');
const contentRoot = join(cs2, 'content/csgo_addons', ADDON);
const destDir = join(contentRoot, 'maps/scripts/as_oilrig');
const compiledDir = join(cs2, 'game/csgo_addons', ADDON, 'maps/scripts/as_oilrig');

const wanted = process.argv.slice(2);
const files = readdirSync(join(root, 'dist')).filter((f) => f.endsWith('.js'))
  .filter((f) => wanted.length === 0 || wanted.includes(basename(f, '.js')));
if (files.length === 0) { console.error('nothing to deploy: run npm run build first'); process.exit(1); }

mkdirSync(destDir, { recursive: true });
const targets = files.map((f) => { const d = join(destDir, f); copyFileSync(join(root, 'dist', f), d); return d; });
function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]);
}
const addonSrc = join(root, '..', 'addon');
for (const n of ['as_oilrig_radar', 'as_oilrig_lower_radar']) {   // generated, not committed; the HUD layout fails to compile without them
  if (!existsSync(join(addonSrc, 'panorama/images/overheadmaps', `${n}.psd`))) {
    console.error(`${n}.psd is missing: run dev/radar.py first (usage in its header)`);
    process.exit(1);
  }
}
// The VIP model is not in the repository (docs/decisions.md): it is put into the addon by hand and never touched here.
if (!existsSync(join(contentRoot, 'models/oilrig/vip/vip.vmdl'))) {
  console.warn(`WARNING: no VIP model in ${ADDON} (models/oilrig/vip/vip.vmdl): the VIP will show as an error model`);
}
for (const f of walk(addonSrc)) {
  const d = join(contentRoot, relative(addonSrc, f));
  mkdirSync(dirname(d), { recursive: true });
  copyFileSync(f, d);
  if (/\.(xml|css|vmat|vmdl|vpost|vsndevts)$/.test(f)) targets.push(d);   // images and includes are resolved by the compiler
  if (relative(addonSrc, f).startsWith('resource')) {                 // plain text the game reads as it is (the radar's overview)
    const g = join(cs2, 'game/csgo_addons', ADDON, relative(addonSrc, f));
    mkdirSync(dirname(g), { recursive: true });
    copyFileSync(f, g);
  }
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
  console.log(`${fresh ? 'deployed' : 'NOT COMPILED'}: maps/scripts/as_oilrig/${basename(f, '.js')}.vjs`);
  if (!fresh) process.exitCode = 1;
}
