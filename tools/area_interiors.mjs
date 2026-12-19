// Interiors in CS2 style, first pass (docs/remake-plan.md, step "the interiors area by area"): exposed steel beams
// under the ceilings of the tall rooms (CTSpawn, Middle, Basement, BackHall, LongHall, over the moon pool).
// Where they go was measured on the original (CZ nav areas, ceilings above them, wall-to-wall spans cast at ceiling
// height): only ceilings at least 160 above the floor, so a 12-deep beam leaves 148 and never touches a jumping
// player's head (128); and none within 64 of anything a player can stand on to jump higher. Solid, as real beams.
// Nothing of the original is replaced. Usage: imported by tools/remake.mjs → args_interiors.json.
import fs from 'node:fs';
import path from 'node:path';

const M = { beam: 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_beams_rusted_01.vmat' };
export const REGIONS = [];
const ops = [];

// [axis the beam runs along (0 = x, 1 = y), position on the other axis, from, to, ceiling height (beam top)]
const BEAMS = [
  [1, 0, -941, -385, -788], [1, 1024, -941, -385, -788], [1, 256, -112, 384, -192], [1, 512, -112, 384, -192],
  [0, -1024, -576, -88, 32], [0, 128, -112, 336, -400], [1, 0, -112, 312, -192], [1, 128, -112, 312, -192],
  [0, 0, -84, 336, -160], [1, 1152, -1136, -720, -455.241], [0, 128, -77, 335, -160], [0, 256, -77, 335, -160],
  [1, 1024, -1135, -723, -455.241], [1, 0, -80, 312, -160], [1, 128, -80, 312, -160], [1, 384, -743, -419, -772],
  [0, -640, -288, 20, -472], [1, 1152, -1133, -837, -368], [1, 0, -829, -585, 32], [1, 512, -1341, -1153, -356],
  [1, 128, -1341, -1153, -160], [0, -1152, 67, 255, -384], [0, -384, -79, 61, -288], [1, 768, -254, -130, -160],
  [0, -768, 1280, 1392, -276],
];
// Two ceiling levels close together give two parallel beams on one line: keep the longer.
const kept = [];
for (const b of [...BEAMS].sort((u, v) => (v[3] - v[2]) - (u[3] - u[2]))) {
  if (!kept.some((k) => k[0] === b[0] && k[1] === b[1] && Math.abs(k[4] - b[4]) <= 40 && k[2] < b[3] && b[2] < k[3])) kept.push(b);
}
const W = 10, H = 12, T = 2;
for (const [ax, pos, a, b, top] of kept) {
  // I-beam: two flanges and a web, as three boxes (exact, no profile orientation to get wrong)
  const span = (lo, hi, wlo, whi, z0, z1) => {
    const mins = ax === 0 ? [lo, pos + wlo, z0] : [pos + wlo, lo, z0];
    const maxs = ax === 0 ? [hi, pos + whi, z1] : [pos + whi, hi, z1];
    ops.push({ op: 'add_mesh', name: 'ceiling beam', shape: { shape: 'box', mins, maxs }, material: M.beam });
  };
  span(a, b, -W / 2, W / 2, top - T, top);
  span(a, b, -T / 2, T / 2, top - H + T, top - T);
  span(a, b, -W / 2, W / 2, top - H, top - H + T);
}

// The 1.6 crates indoors (64-unit boxes) become the stock Nuke crate, same spots and heights (they are jump spots).
// CTSpawn lower floor: three on the floor and one on top, turned 45°; Middle: two on the low platform at -456.
const CRATES = [
  ['CTSpawn crate a', 162, -68, -656, 0], ['CTSpawn crate b', 146, 12, -656, 0], ['CTSpawn crate c', 82, -20, -656, 0],
  ['CTSpawn crate top', 127, -14, -592, 45], ['Middle crate a', 8, -784, -456, 0], ['Middle crate b', -64, -760, -456, 0],
];
for (const [name, cx, cy, z, yaw] of CRATES) {
  const r = yaw ? 44 : 32;
  REGIONS.push({ name, mins: [cx - r, cy - r, z + 1], maxs: [cx + r, cy + r, z + 64] });
  ops.push({ op: 'add_model', model: 'models/props/de_nuke/crate_small.vmdl', origin: [cx, cy, z], angles: [0, yaw, 0] });
}

// The moon pool's riser (docs/real-rig-reference.md): on a real rig the drill pipe goes down through the moon pool to
// the sea floor. A riser rises from the pool floor into the block on the ledge at the shaft's north edge (x 384..512,
// y -468..-416, from -772 up), clear of the Basement above and of the stair on the south side. Solid: swimmers bump it.
{
  const [x, y] = [448, -442];
  ops.push({ op: 'add_mesh', name: 'moon pool riser', shape: { shape: 'cylinder', center: [x, y], radius: 12, z0: -1108, z1: -772, sides: 16 }, material: 'materials/mcp/rig_paint_yellow/rig_paint_yellow.vmat' });
  for (const z of [-1040, -880]) ops.push({ op: 'add_mesh', name: 'moon pool riser flange', shape: { shape: 'cylinder', center: [x, y], radius: 17, z0: z, z1: z + 6, sides: 16 }, material: 'materials/de_overpass/metal/rusty_metal_1.vmat' });
}

export function write(outDir) {
  fs.writeFileSync(path.join(outDir, 'args_interiors.json'), JSON.stringify({ package: 'interiors', needs: [], operations: ops }));
  return ops.length;
}
