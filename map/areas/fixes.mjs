// Shape fixes from docs/design.md §2 that are not part of a rebuilt area (docs/design.md §2).
// Each fix lists the original cells it replaces (REGIONS) and the operations that take their place.
// Usage: node map/areas/fixes.mjs <out dir>   → args_fixes.json
import fs from 'node:fs';
import path from 'node:path';

const M = {
  stair: 'materials/metal/hr_metal/hr_metal_floor_001.vmat',
  hazard: 'materials/props/hazardstrip001a.vmat',
  clip: 'materials/tools/toolsplayerclip.vmat',
  float: 'materials/metal/hr_metal/hr_metal_panel_001.vmat',
};
const ops = [];
export const REGIONS = [];

// The 2-thick plate on the Basement lift block (x 406..486, y -470): the wall lining now covers that face in its plane.
REGIONS.push({ name: 'basement block plate', mins: [405, -471, -647], maxs: [487, -467, -581] });

// 1. Moon pool: a stair out of the water (deep water stops jumping; the only way out was one ladder).
// The opening is x 204..756, y -744..-416; the ledge around it is the sub-deck at -772, with a rail 40 above it.
// The stair runs along the opening's south edge from the pool floor (-1108) up to the east ledge (x 760).
ops.push({ op: 'add_mesh', name: 'moon pool stair', shape: { shape: 'stairs', mins: [300, -744, -1108], maxs: [756, -680, -772], steps: 21, rise: '+x' }, material: M.stair });
// The east rail is cut at the stair's top: the original bars are replaced by one shorter bar, leaving y -744..-680 open.
REGIONS.push({ name: 'moon pool east rail', mins: [750, -750, -740], maxs: [770, -540, -720] });
ops.push({ op: 'add_mesh', name: 'moon pool east rail', shape: { shape: 'box', mins: [756, -680, -732], maxs: [764, -416, -728] }, material: M.hazard });
ops.push({ op: 'add_mesh', name: 'moon pool east rail post', shape: { shape: 'box', mins: [756, -684, -772], maxs: [764, -676, -728] }, material: M.hazard });
ops.push({ op: 'add_mesh', name: 'moon pool east rail clip', shape: { shape: 'box', mins: [756, -680, -772], maxs: [764, -416, -708] }, material: M.clip });

// 1b. Moon pool landing: the ladder on the west wall (x 204..216, y -516..-484) ended 4 over open water (surface -916),
// with no floor at its foot, so the bot nav could not join it ("Unconnected ladder #1"). A steel pontoon landing at
// the waterline, as real moon pools have for their boats, gives the ladder a floor; a nav seed on it makes its area.
ops.push({ op: 'add_mesh', name: 'moon pool landing', shape: { shape: 'box', mins: [216, -548, -920], maxs: [312, -452, -912] }, material: M.stair });
ops.push({ op: 'add_mesh', name: 'moon pool landing float', shape: { shape: 'box', mins: [222, -542, -940], maxs: [306, -458, -920] }, material: M.float, options: { physicsType: 'none' } });
ops.push({ op: 'add_mesh', name: 'moon pool landing edge', shape: { shape: 'box', mins: [312, -548, -920], maxs: [314, -452, -912] }, material: M.hazard, options: { physicsType: 'none' } });
ops.push({ op: 'add_entity', classname: 'point_nav_walkable', origin: [270, -500, -911] });
// 3. Ladders to stairs (gameplay-risks 2.2). A stair runs along the ladder's wall, its top step beside the ladder top,
// so players step across onto the upper floor; the ladder stays. Only ladders with a free footprint get one here
// (found by measuring the geometry); the others wait for their area's rebuild (docs/decisions.md).
// 3a. Basement ladder at (980, -1034), lower deck -656 to the Basement gallery -512: stair to its east.
ops.push({ op: 'add_mesh', name: 'basement ladder stair', shape: { shape: 'stairs', mins: [996, -1092, -656], maxs: [1156, -1028, -512], steps: 9, rise: '-x' }, material: M.stair });

// 2. Vents at CS2's crouch (gameplay-risks 2.1). CS 1.6 crouches at 36 units, CS2 at 54: every crouch passage of the
// original (nav areas marked crouch, headroom measured from the geometry) gets 64 units by moving its ceiling up.
// Each entry reshapes one box cell of the original: cell = its bounds now, to = its new bounds (materials kept).
export const RESHAPES = [];
const lift = (name, cell, to) => RESHAPES.push({ name, cell, to });
// 2a. Side upper duct (floor -224, ceiling -172 → 48): the ceiling rises to the deck's underside (-160); the old plates move into the deck slab.
lift('upper duct ceiling west', [[352, -1344, -176], [408, -1240, -172]], [[352, -1344, -160.5], [408, -1240, -156]]);
lift('upper duct ceiling east', [[408, -1300, -176], [548, -1240, -172]], [[408, -1300, -160.5], [548, -1240, -156]]);
lift('upper duct exit ceiling', [[320, -1368, -176], [632, -1344, -144]], [[320, -1368, -160], [632, -1344, -144]]);
lift('upper duct wall w', [[352, -1344, -228], [356, -1240, -176]], [[352, -1344, -228], [356, -1240, -160]]);
lift('upper duct wall step', [[404, -1344, -228], [408, -1296, -176]], [[404, -1344, -228], [408, -1296, -160]]);
lift('upper duct wall s', [[408, -1300, -224], [544, -1296, -176]], [[408, -1300, -224], [544, -1296, -160]]);
lift('upper duct wall e', [[544, -1300, -352], [548, -1240, -176]], [[544, -1300, -352], [548, -1240, -160]]);
lift('upper duct wall n', [[352, -1240, -228], [484, -1236, -172]], [[352, -1240, -228], [484, -1236, -160]]);
lift('upper duct wall n2', [[484, -1240, -290], [548, -1236, -172]], [[484, -1240, -290], [548, -1236, -160]]);
lift('upper duct exit wall w', [[320, -1368, -256], [356, -1344, -176]], [[320, -1368, -256], [356, -1344, -160]]);
lift('upper duct exit wall e', [[404, -1368, -256], [632, -1344, -176]], [[404, -1368, -256], [632, -1344, -160]]);
// The duct's south mouth (x 356..404) sits on a 32-unit ledge above the room (-256 → -224): a crouch-jump in 1.6 and
// CS2. A 16-unit step in front makes it walk up, crouch in (no step over 18 on a route).
ops.push({ op: 'add_mesh', name: 'upper duct mouth step', shape: { shape: 'box', mins: [356, -1384, -256], maxs: [404, -1368, -240] }, material: M.stair });
// 2b. Side lower duct (floor -352, ceiling plate -294 → 58): the plate rises 6, its side walls follow.
lift('lower duct ceiling', [[484, -1240, -294], [544, -1136, -290]], [[484, -1240, -288], [544, -1136, -284]]);
lift('lower duct wall e', [[544, -1240, -352], [548, -1136, -290]], [[544, -1240, -352], [548, -1136, -284]]);
lift('lower duct wall w', [[484, -1240, -352], [488, -1136, -294]], [[484, -1240, -352], [488, -1136, -284]]);
// 2c. Basement hull window (sill -616, top -576 → 40): the wall above it starts 64 over the sill.
lift('basement window top', [[896, -720, -576], [912, -616, -384]], [[896, -720, -552], [912, -616, -384]]);
// 2d. Deck beam over the raised walkway (floor -100, beam -52 → 48): the beam goes up flush with the roof.
lift('deck beam', [[692, -960, -52], [816, -944, -16]], [[692, -960, -36], [816, -944, -16]]);

export function write(outDir) {
  fs.writeFileSync(path.join(outDir, 'args_fixes.json'), JSON.stringify({ package: 'fixes', needs: [], operations: ops }));
  return ops.length;
}
if (process.argv[1] && process.argv[1].endsWith('fixes.mjs') && process.argv[2]) console.log(`fixes: ${write(process.argv[2])} ops`);
