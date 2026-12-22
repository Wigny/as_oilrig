// Every area's own surfaces (docs/decisions.md 2026-12-19: no two places alike, Vertigo-like; not tile-ish), from three
// material families only (decisions.md 2026-12-21): Nuke's steel kit (hr_metal), Train's painted panelling and steel
// (hr_train_s2), and Cache's painted trims and diamond plate.
// One source for the wall linings (lining.mjs) and for the original's own faces (map/original/ref_ops.mjs): a face of
// the original takes the palette of the area box that the open space in front of it lies in.
// A palette: walls (the original's painted and hull walls), floor, lining { panel, band, panelTint?, bandTint? } and
// blend: worn patches painted into blend materials by vertex paint (bottom, corners, seeded noise).
// Colours are the stock materials' own (Cache's painted trims come red, blue and green); mesh tints only show on the Nuke
// hr_metal panels, multiplied over their blue-grey.
const HR = 'materials/metal/hr_metal/';
const CACHE = 'materials/de_cache/trim/';
// Cache's red (01a) has no second layer: no wear on it, so no area uses it.
const BLUE = CACHE + 'ch2_trim_metal_painted_blend_01b.vmat';
const GREEN = CACHE + 'ch2_trim_metal_painted_blend_01c.vmat';
const WORN_BLUE = CACHE + 'ch2_trim_metal_painted_wear_blend_01a.vmat';
const TRAIN_PANEL = 'materials/de_train/hr_train_s2/hrts2_blend_metalpanelling01-painted.vmat';
const TRAIN_STRIPE = 'materials/de_train/hr_train_s2/hrts2_blend_metalpanelling01-painted_green_stripe.vmat';
const DIAMOND_WET = 'materials/de_cache/metal/ch2_metal_diamondplate_rust_dirt_blend.vmat';
const DIAMOND_DUST = 'materials/de_cache/metal/ch2_metal_diamondplate_rust_dust_blend.vmat';
const CONCRETE = 'materials/de_train/hr_train_s2/concrete/hrts2_concrete_floor_01.vmat';   // hr_metal_floor_001_dark draws a dev placeholder

// Overhead: Nuke's roof decking, the material Nuke itself uses most for ceilings. An area may name its own `ceiling`;
// the undersides of roofs and walkways topside take it too.
export const CEILING = HR + 'hr_metal_corrugated_002.vmat';

// Boxes are the nav places' extents (halls.mjs and basement.mjs had them first). Order matters: the first box that
// holds a point wins.
export const AREAS = [
  // The elevator core: red-painted steel and a concrete floor, the one red hall (seen from Ramp and BackHall).
  { name: 'Middle', mins: [-585, -1235, -660], maxs: [35, -440, -150],
    walls: 'materials/de_train/hr_train_s2/hrts2_blend_metalpanelling03-painted.vmat', floor: CONCRETE, lining: { panel: HR + 'hr_metal_wall_003.vmat', panelTint: [1, 0.9, 0.72], band: WORN_BLUE } },
  // The south corridor: blue train panelling, steel floor with drains.
  { name: 'BackHall', mins: [-585, -1335, -780], maxs: [885, -865, -500],
    walls: TRAIN_PANEL, floor: HR + 'hr_metal_floor_002.vmat', lining: { panel: TRAIN_PANEL, band: TRAIN_STRIPE } },
  // The long east-west corridor: Nuke panels with their pipes, olive.
  { name: 'LongHall', mins: [-410, -660, -500], maxs: [1385, -115, -262],
    walls: BLUE, floor: HR + 'hr_metal_floor_001.vmat', lining: { panel: HR + 'hr_metal_wall_001.vmat', panelTint: [0.95, 0.85, 0.55], band: WORN_BLUE } },
  { name: 'Ramp', mins: [-385, -910, -520], maxs: [185, 310, -150],
    walls: WORN_BLUE, floor: DIAMOND_DUST, lining: { panel: WORN_BLUE, band: WORN_BLUE } },
  { name: 'Stairwell (lower)', mins: [-285, -685, -280], maxs: [85, -265, -150],
    walls: GREEN, floor: DIAMOND_DUST, lining: { panel: HR + 'hr_metal_wall_006.vmat', panelTint: [1, 0.85, 0.45], band: WORN_BLUE } },
  { name: 'Stairwell (upper)', mins: [-266, -578, -150], maxs: [42, -272, 100],
    walls: GREEN, floor: DIAMOND_DUST, lining: { panel: HR + 'hr_metal_wall_006.vmat', panelTint: [1, 0.85, 0.45], band: WORN_BLUE } },
  // SideHall: inside its own walls only (its south wall at y -110 faces the outdoor deck).
  { name: 'SideHall', mins: [-120, -100, -150], maxs: [635, 395, 40],
    walls: GREEN, floor: HR + 'hr_metal_floor_003.vmat', lining: { panel: HR + 'hr_metal_panel_002.vmat', panelTint: [0.95, 0.6, 0.45], band: WORN_BLUE } },
  // The lower deck round the moon pool: sea-green panels, wet rusty diamond plate.
  { name: 'Basement', mins: [-110, -1140, -700], maxs: [1390, -140, -380],
    walls: GREEN, floor: DIAMOND_WET, lining: { panel: HR + 'hr_metal_wall_002.vmat', panelTint: [0.62, 0.82, 0.74], band: WORN_BLUE } },
].map((a) => ({ ceiling: CEILING, ...a, blend: true, palette: { ...a.lining, blend: true } }));

const inBox = (p, b) => p[0] > b.mins[0] && p[0] < b.maxs[0] && p[1] > b.mins[1] && p[1] < b.maxs[1] && p[2] > b.mins[2] && p[2] < b.maxs[2];
export const areaAt = (p) => AREAS.find((a) => inBox(p, a));
export const area = (name) => AREAS.find((a) => a.name === name);

// Topside buildings: each deckhouse module clad in its own colour, as real platforms paint them (white quarters,
// yellow and orange process modules), so a player knows which block he is at by its colour. The cladding is tintable
// corrugated sheet (it shows any mesh tint cleanly) over a rusted plinth band. Boxes hold the buildings' own walls
// (from the original's cells); the first that holds a point just behind a wall face wins.
const CLAD = 'materials/metal/hr_metal/hr_metal_corrugated_001b_tint.vmat';
export const BUILDINGS = [
  { name: 'stair tower', mins: [-280, -696, -150], maxs: [56, -264, 200], tint: [1, 0.78, 0.22] },
  { name: 'quarters', mins: [-136, -120, -150], maxs: [648, 408, 150], tint: [0.9, 0.9, 0.86] },
  { name: 'elevator block', mins: [-600, -1208, -150], maxs: [56, -568, 80], tint: [0.86, 0.36, 0.2] },
  { name: 'process shed', mins: [176, -976, -150], maxs: [896, -280, 70], tint: [0.42, 0.58, 0.74] },
  { name: 'south module', mins: [32, -1816, -150], maxs: [648, -1352, 200], tint: [0.46, 0.62, 0.44] },
  { name: 'helipad base', mins: [1400, -728, -150], maxs: [1544, -264, -36], tint: [0.7, 0.7, 0.68] },
].map((b) => ({ ...b, palette: { panel: CLAD, panelTint: b.tint, band: WORN_BLUE, blend: true } }));
export const buildingAt = (p) => BUILDINGS.find((b) => inBox(p, b));

// Open decks: their floor faces take the deck's plate (the point just above the face decides); worn rust patches by
// vertex paint, so a big deck is never one flat repeat. Roofs everywhere take the painted roof metal with rusted patches.
export const DECKS = [
  // Under the process shed's roof (the T start): the Nuke steel floor with its drain channels.
  { name: 'process shed floor', mins: [192, -960, -150], maxs: [888, -288, -16], floor: HR + 'hr_metal_floor_001.vmat' },
  // Along the quarters' south wall: the dark Nuke plates.
  { name: 'quarters walk', mins: [-136, -280, -150], maxs: [648, -96, 0], floor: HR + 'hr_metal_floor_002.vmat' },
  // The main deck and everything else topside: Cache's dusty diamond plate, rust in patches.
  { name: 'main deck', mins: [-760, -1960, -150], maxs: [2160, 560, 420], floor: 'materials/de_cache/metal/ch2_metal_diamondplate_rust_dust_blend.vmat' },
];
export const ROOF = 'materials/de_train/hr_train_s2/hrts2_blend_roofmetal01_roofmetal01rusted.vmat';
export const deckAt = (p) => DECKS.find((d) => inBox(p, d));
