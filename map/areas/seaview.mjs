// What a rig sees from its rails (docs/design.md §4): a platform supply vessel standing off to the east-south-east,
// lit by the low sun, and three navigation buoys nearer in. Built 1:1 in the world, not in a 3D skybox: the world's
// sea and haze reach 14000, so at ~9000 the ship sits on the same sea, in the same haze; a skybox ship would sit past
// the world sea's edge with no water or fog that matches (decisions.md 2026-12-21). No stock ship exists, so the
// vessel is a few prisms in the classic supply-ship shape: bridge forward over a raised forecastle, a long low cargo
// deck aft with containers and pipe stacks, a mast with its lights. Drawn only, far below and beyond any play.
// Usage: imported by map/build.mjs → args_seaview.json.
import fs from 'node:fs';
import path from 'node:path';

const SEA = -918;
const PAINT = {
  hull: 'materials/mcp/rig_heli_orange/rig_heli_orange.vmat',
  white: 'materials/mcp/rig_paint_white/rig_paint_white.vmat',
  yellow: 'materials/mcp/rig_paint_yellow/rig_paint_yellow.vmat',
  steel: 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_beams_rusted_01.vmat',
  deck: 'materials/de_cache/metal/ch2_metal_diamondplate_rust_dust_blend.vmat',
};
const VISUAL = { physicsType: 'none' };

export function ops() {
  const out = [];
  // The ship's frame: origin, heading (bow direction, degrees). Local x runs stern→bow, y to port.
  const O = [8500, -4750], H = 62 * Math.PI / 180;
  const W = ([x, y]) => [Math.round(O[0] + x * Math.cos(H) - y * Math.sin(H)), Math.round(O[1] + x * Math.sin(H) + y * Math.cos(H))];
  const prism = (name, poly, z0, z1, mat) => out.push({ op: 'add_mesh', name, shape: { shape: 'prism', polygon: poly.map(W), z0: SEA + z0, z1: SEA + z1 }, material: mat, options: VISUAL });
  const block = (name, x0, x1, y0, y1, z0, z1, mat) => prism(name, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0, z1, mat);
  const L = 3150, B = 360;   // length, half-beam
  // Hull: a square stern, parallel body, a raked bow to a point; freeboard 250 aft, raised forecastle forward.
  const hullPlan = [[0, -B], [2300, -B], [2900, -B * 0.55], [L, 0], [2900, B * 0.55], [2300, B], [0, B]];
  prism('supply ship hull', hullPlan, -120, 250, PAINT.hull);
  block('supply ship boot top', 0, 2300, -B - 4, B + 4, -10, 40, PAINT.steel);
  prism('supply ship forecastle', [[2050, -B], [2300, -B], [2900, -B * 0.55], [L, 0], [2900, B * 0.55], [2300, B], [2050, B]], 250, 470, PAINT.hull);
  block('supply ship cargo deck', 0, 2050, -B + 30, B - 30, 250, 258, PAINT.deck);
  block('supply ship bulwark', 0, 2050, -B, -B + 30, 250, 330, PAINT.hull);
  block('supply ship bulwark', 0, 2050, B - 30, B, 250, 330, PAINT.hull);
  // Superstructure over the forecastle: three white decks stepping back, the bridge on top with a dark window band.
  block('supply ship accommodation', 2080, 2520, -B + 40, B - 40, 470, 690, PAINT.white);
  block('supply ship accommodation', 2120, 2480, -B + 60, B - 60, 690, 880, PAINT.white);
  block('supply ship bridge', 2160, 2500, -B - 20, B + 20, 880, 1040, PAINT.white);
  block('supply ship bridge windows', 2500, 2508, -B - 10, B + 10, 940, 1010, PAINT.steel);
  block('supply ship bridge roof', 2150, 2510, -B - 30, B + 30, 1040, 1056, PAINT.steel);
  // Mast on the bridge roof, its lights: masthead white, a red and a green at the bridge wings.
  block('supply ship mast', 2300, 2320, -10, 10, 1056, 1400, PAINT.yellow);
  block('supply ship mast yard', 2300, 2320, -110, 110, 1300, 1316, PAINT.yellow);
  const lamp = (p, color, z) => { const [x, y] = W(p); out.push({ op: 'add_light', kind: 'wall', origin: [x, y, SEA + z], color, brightness: 'dim', range: 200, size: 10, shadows: false }); };
  lamp([2310, 0], [255, 244, 220], 1412);
  lamp([2330, -B - 24], [255, 40, 30], 1000);
  lamp([2330, B + 24], [40, 255, 80], 1000);
  // Cargo: two rows of containers and a stack of pipe bundles on the aft deck, a crane by the superstructure.
  const box20 = 236, h = 102, w = 96;
  [[200, -200, PAINT.yellow], [200 + box20 + 10, -200, PAINT.white], [200, -200 + w + 6, PAINT.white], [720, 140, PAINT.yellow],
    [720 + box20 + 10, 140, PAINT.yellow], [720, 140 - w - 6, PAINT.white], [200, -200, PAINT.yellow, 1]]
    .forEach(([x, y, m, up]) => block('supply ship container', x, x + box20, y, y + w, 258 + (up ? h : 0), 258 + h + (up ? h : 0), m));
  for (let i = 0; i < 4; i++) block('supply ship pipe bundle', 1300, 1900, -260 + i * 60, -210 + i * 60, 258, 300 + (i % 2) * 30, PAINT.steel);
  block('supply ship crane post', 1960, 2010, 220, 270, 258, 640, PAINT.yellow);
  const [cx, cy] = W([1985, 245]), [tx, ty] = W([1500, 120]);
  out.push({ op: 'add_mesh', name: 'supply ship crane jib', shape: { shape: 'extrude', profile: [[-10, -10], [10, -10], [10, 10], [-10, 10]], start: [cx, cy, SEA + 630], end: [tx, ty, SEA + 760], caps: true }, material: PAINT.yellow, options: VISUAL });
  // Navigation buoys: a yellow float, a tripod cage, a top mark and an amber lamp; nearer in, around the rig.
  for (const [bx, by] of [[3100, 900], [-2200, -2900], [2600, -3300]]) {
    out.push({ op: 'add_mesh', name: 'buoy float', shape: { shape: 'cylinder', center: [bx, by], radius: 30, z0: SEA - 20, z1: SEA + 26, sides: 12 }, material: PAINT.yellow, options: VISUAL });
    out.push({ op: 'add_mesh', name: 'buoy deck', shape: { shape: 'cylinder', center: [bx, by], radius: 34, z0: SEA + 26, z1: SEA + 30, sides: 12 }, material: PAINT.steel, options: VISUAL });
    for (let k = 0; k < 3; k++) {
      const a = (2 * Math.PI * k) / 3;
      out.push({ op: 'add_mesh', name: 'buoy cage leg', shape: { shape: 'extrude', profile: [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]], start: [bx + 24 * Math.cos(a), by + 24 * Math.sin(a), SEA + 30], end: [bx + 4 * Math.cos(a), by + 4 * Math.sin(a), SEA + 104], caps: true }, material: PAINT.yellow, options: VISUAL });
    }
    out.push({ op: 'add_mesh', name: 'buoy top mark', shape: { shape: 'box', mins: [bx - 9, by - 2, SEA + 104], maxs: [bx + 9, by + 2, SEA + 122] }, material: PAINT.yellow, options: VISUAL });
    out.push({ op: 'add_light', kind: 'wall', origin: [bx, by, SEA + 128], color: [255, 170, 40], brightness: 'dim', range: 96, size: 3, shadows: false });
  }
  return out;
}

export function write(outDir) {
  const o = ops();
  fs.writeFileSync(path.join(outDir, 'args_seaview.json'), JSON.stringify({ package: 'seaview', needs: [], operations: o }));
  return o.length;
}
