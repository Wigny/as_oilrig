// Hand-made art: what no generator should decide (cable runs, hoses, floor markings, things people left). One prefab per
// finished room, addon/maps/prefabs/e_art_<room>.vmap, edited in Hammer, or built with cs2map on a scratch map and saved with prefab_save. The build only
// places it and never writes the file, so a rebuild cannot undo hand work. Everything in it is drawn only.
// The generated rooms stay the generators' (docs/design.md §7, "Who owns what").
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

// origin: where the prefab's own zero lies in the map (cs2map prefab_save returns it; it does not change on editing).
export const ART = {
  Middle: { prefab: 'maps/prefabs/e_art_middle.vmap', origin: [-262.993, -889.23, -564] },
};

export function write(outDir, { addonDir, rooms }) {
  const used = rooms.map((r) => ART[r]).filter(Boolean);
  // `ref` carries the file's fingerprint: map_edit replays a package only when its operations change, and reads nothing else,
  // so without it an edited prefab would never reach the map.
  const operations = used.map((a) => {
    const hash = crypto.createHash('sha1').update(fs.readFileSync(path.join(addonDir, a.prefab))).digest('hex').slice(0, 12);
    return { op: 'add_prefab', ref: `art_${hash}`, prefab: a.prefab, origin: a.origin, inline: true };
  });
  fs.writeFileSync(path.join(outDir, 'args_art.json'), JSON.stringify({ package: 'art', needs: [], operations }));
  return used.length;
}
