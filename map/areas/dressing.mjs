// Set dressing: no room left empty (docs/design.md §5). Every wall that a walkable floor runs along gets props in the
// theme of its place: panels, boxes, signs, clocks and plans mounted on it everywhere; lockers, cabinets and shelves
// standing against it only where the room stays wide; machinery and drums only in the corners of big rooms.
// Gameplay rules: everything stands flush to a solid wall (no gap to get stuck in), never in front of a doorway or
// opening, never near a spawn, ladder, button, the elevator or another prop, and a standing prop leaves at least 136
// of open floor in front of it (machinery 256). Nothing is placed in the open.
// The walls are found from the walkable floor: each nav area's edge that has a solid wall just beyond it.
// Usage: imported by map/build.mjs → args_dressing.json.
import fs from 'node:fs';
import path from 'node:path';
import { loadCells, solidAt } from './lining.mjs';

const N = 'models/props/de_nuke/hr_nuke/';
// Each kit item: model; back = local x of its back face (it faces local +x); w, d, h = width (local y), depth, height;
// yc = local y of its middle; lz = local z of its bottom; m = its bottom above the floor (mounted items); kind:
// wall (mounted), stand (on the floor against the wall), corner (big, corners only).
const K = {
  panelBig: { model: N + 'nuke_electric_panel/nuke_electric_panel01_big.vmdl', back: 0, w: 29, d: 11, h: 79, lz: -39, m: 20, kind: 'wall' },
  panel: { model: N + 'nuke_electric_panel/nuke_electric_panel01.vmdl', back: 0, w: 23, d: 9, h: 61, lz: -30, m: 34, kind: 'wall' },
  panelSmall: { model: N + 'nuke_electric_panel/nuke_electric_panel02.vmdl', back: 0, w: 21, d: 9, h: 29, lz: -14, m: 52, kind: 'wall' },
  powerbox: { model: N + 'transformer_yard_powerbox/transformer_yard_powerbox.vmdl', back: 0, w: 33, d: 17, h: 57, lz: -29, m: 24, kind: 'wall' },
  acbox: { model: N + 'nuke_roof_ac/ac_powerbox_small.vmdl', back: 0, w: 21, d: 7, h: 26, yc: -4, lz: -13, m: 56, kind: 'wall' },
  buttons: { model: N + 'control_room_displays/control_room_buttons_1x1.vmdl', back: 0, w: 34, d: 7, h: 34, lz: -17, m: 40, kind: 'wall' },
  clock: { model: N + 'nuke_clock/nuke_clock.vmdl', back: 0, w: 33, d: 2, h: 33, lz: -16, m: 86, kind: 'wall' },
  caution: { model: N + 'signs/sign_caution_001.vmdl', back: 0, w: 32, d: 1, h: 12, lz: -6, m: 70, kind: 'wall' },
  authorised: { model: N + 'signs/sign_authorised_personel_001.vmdl', back: 0, w: 32, d: 1, h: 12, lz: -6, m: 70, kind: 'wall' },
  firstAid: { model: N + 'signs/sign_first_aid_001.vmdl', back: 0, w: 12, d: 1, h: 16, lz: -8, m: 66, kind: 'wall' },
  extinguisher: { model: N + 'nuke_fire_extinguisher/nuke_fire_extinguisher.vmdl', back: -4, w: 14, d: 8, h: 29, lz: -14, m: 26, kind: 'wall' },
  fuse: { model: 'models/de_overpass/overpass_fuse_box/overpass_fuse_box_01a.vmdl', back: 0, w: 32, d: 8, h: 22, yc: -7, lz: -11, m: 46, kind: 'wall' },
  fuseTall: { model: 'models/de_overpass/overpass_fuse_box/overpass_fuse_box_07a.vmdl', back: 0, w: 29, d: 8, h: 33, yc: 6.5, lz: -18, m: 38, kind: 'wall' },
  plans: { model: 'models/props/de_train/hr_t/blue_prints/blue_prints01.vmdl', back: 0, w: 30, d: 1, h: 20, lz: -10, m: 54, kind: 'wall' },
  plans2: { model: 'models/props/de_train/hr_t/blue_prints/blue_prints02.vmdl', back: 0, w: 30, d: 1, h: 20, lz: -10, m: 54, kind: 'wall' },
  lockers: { model: N + 'nuke_locker/nuke_lockers_row.vmdl', back: -10, w: 64, d: 24, h: 96, lz: 0, kind: 'stand' },
  locker: { model: N + 'nuke_locker/nuke_lockers_single.vmdl', back: -10, w: 16, d: 23, h: 96, lz: 0, kind: 'stand' },
  lockerOpen: { model: N + 'nuke_locker/nuke_lockers_single_open.vmdl', back: -10, w: 16, d: 25, h: 96, lz: 0, kind: 'stand' },
  cabinet: { model: N + 'nuke_file_cabinet/nuke_file_cabinet_closed.vmdl', back: -12, w: 41, d: 25, h: 95, lz: 0, kind: 'stand' },
  computer: { model: N + 'nuke_computer/nuke_supercomputer_02.vmdl', back: -16, w: 48, d: 32, h: 96, lz: 0, kind: 'stand' },
  snacks: { model: N + 'nuke_vending_machine/nuke_snack_machine.vmdl', back: 0, w: 64, d: 33, h: 107, lz: 0, kind: 'stand' },
  shelf: { model: 'models/de_overpass/industrial/industrial_shelf/industrial_shelf_1.vmdl', back: -16, w: 66, d: 30, h: 80, lz: 0, kind: 'stand' },
  bin: { model: N + 'nuke_recycling_bins/nuke_recycling_bin_01.vmdl', back: -17, w: 39, d: 34, h: 48, lz: 0, kind: 'stand' },
  barrel: { model: 'models/props/de_train/hr_t/barrel_a/barrel_a.vmdl', back: -18, w: 36, d: 36, h: 50, lz: 0, kind: 'stand' },
  machine: { model: N + 'nuke_machinery/nuke_machinery_01.vmdl', back: -31, w: 62, d: 62, h: 78, lz: 0, kind: 'corner' },
  drum: { model: 'models/generic/cable_drum_kit_01/cable_drum_01.vmdl', back: -26, w: 68, d: 52, h: 68, lz: 0, kind: 'corner' },
  generator: { model: 'models/de_overpass/construction/power_generator/power_generator_1.vmdl', back: -40, w: 58, d: 69, h: 51, lz: 0, kind: 'corner' },
};

// Themes by nav place; the order is the pick weight (earlier items come up more).
const MECH = ['powerbox', 'panelBig', 'panel', 'fuseTall', 'caution', 'extinguisher', 'buttons', 'acbox'];
const THEMES = {
  Middle: { wall: MECH, stand: ['computer', 'cabinet', 'shelf'], corner: ['machine', 'drum'] },
  Basement: { wall: ['powerbox', 'panel', 'fuse', 'caution', 'acbox', 'extinguisher'], stand: ['shelf', 'barrel', 'bin'], corner: ['machine', 'generator', 'drum'] },
  BackHall: { wall: ['fuse', 'fuseTall', 'panelSmall', 'plans', 'extinguisher', 'caution'], stand: ['lockers', 'shelf', 'locker'] },
  LongHall: { wall: ['panel', 'plans', 'panelSmall', 'clock', 'authorised', 'extinguisher', 'plans2', 'firstAid'], stand: ['cabinet', 'lockers', 'computer'] },
  SideHall: { wall: ['plans', 'clock', 'firstAid', 'panelSmall', 'extinguisher', 'plans2'], stand: ['lockers', 'lockerOpen', 'cabinet', 'snacks'] },
  CTSpawn: { wall: ['clock', 'firstAid', 'plans', 'authorised', 'extinguisher', 'plans2'], stand: ['lockers', 'snacks', 'cabinet'] },
  Side: { wall: ['powerbox', 'panel', 'caution', 'fuse', 'extinguisher'], stand: ['shelf', 'barrel'], corner: ['drum', 'generator'] },
  Ramp: { wall: ['caution', 'fuse', 'extinguisher', 'panelSmall'] },
  Stairwell: { wall: ['caution', 'extinguisher', 'fuse'] },
  Tower: { wall: ['fuse', 'caution', 'extinguisher'] },
};

const hash = (...v) => { let h = 2166136261; for (const c of v.join()) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
const LINING = 3;          // lining panels stand this far off the original walls
const LANE = { wall: 64, stand: 136, corner: 224 };

export const WHY = {};
const why = (k, r) => { WHY[k + ':' + r] = (WHY[k + ':' + r] || 0) + 1; };
export function dressing({ cellsPath, carved = [], navPath, pkgDir, factsPath = null }) {
  const cells = loadCells(cellsPath, carved);
  const nav = JSON.parse(fs.readFileSync(navPath, 'utf8'));
  const facts = new Map();
  if (factsPath && fs.existsSync(factsPath)) for (const l of fs.readFileSync(factsPath, 'utf8').trim().split('\n')) { const p = JSON.parse(l); facts.set(p.model, p); }
  for (const k of Object.values(K)) if (facts.size && !facts.has(k.model)) throw new Error('dressing: unknown model ' + k.model);

  // Obstacles: what is already placed or must stay clear, as boxes [lo, hi].
  const blocked = [];
  const grow = (lo, hi, g) => [lo.map((v, i) => v - (i < 2 ? g : 0)), hi.map((v, i) => v + (i < 2 ? g : 0))];
  for (const f of fs.readdirSync(pkgDir).filter((f) => /^args_.*\.json$/.test(f) && f !== 'args_dressing.json')) {
    for (const o of JSON.parse(fs.readFileSync(path.join(pkgDir, f), 'utf8')).operations || []) {
      if (o.op === 'add_model' && o.origin) {
        const p = facts.get(o.model), r = p ? Math.max(...[0, 1].flatMap((k) => [Math.abs(p.lo[k]), Math.abs(p.hi[k])])) : 24;
        const z0 = o.origin[2] + (p ? p.lo[2] : -24), z1 = o.origin[2] + (p ? p.hi[2] : 48);
        blocked.push(grow([o.origin[0] - r, o.origin[1] - r, z0], [o.origin[0] + r, o.origin[1] + r, z1], 8));
      } else if (o.op === 'add_entity' && /^info_player/.test(o.classname)) blocked.push(grow([o.origin[0] - 16, o.origin[1] - 16, o.origin[2] - 8], [o.origin[0] + 16, o.origin[1] + 16, o.origin[2] + 72], 56));
      else if (o.op === 'add_light') blocked.push(grow(o.origin.map((v) => v - 12), o.origin.map((v) => v + 12), 0));
      else if (['add_ladder', 'add_button'].includes(o.op)) blocked.push(grow(o.mins, o.maxs, 48));
      else if (o.op === 'add_mover') blocked.push(grow([o.mins[0], o.mins[1], -99999], [o.maxs[0], o.maxs[1], 99999], 24));
      else if (o.op === 'add_brush_entity' && o.classname === 'trigger_multiple') blocked.push(grow(o.shape.mins, o.shape.maxs, 16));
    }
  }
  const overlaps = (lo, hi) => blocked.some(([a, b]) => lo[0] < b[0] && hi[0] > a[0] && lo[1] < b[1] && hi[1] > a[1] && lo[2] < b[2] && hi[2] > a[2]);

  const zAt = (a, x, y) => a.lo[2];   // the reference nav's areas here are flat
  const onNav = (x, y, z) => nav.areas.some((a) => x >= a.lo[0] - 20 && x <= a.hi[0] + 20 && y >= a.lo[1] - 20 && y <= a.hi[1] + 20 && Math.abs(a.lo[2] - z) < 10);
  const ops = [];
  const counts = {};
  for (const A of nav.areas) {
    const place = nav.places[A.place - 1];
    const T = THEMES[place];
    if (!T || Math.abs(A.neZ - A.swZ) > 2) continue;
    const fz = zAt(A);
    for (const [ax, sign] of [[0, 1], [0, -1], [1, 1], [1, -1]]) {
      const ux = 1 - ax, edge = sign > 0 ? A.hi[ax] : A.lo[ax];
      // Points on this side: (u, offset from the edge outward, z).
      const P = (u, t, z) => { const p = [0, 0, z]; p[ax] = edge + sign * t; p[ux] = u; return p; };
      const wallAt = (u) => { for (let t = 0; t <= 40; t += 2) if (solidAt(cells, P(u, t, fz + 40))) { let s = t; while (s > 0 && solidAt(cells, P(u, s - 1, fz + 40))) s--; return s; } return null; };
      // Slots along the edge, walking in steps; each placed item takes its width plus a gap.
      for (let u = A.lo[ux] + 8; u <= A.hi[ux] - 8;) {
        const t = wallAt(u);
        if (t === null) { u += 16; continue; }
        const plane = edge + sign * t;
        const r = hash(place, ax, sign, Math.round(plane), Math.round(u));
        // Pick: corners first where the wall turns, then standing items, else a mounted one; some slots stay bare.
        const at = (uu, off, z) => { const p = [0, 0, z]; p[ax] = plane - sign * off; p[ux] = uu; return p; };
        const lane = (() => { let s = 0; while (s < 1200 && !solidAt(cells, at(u, s + 4, fz + 48))) s += 8; return s; })();
        const tries = [];
        const sideWall = (uu) => solidAt(cells, at(uu, 24, fz + 40));
        if (T.corner && (sideWall(u - 44) || sideWall(u + 44))) tries.push(T.corner[Math.floor(r * T.corner.length)]);
        if (T.stand && r < 0.45) tries.push(T.stand[Math.floor((r / 0.45) ** 1.5 * T.stand.length)]);
        if (r < 0.8) tries.push(T.wall[Math.floor(((r * 7.3) % 1) ** 1.6 * T.wall.length)]);
        let placed = null;
        for (const key of tries) {
          const k = K[key];
          if (lane < k.d + LANE[k.kind] + LINING) { why(k.kind, 'lane'); continue; }
          // For a corner item, slide it into the corner.
          let uc = u + k.w / 2;
          if (k.kind === 'corner') { if (sideWall(u - 44)) { let e = u; while (!sideWall(e - 1) && e > u - 44) e--; uc = e + k.w / 2 + 2; } else { let e = u; while (!sideWall(e + 1) && e < u + 44) e++; uc = e - k.w / 2 - 2; } }
          const ua = uc - k.w / 2, ub = uc + k.w / 2;
          const z0 = fz + (k.kind === 'wall' ? k.m : 0), z1 = z0 + k.h;
          // Solid wall behind the whole item (no doorway or opening), 16 more on each side for standing items.
          const pad = k.kind === 'wall' ? 4 : 16;
          let ok = true;
          for (let uu = ua - pad; uu <= ub + pad && ok; uu += 8) for (let z = Math.max(z0, fz + 8); z <= Math.min(z1, fz + 100) && ok; z += 12) if (!solidAt(cells, at(uu, -3, z))) ok = false;
          if (!ok) { why(k.kind, 'wall'); continue; }
          // Open space where the item goes, floor under a standing item.
          const d = k.d + LINING;
          for (let uu = ua; uu <= ub && ok; uu += 8) for (let o = 2; o <= d && ok; o += 6) for (const z of [z0 + 4, (z0 + z1) / 2, z1 - 2]) if (solidAt(cells, at(uu, o, z))) ok = false;
          if (!ok) { why(k.kind, 'open'); continue; }
          if (k.kind !== 'wall' && ![[ua, 4], [ub, 4], [ua, d], [ub, d]].every(([uu, o]) => { const p = at(uu, o, fz); return onNav(p[0], p[1], fz); })) { why(k.kind, 'nav'); continue; }
          const c1 = at(ua, 0, z0), c2 = at(ub, d, z1);
          const lo = [0, 1, 2].map((i) => Math.min(c1[i], c2[i])), hi = [0, 1, 2].map((i) => Math.max(c1[i], c2[i]));
          if (overlaps(lo, hi)) { why(k.kind, 'blocked'); continue; }
          placed = { k, key, uc, lo, hi };
          break;
        }
        if (!placed) { u += 16; continue; }
        const { k, uc } = placed;
        const yaw = ax === 0 ? (sign > 0 ? 180 : 0) : (sign > 0 ? 270 : 90);   // facing back into the room
        const o = at(uc, LINING + (k.d <= 2 ? 1.5 : 0) - k.back, fz + (k.kind === 'wall' ? k.m : 0) - k.lz);
        // Shift along the wall for models whose middle is off their origin (yc), in the model's local y.
        if (k.yc) { const ly = [-Math.sin(yaw * Math.PI / 180), Math.cos(yaw * Math.PI / 180)]; o[0] -= ly[0] * k.yc; o[1] -= ly[1] * k.yc; }
        ops.push({ op: 'add_model', model: k.model, origin: o.map((v) => Math.round(v * 10) / 10), angles: [0, yaw, 0] });
        blocked.push(grow(placed.lo, placed.hi, k.kind === 'wall' ? 12 : 20));
        counts[place] = (counts[place] || 0) + 1;
        u = placed.uc + k.w / 2 + 24 + Math.floor(hash(r) * 120);
      }
    }
  }
  return { ops, counts };
}

export function write(outDir, opts) {
  const { ops, counts } = dressing({ ...opts, pkgDir: outDir });
  fs.writeFileSync(path.join(outDir, 'args_dressing.json'), JSON.stringify({ package: 'dressing', needs: [], operations: ops }));
  console.log('dressing:', ops.length, 'props', JSON.stringify(counts));
}
