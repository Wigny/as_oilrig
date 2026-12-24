// The Ramp and the Stairwell, after the LongHall: the open-air way up the rig's north-west side and the stair tower on the main
// deck. One tube rail winds up all three flights, round columns hold the decks, a fuel gas line runs along the wall
// (map/models/middle_steel.py, parts ramp_*), and the walls beside the flights carry a band that follows them (slopes.mjs).
// Drawn only: the original's bars and posts keep the collision.
// Usage: write(outDir) after the original's cells, the kit and the outside rails, before scenes, dressing and fill.
import fs from 'node:fs';
import path from 'node:path';
import { MAT } from './materials.mjs';
import { ACCENT } from './palettes.mjs';
import { dressWall, on } from './slopes.mjs';

// The walkway's decks and flights; and the ladder room, whose ceiling edges are striped too.
const DECKS = [[-385, -577, -529], [-128, 325, -103]], LADDER_ROOM = [[-129, -433, -193], [53, -271, -159]];
const within = (v, [lo, hi]) => v.every((p) => p.every((x, k) => x >= lo[k] && x <= hi[k]));
const points = (o) => o.shape.vertices || [o.shape.mins, o.shape.maxs];
// The stock railings at the head of the last flight (outside.mjs): the tube rail goes on in their place, their clips stay.
const HEAD = [[-240, 221, -145], [-125, 303, -143]];

const STRIP = [[-132, -5, -373], [-127, 5, -191]];

// The floors walked beside each wall, as [u, z]. The Ramp's wall (x -128): the lower walkway and first flight, then the third.
// They end at the doorways to Middle (y -552 to -492) and to SideHall (y 224 to 292).
const LOWER = [[-492, -512], [-16, -512], [224, -408], [312, -408]], UPPER = [[-80, -272], [-16, -272], [224, -144]];
// The tower: its east flight up the wall x 32, its landing, the flight on along the north wall, the last one up the wall x -256.
const EAST = [[-566, -144], [-528, -144], [-368, -64], [-290, -64]], NORTH = [[-254, 0], [-166, 0], [-46, -64], [28, -64]], WEST = [[-566, 72], [-376, 0], [-290, 0]];

// The tower's linings took every step for a floor: their bands climb in squares. Those over the flights turn into plain panel, and
// dressWall draws the band whole.
let cleared = 0;
export function clearSteps(ops) {
  for (const o of ops) {
    if (!/^lining Stairwell \(upper\)/.test(o.name || '') || ![MAT.wallBand, ACCENT.Stairs].includes(o.material)) continue;
    const { mins: a, maxs: b } = o.shape;
    for (const [ax, sign, plane, line] of [[0, -1, 32, EAST], [1, -1, -288, NORTH], [0, 1, -256, WEST]]) {
      if (b[ax] - a[ax] > 3 || Math.abs((sign > 0 ? a[ax] : b[ax]) - plane) > 0.01 || b[2] < on(line, (a[1 - ax] + b[1 - ax]) / 2) + 1) continue;
      cleared++;
      o.material = MAT.bulkhead; delete o.stripe;
      o.shape = { ...o.shape, mins: [...a], maxs: [...b] };
      if (sign > 0) o.shape.maxs[ax] = plane + 2; else o.shape.mins[ax] = plane - 2;
      break;
    }
  }
}

export function write(outDir) {
  if (cleared < 20) throw new Error(`ramp: only ${cleared} stepped bands cleared in the tower`);
  const edit = (name, fn) => {
    const file = path.join(outDir, `args_${name}.json`), pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
    pkg.operations = fn(pkg.operations);
    fs.writeFileSync(file, JSON.stringify(pkg));
  };
  let bars = 0, edges = 0, stock = 0, crossed = 0, purlins = 0;
  edit('original0', (ops) => {
    for (const o of ops) {
      const v = /^ref worldspawn/.test(o.name || '') && o.shape?.vertices;
      if (!v || !(within(v, DECKS) || within(v, LADDER_ROOM))) continue;
      const striped = o.shape.faces.filter((f) => f.material === MAT.hazardStripe);
      if (!striped.length) continue;
      const lo = [0, 1, 2].map((k) => Math.min(...v.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...v.map((p) => p[k]))), d = hi.map((x, k) => x - lo[k]);
      const end = v.filter((p) => Math.abs(p[1] - hi[1]) < 0.1).map((p) => p[2]);
      const thin = Math.min(d[0], d[1]) <= 4.5, post = d[0] <= 4.5 && d[1] <= 4.5, bar = d[2] <= 4.5 || (d[0] <= 4.5 && Math.max(...end) - Math.min(...end) <= 4.5);
      if (thin && (post || bar)) { bars++; for (const f of o.shape.faces) { f.material = MAT.invisible; delete f.uv; } if (o.material) o.material = MAT.invisible; }
      else { edges += striped.length; for (const f of striped) { f.material = MAT.structural; delete f.uv; } }
    }
    return ops;
  });
  edit('outside', (ops) => ops.filter((o) => {
    const out = /metal_railing_001/.test(o.model || '') && within([o.origin], HEAD);
    if (out) stock++;
    return !out;
  }));
  // The trim's level bars and a strip on the wall beside the last flight: the band climbs across them.
  const crossing = [[-133, -81, -193], [-127, 305, -159]];
  edit('trim', (ops) => ops.filter((o) => !((/^trim (header|ceiling joint)/.test(o.name) && within(points(o), crossing) || o.name === 'trim bay strip' && within(points(o), STRIP)) && ++crossed)));
  if (crossed !== 4) throw new Error(`ramp: ${crossed} trim pieces found on the last flight's wall, not 4`);
  // The ladder room's ceiling is low, and its purlin ends in the air before the hatch.
  edit('kit', (ops) => ops.filter((o) => !(o.name === 'kit purlin' && within(points(o), [[-4, -433, -201], [4, -303, -191]]) && ++purlins)));
  if (purlins !== 6) throw new Error(`ramp: ${purlins} purlin pieces in the ladder room, not 6`);
  if (bars < 30 || stock !== 5) throw new Error(`ramp: ${bars} bars and ${stock} stock railings found, not 30 or more and 5`);

  const ops = [['rails', [-260, 0, -380]], ['pipes', [-137, -300, -350]]].map(([part, origin]) => ({ op: 'add_model', model: `models/mcp/rig_ramp_${part}/rig_ramp_${part}.vmdl`,
    origin, angles: [0, 0, 0], keyvalues: { solid: 0, bakelighting: 0 } }));
  const accent = ACCENT.Stairs;
  dressWall(ops, { ax: 0, sign: -1, plane: -128, line: LOWER, top: [[-492, -304], [-80, -304], [-16, -290], [224, -162], [312, -162]], accent, posts: [-450, -306, -162, -18, 110, 224] });
  dressWall(ops, { ax: 0, sign: -1, plane: -128, line: UPPER, top: [[-80, -146], [224, -20]], accent, ribs: false });
  dressWall(ops, { ax: 0, sign: -1, plane: 32, line: EAST, top: 96, accent, posts: [-528, -448, -368] });
  dressWall(ops, { ax: 1, sign: -1, plane: -288, line: NORTH, top: 96, accent, posts: [-166, -46] });
  dressWall(ops, { ax: 0, sign: 1, plane: -256, line: WEST, top: 96, accent, posts: [-472, -376], ribs: false });
  // The ladder room's west wall, either side of the ladder.
  for (const line of [[[-428, -272], [-356, -272]], [[-316, -272], [-276, -272]]]) dressWall(ops, { ax: 0, sign: 1, plane: -112, line, top: -192, accent, ribs: false });
  fs.writeFileSync(path.join(outDir, 'args_ramp.json'), JSON.stringify({ package: 'ramp', needs: [], operations: ops }));
  return `${ops.length} pieces for ${bars} bars; ${edges} striped edges painted`;
}
