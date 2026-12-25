// Curse of Plunder Island. Copyright (C) 2026 Jeremy Stevens
// SPDX-License-Identifier: GPL-3.0-only
// What the game keeps track of while you play, and how a level is set up.

// From level 4 on: enemies think and move faster, finish an attack once it has begun, hits throw him further, and heavy things count double.
// All of that is Hard; on Easy the later levels play by the rules of the first three, with two more lives.
let easy = true;
try {
  easy = localStorage.getItem('plunder-mode') !== 'hard';
} catch {}
const PACE = [1, 1, 1, 1.15, 1.2, 1.28, 1.45],
  pace = () => (easy ? 1 : PACE[stage]),
  hard = () => stage > 2 && !easy;
const duel = () => stage === LEVELS.length - 1 && bossSeen,
  heavy = () => (hard() && !duel() ? 2 : 1),
  allLives = () => (easy ? 5 : 3);
function setEasy(v) {
  easy = v;
  try {
    localStorage.setItem('plunder-mode', v ? 'easy' : 'hard');
  } catch {}
}
let lives = 3,
  overT = 0;
let mode = 'press',
  paused = false,
  clock = 0,
  cam = { x: 0, y: 0 },
  shake = 0,
  freeze = 0;
let hero, crab, coins, barrels, potion, sword, dropped, fx, bits, chest, run, note, bossSeen;

function newHero(x, y, armed) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    hw: 8,
    h: 24,
    dir: 1,
    ground: false,
    armed,
    hp: HERO_HP,
    anim: 'idle',
    at: 0,
    coyote: 0,
    wantJump: 0,
    attack: 0,
    attackT: 0,
    combo: 0,
    comboT: 0,
    wantAttack: 0,
    struck: null,
    safe: 0,
    hurt: 0,
    land: 0,
    dead: false,
    deadT: 0,
    step: 0,
    wind: 0,
  };
}
// kind, where it stands (tiles), the stretch it keeps to, how many hits it takes, and whether it guards the chest
const KINDS = {
  crab: { p: 'c', hw: 13, h: 18, w: 72, feet: 29, dead: 32 },
  shark: { p: 's', hw: 10, h: 21, w: 34, feet: 28, dead: 30 },
  star: { p: 't', hw: 10, h: 19, w: 34, feet: 29, dead: 30 },
  // the bosses are drawn twice the size of everyone else; mid is the middle of the body, and `left` marks art that faces left
  bomber: { p: 'c', hw: 13, h: 18, w: 72, feet: 29, dead: 32 },
  captain: { p: 'k', hw: 13, h: 54, w: 80, feet: 72, dead: 72, mid: 35 },
  bald: { p: 'b', hw: 13, h: 50, w: 63, feet: 67, dead: 67, mid: 29 },
  bombguy: { p: 'g', hw: 14, h: 46, w: 58, feet: 58, dead: 58, mid: 27 },
  cucumber: { p: 'u', hw: 11, h: 54, w: 64, feet: 68, dead: 68, mid: 33, left: true },
  whale: { p: 'w', hw: 22, h: 36, w: 68, feet: 46, dead: 46, mid: 33, left: true },
  bigguy: { p: 'm', hw: 17, h: 58, w: 77, feet: 74, dead: 74, mid: 32 },
};
function newFoe(kind, x, row, a, b, hp, boss = false) {
  const k = KINDS[kind];
  return {
    kind,
    k,
    x: x * T,
    y: row * T,
    vx: 0,
    vy: 0,
    hw: k.hw,
    h: k.h,
    dir: -1,
    ground: true,
    hp,
    full: hp,
    boss,
    a: a * T,
    b: b * T,
    x0: x,
    row,
    state: 'walk',
    st: 0,
    anim: k.p + 'Run',
    at: 0,
    safe: 0,
    rest: 0,
    alert: -1,
    hitHero: false,
  };
}
const fresh = (f) => (f.hp > 0 ? Object.assign(newFoe(f.kind, f.x0, f.row, f.a / T, f.b / T, f.full, f.boss), { map: f.map }) : f);
let foes = [],
  cannons = [],
  balls = [],
  potions = [],
  key = null,
  hasKey = false,
  coinTotal = 0,
  shells = [],
  totems = [],
  skull = null,
  rafts = [],
  bolts = [],
  nextBolt = 0,
  flash = 0,
  gale = 0,
  maps = [],
  gate = null,
  stones = [],
  swings = [],
  crushers = [],
  fires = [],
  bombs = [],
  saws = [],
  waves = [],
  rocks = [],
  lamp = null;
// In level 5 two of them fight as a pair: the chest opens once both are down.
function findBoss() {
  const b = foes.filter((f) => f.boss);
  if (b.length < 2) return b[0];
  return {
    pair: b,
    full: b.reduce((n, f) => n + f.full, 0),
    get hp() {
      return b.reduce((n, f) => n + Math.max(0, f.hp), 0);
    },
  };
}
function reset(n = stage) {
  stage = n;
  lv = LEVELS[n];
  W = lv.width;
  H = lv.height ?? 16;
  SEA = lv.sea;
  LEFT = lv.left * T + 10;
  RIGHT = lv.right * T - 10;
  grid = Array.from({ length: H }, () => new Uint8Array(W));
  lv.build();
  const palms = lv.palms.map(([tx, row]) => ({ x: tx * T + 15, y: row * T }));
  tops = [
    ...palms.map((p) => ({ x0: p.x - 15, x1: p.x + 15, y: p.y - 66, palm: p })),
    ...lv.planks.map(([x0, x1, row]) => ({ x0: x0 * T, x1: (x1 + 1) * T, y: row * T, plank: [x0, x1] })),
  ];
  rafts = [
    ...(lv.boats ?? []).map(([a, b, t]) => ({ boat: true, a: a * T, b: b * T, t })),
    ...(lv.rafts ?? []).map(([x0, x1, row]) => ({ x0: x0 * T, x1: (x1 + 1) * T, home: row * T, raft: [x0, x1], t: 0 })),
  ];
  tops.push(...rafts);
  for (const f of rafts) floatRaft(f, 0);
  bolts = [];
  nextBolt = 1.5;
  flash = 0;
  gale = lv.storm ? 1 : 0;
  spikes = lv.spikes.map(([tx, row]) => ({ x: tx * T, y: row * T }));
  run = { coins: 0, falls: 0, time: 0, spot: { x: lv.start[0] * T, y: lv.start[1] * T, armed: lv.armed } };
  hero = newHero(run.spot.x, run.spot.y, lv.armed);
  foes = lv.foes();
  if (easy && stage > 2) for (const f of foes) if (f.boss) f.hp = f.full = Math.ceil(f.hp * 0.75);
  totems = lv.totems?.() ?? [];
  crab = findBoss();
  shells = (lv.shells ?? []).map(([x, row, hp]) => ({ x: x * T, y: row * T, dir: -1, hp, t: 0, state: 'shut', hit: 9 }));
  skull = lv.cursed ? { x: hero.x - 40, y: hero.y - 60 } : null;
  bossSeen = false;
  coins = lv.coins.map(([x, y]) => ({ x: x * T, y: y * T, vy: 0, loose: false }));
  barrels = lv.barrels.map(([x, row, box]) => ({ x: x * T, y: row * T, hp: 2, t: 9, box }));
  coinTotal = coins.length + barrels.length + (lv.shells?.length ?? 0); // barrels and seashells hold one each
  cannons = lv.cannons.map(([x, row]) => ({ x: x * T, y: row * T, dir: -1, hp: stage > 2 ? 2 : 3, t: 1, hit: 9, gone: 0 }));
  balls = [];
  potions = lv.potions.map(([x, row]) => ({ x: x * T, y: row * T }));
  key = null;
  hasKey = false;
  sword = lv.sword && { x: lv.sword[0] * T, y: lv.sword[1] * T - 24 };
  dropped = null;
  fx = [];
  bits = [];
  note = null;
  bombs = [];
  waves = [];
  rocks = [];
  saws = (lv.saws ?? [])
    .filter((w) => !easy || w[1] === w[3])
    .map(([x0, y0, x1, y1, t = 0, rate = 1.9]) => ({
      x0: x0 * T,
      y0: y0 * T,
      x1: x1 * T,
      y1: y1 * T,
      t,
      rate,
      x: x0 * T,
      y: y0 * T,
      air: y0 !== y1,
    }));
  for (const s of saws) updateSaw(s, 0);
  swings = (lv.swings ?? []).map(([x, row, len, wide, t]) => ({ x: x * T, y: row * T, len, wide, t, bx: 0, by: 0 }));
  for (const s of swings) updateSwing(s, 0);
  crushers = (lv.crushers ?? []).map(([x, row, floor]) => ({
    x: x * T,
    top: row * T,
    y: row * T,
    floor: floor * T - 32,
    vy: 0,
    t: 0,
    state: 'wait',
  }));
  fires = (lv.fires ?? []).map(([x, row, t]) => ({ x: x * T, y: row * T, t }));
  stones = (lv.stones ?? []).map(([x, row]) => newStone(x * T, row * T));
  maps = (lv.maps ?? []).map((m) => ({ x: m && m[0] * T, y: m && m[1] * T, got: false, hidden: !m, vy: 0, wait: 0 }));
  gate = lv.gate ? { x: lv.gate[0] * T, y: lv.gate[1] * T, t: -1 } : null;
  chest = { x: lv.chest[0] * T, y: lv.chest[1] * T, t: -1 };
  loadMusic();
}
function enter(n, keep = false) {
  if (!keep) lives = allLives();
  mode = 'play';
  reset(n);
  follow(0, true);
  say(lv.name);
}
