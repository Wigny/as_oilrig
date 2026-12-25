// Puts the mode on Dust II for testing: compiles maps/de_dust2/vip_de_dust2.vmap, which holds only the mode's entities,
// into the addon and copies the test settings. Dust II itself is loaded from the installed CS2. Run after deploy.
import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { ADDON, compiler, cs2, gameBin, root } from './cs2.mjs';

const from = join(root, '..', 'maps/de_dust2');
const vmap = join(cs2, 'content/csgo_addons', ADDON, 'maps/vip_de_dust2.vmap');
const cfg = join(cs2, 'game/csgo_addons', ADDON, 'cfg/assassination_test.cfg');
const vpk = join(cs2, 'game/csgo_addons', ADDON, 'maps/vip_de_dust2.vpk');
for (const [a, b] of [['vip_de_dust2.vmap', vmap], ['assassination_test.cfg', cfg]]) {
  mkdirSync(dirname(b), { recursive: true });
  copyFileSync(join(from, a), b);
}
const started = Date.now();
try {
  execFileSync(compiler, ['-threads', '0', '-fshallow', '-quiet', '-i', vmap, '-world', '-phys', '-nolightmaps', '-retail', '-nop4'],
    { cwd: gameBin, encoding: 'utf8' });
} catch (e) { console.error(e.stdout ?? e.message); }
if (existsSync(vpk) && statSync(vpk).mtimeMs >= started - 1000) console.log('ready: in CS2, "map de_dust2", then "exec assassination_test"');
else { console.error('NOT COMPILED: maps/vip_de_dust2.vpk. Close CS2 and try again.'); process.exitCode = 1; }
