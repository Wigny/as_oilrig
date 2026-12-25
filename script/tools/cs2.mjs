// Where CS2 and the addon are (README, "Building").
import { execSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ADDON = process.env.CS2_ADDON ?? 'assassination_dev';
export const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function steamPath() {
  try {
    const out = execSync('reg query "HKCU\\Software\\Valve\\Steam" /v SteamPath', { encoding: 'utf8' });
    const m = out.match(/SteamPath\s+REG_SZ\s+(.+)/);
    if (m) return m[1].trim();
  } catch { /* fall through */ }
  return 'C:/Program Files (x86)/Steam';
}

export const cs2 = process.env.CS2_PATH ?? join(steamPath(), 'steamapps/common/Counter-Strike Global Offensive');
export const gameBin = join(cs2, 'game/bin/win64');
export const compiler = join(gameBin, 'resourcecompiler.exe');
