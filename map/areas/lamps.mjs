// Lamps placed by purpose in the finished rooms (palettes.mjs FINISHED), instead of hangLights' even grid: exits first,
// then the elevator, stairs and work spots. Each light sits in a visible stock fitting, and its colour says what it is
// for: neutral and brightest at exits, cool over the elevator, warm on the stairs. fill.mjs then only checks that no
// walkable spot is too dark. Fittings are visual only and hang between the kit's purlins (kit.mjs).
import fs from 'node:fs';
import path from 'node:path';

const N = 'models/props/de_nuke/hr_nuke/nuke_light_fixture/';
const WALL = 'models/generic/fluorescent_lights_01/fluorescent_light_wall_48_a.vmdl';
const N2 = 'models/props/de_nuke/hr_nuke/';
const EXIT = { lit: N2 + 'nuke_office_props/nuke_office_exit_001b.vmdl', right: N2 + 'signs/sign_fire_exit_right_001.vmdl' };
const PURPOSE = {
  exit: { temperature: 5000, brightness: 1400, range: 440 },
  elevator: { temperature: 6500, brightness: 300, range: 360 },
  shaft: { temperature: 6000, brightness: 24000, range: 900, kind: 'spot' },   // straight down: a pool on the lift, walls left darker
  stairs: { temperature: 4000, brightness: 640, range: 340 },
  work: { temperature: 5200, brightness: 600, range: 340 },
  bay: { temperature: 5600, brightness: 20000, range: 900, kind: 'spot' },
};

// tube: [purpose, x, y, ceiling z, yaw]; bell: [purpose, x, y, ceiling z, lamp z]; wall: [purpose, x, y, z, yaw];
// sign: [kind, x, y, z, yaw] (faces its yaw).
export const LAMPS = {
  Middle: {
    // The way out to BackHall (south wall), and the ceiling before the doors to LongHall and the stairwell.
    wall: [
      ['exit', -516, -1188, -532, 90],
      // The aisles beside the elevator, on the walls: nothing may hang in its shaft below the roof.
      ['elevator', -573, -1110, -450, 0], ['elevator', -573, -900, -450, 0], ['elevator', 44, -1110, -440, 180], ['elevator', 44, -900, -440, 180],
      // Under the first landing, by the operator's board.
      ['work', -573, -790, -590, 0],
      // Under the first flight, over the tool chest.
      ['work', -300, -587, -540, 270],
    ],
    sign: [['lit', -516, -1187, -550, 90], ['right', -104, -587, -204, 270]],
    // High bays under the shaft's roof, over the heads of anyone riding to the top.
    bell: [['shaft', -360, -1110, 32, -14], ['shaft', -176, -1110, 32, -14], ['shaft', -360, -920, 32, -14], ['shaft', -176, -920, 32, -14]],
    tube: [
      ['exit', -8, -640, -160, 90],
      // The lobby on the main deck, on the way out from the elevator.
      ['work', -22, -1104, -20, 90], ['exit', -22, -912, -20, 90],
      // Stairs: one over each landing, west and east, bottom to top.
      ['stairs', -528, -630, -372, 0], ['stairs', -528, -800, -372, 90], ['stairs', -528, -800, -200, 90],
      ['stairs', -240, -700, -288, 0], ['stairs', -240, -700, -160, 0],
      // The floor under the first landing, and the landing's far end.
      ['work', -144, -660, -472, 0], ['work', -48, -780, -472, 0], ['work', -48, -650, -288, 0],
    ],
  },
  BackHall: {
    // The corridor, between the original's three small lamps on its ceiling; brightest at Middle's door.
    tube: [['exit', -470, -1262, -512, 0], ['work', -330, -1262, -512, 0], ['work', -130, -1262, -512, 0], ['work', 40, -1262, -512, 0],
      // Under the walkway at its east end, and over the way down to the ledge.
      ['work', 740, -1080, -528, 0], ['work', 200, -960, -528, 90]],
    // The tall end, off its south wall, over the pipes.
    wall: [['work', 180, -1340, -470, 90], ['work', 400, -1340, -470, 90], ['work', 580, -1340, -470, 90]],
    // High bays down its middle, clear of the stair and the air duct.
    bell: [['bay', 200, -1250, -160, -330], ['bay', 380, -1210, -160, -330], ['bay', 620, -1240, -160, -330], ['bay', 780, -1180, -160, -330]],
  },
  LongHall: {
    // The lower corridor, brightest at its two ends and the shaft; the ramp's pair; then the upper corridor and its lobby.
    tube: [['work', 40, -192, -288, 0], ['work', 228, -192, -288, 0], ['work', 420, -192, -288, 0], ['exit', 560, -192, -288, 0],
      ['work', 940, -192, -272, 0], ['work', 1090, -192, -272, 0], ['work', 1230, -192, -272, 0], ['exit', 1336, -200, -272, 90], ['work', 1336, -340, -272, 90], ['work', 1336, -528, -272, 90], ['work', 1336, -624, -272, 90],
      ['exit', -328, -190, -160, 90], ['work', -328, -390, -160, 90], ['work', -150, -192, -160, 0], ['work', 30, -192, -160, 0], ['work', 200, -192, -160, 0], ['work', 390, -192, -160, 0], ['exit', 540, -192, -160, 0]],
    bell: [['exit', 706, -192, -160, -214], ['exit', 830, -192, -160, -214]],
  },
  // In the open air, off the wall: over the lower walkway, each flight and its landings.
  Ramp: {
    wall: [['stairs', -132, -500, -392, 180], ['stairs', -132, -340, -392, 180], ['stairs', -132, -190, -392, 180], ['exit', -132, -60, -392, 180], ['stairs', -132, 80, -350, 180], ['stairs', -132, 270, -300, 180]],
  },
  // The room at the ladder's foot: it was the darkest place on the map.
  'Stairwell (lower)': { wall: [['exit', -16, -276, -204, 270], ['work', -30, -428, -204, 90]] },
  'Stairwell (upper)': {
    // Under the flights, over the main deck's floor; then the landings above.
    wall: [['exit', -120, -564, -24, 90], ['work', -252, -440, -60, 0], ['stairs', 28, -330, 30, 180], ['stairs', -210, -292, 74, 270]],
    bell: [['stairs', -110, -430, 192, 96]],
  },
  SideHall: {
    // The hall, one more over the stair; then the corridor, between the original's five small lamps, and the way round to the door.
    tube: [['exit', -40, 20, 112, 0], ['work', 140, 20, 112, 0], ['work', 320, 20, 112, 0], ['exit', 520, 0, 112, 0], ['stairs', 110, 168, 112, 0], ['work', 460, 168, 112, 0],
      ['exit', -50, 305, -24, 0], ['work', 114, 305, -24, 0], ['work', 242, 305, -24, 0], ['work', 368, 305, -24, 0], ['work', 496, 305, -24, 0], ['exit', 598, 300, -24, 90],
      ['stairs', 380, 168, -24, 0], ['work', 556, 100, -24, 90], ['exit', 540, -50, -24, 0]],
  },
  CTSpawn: {
    // The deck; then the hold: high bays between its beams, two under the high block, one before the door to the Basement.
    tube: [['work', 40, 0, -160, 0], ['work', 40, 220, -160, 0], ['work', 260, 0, -160, 0], ['work', 260, 250, -160, 0], ['work', 490, -10, -160, 0], ['exit', 490, 250, -160, 0]],
    bell: [['exit', 96, -170, -400, -470], ['bay', -20, 60, -400, -450], ['bay', 40, 270, -400, -450], ['bay', 250, 60, -400, -450], ['bay', 500, -170, -528, -548], ['bay', 480, 60, -528, -548]],
  },
  Basement: {
    // High bays under the hall's roof, in two rows along the pool; the walkways round it are lit from the walls and slabs.
    bell: [['bay', 200, -400, -160, -226], ['bay', 480, -400, -160, -226], ['bay', 770, -400, -160, -226],
      ['bay', 200, -760, -160, -226], ['bay', 480, -760, -160, -226], ['bay', 770, -760, -160, -226]],
    wall: [
      // The north walkway, under the LongHall's windows.
      ['work', 300, -276, -520, 270], ['work', 760, -276, -520, 270],
      // The east wall, over the way to the east rooms.
      ['exit', 892, -340, -520, 180], ['work', 892, -800, -520, 180],
    ],
    tube: [
      // Under the gallery along the south side: its edge beam, then the walkway behind it.
      ['work', 250, -888, -528, 90], ['work', 440, -888, -528, 90], ['work', 640, -888, -528, 90], ['work', 830, -888, -528, 90],
      ['work', 350, -950, -528, 0], ['work', 560, -950, -528, 0], ['work', 780, -950, -528, 0],
      // Under the ledges, over the water: it read as a black hole.
      ['work', 130, -580, -788, 90], ['work', 480, -800, -788, 0], ['work', 840, -540, -788, 90], ['work', 620, -340, -788, 0],
      // The east rooms.
      ['work', 1010, -340, -512, 0], ['work', 1240, -340, -512, 0], ['work', 1150, -560, -512, 90], ['work', 1330, -640, -512, 90], ['work', 1160, -1060, -280, 0],
      // The gallery itself, and the west lane.
      ['work', 350, -950, -384, 0], ['work', 560, -950, -384, 0], ['work', 20, -560, -528, 90],
    ],
  },
};

export function write(outDir, { rooms }) {
  const ops = [], model = (m, origin, yaw) => ops.push({ op: 'add_model', model: m, origin, angles: [0, yaw, 0], keyvalues: { solid: 0 } });
  const light = (purpose, kind, origin) => ops.push({ op: 'add_light', kind, origin, ...PURPOSE[purpose], ...(PURPOSE[purpose].kind ? { angles: [90, 0, 0] } : {}), model: false });
  for (const { wall = [], sign = [], bell = [], tube = [] } of rooms.map((r) => LAMPS[r])) {
    for (const [p, x, y, z, yaw] of wall) {
      model(WALL, [x, y, z], yaw);
      const t = (yaw * Math.PI) / 180;
      light(p, 'ceiling', [x + Math.round(Math.cos(t) * 28), y + Math.round(Math.sin(t) * 28), z - 4]);
    }
    for (const [kind, x, y, z, yaw] of sign) model(EXIT[kind], [x, y, z], yaw);
    for (const [p, x, y, top, yaw] of tube) { model(N + 'nuke_fluorescent_light_64.vmdl', [x, y, top - 8], yaw); light(p, 'ceiling', [x, y, top - 18]); }
    for (const [p, x, y, top, lamp] of bell) {
      let z = lamp;
      for (const len of [64, 32, 16, 8]) while (top - z >= len) { model(`${N}nuke_bell_light_cable${len}.vmdl`, [x, y, z], 0); z += len; }
      model(N + 'nuke_bell_light.vmdl', [x, y, lamp], 0);
      light(p, 'ceiling', [x, y, lamp - 34]);
    }
  }
  fs.writeFileSync(path.join(outDir, 'args_lamps.json'), JSON.stringify({ package: 'lamps', needs: [], operations: ops }));
  return ops.length;
}
