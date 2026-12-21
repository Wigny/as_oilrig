// The rig's silhouette (docs/design.md §5, Derrick): a real derrick's lattice crown on the 1.6 tower's roof, the rig's
// highest point, with red aircraft-warning lights at its top and mid-height, and floodlights on it that light the main
// deck as on any working platform at night. Everything here is out of reach (the roof is 126 units over the tower's
// top floor, with no way up) and drawn only: no collision, no new perch or sightline.
// Also the helideck's windsock, outside the net.
// Usage: imported by map/build.mjs → args_silhouette.json.
import fs from 'node:fs';
import path from 'node:path';

const BEAM = 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_beams_rusted_01.vmat';
const DARK = 'materials/metal/hr_metal/hr_metal_panel_001.vmat';
const ORANGE = 'materials/mcp/rig_heli_orange/rig_heli_orange.vmat';
const WHITE = 'materials/mcp/rig_paint_white/rig_paint_white.vmat';
const FLOOD = 'models/props/de_nuke/hr_nuke/nuke_light_fixture/nuke_twin_spot.vmdl';
const VISUAL = { physicsType: 'none' };

const ROOF = 366;                          // the tower's roof (x 32..192, y -1808..-1600)
const C = [112, -1704];                    // its middle
const BASE = 82, TOP = 14, H = 700;        // crown legs: half-width at the roof and at the top, top height
const RINGS = [ROOF, 450, 540, 620, H];

export function ops() {
  const out = [];
  const tube = (r, n = 6) => Array.from({ length: n }, (_, i) => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n)]);
  const rod = (name, a, b, r) => out.push({ op: 'add_mesh', name, shape: { shape: 'extrude', profile: tube(r), start: a, end: b, caps: true }, material: BEAM, options: VISUAL });
  // Half-width of the tapering crown at height z, and its four corners there.
  const half = (z) => BASE + (TOP - BASE) * (z - ROOF) / (H - ROOF);
  const corner = (k, z) => { const h = half(z); const sx = k === 0 || k === 3 ? -1 : 1, sy = k < 2 ? -1 : 1; return [C[0] + sx * h, C[1] + sy * h, z]; };
  for (let k = 0; k < 4; k++) rod('derrick crown leg', corner(k, ROOF), corner(k, H), 3.4);
  for (let i = 1; i < RINGS.length; i++) {
    const [za, zb] = [RINGS[i - 1], RINGS[i]];
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4;
      rod('derrick crown girt', corner(k, zb), corner(n, zb), 1.8);
      rod('derrick crown brace', corner(k, za), corner(n, zb), 1.5);
      rod('derrick crown brace', corner(n, za), corner(k, zb), 1.5);
    }
  }
  // Crown block and the sheave housing on top.
  out.push({ op: 'add_mesh', name: 'derrick crown block', shape: { shape: 'box', mins: [C[0] - 22, C[1] - 22, H], maxs: [C[0] + 22, C[1] + 22, H + 14] }, material: DARK, options: VISUAL });
  out.push({ op: 'add_mesh', name: 'derrick crown sheave', shape: { shape: 'cylinder', center: C, radius: 12, z0: H + 14, z1: H + 30, sides: 12 }, material: BEAM, options: VISUAL });
  // Aircraft-warning lights: one on top, two at mid-height on opposite corners.
  const warn = (p) => {
    out.push({ op: 'add_mesh', name: 'derrick warning lamp', shape: { shape: 'box', mins: [p[0] - 3, p[1] - 3, p[2] - 3], maxs: [p[0] + 3, p[1] + 3, p[2] + 3] }, material: DARK, options: VISUAL });
    out.push({ op: 'add_light', kind: 'wall', origin: [p[0], p[1], p[2] + 5], color: [255, 36, 24], brightness: 'dim', range: 128, size: 4, shadows: false });
  };
  warn([C[0], C[1], H + 34]);
  warn(corner(0, 540).map((v, i) => v + [-6, -6, 4][i]));
  warn(corner(2, 540).map((v, i) => v + [6, 6, 4][i]));
  // Floodlights on the crown at 450, aimed down at the main deck: north-east (the T start), east and west.
  for (const [k, aim] of [[2, [400, -900, -144]], [1, [900, -1250, -144]], [3, [-420, -1250, -144]]]) {
    const p = corner(k, 450);
    const d = aim.map((v, i) => v - p[i]);
    const yaw = Math.round(Math.atan2(d[1], d[0]) * 180 / Math.PI), pitch = Math.round(Math.atan2(-d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI);
    out.push({ op: 'add_model', model: FLOOD, origin: [Math.round(p[0]), Math.round(p[1]), p[2] + 6], angles: [0, yaw, 0], keyvalues: { solid: 0 } });
    out.push({ op: 'add_light', kind: 'spot', origin: [Math.round(p[0]), Math.round(p[1]), p[2]], angles: [pitch, yaw, 0], temperature: 4300, brightness: 'bright', range: 1800, model: false });
  }
  // The helideck's windsock (required on every helideck), outside the net at the north-east chamfer, out of reach:
  // a mast from the deck structure, the sock in five orange and white bands, tapering and drooping a little downwind.
  {
    const P = [2096, -176], top = -36 + 128;
    out.push({ op: 'add_mesh', name: 'windsock mast', shape: { shape: 'cylinder', center: P, radius: 2.5, z0: -36 - 40, z1: top + 6, sides: 8 }, material: DARK, options: VISUAL });
    const dir = [-0.82, -0.57], seg = 15;
    for (let i = 0; i < 5; i++) {
      const a = [P[0] + dir[0] * (4 + seg * i), P[1] + dir[1] * (4 + seg * i), top - 2 * i];
      const b = [P[0] + dir[0] * (4 + seg * (i + 1)), P[1] + dir[1] * (4 + seg * (i + 1)), top - 2 * (i + 1)];
      out.push({ op: 'add_mesh', name: 'windsock band', shape: { shape: 'extrude', profile: tube(7.5 - 0.9 * i, 10), start: a, end: b, caps: true }, material: i % 2 ? WHITE : ORANGE, options: VISUAL });
    }
  }
  return out;
}

export function write(outDir) {
  const o = ops();
  fs.writeFileSync(path.join(outDir, 'args_silhouette.json'), JSON.stringify({ package: 'silhouette', needs: [], operations: o }));
  return o.length;
}
