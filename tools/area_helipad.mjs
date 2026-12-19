// The helipad area of the remake (docs/remake-plan.md, package "helipad"): the original's footprint and heights
// (measured from the 1.6 map, landmarks.md item 1) rebuilt as clean CS2 geometry, plus the fixes of
// gameplay-risks.md 1.2: a second way up (stair from the main deck's north strip) and a wider escape zone.
// Usage: node tools/area_helipad.mjs <out dir>   → args_helipad.json, and the area's box for replaced.json
import fs from 'node:fs';
import path from 'node:path';

const M = {
  deck: 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_treadplate_01.vmat',
  pad: 'materials/de_overpass/buildings/roof_metal_painted_1.vmat',
  padSide: 'materials/shared_base/metal/metal_rust_001.vmat',
  hull: 'materials/metal/metalhull003a.vmat',
  ramp: 'materials/de_nuke/nuke_metalfloor_01.vmat',
  beam: 'materials/models/props/de_train/hr_train_s2/train_steel/train_steel_beams_rusted_01.vmat',
  hazard: 'materials/props/hazardstrip001a.vmat',
  dev: 'materials/dev/reflectivity_50.vmat',
  trigger: 'materials/tools/toolstrigger.vmat',
  clip: 'materials/tools/toolsplayerclip.vmat',
};
const ops = [];
const box = (name, mins, maxs, materials) => ops.push({ op: 'add_mesh', name, shape: { shape: 'box', mins, maxs, materials }, ...(typeof materials === 'string' ? { material: materials, shape: { shape: 'box', mins, maxs } } : {}) });

// The area this package replaces in the original (cells whose centre lies inside are dropped).
export const REGION = { name: 'helipad', mins: [1400, -890, -390], maxs: [2040, -100, 120] };

// A. Main deck block north of the ramp (as the original: x 1392..1536, y -720..-112, top -144).
box('helipad deck block', [1392, -720, -384], [1536, -112, -144], { top: M.deck, bottom: M.hull, sides: M.hull });
// B. Under the landing (original hull block) and the landing at pad height.
box('helipad landing base', [1408, -880, -368], [1536, -720, -144], { top: M.hull, bottom: M.hull, sides: M.hull });
box('helipad landing', [1408, -880, -144], [1536, -752, -36], { top: M.ramp, bottom: M.hull, sides: M.hull });
// C. The ramp: rises south along the pad's west side, from the main deck (-144 at y -272) to the landing (-36 at y -752).
ops.push({ op: 'add_mesh', name: 'helipad ramp', shape: { shape: 'wedge', mins: [1408, -752, -144], maxs: [1536, -272, -36], rise: '-y' }, material: M.ramp });
// D. The pad: the original's chamfered outline, 156 deep.
const padRing = [[1536, -880], [1756, -880], [2032, -752], [2032, -224], [1756, -112], [1536, -112]];
ops.push({ op: 'add_mesh', ref: 'pad', name: 'helipad pad', shape: { shape: 'prism', polygon: padRing, z0: -192, z1: -36 }, material: M.padSide });
ops.push({ op: 'texture_faces', id: '@pad', faces: 'top', material: M.pad });
ops.push({ op: 'texture_faces', id: '@pad', faces: 'bottom', material: M.hull });
// E. Diagonal I-beam struts under the pad (two, as the original), from the hull at -384 up to the pad's underside.
const iProfile = [[-12, -16], [12, -16], [12, -12], [3, -12], [3, 12], [12, 12], [12, 16], [-12, 16], [-12, 12], [-3, 12], [-3, -12], [-12, -12]];
for (const y of [-145, -849]) {
  ops.push({ op: 'add_mesh', name: 'helipad strut', shape: { shape: 'extrude', profile: iProfile, start: [1540, y, -384], end: [1765, y, -196], up: [0, 1, 0], caps: true }, material: M.beam });
}
// F. Rails, 44 high as the original, hazard-striped: south edge of landing and pad, north edge of pad, north edge of
// the main deck block. Square posts and two bars; models replace them in the art pass.
function rail(name, x0, x1, y, zDeck) {
  const top = zDeck + 44;
  for (const x of [x0, x1]) box(`${name} post`, [x - 2, y - 2, zDeck], [x + 2, y + 2, top], M.hazard);
  box(`${name} top`, [x0, y - 2, top - 4], [x1, y + 2, top], M.hazard);
  box(`${name} mid`, [x0, y - 1, zDeck + 20], [x1, y + 1, zDeck + 23], M.hazard);
  ops.push({ op: 'add_mesh', name: `${name} clip`, shape: { shape: 'box', mins: [x0 - 2, y - 2, zDeck], maxs: [x1 + 2, y + 2, zDeck + 64] }, material: M.clip });
}
rail('helipad south rail', 1410, 1754, -878, -36);
rail('helipad north rail', 1538, 1754, -114, -36);
rail('main deck north rail', 1394, 1534, -114, -144);
// G. Fix (gameplay-risks 1.2): a stair from the main deck's north strip up the pad's west face (108 units).
ops.push({ op: 'add_mesh', name: 'helipad north stair', shape: { shape: 'stairs', mins: [1424, -262, -144], maxs: [1536, -150, -36], steps: 6, rise: '+x' }, material: M.ramp });
// H. Escape zone, wider than the original's 68 x 127 box: a strip along the helicopter's west side.
const zone = { mins: [1580, -560, -36], maxs: [1700, -260, 92] };
ops.push({ op: 'add_brush_entity', classname: 'trigger_multiple', shape: { shape: 'box', ...zone }, material: M.trigger, keyvalues: { targetname: 'vip_escape', spawnflags: '1', wait: '0.1' } });
ops.push({ op: 'add_entity', classname: 'radar_element', origin: [1640, -410, -28], keyvalues: { targetname: 'vip_escape_radar', element_type: '0', element_color: '6', team_filter: '0' } });
// I. Helicopter stand-in (block-out) where the original's model stood: (1760, -400), facing north. Cover on the pad.
box('helicopter body (stand-in)', [1712, -600, -30], [1808, -230, 96], M.dev);
box('helicopter nose (stand-in)', [1722, -230, -20], [1798, -170, 70], M.dev);
box('helicopter tail (stand-in)', [1744, -840, 40], [1776, -600, 80], M.dev);
box('helicopter wheels (stand-in)', [1716, -560, -36], [1804, -540, -30], M.dev);
box('helicopter wheels rear (stand-in)', [1716, -300, -36], [1804, -280, -30], M.dev);
ops.push({ op: 'add_entity', classname: 'point_nav_walkable', origin: [1640, -700, -35] });

const outDir = process.argv[1] && process.argv[1].endsWith('area_helipad.mjs') ? process.argv[2] : null;
if (outDir) {
  fs.writeFileSync(path.join(outDir, 'args_helipad.json'), JSON.stringify({ package: 'helipad', needs: [], operations: ops }));
  console.log(`helipad: ${ops.length} ops; region ${JSON.stringify(REGION)}`);
}
