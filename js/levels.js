// Curse of Plunder Island. Copyright (C) 2026 Jeremy Stevens
// SPDX-License-Identifier: GPL-3.0-only
// The seven levels: ground, enemies, traps, treasure, music and texts.

// Positions are in tiles; a row number is the top of the floor there. Each level's build() draws its solid ground.
let grid = [],
  W = 0,
  H = 16,
  SEA = 0,
  LEFT = 0,
  RIGHT = 0,
  lv = null,
  stage = 0,
  tops = [],
  spikes = [];
const block = (x0, x1, y0, y1, v = 1) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) grid[y][x] = v;
};
const LEVELS = [
  {
    // music and bossMusic: [clip, seconds that repeat, volume, seconds of opening heard only once], evened out so no track is louder than another
    name: 'THE ISLAND',
    width: 98,
    sea: 372,
    left: 4,
    right: 96,
    start: [6, 11],
    armed: false,
    build() {
      const ground = (x0, x1, row) => block(x0, x1, row, H - 1),
        ledge = (x0, x1, row) => block(x0, x1, row, row);
      ground(4, 13, 11);
      ground(14, 19, 10);
      ground(20, 24, 9); // the beach
      ground(27, 36, 9);
      ground(30, 32, 8); // the sword
      ledge(39, 40, 9);
      ledge(43, 44, 8); // stepping stones
      ground(47, 58, 10);
      ledge(55, 57, 6); // spikes and palms
      ground(61, 86, 10); // the Bald Pirate's beach
      ground(87, 95, 9); // the treasure
    },
    palms: [
      [53, 10],
      [70, 10],
      [79, 10],
    ],
    planks: [],
    spikes: [
      [50, 10],
      [51, 10],
    ],
    backPalms: [
      ['palmBack', 9.6, 11],
      ['palmBack', 16.5, 10],
      ['palmBack', 22, 9],
      ['palmBack', 48.2, 10],
      ['palmBack', 64, 10],
      ['palmBack', 75, 10],
      ['palmBack', 84, 10],
      ['palmBack', 88, 9],
    ],
    sidePalms: [
      ['palmBackL', 25, 9],
      ['palmBackL', 37, 9],
      ['palmBackL', 59, 10],
    ],
    signs: [
      { x: 7.6, y: 8.6, key: ['ARROWS TO WALK', 'SPACE TO JUMP'], touch: ['ARROWS TO WALK', 'A TO JUMP'] },
      { x: 28.6, y: 6.7, key: ['MY SWORD!'], touch: ['MY SWORD!'] },
      { x: 35, y: 6, key: ['PRESS S', 'OR CLICK', 'TO ATTACK'], touch: ['B TO', 'ATTACK'] },
    ],
    coins: [
      [11, 10.2],
      [12, 10.2],
      [16, 9.2],
      [17, 8.6],
      [18, 9.2],
      [22, 8.2],
      [25.5, 6.9],
      [28.2, 8.4],
      [39.5, 7.9],
      [40.5, 7.9],
      [43.5, 6.9],
      [44.5, 6.9],
      [51, 7.5],
      [52, 7.2],
      [53.45, 6.9],
      [60, 7.7],
      [70.45, 6.9],
      [79.45, 6.9],
    ],
    barrels: [
      [33.6, 9],
      [35.6, 9],
    ],
    potions: [[56.5, 6]],
    sword: [31.5, 8],
    checkpoints: [[62.6, 10]],
    cannons: [],
    foes: () => [newFoe('crab', 56, 10, 53, 58.4, 3), newFoe('bald', 78, 10, 63.4, 86, 8, true)],
    chest: [92.2, 9],
    intro: 'THE BALD PIRATE!',
    locked: 'THE BALD PIRATE IS IN YOUR WAY',
    boat: true,
    flag: [94, 9],
    music: ['music1', 52.5, 0.5],
    bossMusic: ['boss1', 52.6031, 0.25, 28.58],
    end: { title: 'TREASURE', lines: [], short: [] },
  },
  {
    name: 'THE PIRATE SHIP',
    ship: true,
    width: 114,
    sea: 410,
    water: [31, 43],
    left: 2,
    right: 112,
    start: [3.6, 12],
    armed: true,
    build() {
      block(0, 113, 0, H - 1); // solid timber, then hollow out the rooms
      const room = (x0, x1, y0, y1) => block(x0, x1, y0, y1, 0);
      room(2, 30, 6, 11);
      block(13, 14, 11, 11);
      block(22, 22, 11, 11); // the hold, where the starfish waits
      room(31, 43, 4, 15); // flooded: cross on the planks
      room(44, 62, 4, 8);
      block(48, 48, 8, 8); // gun deck
      room(63, 66, 4, 12);
      room(67, 85, 7, 12); // lower deck
      room(86, 87, 7, 11);
      room(88, 90, 6, 10);
      room(91, 111, 5, 10); // up to the captain's cabin
    },
    palms: [],
    planks: [
      [33, 34, 11],
      [37, 38, 10],
      [41, 42, 10],
      [70, 71, 11],
      [74, 75, 11],
      [77, 79, 9],
      [95, 96, 9],
      [104, 105, 9],
    ],
    spikes: [
      [69, 13],
      [70, 13],
      [71, 13],
    ],
    backPalms: [],
    sidePalms: [],
    signs: [{ x: 7.4, y: 8, key: ['STARFISH SPIN!', 'JUMP OVER THEM'], touch: ['STARFISH SPIN!', 'JUMP OVER THEM'] }],
    coins: [
      [9, 11.2],
      [10, 11.2],
      [13.5, 9.2],
      [14.5, 9.2],
      [22.5, 9],
      [29, 11.2],
      [34, 9.9],
      [38, 8.9],
      [42, 8.9],
      [48.5, 6.6],
      [57, 8.2],
      [58, 8.2],
      [64.5, 8],
      [64.5, 9.5],
      [64.5, 11],
      [70.5, 9.9],
      [71.5, 9.9],
      [75, 9.9],
      [82, 12.2],
      [83, 12.2],
      [96, 7.9],
      [105, 7.9],
    ],
    barrels: [
      [11.5, 12],
      [18, 12],
      [61, 9],
      [85, 13],
    ],
    potions: [
      [60, 9],
      [78.5, 9],
      [92, 11],
    ],
    sword: null,
    checkpoints: [
      [45, 9],
      [64.6, 13],
      [91.5, 11],
    ],
    cannons: [
      [54.5, 9],
      [84, 13],
    ],
    foes: () => [
      newFoe('star', 25, 12, 23.6, 30.4, 3),
      newFoe('shark', 58, 9, 55.5, 62.4, 3),
      newFoe('star', 79, 13, 73, 83, 3),
      newFoe('bombguy', 104, 11, 92.6, 110.4, 9, true),
    ],
    chest: [109, 11],
    intro: 'BOMB GUY! HIT BOMBS BACK!',
    locked: 'BOMB GUY HAS THE KEY',
    music: ['music2', (160 * 60) / 141, 0.29],
    bossMusic: ['boss2', (38 * 4 * 60) / 175, 0.25],
    end: { title: 'THE CURSE', lines: ['YOU FOUND THE', 'GOLDEN SKULL!', ''], short: ['GOLDEN SKULL!'] },
    windows: [6, 16.5, 27, 47, 53, 59, 72, 81, 94, 100, 106],
    chains: [
      [10, 6],
      [20.5, 6],
      [36, 4],
      [40, 4],
      [50, 4],
      [65, 4],
      [76, 7],
      [97, 5],
      [103.4, 5],
    ],
    candles: [
      [4.9, 9.4],
      [12, 9.4],
      [24, 9.4],
      [45, 6.6],
      [56, 6.6],
      [68, 10.4],
      [84.5, 10.4],
      [92, 8.6],
      [110, 8.6],
    ],
    stores: [
      [8.6, 12, 0],
      [15.8, 12, 1],
      [17, 12, 4],
      [28, 12, 1],
      [46, 9, 0],
      [52, 9, 3],
      [66.4, 13, 1],
      [80.5, 13, 2],
      [98, 11, 4],
      [107, 11, 0],
    ],
  },
  {
    name: 'THE CURSED SHORE',
    cursed: true,
    width: 117,
    sea: 372,
    left: 4,
    right: 114,
    start: [6, 11],
    armed: true,
    build() {
      const ground = (x0, x1, row) => block(x0, x1, row, H - 1),
        ledge = (x0, x1, row) => block(x0, x1, row, row);
      ground(4, 16, 11);
      ground(19, 27, 10); // the first seashell and the first totem
      ledge(30, 31, 9);
      ledge(34, 35, 8);
      ledge(38, 39, 7); // up the stepping stones
      ground(42, 52, 8);
      ground(53, 55, 10);
      ground(56, 70, 11); // the cliff, and down to the beach
      ground(73, 83, 10);
      ledge(85, 86, 9);
      ledge(89, 89, 8); // the crab's cove
      ground(92, 113, 10); // the Cucumber's lair
    },
    palms: [
      [22, 10],
      [77, 10],
      [98, 10],
      [103, 10],
    ],
    planks: [],
    spikes: [
      [65, 11],
      [66, 11],
    ],
    backPalms: [
      ['palmBack', 9.4, 11],
      ['palmBack', 20.2, 10],
      ['palmBack', 45, 8],
      ['palmBack', 51.6, 8],
      ['palmBack', 59, 11],
      ['palmBack', 68, 11],
      ['palmBack', 81, 10],
      ['palmBack', 94.6, 10],
      ['palmBack', 106, 10],
    ],
    sidePalms: [
      ['palmBackL', 17, 11],
      ['palmBackR', 42, 8],
      ['palmBackL', 71, 11],
      ['palmBackR', 92, 10],
    ],
    signs: [{ x: 8, y: 8.4, key: ['THE SKULL IS CURSED!', 'THE TOTEMS ARE AWAKE'], touch: ['THE TOTEMS', 'ARE AWAKE!'] }],
    coins: [
      [9, 10.2],
      [10, 10.2],
      [17.5, 8.6],
      [18.5, 8.4],
      [22.45, 6.9],
      [24, 9.2],
      [31, 7.9],
      [35, 6.9],
      [39, 5.9],
      [44, 7.2],
      [47, 6],
      [48, 6],
      [54.5, 9.2],
      [61, 10.2],
      [62, 10.2],
      [65.5, 8.6],
      [66.5, 8.6],
      [72, 8.5],
      [77.45, 6.9],
      [86, 7.9],
      [89.5, 6.9],
      [98.45, 6.9],
      [103.45, 6.9],
    ],
    barrels: [
      [20.5, 10],
      [46, 8],
      [82.4, 10],
    ],
    potions: [
      [44.6, 8],
      [80, 10],
      [94, 10],
    ],
    sword: null,
    checkpoints: [
      [43, 8],
      [73.8, 10],
      [92.8, 10],
    ],
    cannons: [],
    shells: [
      [14.6, 11, 3],
      [50, 8, 3],
      [97, 10, 3],
    ],
    totems: () => [newTotem(26.4, 10, [2, 3], 2), newTotem(69.4, 11, [3, 1], 2)],
    foes: () => [
      newFoe('star', 61, 11, 56.6, 64.4, 3),
      newFoe('crab', 79, 10, 73.4, 83.6, 4),
      newFoe('cucumber', 106, 10, 93.4, 110.6, 10, true),
    ],
    chest: [111.9, 10],
    intro: 'THE CURSED CUCUMBER!',
    locked: 'THE CUCUMBER GUARDS IT',
    flag: [113.2, 10],
    music: ['music3', (144 * 60) / 140, 0.36],
    bossMusic: ['boss3', 85.7292, 0.34, 0.6],
    end: { title: 'CURSE LIFTED', lines: ['THE SKULL IS HOME', 'YOU ARE FREE!', ''], short: ['YOU ARE FREE!'] },
  },
  {
    name: 'THE STORM',
    storm: true,
    width: 118,
    sea: 372,
    left: 4,
    right: 114,
    start: [5.6, 10],
    armed: true,
    build() {
      const hull = (x0, x1, row) => block(x0, x1, row, H - 1);
      hull(4, 13, 10); // the last wreck by the shore
      hull(23, 33, 10);
      hull(30, 33, 8); // the crab's wreck
      hull(43, 56, 9);
      hull(43, 45, 8); // lightning, a shark and a cannon
      hull(72, 84, 10); // the starfish's wreck
      hull(92, 113, 9);
      hull(110, 113, 8); // the ship the Whale has taken
    },
    palms: [],
    planks: [
      [77, 79, 8],
      [97, 98, 7],
      [104, 105, 7],
    ],
    spikes: [],
    backPalms: [],
    sidePalms: [],
    boats: [
      [14.9, 19.6, 0],
      [57.6, 60.6, 2],
      [66.2, 67.8, 0],
    ], // drift between two places: where the left end goes, and a head start
    rafts: [
      [36, 37, 9],
      [40, 41, 8],
      [63, 64, 10],
      [86, 87, 9],
      [89, 90, 8],
    ], // wreckage that sinks soon after he lands on it
    bolts: [
      [47, 56, 9],
      [92.4, 109.6, 9, true],
    ], // where lightning strikes; true: only once the boss is angry
    masts: [
      [10, 10, 3],
      [26.4, 10, 4],
      [49.4, 9, 4],
      [81, 10, 3],
      [94.4, 9, 4],
      [101, 9, 5],
      [107.4, 9, 4],
    ],
    fallen: [
      [7.6, 10],
      [24.6, 10],
      [53, 9],
      [75.6, 10],
      [112, 8],
    ],
    signs: [
      { x: 8, y: 7.4, key: ['A STORM! HOP FROM', 'BOAT TO BOAT'], touch: ['HOP FROM', 'BOAT TO BOAT'] },
      { x: 45, y: 5.2, key: ['SPARKS ON DECK?', 'RUN! LIGHTNING!'], touch: ['SPARKS?', 'LIGHTNING!'] },
    ],
    coins: [
      [8, 9.2],
      [9, 9.2],
      [16.4, 8.8],
      [18.4, 8.4],
      [20.4, 8.8],
      [28, 9.2],
      [31, 7.2],
      [32, 7.2],
      [37, 7.9],
      [41, 6.9],
      [48, 8.2],
      [51, 8.2],
      [59.6, 9],
      [64, 8.8],
      [68.6, 9],
      [76, 9.2],
      [78, 6.9],
      [79, 6.9],
      [87, 7.9],
      [90, 6.9],
      [98, 5.9],
      [105, 5.9],
    ],
    barrels: [
      [12, 10, true],
      [29, 10],
      [46.6, 9, true],
      [80.6, 10],
      [82, 10, true],
    ],
    potions: [
      [44, 8],
      [78.5, 8],
    ],
    sword: null,
    checkpoints: [
      [43.8, 8],
      [72.8, 10],
      [92.8, 9],
    ],
    cannons: [
      [55.6, 9],
      [75, 10],
    ],
    saws: [
      [39, 5, 39, 9.6],
      [76.6, 10, 79.6, 10],
      [88.5, 4, 88.5, 9, 1],
    ],
    foes: () => [
      newFoe('crab', 27, 10, 23.5, 29.6, 2),
      newFoe('bomber', 32, 8, 31, 33.4, 2),
      newFoe('shark', 50, 9, 46.6, 54.4, 2),
      newFoe('star', 53, 9, 48, 54.4, 2),
      newFoe('star', 81, 10, 75.4, 84.4, 2),
      newFoe('shark', 83, 10, 79, 84.4, 2),
      newFoe('whale', 106, 9, 92.9, 109.1, 10, true),
    ],
    chest: [111.8, 8],
    intro: 'THE WHALE!',
    locked: 'THE WHALE IS IN YOUR WAY',
    music: ['music4', 7 * 16.0513, 0.6],
    bossMusic: ['boss4', (96 * 60) / 145, 0.31],
    end: { title: 'HOME FREE', lines: ['THE STORM IS OVER', 'THE GOLD IS YOURS!', ''], short: ['THE GOLD IS YOURS!'] },
  },
  {
    name: 'THE LOST VAULT',
    dusk: true,
    width: 118,
    sea: 372,
    left: 4,
    right: 113.6,
    start: [6, 11],
    armed: true,
    build() {
      const ground = (x0, x1, row) => block(x0, x1, row, H - 1);
      ground(4, 16, 11);
      block(13, 15, 8, 8); // the landing, and a piece above the palm
      ground(19, 36, 10);
      block(27, 36, 7, 9);
      block(27, 34, 8, 9, 0); // a hill with a hollow under it
      block(40, 41, 8, 8); // stepping stone, with a high road over it
      ground(44, 48, 9);
      ground(49, 64, 10); // the crab that swallowed a piece
      ground(67, 77, 10);
      block(77, 117, 3, H - 1); // the vault, carved into the cliff
      block(77, 80, 7, 9, 0);
      block(81, 113, 5, 10, 0);
      block(110, 113, 10, 10);
      block(77, 77, 7, 9, 2);
    },
    palms: [
      [10, 11],
      [24, 10],
    ],
    planks: [
      [90, 92, 9],
      [99, 101, 9],
    ],
    spikes: [
      [59, 10],
      [60, 10],
    ],
    rafts: [
      [38, 39, 5],
      [42, 43, 4],
    ],
    bolts: [],
    gate: [77, 7],
    backPalms: [
      ['palmBack', 7, 11],
      ['palmBack', 14.6, 11],
      ['palmBack', 20.6, 10],
      ['palmBack', 29.6, 7],
      ['palmBack', 34, 7],
      ['palmBack', 46, 9],
      ['palmBack', 51.4, 10],
      ['palmBack', 57, 10],
      ['palmBack', 63, 10],
      ['palmBack', 68.6, 10],
      ['palmBack', 73.6, 10],
      ['palmBack', 80, 3],
    ],
    sidePalms: [
      ['palmBackL', 17, 11],
      ['palmBackR', 44, 9],
      ['palmBackL', 65, 10],
    ],
    caves: [
      [27, 34, 8, 9],
      [77, 80, 7, 9],
      [81, 113, 5, 10],
    ],
    candles: [
      [29, 8.1],
      [79, 7.2],
      [83, 7],
      [88, 7],
      [95.5, 7],
      [103.4, 7],
      [108.6, 7],
    ],
    chains: [
      [86, 5],
      [93.4, 5],
      [98, 5],
      [106, 5],
    ],
    signs: [
      { x: 7.4, y: 8, key: ['A MAP IN 4 PIECES', 'FIND THEM ALL!'], touch: ['FIND 4', 'MAP PIECES'] },
      { x: 72.4, y: 7.5, key: ['ONLY A WHOLE MAP', 'OPENS THE VAULT'], touch: ['ONLY A WHOLE', 'MAP OPENS IT'] },
    ],
    maps: [[14.6, 7.2], [34.2, 9.2], [43, 2.9], null], // the crab has the last one
    coins: [
      [10.45, 7.9],
      [13.6, 7.2],
      [17.5, 8.8],
      [18.5, 8.8],
      [22, 9.2],
      [24.45, 6.9],
      [28.6, 9.2],
      [30, 6.2],
      [32, 6.2],
      [38.9, 4.1],
      [41, 7.2],
      [46, 8.2],
      [47, 8.2],
      [60, 8.8],
      [65.5, 8.2],
      [66.5, 8.2],
      [70, 9.2],
      [71, 9.2],
      [82.4, 10.2],
      [83.4, 10.2],
      [91.5, 8.1],
      [100.5, 8.1],
    ],
    barrels: [
      [21, 10, true],
      [46.4, 9],
      [70.4, 10, true],
      [74.4, 10],
      [85, 11, true],
    ],
    potions: [
      [35.4, 7],
      [80, 10],
    ],
    sword: null,
    checkpoints: [
      [19.8, 10],
      [44.8, 9],
      [67.8, 10],
      [79.4, 10],
    ],
    cannons: [],
    saws: [
      [28.6, 10, 30.8, 10],
      [41, 2.4, 41, 6.6],
      [65.98, 5, 65.98, 10, 0.8],
    ],
    swings: [[95.5, 5, 158, 0.75, 0]],
    shells: [[32.4, 10, 2]],
    totems: () => [newTotem(63.6, 10, [2, 3], 2)],
    foes: () => [
      newFoe('star', 23, 10, 19.4, 26.6, 2),
      newFoe('shark', 25, 10, 20.4, 26.6, 2),
      newFoe('bomber', 47.2, 9, 46.4, 48.4, 2),
      Object.assign(newFoe('crab', 54, 10, 49.4, 58.4, 3), { map: true }),
      newFoe('star', 56, 10, 51, 58.4, 2),
      newFoe('shark', 73, 10, 68.6, 76, 2),
      newFoe('star', 75, 10, 70, 76, 2),
      newFoe('bald', 98, 11, 82, 109.4, 6, true),
      newFoe('cucumber', 105, 11, 82, 109.4, 6, true),
    ],
    chest: [111.8, 10],
    intro: 'THEY WANT REVENGE!',
    locked: 'BEAT THEM BOTH FIRST',
    music: ['music5', (208 * 60) / 140, 0.36],
    bossMusic: ['boss5', 59.5618, 0.51],
    end: { title: 'RICHES!', lines: ['THE LOST VAULT', 'IS ALL YOURS!', ''], short: ['THE VAULT IS YOURS!'] },
  },
  {
    name: 'THE DEEP CAVE',
    deep: true,
    width: 112,
    height: 47,
    sea: 1194,
    water: [42, 54],
    left: 1,
    right: 108.6,
    start: [6, 8],
    armed: true,
    build() {
      block(0, 111, 8, H - 1);
      block(18, 111, 3, 7);
      const room = (x0, x1, y0, y1) => block(x0, x1, y0, y1, 0);
      room(14, 17, 8, 9);
      room(6, 27, 10, 36); // the way in, and one long shaft crossed by shelves
      block(10, 27, 14, 15);
      block(6, 22, 19, 20);
      block(11, 27, 24, 25); // down on the left, on the right, on the left again
      block(6, 12, 29, 30);
      block(17, 27, 29, 30);
      block(13, 16, 33, 33); // through the middle, by way of a small ledge
      room(28, 41, 32, 36);
      room(42, 54, 30, 42);
      room(55, 74, 31, 36); // along the bottom: falling rocks, the lake, the shark
      room(75, 79, 31, 39);
      room(80, 109, 34, 39);
      block(105, 109, 39, 39); // Big Guy's den
    },
    palms: [],
    planks: [
      [85, 87, 38],
      [95, 97, 38],
    ],
    rafts: [
      [43, 44, 36],
      [47, 48, 35],
      [51, 52, 36],
    ],
    bolts: [],
    spikes: [
      [8, 37],
      [9, 37],
      [10, 37],
      [18, 29],
      [13, 24],
      [58, 37],
      [59, 37],
    ],
    backPalms: [
      ['palmBack', 3, 8],
      ['palmBack', 9.6, 8],
      ['palmBack', 20, 3],
      ['palmBack', 24, 3],
    ],
    sidePalms: [],
    caves: [
      [14, 17, 8, 8],
      [0, 111, 9, 46],
    ],
    chains: [
      [15.6, 10],
      [25, 10],
      [8, 21],
      [20, 26],
      [31, 32],
      [64, 31],
      [90, 34],
      [100, 34],
    ],
    candles: [
      [12, 11.6],
      [22, 11.6],
      [7.4, 16.4],
      [18, 16.4],
      [25.6, 20.6],
      [14, 21.6],
      [7.4, 26],
      [21.6, 26.4],
      [9, 32],
      [20, 32.6],
      [29.4, 34],
      [36.6, 34],
      [45.6, 32],
      [51, 32],
      [57, 33.4],
      [67.4, 33.4],
      [73, 33.4],
      [77.4, 36],
      [84, 36],
      [92, 36],
      [100, 36],
      [107.6, 36],
    ],
    signs: [
      { x: 7, y: 5.8, key: ['THE TREASURE IS DOWN', 'DROP INTO THE CAVE!'], touch: ['DROP INTO', 'THE CAVE!'] },
      { x: 25, y: 21.2, key: ['WATCH THE CEILING!'], touch: ['LOOK UP!'] },
    ],
    saws: [
      [9.6, 19, 11, 19],
      [46, 32, 46, 36.4, 0.6],
      [82.4, 40, 86, 40],
    ],
    stones: [
      [21.6, 10],
      [11.8, 10],
      [19.4, 21],
      [15.4, 21],
      [61.4, 31],
      [66.4, 31],
      [71, 31],
    ], // stalactites that fall when he walks under
    swings: [
      [24, 31, 165, 0.8, 0],
      [50, 30, 128, 0.9, 0.5],
      [77.4, 31, 185, 0.35, 1],
    ], // spiked balls: where the chain hangs, its length, how far it swings, a head start
    crushers: [
      [32, 32, 37],
      [38, 32, 37],
    ],
    fires: [
      [12.4, 19, 0],
      [15.6, 19, 1.3],
      [18.4, 19, 0.4],
      [35, 37, 0],
    ], // stone faces that slam down; vents that flare in turn
    coins: [
      [11, 7.2],
      [12, 7.2],
      [15.95, 9],
      [15.95, 10.6],
      [15.95, 12.2],
      [24.6, 13.2],
      [25.6, 13.2],
      [8, 14.6],
      [8, 16.2],
      [12, 18.2],
      [25, 18],
      [25, 19.6],
      [17.4, 23.2],
      [8.4, 24.6],
      [8.4, 26.2],
      [23.6, 28.2],
      [24.6, 28.2],
      [14.95, 29],
      [14.95, 30.6],
      [18.6, 34.4],
      [20, 35.4],
      [33.6, 36.2],
      [36.4, 36.2],
      [44, 34.8],
      [48, 33.8],
      [52, 34.8],
      [59, 34.6],
      [86.5, 37],
      [96.5, 37],
    ],
    barrels: [
      [26.4, 14, true],
      [7.2, 29],
      [26.2, 29, true],
      [28.6, 37],
      [61, 37, true],
    ],
    potions: [[21.6, 29]],
    sword: null,
    checkpoints: [
      [7.8, 19],
      [25, 24],
      [18.6, 37],
      [56, 37],
      [76.6, 40],
    ],
    cannons: [],
    shells: [
      [20.4, 19, 2],
      [73, 37, 2],
    ],
    totems: () => [newTotem(25, 29, [2, 3], 2)],
    foes: () => [
      newFoe('crab', 20, 14, 18, 26, 2),
      newFoe('star', 24, 14, 19, 26, 2),
      newFoe('star', 17, 24, 14.6, 21, 2),
      newFoe('crab', 20, 24, 15, 22, 2),
      newFoe('shark', 25, 37, 20, 27.4, 2),
      newFoe('bomber', 40.4, 37, 39.6, 41.4, 2),
      newFoe('shark', 63, 37, 61, 66.4, 2),
      newFoe('star', 69, 37, 66.6, 71.4, 2),
      newFoe('bomber', 71.4, 37, 70.6, 72, 2),
      newFoe('bigguy', 98, 40, 80.6, 104.4, 11, true),
    ],
    chest: [107, 39],
    intro: 'BIG GUY!',
    locked: 'BIG GUY IS IN YOUR WAY',
    music: ['music6', 128, 0.33],
    bossMusic: ['boss6', 36.0123, 0.34, 32],
    end: { title: 'DEEP RICHES', lines: ['THE CAVE GIVES UP', 'ITS TREASURE!', ''], short: ['CAVE TREASURE!'] },
  },
  {
    name: "THE CAPTAIN'S SHIP",
    raid: true,
    width: 177,
    sea: 378,
    left: 3,
    right: 173,
    start: [5, 11],
    armed: true,
    build() {
      const room = (x0, x1, y0, y1) => block(x0, x1, y0, y1, 0);
      block(3, 9, 11, H - 1);
      block(17, 44, 10, H - 1);
      block(38, 44, 8, 9); // our own deck, then theirs, with the bomb thrower up on the quarterdeck
      block(45, 176, 1, H - 1);
      room(45, 58, 4, 7); // inside: the gun deck
      room(59, 86, 4, 10);
      block(74, 78, 8, 10);
      block(73, 73, 10, 10); // the hold, with a second bomb thrower on the crates' ledge
      room(87, 89, 7, 10);
      room(90, 113, 4, H - 1); // the flooded hold: rafts, and two stacks of ballast to rest on
      block(96, 98, 9, H - 1);
      block(105, 107, 9, H - 1);
      room(114, 130, 4, 10); // the galley and its stoves
      room(131, 144, 4, 10);
      block(134, 138, 8, 10);
      block(133, 133, 10, 10); // the powder room, with a bomb thrower on the stack
      room(145, 150, 7, 10);
      room(151, 173, 4, 10); // past the spikes and a cannon to the captain's cabin
    },
    palms: [],
    planks: [
      [91, 93, 10],
      [109, 111, 9],
      [156, 158, 9],
      [165, 167, 9],
    ],
    spikes: [
      [65, 11],
      [66, 11],
      [146, 11],
      [147, 11],
    ],
    backPalms: [],
    sidePalms: [],
    boats: [[10.4, 13.6, 0]],
    pool: [90, 113],
    rafts: [[100, 102, 8]],
    fires: [
      [118.6, 11, 0],
      [121.4, 11, 1.3],
      [124.2, 11, 0.5],
    ],
    swings: [[122.8, 4, 172, 0.62, 0]],
    bolts: [],
    hold: [
      [87, 89, 7, 10],
      [90, 113, 4, 15],
      [114, 130, 4, 10],
      [131, 144, 4, 10],
      [45, 58, 4, 7],
      [59, 86, 4, 10],
      [145, 150, 7, 10],
      [151, 173, 4, 10],
    ],
    masts: [
      [7, 11, 3],
      [22, 10, 5],
      [33.4, 10, 5],
    ],
    fallen: [],
    door: [47.2, 8],
    windows: [
      [94, 5.6],
      [103.4, 5.6],
      [111, 5.6],
      [118, 5.8],
      [127, 5.8],
      [136, 5],
      [142, 6],
      [50, 5],
      [56, 5],
      [63, 6.2],
      [70, 6.2],
      [83, 6.2],
      [154, 6],
      [162, 6],
      [169.6, 6],
    ],
    chains: [
      [91.4, 4],
      [99.4, 4],
      [108.6, 4],
      [115.4, 4],
      [129.6, 4],
      [132, 4],
      [53, 4],
      [61, 4],
      [67.4, 4],
      [80, 4],
      [158.6, 4],
      [166, 4],
    ],
    candles: [
      [88, 8.4],
      [97.5, 7.2],
      [106.5, 7.2],
      [116.6, 8.6],
      [126, 8.6],
      [131.4, 8.6],
      [140.4, 8.6],
      [48.9, 6],
      [60, 8.6],
      [72.4, 8.4],
      [85.8, 8.6],
      [148, 8.4],
      [152, 8.6],
      [164, 8.6],
      [172.4, 8.6],
    ],
    stores: [
      [87.6, 11, 1],
      [98.6, 9, 2],
      [105.5, 9, 4],
      [116, 11, 0],
      [117, 11, 4],
      [127.4, 11, 3],
      [129.4, 11, 0],
      [130.4, 11, 1],
      [135, 8, 0],
      [140.2, 11, 0],
      [144.4, 11, 0],
      [45.8, 8, 1],
      [51.4, 8, 0],
      [52.4, 8, 4],
      [61.6, 11, 0],
      [62.6, 11, 1],
      [70.4, 11, 3],
      [81.8, 11, 0],
      [85.6, 11, 5],
      [154.6, 11, 0],
      [155.6, 11, 0],
      [160.6, 11, 2],
      [170, 11, 4],
    ],
    signs: [{ x: 6, y: 7.6, key: ['HIT THEIR BOMBS', 'TO KNOCK THEM BACK!'], touch: ['HIT THEIR', 'BOMBS BACK!'] }],
    coins: [
      [93, 8.8],
      [97.5, 6.6],
      [102, 6.8],
      [106.5, 6.6],
      [111, 7.8],
      [120, 10],
      [122.8, 10],
      [128, 10.2],
      [136, 6.8],
      [137, 6.8],
      [142, 10.2],
      [8, 10.2],
      [12, 9.6],
      [14, 9.6],
      [19, 9.2],
      [22, 9.2],
      [23, 9.2],
      [31, 9.2],
      [35, 9.2],
      [41, 6.4],
      [42, 6.4],
      [50, 7.2],
      [53.6, 7.2],
      [62, 10.2],
      [65.9, 8.6],
      [75, 6.8],
      [76, 6.8],
      [82, 10.2],
      [147, 8.4],
      [148.6, 10.2],
      [157, 8.1],
      [166, 8.1],
    ],
    barrels: [
      [106.9, 9, true],
      [131.6, 11],
      [139.8, 11, true],
      [20.6, 10, true],
      [36.6, 10],
      [49.6, 8, true],
      [80.6, 11, true],
    ],
    potions: [
      [126.2, 11],
      [48.6, 8],
      [84, 11],
      [159, 9],
    ],
    sword: null,
    checkpoints: [
      [18.2, 10],
      [46, 8],
      [60, 11],
      [80.4, 11],
      [88, 11],
      [97, 9],
      [114.9, 11],
      [131, 11],
      [152, 11],
    ],
    cannons: [
      [57.4, 8],
      [150.2, 11],
    ],
    saws: [
      [30.4, 10, 33, 10],
      [51.6, 8, 54.6, 8],
      [68, 11, 70.4, 11],
      [148.6, 7.4, 148.6, 11, 0.5],
    ],
    foes: () => [
      newFoe('shark', 25, 10, 20.4, 30, 2),
      newFoe('crab', 28, 10, 21, 30, 2),
      newFoe('star', 35, 10, 32, 36, 2),
      newFoe('bomber', 42.6, 8, 41, 43.8, 2),
      newFoe('shark', 54, 8, 50.4, 55.6, 2),
      newFoe('crab', 63.4, 11, 62, 64.8, 2),
      newFoe('star', 71.4, 11, 69.6, 72.2, 2),
      newFoe('bomber', 77.4, 8, 76.6, 78.2, 2),
      newFoe('shark', 84, 11, 81.6, 86, 2),
      newFoe('star', 85.4, 11, 82, 86, 2),
      newFoe('crab', 106.4, 9, 105.4, 107.6, 2),
      newFoe('star', 121, 11, 116.6, 126, 2),
      newFoe('shark', 127.4, 11, 126.4, 128.6, 2),
      newFoe('bomber', 137.4, 8, 136.6, 138.4, 2),
      newFoe('shark', 141, 11, 139.4, 144, 2),
      newFoe('crab', 143, 11, 139.6, 144, 2),
      newFoe('captain', 166, 11, 152, 169.4, 14, true),
    ],
    chest: [171.4, 11],
    intro: 'THE CAPTAIN!',
    locked: 'THE CAPTAIN IS IN YOUR WAY',
    music: ['music7', (96 * 60) / 140, 0.31],
    bossMusic: ['boss7', (46 * 4 * 60) / 165.88, 0.3],
    end: { title: 'NEW CAPTAIN!', lines: ['THE RIVAL IS BEATEN', 'HIS SHIP IS YOURS!', ''], short: ['HIS SHIP IS YOURS!'] },
  },
];
const WINDOW_ROW = (x) => (x < 31 ? 7.2 : x < 63 ? 5 : x < 88 ? 8.2 : 6);
const rock = (tx, ty) =>
  ty >= H ? !!grid[H - 1][clamp(tx, 0, W - 1)] : ty < 0 || tx < 0 || tx >= W ? !!lv.ship || (!!lv.deep && ty >= 0) : !!grid[ty][tx];

const solid = rock;
// Pick the terrain tile that fits the open sides and corners around a cell.
const CORNERS = {
  1: [7, 1],
  2: [6, 1],
  4: [6, 0],
  8: [7, 0],
  3: [9, 0],
  6: [10, 0],
  9: [9, 1],
  12: [10, 1],
  11: [12, 0],
  7: [13, 0],
  13: [12, 1],
  14: [13, 1],
  15: [15, 0],
  5: [15, 1],
  10: [16, 1],
};
function tileFor(x, y) {
  const solid = (a, b) => rock(a, b) && grid[b]?.[a] !== 2; // a gate is no part of the cliff around it
  const u = solid(x, y - 1),
    d = solid(x, y + 1),
    l = solid(x - 1, y),
    r = solid(x + 1, y);
  const col = l && r ? 1 : r ? 0 : l ? 2 : 4,
    row = u && d ? 1 : d ? 0 : u ? 2 : 4;
  const m =
    (u && l && !solid(x - 1, y - 1) ? 1 : 0) |
    (u && r && !solid(x + 1, y - 1) ? 2 : 0) |
    (d && r && !solid(x + 1, y + 1) ? 4 : 0) |
    (d && l && !solid(x - 1, y + 1) ? 8 : 0);
  if (m) {
    if (col === 1 && row === 1) return CORNERS[m];
    if (col === 1 && row === 0)
      return [
        [9, 3],
        [10, 3],
        [13, 3],
      ][m / 4 - 1];
    if (col === 0 && row === 1) return m === 2 ? [6, 4] : m === 4 ? [6, 3] : [12, 3];
    if (col === 2 && row === 1) return m === 1 ? [7, 4] : m === 8 ? [7, 3] : [13, 4];
  }
  return [col, row];
}
