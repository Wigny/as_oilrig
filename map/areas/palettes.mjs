// Every area's own surfaces (docs/decisions.md 2026-12-22: one rig): a neutral base of off-white panels over a dark steel
// band, and one accent colour per zone on the band's stripe, the pipes and the doors, so a player knows where he is by it.
// Zones differ by panel pattern, floor and accent, not by painting whole rooms.
// One source for the wall linings (lining.mjs) and for the original's own faces (map/original/ref_ops.mjs): a face of
// the original takes the palette of the area box that the open space in front of it lies in.
// A palette: walls (the original's painted and hull walls), floor, accent, lining { panel, panelTint? }. Mesh tints show
// on the Nuke hr_metal panels only, multiplied over their blue-grey. Trim sheets never tile on a wall.
import { MAT, paint } from './materials.mjs';
const HR = 'materials/metal/hr_metal/';
const DIAMOND_DUST = MAT.deckPlateWorn;
const OFF_WHITE = [1, 0.985, 0.95];

// The zones' accents. The two hand-built areas (ctspawn.mjs, side.mjs) take theirs from here too.
export const ACCENT = {
  Middle: paint('red'), BackHall: paint('orange'), LongHall: paint('olive'), Stairs: paint('yellow'),
  SideHall: paint('sky'), Basement: paint('teal'), CtSpawn: paint('blue'), Side: paint('green'),
};

// Overhead: Nuke's roof decking, the material Nuke itself uses most for ceilings. An area may name its own `ceiling`;
// the undersides of roofs and walkways topside take it too.
export const CEILING = HR + 'hr_metal_corrugated_002.vmat';

// Boxes are the nav places' extents (halls.mjs and basement.mjs had them first). Order matters: the first box that
// holds a point wins.
const BASEMENT = { name: 'Basement', floor: MAT.deckGrey, accent: ACCENT.Basement, lining: { panel: MAT.bulkhead } };
const BACKHALL = { name: 'BackHall', floor: MAT.deckGrey, accent: ACCENT.BackHall, lining: { panel: MAT.bulkhead } };
// plated: its floor is solid steel under the original's grate texture, so it is drawn as a deck, not as a grating.
const LONGHALL = { name: 'LongHall', plated: true, floor: MAT.deckGrey, accent: ACCENT.LongHall, lining: { panel: MAT.bulkhead } };
export const AREAS = [
  // The moon pool's hall is one room up to its roof at -160, whatever nav places its edges are: first, so it wins.
  { ...BASEMENT, mins: [66, -1010, -790], maxs: [896, -272, -153] },
  // The long corridor: its lower level and the ramp down at its east end, the shaft where the two levels meet, and the
  // upper level with the lobby at its west end, up to the walls of Middle and the stairwell.
  { ...LONGHALL, mins: [-112, -262, -400], maxs: [1396, -112, -262] },
  { ...LONGHALL, mins: [1276, -660, -500], maxs: [1396, -256, -262] },
  { ...LONGHALL, mins: [624, -262, -262], maxs: [880, -112, -153] },
  { ...LONGHALL, mins: [-260, -258, -288], maxs: [624, -112, -150] },
  { ...LONGHALL, mins: [-404, -440, -288], maxs: [-241, -112, -150] },
  // CT spawn (ctspawn.mjs): the hold, then the deck over it as far as the LongHall's opening.
  { name: 'CTSpawn', mins: [-116, -258, -660], maxs: [628, 388, -402],
    floor: MAT.deckGrey, accent: ACCENT.CtSpawn, lining: { panel: MAT.bulkhead } },
  { name: 'CTSpawn', mins: [-116, -114, -402], maxs: [628, 388, -153],
    floor: MAT.deckGrey, accent: ACCENT.CtSpawn, lining: { panel: MAT.bulkhead } },
  // The south corridor between its own two walls (y -1344 and -1208), before Middle's box, which reaches into it; and its tall east end.
  { ...BACKHALL, mins: [-600, -1352, -780], maxs: [66, -1200, -500] },
  { ...BACKHALL, mins: [66, -1352, -780], maxs: [900, -1012, -370] },
  // Over -368 only as far as the wall of Side's lower walkway, which side.mjs builds.
  { ...BACKHALL, mins: [66, -1352, -370], maxs: [900, -1151, -150] },
  // The south end of the Ramp's lower walkway, outside Middle's north wall but within its box.
  { name: 'Ramp', mins: [-385, -578, -520], maxs: [-126, -438, -290],
    floor: MAT.deckGrey, accent: ACCENT.Stairs, lining: { panel: MAT.bulkhead } },
  // The elevator core and machine hall, up to its east wall (x 48): painted non-skid, so the lift's plate stands out.
  { name: 'Middle', mins: [-585, -1235, -660], maxs: [47, -440, -150],
    floor: MAT.deckGrey, accent: ACCENT.Middle, lining: { panel: MAT.bulkhead } },
  // The same room's head: the elevator shaft above the main deck, up to its roof. Inside walls, not deckhouse cladding.
  { name: 'Middle', mins: [-580, -1196, -150], maxs: [-88, -726, 76],
    floor: MAT.deckGrey, accent: ACCENT.Middle, lining: { panel: MAT.bulkhead } },
  // And its lobby on the main deck, where the elevator arrives.
  { name: 'Middle', mins: [-78, -1191, -146], maxs: [32, -832, -19],
    floor: MAT.deckGrey, accent: ACCENT.Middle, lining: { panel: MAT.bulkhead } },
  // What is left of the nav place: the way down to the ledge.
  { ...BACKHALL, mins: [-585, -1335, -780], maxs: [885, -865, -500] },
  // The Basement's upper walkways, beside the ramp's room.
  { ...BASEMENT, mins: [-110, -660, -500], maxs: [1385, -272, -262] },
  // The ramp and both stairwells are one way up.
  // First the room at the ladder's foot, inside its walls: the Ramp's box reaches over it.
  { name: 'Stairwell (lower)', mins: [-86, -434, -274], maxs: [54, -270, -150],
    floor: MAT.deckGrey, accent: ACCENT.Stairs, lining: { panel: MAT.bulkhead } },
  { name: 'Ramp', mins: [-385, -910, -520], maxs: [185, 310, -150],
    floor: MAT.deckGrey, accent: ACCENT.Stairs, lining: { panel: MAT.bulkhead } },
  { name: 'Stairwell (lower)', mins: [-285, -685, -280], maxs: [85, -265, -150],
    floor: MAT.deckGrey, accent: ACCENT.Stairs, lining: { panel: MAT.bulkhead } },
  { name: 'Stairwell (upper)', mins: [-266, -578, -150], maxs: [42, -272, 100],
    floor: MAT.deckGrey, accent: ACCENT.Stairs, lining: { panel: MAT.bulkhead } },
  // Inside its own walls only (its south wall at y -110 faces the outdoor deck).
  { name: 'SideHall', mins: [-120, -100, -150], maxs: [635, 395, 114],
    floor: MAT.deckGrey, accent: ACCENT.SideHall, lining: { panel: MAT.bulkhead } },
  // The lower deck's other rooms, east and west of the hall.
  { ...BASEMENT, mins: [-110, -1140, -700], maxs: [1390, -140, -380] },
].map((a) => ({ ceiling: CEILING, walls: MAT.wallBare, ...a, blend: true, palette: { ...a.lining, band: MAT.wallBand, stripe: a.accent, blend: true } }));

const inBox = (p, b) => p[0] > b.mins[0] && p[0] < b.maxs[0] && p[1] > b.mins[1] && p[1] < b.maxs[1] && p[2] > b.mins[2] && p[2] < b.maxs[2];
export const areaAt = (p) => AREAS.find((a) => inBox(p, a));
// Rooms brought to final quality (trim.mjs, whole columns, their own lights and prop groups). The rest follow Middle's review.
export const FINISHED = ['Middle', 'Basement', 'BackHall', 'LongHall', 'Ramp', 'Stairwell (lower)', 'Stairwell (upper)', 'SideHall', 'CTSpawn'];
export const area = (name) => AREAS.find((a) => a.name === name);

// Topside buildings: each deckhouse module clad in its own muted colour, weathered as on a real platform, so a player
// knows which block he is at and they still read as one rig. The cladding is tintable
// corrugated sheet (it shows any mesh tint cleanly) over a rusted plinth band. Boxes hold the buildings' own walls
// (from the original's cells); the first that holds a point just behind a wall face wins.
const CLAD = 'materials/metal/hr_metal/hr_metal_corrugated_001b_tint.vmat';
export const BUILDINGS = [
  { name: 'stair tower', mins: [-280, -696, -150], maxs: [56, -264, 200], tint: [0.92, 0.8, 0.52] },
  { name: 'quarters', mins: [-136, -120, -150], maxs: [648, 408, 150], tint: [0.9, 0.9, 0.86] },
  { name: 'elevator block', mins: [-600, -1208, -150], maxs: [56, -568, 80], tint: [0.74, 0.5, 0.42] },
  { name: 'process shed', mins: [176, -976, -150], maxs: [896, -280, 70], tint: [0.54, 0.62, 0.7] },
  { name: 'south module', mins: [32, -1816, -150], maxs: [648, -1352, 200], tint: [0.56, 0.64, 0.55] },
  { name: 'helipad base', mins: [1400, -728, -150], maxs: [1544, -264, -36], tint: [0.7, 0.7, 0.68] },
].map((b) => ({ ...b, palette: { panel: CLAD, panelTint: b.tint, band: MAT.wallBand, blend: true } }));

// A stripe's colour comes from the floor it runs along, not from the wall behind it, which may span two zones: every
// unbroken stretch of band votes with the space in front of it.
export function zoneStripes(ops) {
  const runs = new Map();
  for (const o of ops) {
    if (!o.stripe) continue;
    const { ax, sign, plane } = o.stripe, { mins: a, maxs: b } = o.shape, key = [ax, sign, plane, a[2]].join();
    (runs.get(key) ?? runs.set(key, []).get(key)).push({ o, ua: a[1 - ax], ub: b[1 - ax] });
    delete o.stripe;
    const p = [0, 0, a[2] - 18]; p[ax] = plane + sign * 40; p[1 - ax] = (a[1 - ax] + b[1 - ax]) / 2;
    runs.get(key).at(-1).area = areaAt(p);
  }
  for (const list of runs.values()) {
    list.sort((x, y) => x.ua - y.ua);
    for (let i = 0; i < list.length;) {
      let k = i;
      while (k + 1 < list.length && list[k + 1].ua - list[k].ub < 2) k++;
      const votes = new Map();
      for (const { area, ua, ub } of list.slice(i, k + 1)) if (area) votes.set(area.accent, (votes.get(area.accent) ?? 0) + ub - ua);
      const best = [...votes].sort((x, y) => y[1] - x[1])[0];
      if (best) for (const { o } of list.slice(i, k + 1)) o.material = best[0];
      i = k + 1;
    }
  }
}
export const buildingAt = (p) => BUILDINGS.find((b) => inBox(p, b));

// Open decks: their floor faces take the deck's plate (the point just above the face decides); worn rust patches by
// vertex paint, so a big deck is never one flat repeat. Roofs everywhere take the painted roof metal with rusted patches.
export const DECKS = [
  // Under the process shed's roof (the T start): the Nuke steel floor with its drain channels.
  { name: 'process shed floor', mins: [192, -960, -150], maxs: [888, -288, -16], floor: HR + 'hr_metal_floor_001.vmat' },
  // Along the quarters' south wall: the dark Nuke plates.
  { name: 'quarters walk', mins: [-136, -280, -150], maxs: [648, -96, 0], floor: HR + 'hr_metal_floor_002.vmat' },
  // The main deck and everything else topside: Cache's dusty diamond plate, rust in patches.
  { name: 'main deck', mins: [-760, -1960, -150], maxs: [2160, 560, 420], floor: DIAMOND_DUST },
];
export const ROOF = MAT.roof;
export const deckAt = (p) => DECKS.find((d) => inBox(p, d));
