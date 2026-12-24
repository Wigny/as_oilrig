// Deploys the mode into the CS2 addon and compiles it:
//   - bundled scripts dist/*.js -> maps/scripts/assassination/*.js (-> .vjs_c)
//   - every file under ../addon -> same path in the addon content folder; layouts, styles, materials, models
//     and sound events are compiled
//   - bot behaviour (*.kv3), which CS2 reads as text: also copied into the game folder
//   - 1.6's radio call "Protect the VIP, team", copied from the local CS 1.6 (Valve's recording: never committed)
//   node tools/deploy.mjs [name ...]      (default: every dist/*.js; addon files always)
// Each dist/<name>.js becomes content/csgo_addons/<addon>/maps/scripts/assassination/<name>.js, which a point_script
// entity references as cs_script "maps/scripts/assassination/<name>.vjs".
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { relative } from 'node:path';
import { execFileSync, execSync } from 'node:child_process';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const ADDON = process.env.CS2_ADDON ?? 'assassination_dev';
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
const destDir = join(contentRoot, 'maps/scripts/assassination');
const compiledDir = join(cs2, 'game/csgo_addons', ADDON, 'maps/scripts/assassination');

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
/** A mono 8-bit PCM WAV as 16-bit. */
function wav16(b) {
  let rate = 0, data;
  for (let i = 12; i + 8 <= b.length;) {
    const id = b.toString('latin1', i, i + 4), n = b.readUInt32LE(i + 4);
    if (id === 'fmt ') {
      if (b.readUInt16LE(i + 8) !== 1 || b.readUInt16LE(i + 10) !== 1 || b.readUInt16LE(i + 22) !== 8) throw new Error('radio/vip.wav: expected 8-bit mono PCM');
      rate = b.readUInt32LE(i + 12);
    }
    if (id === 'data') data = b.subarray(i + 8, i + 8 + n);
    i += 8 + n + (n & 1);
  }
  const out = Buffer.alloc(44 + data.length * 2);
  out.write('RIFF', 0); out.writeUInt32LE(36 + data.length * 2, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22); out.writeUInt32LE(rate, 24); out.writeUInt32LE(rate * 2, 28);
  out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(data.length * 2, 40);
  data.forEach((v, i) => out.writeInt16LE((v - 128) * 256, 44 + i * 2));
  return out;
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
// 1.6's recording is 8-bit; CS2's compiler gets 16-bit. HL_PATH: the Half-Life folder, when it is not beside CS2's.
const radioSrc = join(process.env.HL_PATH ?? join(cs2, '../Half-Life'), 'cstrike/sound/radio/vip.wav');
if (existsSync(radioSrc)) {
  const d = join(contentRoot, 'sounds/assassination/radio_vip.wav');
  mkdirSync(dirname(d), { recursive: true });
  writeFileSync(d, wav16(readFileSync(radioSrc)));
  targets.push(d);
  console.log("copied: CS 1.6's radio/vip.wav");
} else console.warn(`WARNING: no ${radioSrc}: "Protect the VIP" stays silent (install CS 1.6 or set HL_PATH)`);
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
