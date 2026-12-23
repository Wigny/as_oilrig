// Turns the original's geometry into cs2map map_edit packages for oilrig_ref, a 1:1 playable reference copy of
// CS 1.6 as_oilrig (local only: it is MacMan's geometry, never committed or released).
// Geometry: the convex solid cells from bsp_cells.mjs, one closed mesh each, every face with a flat-colour
// material for its texture family. Entities (from bsp_extract.mjs): spawns, ladders, elevator, sea kill zone,
// escape trigger, buy zones, the mode's script and HUD.
// The remake (as_oilrig) starts from the same cells; an area rebuilt in CS2 lists its box in <replaced.json>
// ([{name, mins, maxs}]) and the original cells whose centre lies in it are left out.
// [spawn_fixes.json] (map/data/) moves T spawns for the remake (docs/design.md §2 (Ts spawn next to CTs)).
// Usage: node map/original/ref_ops.mjs <faces.json> <cells.json> <out dir> [replaced.json] [package prefix] [spawn_fixes.json]
import fs from 'node:fs';
import path from 'node:path';
import { areaAt, AREAS, CEILING, deckAt, DECKS, ROOF } from '../areas/palettes.mjs';
import { MAT, flatColour, uvOf } from '../areas/materials.mjs';
import { loadCells } from '../areas/lining.mjs';
import { columns, handBuilt, wallOwner } from '../areas/ownership.mjs';

const [, , facesPath, cellsPath, outDir, replacedPath, prefix = 'world', spawnFixPath] = process.argv;
const spawnFix = spawnFixPath ? JSON.parse(fs.readFileSync(spawnFixPath, 'utf8')) : { remove_t: [], add_t: [] };
const changes = replacedPath ? JSON.parse(fs.readFileSync(replacedPath, 'utf8')) : [];
// Entries with `cell` reshape one box cell of the original (new bounds, same face materials); the others carve a region.
const reshapes = changes.filter((c) => c.cell);
const replaced = changes.filter((c) => !c.cell);
let reshaped = 0;
const data = JSON.parse(fs.readFileSync(facesPath, 'utf8'));
const cellModels = JSON.parse(fs.readFileSync(cellsPath, 'utf8'));
const OPS_PER_PACKAGE = 5000;

const FAMILY = [
  [/^tshull[89]|^tshull1|^tshull2|^tsshutters/, 'ref_hull_light'],
  [/^tshull[45]|^\{ladder/, 'ref_hull_dark'],
  [/^tsnoskd|^tsnoswim/, 'ref_deck'],
  [/^tsflrgrt|^tsbgvent|^tsvent/, 'ref_grate'],
  [/^tscaution/, 'ref_caution'],
  [/^tsibeam|^tscables/, 'ref_beam'],
  [/^tsplainred|^c3a2a/, 'ref_red'],
  [/^tscprflr|^tsoily/, 'ref_rust'],
  [/^tsroof|^tsrfgrvl/, 'ref_roof'],
  [/^tsmoss|^tssptsmss/, 'ref_moss'],
  [/^tscrte/, 'ref_crate'],
  [/^crete/, 'ref_concrete'],
  [/^duct|^babtech_ceil/, 'ref_duct'],
  [/light/, 'ref_light'],
  [/^glass/, 'ref_glass'],
  [/^!water/, 'ref_water'],
];
// Each family's stock CS2 material (docs/assets.md), where no area palette repaints it (palettes.mjs).
// The reference copy keeps the flat colours (prefix "world"), so the two can be told apart.
const STOCK = {
  ref_hull_light: MAT.hullPanel,
  ref_hull_dark: MAT.structural,
  ref_deck: MAT.deckPlate,
  ref_grate: MAT.grating,
  ref_caution: MAT.hazardStripe,
  ref_beam: MAT.structural,
  ref_red: MAT.wallBare,
  ref_rust: MAT.deckPlateWet,
  ref_roof: MAT.roof,
  ref_moss: MAT.rusted,
  ref_concrete: MAT.cement,
  ref_duct: MAT.duct,
  ref_tech: MAT.wallPanel,
  ref_crate: MAT.deckPlate,   // platform tops under crates that are models now
  ref_light: MAT.lampFace,
  ref_glass: MAT.hullPanel,   // four faces of the Tower's lamp posts
  ref_water: MAT.rusted,   // the moon pool basin's walls under water
};
const textured = prefix !== 'world';
const famOf = (tex) => (FAMILY.find(([re]) => re.test(tex === 'aaatrigger' ? 'tsroof' : tex)) || [, 'ref_tech'])[1];
// Families an area repaints (palettes.mjs): its walls and its floors; grates, caution trims, beams, lights, glass,
// crates and ducts keep their own look everywhere.
const AREA_WALL = new Set(['ref_hull_light', 'ref_hull_dark', 'ref_moss', 'ref_tech', 'ref_red', 'ref_rust']);
const AREA_FLOOR = new Set(['ref_rust', 'ref_deck', 'ref_concrete', 'ref_hull_light', 'ref_hull_dark', 'ref_moss', 'ref_tech', 'ref_red']);
// Ceilings: every family but the grates, caution trims, lamps and ducts. No floor tread overhead.
const AREA_CEILING = new Set([...AREA_FLOOR, 'ref_beam', 'ref_roof']);
const owner = textured ? wallOwner(loadCells(cellsPath, replaced), handBuilt(replaced.filter((r) => /^side/i.test(r.name || '')))) : null;
const wholeColumns = textured ? columns(loadCells(cellsPath, replaced)) : [];
let repainted = 0, blended = 0, meshN = 0;
const SPLASH = -700;   // waves and spray reach the steel up to here
const AREA_MATS = new Set([...AREAS.flatMap((a) => [a.walls, a.floor]), ...DECKS.map((d) => d.floor), ROOF]);
const areaFace = (fc) => AREA_MATS.has(fc.material);
const material = (texIn) => {
  let tex = texIn;
  if (tex === 'nodraw') return MAT.nodraw;
  // 1.6 bug (docs/design.md §1): the tower roof's top face is textured aaatrigger and shows pink; it gets the roof.
  if (tex === 'aaatrigger') tex = 'tsroof';
  // 1.6 sealed the map in sky brushes, with blocks under the hull. A CS2 sky face shows the sky texture, black below
  // the horizon, so they hid the sea as black boxes. CS2 draws env_sky behind everything: they become invisible, still
  // solid like 1.6's sky walls.
  if (tex === 'sky') return MAT.nodraw;
  const fam = FAMILY.find(([re]) => re.test(tex));
  const name = fam ? fam[1] : 'ref_tech';
  if (textured && STOCK[name]) return STOCK[name];
  if (name === 'ref_concrete') return flatColour('ref_roof');
  return flatColour(name);
};

const BRUSH_AS_GEOMETRY = new Set(['func_wall', 'func_illusionary', 'func_water']);
const ents = data.entities.match(/\{[^}]*\}/g).map((t) => Object.fromEntries([...t.matchAll(/"([^"]*)" "([^"]*)"/g)].map((m) => [m[1], m[2]])));
const modelEnt = {};
for (const e of ents) if (e.model?.startsWith('*')) modelEnt[+e.model.slice(1)] = e;

// ---- geometry: one closed mesh per convex cell ----
const ops = [];
let skipped = 0;
let carved = 0;
let underSky = 0;
for (const g of cellModels) {
  g.cells.forEach((cell, i) => {
    const vertices = [];
    const index = new Map();
    const key = (v) => v.map((x) => Math.round(x * 100)).join(',');
    const faces = [];
    // The moon pool's basin hangs below the hull into the sea (to z -1172, x -832..1392, y -1392..-80); 1.6 never drew
    // its outside (sky or nodraw). Seen from the water now, those faces get the basin's own steel: a caisson in the sea.
    const cellTop = Math.max(...cell.flatMap((f) => f.v.map((v) => v[2])));
    const xs = cell.flatMap((f) => f.v.map((v) => v[0])), ys = cell.flatMap((f) => f.v.map((v) => v[1]));
    const inBasin = Math.min(...xs) >= -840 && Math.max(...xs) <= 1400 && Math.min(...ys) >= -1400 && Math.max(...ys) <= -70;
    const basin = g.classname === 'worldspawn' && inBasin && cellTop <= -640 && cell.some((f) => f.tex !== 'sky' && f.tex !== 'nodraw');
    for (const f of cell) {
      const ring = [];
      for (const v of f.v) {
        const k = key(v);
        if (!index.has(k)) { index.set(k, vertices.length); vertices.push(v); }
        const id = index.get(k);
        if (ring[ring.length - 1] !== id) ring.push(id);
      }
      if (ring.length > 1 && ring[0] === ring[ring.length - 1]) ring.pop();
      // Water: every face of the volume carries a water material, which makes it real water in CS2
      // (falls survived, as in 1.6); a lone water face would only render (docs/design.md §7).
      const mat = g.kind === 'water' ? MAT.moonPoolWater   // the sea seen indoors
        : basin && (f.tex === 'sky' || f.tex === 'nodraw') ? MAT.rusted : material(f.tex);
      let fmat = mat;
      // In an area with its own palette, the face takes the area's wall or floor (the space in front decides).
      if (textured && ring.length >= 3 && g.kind !== 'water' && g.classname === 'worldspawn') {
        const P = ring.map((k) => vertices[k]);
        const sub = (a, b) => a.map((x, k) => x - b[k]);
        const a = sub(P[1], P[0]), b = sub(P[2], P[0]);
        let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
        const l = Math.hypot(...n) || 1; n = n.map((x) => x / l);
        const fc = [0, 1, 2].map((k) => P.reduce((t, v) => t + v[k], 0) / P.length);
        const cc = [0, 1, 2].map((k) => cell.flatMap((ff) => ff.v).reduce((t, v) => t + v[k], 0) / cell.flatMap((ff) => ff.v).length);
        if (n.reduce((t, x, k) => t + x * (fc[k] - cc[k]), 0) < 0) n = n.map((x) => -x);
        const ar = areaAt(fc.map((x, k) => x + n[k] * 8));
        const fam = famOf(f.tex);
        if (ar && n[2] > 0.7 && (AREA_FLOOR.has(fam) || (ar.plated && /grat/.test(f.tex + fam + mat)))) fmat = ar.floor;
        else if (ar && Math.abs(n[2]) < 0.3 && AREA_WALL.has(fam)) {
          const ax = Math.abs(n[0]) > 0.999 ? 0 : Math.abs(n[1]) > 0.999 ? 1 : -1;
          fmat = ((ax >= 0 && owner(ax, Math.sign(n[ax]), P[0][ax], fc[1 - ax], fc[2])) || ar).walls;
        }
        // Overhead, and the undersides of stairs and ramps. Topside only above the deck, and any tread: the hull's bottom stays bare steel.
        else if (n[2] < -0.3 && f.tex !== 'sky' && f.tex !== 'nodraw' && (ar || fc[2] > -140 || fam === 'ref_deck') && AREA_CEILING.has(fam)) fmat = ar ? ar.ceiling : CEILING;
        else if (ar && n[2] >= 0.3 && n[2] <= 0.7 && AREA_WALL.has(fam)) fmat = ar.walls;   // steep slopes read as walls
        // Topside: floors at deck level take their deck's plate; tops higher up are roofs (1.6 used hull and gravel
        // textures for both), painted roof metal with rusted patches.
        else if (!ar && n[2] > 0.7 && fc[2] < -100 && AREA_FLOOR.has(fam) && deckAt(fc.map((x, k) => x + n[k] * 8))) fmat = deckAt(fc.map((x, k) => x + n[k] * 8)).floor;
        else if (!ar && n[2] > 0.7 && fc[2] >= -40 && (fam === 'ref_roof' || fam === 'ref_hull_light' || fam === 'ref_hull_dark')) fmat = ROOF;
        // Painted steel by default; bare rust only in the splash zone. A walked floor outside the areas is deck plate.
        if (fmat === MAT.darkSteel || fmat === MAT.structural || fmat === MAT.rusted) {
          if (fc[2] < SPLASH) fmat = MAT.rusted;
          else if (n[2] > 0.7 && fam !== 'ref_beam') fmat = MAT.deckPlate;
          else if (fmat === MAT.rusted) fmat = MAT.structural;
        }
        if (fmat !== mat) repainted++;
      }
      if (ring.length >= 3) faces.push({ vertices: ring, material: fmat, ...(textured ? { uv: { mode: 'world', ...(uvOf(fmat) ?? {}) } } : {}) });
    }
    if (faces.length < 4) { skipped++; return; }
    const lo = [0, 1, 2].map((k) => Math.min(...vertices.map((v) => v[k])));
    const hi = [0, 1, 2].map((k) => Math.max(...vertices.map((v) => v[k])));
    if (wholeColumns.some((c) => [0, 1, 2].every((k) => Math.abs(c.lo[k] - lo[k]) < 0.6 && Math.abs(c.hi[k] - hi[k]) < 0.6)))
      for (const fc of faces) if (!/tools/.test(fc.material)) { fc.material = MAT.structural; fc.uv = { mode: 'world', ...uvOf(MAT.structural) }; }
    // 1.6's sky blocks under the hull, below the sea kill planes (z -640): nobody reaches them, and CS2 cuts the sea
    // surface (map/areas/sky.mjs) where it passes inside a solid, which showed as black holes at the waterline.
    if (g.classname === 'worldspawn' && hi[2] <= -640 && cell.every((f) => f.tex === 'sky' || f.tex === 'nodraw') && cell.some((f) => f.tex === 'sky')) { underSky++; return; }
    const near = (a, b) => [0, 1, 2].every((k) => Math.abs(a[k] - b[k]) < 0.6);
    const rs = g.classname === 'worldspawn' && reshapes.find((r) => near(lo, r.cell[0]) && near(hi, r.cell[1]));
    if (rs) {
      if (vertices.length !== 8) throw new Error(`reshape ${rs.name}: cell is not a box`);
      for (const v of vertices) for (let k = 0; k < 3; k++) v[k] = Math.abs(v[k] - lo[k]) < 0.6 ? rs.to[0][k] : rs.to[1][k];
      rs.done = (rs.done ?? 0) + 1; reshaped++;
    }
    const centre = [0, 1, 2].map((k) => vertices.reduce((a, v) => a + v[k], 0) / vertices.length);
    if (replaced.some((r) => [0, 1, 2].every((k) => centre[k] >= r.mins[k] && centre[k] <= r.maxs[k]))) { carved++; return; }
    const op = { op: 'add_mesh', name: `ref ${g.classname} ${g.model}.${i}`, shape: { shape: 'mesh', solid: true, vertices, faces } };
    if (g.kind === 'visual') op.options = { physicsType: 'none' };
    // Worn patches on the area palettes' blend faces (vertex paint; a floor gets no "bottom" fade, it is all bottom).
    const worn = faces.map((fc, k) => (/_blend|blend_/.test(fc.material) && areaFace(fc, vertices) ? k : -1)).filter((k) => k >= 0);
    if (worn.length) {
      op.ref = `cell${meshN++}`;
      const flat = worn.some((k) => faces[k].vertices.every((v) => Math.abs(vertices[v][2] - vertices[faces[k].vertices[0]][2]) < 0.5));
      ops.push(op, { op: 'paint_blend', id: '@' + op.ref, faces: worn, cell: 64, rule: flat ? ['corners', 'noise'] : ['bottom', 'corners', 'noise'], radius: 96, seed: meshN });
      blended++;
    } else ops.push(op);
  });
}
fs.mkdirSync(outDir, { recursive: true });
const packages = [];
const save = () => { packages.length = 0; for (let i = 0; i * OPS_PER_PACKAGE < ops.length; i++) {
  const name = `${prefix}${i}`;
  fs.writeFileSync(path.join(outDir, `args_${name}.json`), JSON.stringify({ package: name, needs: [], operations: ops.slice(i * OPS_PER_PACKAGE, (i + 1) * OPS_PER_PACKAGE) }));
  packages.push(name);
} };
save();
const meshCount = ops.filter((o) => o.op === 'add_mesh').length;
// ---- entities ----
const eops = [];
const box = (m) => ({ mins: m.mins.map(Math.round), maxs: m.maxs.map(Math.round) });
const origin = (e, dz = 0) => e.origin.split(' ').map(Number).map((v, i) => (i === 2 ? v + dz : v));

for (const e of ents) {
  if (e.classname === 'info_player_start') eops.push({ op: 'add_entity', classname: 'info_player_counterterrorist', origin: origin(e, -36 + 8), angles: [0, 270, 0] });
  if (e.classname === 'info_player_deathmatch' && spawnFix.remove_t.some((r) => Math.hypot(...origin(e, -36).map((v, i) => v - r.at[i])) < 4)) continue;
  if (e.classname === 'info_player_deathmatch') eops.push({ op: 'add_entity', classname: 'info_player_terrorist', origin: origin(e, -36 + 8), angles: [0, 90, 0] });
}
// 1.6 volume mins (x, y) of ladders with 32 or less in front of the 1.6 volume: the corridor ladder west of Middle
// (a ceiling edge) and the Tower's tall ladder (its shaft's south wall). Found by walking all nine (2026-12-21).
const THIN_LADDERS = [[-108, -352], [44, -1768]];
// A ladder volume as a polyhedron: the ladder surface on its front face (outward direction `front`) and its top (a
// climber rises over the top edge onto the floor, as with the all-faces box: with a plain top the climber hangs just
// under a floor flush with it and catches its lip), invisible solid on the other four. Faces are counter-clockwise seen from outside.
// What players see of a ladder: Nuke's modules and wall brackets, standing where the original had a flat plate with a ladder
// painted on it. That plate stays as invisible collision. base: the plate's front, where the climb volume starts.
const NUKE_LADDER = 'models/props/de_nuke/hr_nuke/metal_ladder_001/metal_ladder_001_';
function ladderModels(mins, maxs, thin, low, plate) {
  const at = (z) => { const p = [(mins[0] + maxs[0]) / 2, (mins[1] + maxs[1]) / 2, z]; p[thin] = low ? mins[thin] : maxs[thin]; return p; };
  const yaw = thin === 0 ? (low ? 0 : 180) : low ? 90 : 270;
  const put = (part, z) => eops.push({ op: 'add_model', model: `${NUKE_LADDER}${part}.vmdl`, origin: at(z), angles: [0, yaw, 0], keyvalues: { solid: 0 } });
  let z = mins[2];
  for (const size of [256, 128, 64, 32, 16]) while (maxs[2] - z >= size) { put(size, z); z += size; }
  const n = Math.max(1, Math.round((z - mins[2] - 48) / 112));
  for (let i = 0; i <= n; i++) put('wall_support_small', Math.round(mins[2] + 20 + ((z - mins[2] - 44) * i) / n));
  const cells = ops.filter((o) => o.name?.startsWith(`ref func_wall ${plate}.`));
  if (!cells.length) throw new Error(`ladder at ${mins}: no plate`);
  for (const o of cells) for (const f of o.shape.faces) { f.material = MAT.invisible; delete f.uv; }
}
function ladderVolume([x0, y0, z0], [x1, y1, z1], front) {
  const vertices = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
  const faces = { '-z': [0, 3, 2, 1], '+z': [4, 5, 6, 7], '-y': [0, 1, 5, 4], '+x': [1, 2, 6, 5], '+y': [2, 3, 7, 6], '-x': [3, 0, 4, 7] };
  const sides = Object.keys(faces);
  return { shape: 'polyhedron', vertices, faces: sides.map((k) => faces[k]),
    face_materials: sides.map((k) => (k === front || k === '+z' ? MAT.invisibleLadder : MAT.invisible)) };
}
// A trigger in its true outline: the convex hull, seen from above, of its brush's corners. Two of the sea's kill volumes are
// cut along the hull's slanted walls; as boxes, one reached into the BackHall and killed whoever walked in its corner.
function outline(m) {
  const pts = [...new Set(Object.values(m.groups).flat().flatMap((f) => f.v.map((v) => v.slice(0, 2).map((x) => Math.round(x)).join())))].map((s) => s.split(',').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => { const h = []; for (const p of list) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(p); } return h.slice(0, -1); };
  return [...half(pts), ...half([...pts].reverse())];   // counter-clockwise from above
}
for (const [mi, e] of Object.entries(modelEnt)) {
  const m = data.models[+mi];
  const b = box(m);
  if (e.classname === 'func_ladder') {
    // The GoldSrc ladder volume is 4 deep, against a func_wall carrying the ladder texture. Find that wall,
    // then make a 12-deep climb volume standing out of it.
    const thin = [0, 1].reduce((a, i) => (b.maxs[i] - b.mins[i] < b.maxs[a] - b.mins[a] ? i : a), 0);
    const wall = Object.entries(modelEnt).map(([i, w]) => ({ i, w, m: data.models[+i] })).find(({ w, m: wm }) => w.classname === 'func_wall'
      && [0, 1, 2].every((i) => i === thin || (wm.mins[i] < b.maxs[i] && wm.maxs[i] > b.mins[i]))
      && (Math.abs(wm.maxs[thin] - b.mins[thin]) < 1 || Math.abs(wm.mins[thin] - b.maxs[thin]) < 1));
    const wallLow = wall ? Math.abs(wall.m.maxs[thin] - b.mins[thin]) < 1 : true;
    const mins = [...b.mins], maxs = [...b.maxs];
    // 12 deep, except where a wall or a ceiling edge stands 32 in front of the 1.6 volume: there a 12-deep volume
    // leaves the climber less than its 32 width and it cannot stand at the ladder or rise. Those are 2 deep (1.6's ladder
    // volume was not solid, CS2's is: even 4 leaves the Tower shaft exactly 32, with no play).
    const depth = THIN_LADDERS.some(([x, y]) => b.mins[0] === x && b.mins[1] === y) ? 2 : 12;
    if (wallLow) maxs[thin] = mins[thin] + depth; else mins[thin] = maxs[thin] - depth;
    // The ladder surface goes on the climbable (front) face only, invisible solid on the other five. add_ladder puts it
    // on all six, and the nav builder then takes the box's +x (or -y) face as the front whatever the wall: ladders
    // facing -x or +y were linked on their wall side ("Unconnected ladder", the Side duct ladder). Measured on a test
    // map: the same ladder links once only its front carries the surface (docs/decisions.md, 2026-12-21).
    eops.push({ op: 'add_mesh', name: 'ladder', shape: ladderVolume(mins, maxs, `${wallLow ? '+' : '-'}${'xy'[thin]}`) });
    ladderModels(mins, maxs, thin, wallLow, wall?.i);
  }
  if (e.classname === 'trigger_hurt') {
    const ring = outline(m), n = ring.length, corners = ring.every(([x, y]) => [b.mins[0], b.maxs[0]].includes(x) && [b.mins[1], b.maxs[1]].includes(y));
    if (corners) eops.push({ op: 'add_zone', kind: 'hurt', mins: b.mins, maxs: b.maxs, params: { damage: 1000 } });
    else eops.push({ op: 'add_brush_entity', classname: 'trigger_hurt', material: MAT.trigger, keyvalues: { targetname: `hurt_sea_${mi}`, spawnflags: '1', StartDisabled: '0', damage: '1000', damagetype: '0' },
      shape: { shape: 'polyhedron', vertices: [...ring.map((p) => [...p, b.mins[2]]), ...ring.map((p) => [...p, b.maxs[2]])],
        faces: [ring.map((_, i) => n - 1 - i), ring.map((_, i) => n + i), ...ring.map((_, i) => [i, (i + 1) % n, n + ((i + 1) % n), n + i])] } });
  }
  if (e.classname === 'func_vip_safetyzone') {
    eops.push({ op: 'add_brush_entity', classname: 'trigger_multiple', shape: { shape: 'box', ...b }, material: MAT.trigger, keyvalues: { targetname: 'vip_escape', spawnflags: '1', wait: '0.1' } });
    eops.push({ op: 'add_entity', classname: 'radar_element', origin: [(b.mins[0] + b.maxs[0]) / 2, (b.mins[1] + b.maxs[1]) / 2, b.mins[2] + 8], keyvalues: { targetname: 'vip_escape_radar', element_type: '0', element_color: '6', team_filter: '0' } });
  }
  if (e.classname === 'func_door' && e.targetname === 'elevator') {
    // GoldSrc: "starts open", moves down (angle -2) by height - lip = 507; rests at the lower deck, the button
    // sends it up, it waits 5 s and comes back. Here the mover starts at the bottom and goes up.
    const travel = (b.maxs[2] - b.mins[2]) - Number(e.lip);
    const mins = [b.mins[0], b.mins[1], b.mins[2] - travel], maxs = [b.maxs[0], b.maxs[1], b.maxs[2] - travel];
    // The car gets the stairs' checker plate (without a material the mover was the grey dev texture).
    eops.push({ op: 'add_mover', targetname: 'elevator', mins, maxs, to: [0, 0, travel], speed: Number(e.speed), call: 'script', texture: MAT.deckPlate });   // add_mover reads 'texture'
  }
  if (e.classname === 'func_button' && e.targetname === 'elvbtnl') {
    // The mode script runs the cycle (mode/src/elevator.ts): 1.6 timing, the motor sound only while moving, and it backs
    // off from a player under the car instead of pinning them.
    eops.push({ op: 'add_button', targetname: 'elvbtnl', mins: b.mins, maxs: [b.maxs[0], b.maxs[1] + 5, b.maxs[2]],   // out through the wall's lining
      texture: MAT.invisible,   // what players see is the call panel over it (scenes.mjs)
      wait: 1, targets: [
      { name: 'vip_mode_script', input: 'RunScriptInput', param: 'elevator_call' },
    ] });
  }
}
for (const a of spawnFix.add_t) eops.push({ op: 'add_entity', classname: 'info_player_terrorist', origin: [a.at[0], a.at[1], a.at[2] + 8], angles: [0, a.yaw, 0] });
// Buy zones: 1.6 gives one around each team's spawns when the map has none.
const spawnBox = (cls) => eops.filter((o) => o.classname === cls).map((o) => o.origin);
const ct = spawnBox('info_player_counterterrorist');
for (const zband of [[-660, -560], [-400, -280]]) {
  const pts = ct.filter((p) => p[2] > zband[0] && p[2] < zband[1]);
  const lo = [Math.min(...pts.map((p) => p[0])) - 128, Math.min(...pts.map((p) => p[1])) - 128, zband[0]];
  const hi = [Math.max(...pts.map((p) => p[0])) + 128, Math.max(...pts.map((p) => p[1])) + 128, zband[0] + 160];
  eops.push({ op: 'add_brush_entity', classname: 'func_buyzone', shape: { shape: 'box', mins: lo, maxs: hi }, material: MAT.trigger, keyvalues: { TeamNum: '3' } });
}
for (const p of spawnBox('info_player_terrorist')) {
  eops.push({ op: 'add_brush_entity', classname: 'func_buyzone', shape: { shape: 'box', mins: [p[0] - 128, p[1] - 128, p[2] - 16], maxs: [p[0] + 128, p[1] + 128, p[2] + 144] }, material: MAT.trigger, keyvalues: { TeamNum: '2' } });
}
// The mode.
eops.push({ op: 'add_entity', classname: 'point_script', origin: [144, 104, -300], keyvalues: { targetname: 'vip_mode_script', cs_script: 'maps/scripts/as_oilrig/vip_mode.vjs' } });
eops.push({ op: 'add_entity', classname: 'custom_hud_layout', origin: [160, 104, -300], keyvalues: { targetname: 'as_oilrig_hud', layout: 'panorama/layout/custom_game/as_oilrig_hud.vxml', observable: '1' } });
// Nav seeds on each main level.
for (const p of [[200, 0, -655], [150, 100, -383], [700, -700, -143], [1700, -500, -35], [400, -600, 65]]) eops.push({ op: 'add_entity', classname: 'point_nav_walkable', origin: p });
// Entities inside a rebuilt area belong to that area's package (e.g. the escape zone to "helipad").
const inReplaced = (p) => replaced.some((r) => [0, 1, 2].every((k) => p[k] >= r.mins[k] && p[k] <= r.maxs[k]));
const centreOf = (o) => o.origin ?? (o.shape?.vertices ? [0, 1, 2].map((k) => (Math.min(...o.shape.vertices.map((v) => v[k])) + Math.max(...o.shape.vertices.map((v) => v[k]))) / 2)
  : o.shape ? [0, 1, 2].map((k) => (o.shape.mins[k] + o.shape.maxs[k]) / 2) : o.mins ? [0, 1, 2].map((k) => (o.mins[k] + o.maxs[k]) / 2) : null);
const kept = eops.filter((o) => { const c = centreOf(o); return !c || !inReplaced(c); });
eops.length = 0; eops.push(...kept);
save();   // the ladders' plates have gone invisible
fs.writeFileSync(path.join(outDir, 'args_entities.json'), JSON.stringify({ package: 'entities', needs: [], operations: eops }));
for (const r of reshapes) if (r.done !== 1) throw new Error(`reshape ${r.name}: matched ${r.done ?? 0} cells, expected 1`);
console.log(`${prefix}: ${meshCount} cells (${skipped} degenerate, ${carved} replaced, ${reshaped} reshaped, ${underSky} sky blocks under the hull dropped, ${repainted} faces in area palettes, ${blended} worn) in ${packages.join(', ')}; entities: ${eops.length} ops`);
