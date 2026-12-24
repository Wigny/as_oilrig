// Copies Valve's cs_script typings from the local CS2 install into script/types/.
// They are Valve's file and change with CS2 updates, so they are not committed: run `npm run typings`.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

function steamPath() {
  try {
    const out = execSync('reg query "HKCU\\Software\\Valve\\Steam" /v SteamPath', { encoding: 'utf8' });
    const m = out.match(/SteamPath\s+REG_SZ\s+(.+)/);
    if (m) return m[1].trim();
  } catch { /* fall through */ }
  return 'C:/Program Files (x86)/Steam';
}

const src = join(process.env.CS2_PATH ?? join(steamPath(), 'steamapps/common/Counter-Strike Global Offensive'),
  'content/csgo_addons/cs_script_demo/maps/scripts/point_script.d.ts');
if (!existsSync(src)) {
  console.error(`point_script.d.ts not found at ${src}. Install the CS2 Workshop Tools, or set CS2_PATH.`);
  process.exit(1);
}
const dest = join(dirname(fileURLToPath(import.meta.url)), '..', 'types', 'point_script.d.ts');
mkdirSync(dirname(dest), { recursive: true });
copyFileSync(src, dest);
console.log(`copied ${src} -> ${dest}`);
