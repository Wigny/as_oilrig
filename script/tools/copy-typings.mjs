// Copies Valve's cs_script typings from the local CS2 install into script/types/.
// They are Valve's file and change with CS2 updates, so they are not committed: run `npm run typings`.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { cs2, root } from './cs2.mjs';

const src = join(cs2, 'content/csgo_addons/cs_script_demo/maps/scripts/point_script.d.ts');
if (!existsSync(src)) {
  console.error(`point_script.d.ts not found at ${src}. Install the CS2 Workshop Tools, or set CS2_PATH.`);
  process.exit(1);
}
const dest = join(root, 'types', 'point_script.d.ts');
mkdirSync(dirname(dest), { recursive: true });
copyFileSync(src, dest);
console.log(`copied ${src} -> ${dest}`);
