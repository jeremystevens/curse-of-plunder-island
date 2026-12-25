// Curse of Plunder Island. Copyright (C) 2026 Jeremy Stevens
// SPDX-License-Identifier: GPL-3.0-only
// Physics, boats, traps and the weather.

function move(e, dt) {
  e.x += e.vx * dt;
  const y0 = Math.floor((e.y - e.h) / T),
    y1 = Math.floor((e.y - 0.01) / T);
  for (let ty = y0; ty <= y1; ty++) {
    if (e.vx > 0 && solid(Math.floor((e.x + e.hw) / T), ty)) {
      e.x = Math.floor((e.x + e.hw) / T) * T - e.hw - 0.01;
      e.vx = 0;
    }
    if (e.vx < 0 && solid(Math.floor((e.x - e.hw) / T), ty)) {
      e.x = Math.floor((e.x - e.hw) / T + 1) * T + e.hw + 0.01;
      e.vx = 0;
    }
  }
  e.vy = Math.min(e.vy + GRAVITY * dt, 520);
  const before = e.y;
  e.y += e.vy * dt;
  e.ground = false;
  e.on = null;
  const a = Math.floor((e.x - e.hw) / T),
    b = Math.floor((e.x + e.hw) / T);
  for (let tx = a; tx <= b; tx++) {
    if (e.vy >= 0 && solid(tx, Math.floor(e.y / T))) {
      e.y = Math.floor(e.y / T) * T;
      e.vy = 0;
      e.ground = true;
    } else if (e.vy < 0 && solid(tx, Math.floor((e.y - e.h) / T))) {
      e.y = Math.floor((e.y - e.h) / T + 1) * T + e.h;
      e.vy = 0;
    }
  }
  if (e.vy >= 0 && e === hero)
    for (const p of tops)
      if (before <= p.y + 0.5 && e.y >= p.y && e.x + 5 > p.x0 && e.x - 5 < p.x1) {
        e.y = p.y;
        e.vy = 0;
        e.ground = true;
        e.on = p;
      }
}
// Boats drift to and fro and carry him along; loose planks shake, sink, and float back up later.
function floatRaft(f, dt) {
  const x = f.x0,
    on = hero?.on === f && hero.ground;
  if (f.boat) {
    f.t += dt;
    const mid = (f.a + f.b) / 2,
      reach = (f.b - f.a) / 2;
    f.x0 = mid - reach * Math.cos((f.t * (easy ? 46 : 62)) / reach);
    f.x1 = f.x0 + 68;
    f.y = SEA - 17 + Math.sin(f.t * 1.9) * 3;
  } else {
    if (on || f.t) f.t += dt;
    const firm = easy && stage > 2 ? 1.4 : 0.7;
    f.y = f.home + (f.t > firm ? (f.t - firm) ** 2 * 150 : 0);
    if (f.t > firm + 2.7) {
      f.t = 0;
      f.y = f.home;
    }
  }
  if (on && !hero.dead) {
    hero.y = f.y;
    if (f.boat) hero.x += f.x0 - x;
  }
}
// Stalactites: one shakes loose when he walks under it. Big Guy brings them down by landing hard, and one can stun him.
const newStone = (x, top, called = false) => ({ x, top, y: top, vy: 0, state: called ? 'shake' : 'hang', t: 0, called });
function caveIn() {
  const n = crab.hp <= crab.full / 2 ? 4 : 3,
    a = 80.6 * T,
    b = 104.4 * T;
  for (let i = 0; i < n; i++)
    stones.push(
      newStone(clamp(hero.x + (i ? (i === 1 ? 1 : -1) * (i === 3 ? rnd(120, 160) : rnd(50, 90)) : rnd(-10, 10)), a, b), 34 * T, true),
    );
}
function updateStone(s, dt) {
  s.t += dt;
  if (s.state === 'hang') {
    if (!hero.dead && mode === 'play' && Math.abs(hero.x - s.x) < 30 && hero.y > s.top && hero.y - s.top < 7 * T) {
      s.state = 'shake';
      s.t = 0;
    }
    return;
  }
  if (s.state === 'shake') {
    if (Math.random() < dt * 24)
      bits.push({ spark: true, tone: '#9197b0', x: s.x + rnd(-6, 6), y: s.top + 4, vx: rnd(-8, 8), vy: 0, life: 0.7 });
    if (s.t > (s.called ? 0.8 : 0.5)) {
      s.state = 'fall';
      sfx('crack');
    }
    return;
  }
  if (s.state !== 'fall') return;
  s.vy = Math.min(440, s.vy + 800 * dt);
  s.y += s.vy * dt;
  const tip = s.y + 30;
  const struck = crab.boss && crab.hp > 0 && s.called && bodyHit(s.x - 7, s.y, s.x + 7, tip, crab);
  if (bodyHit(s.x - 5, s.y + 4, s.x + 5, tip, hero)) hurtHero(s.x, heavy());
  if (struck) {
    crab.hp = Math.max(1, crab.hp - 1);
    crab.safe = 0.2;
    turn(crab, 'dizzy');
    sfx('strike');
  }
  if (struck || solid(Math.floor(s.x / T), Math.floor(tip / T))) {
    s.state = 'gone';
    shake = Math.max(shake, 3);
    sfx('land');
    for (let i = 0; i < 9; i++)
      bits.push({
        spark: true,
        big: (i % 3) + 2,
        tone: ['#716b8e', '#9197b0', '#5a4e73'][i % 3],
        x: s.x,
        y: tip - 4,
        vx: rnd(-110, 110),
        vy: rnd(-200, -60),
        life: rnd(0.4, 0.7),
      });
  }
}
function updateSwing(s, dt) {
  s.t += dt;
  const a = s.wide * Math.sin(((s.t * 14) / Math.sqrt(s.len)) * 1.6);
  s.bx = s.x + Math.sin(a) * s.len;
  s.by = s.y + Math.cos(a) * s.len;
  if (dt && bodyHit(s.bx - 9, s.by - 9, s.bx + 9, s.by + 9, hero)) hurtHero(s.bx, heavy());
}
// A stone face wakes when he comes near, slams down, rests, and grinds back up. Only the fall hurts; at rest it shoves him aside.
function updateCrusher(c, dt) {
  c.t += dt;
  const go = (n) => {
      c.state = n;
      c.t = 0;
    },
    dx = hero.x - c.x;
  if (c.state === 'wait') {
    if (!hero.dead && mode === 'play' && c.t > 0.4 && Math.abs(dx) < 46 && hero.y > c.top && hero.y <= c.floor + 40) go('wake');
  } else if (c.state === 'wake') {
    if (c.t > 0.45) {
      go('fall');
      c.vy = 60;
    }
  } else if (c.state === 'fall') {
    c.vy = Math.min(500, c.vy + 1300 * dt);
    c.y += c.vy * dt;
    if (bodyHit(c.x - 15, c.y, c.x + 15, c.y + 32, hero)) hurtHero(c.x, heavy());
    if (c.y >= c.floor) {
      c.y = c.floor;
      go('down');
      if (Math.abs(dx) < 420) {
        shake = Math.max(shake, 5);
        sfx('boom');
      }
      puff('dustFall', c.x, c.floor + 32);
    }
  } else if (c.state === 'down') {
    if (c.t > 1) go('rise');
  } else {
    c.y = Math.max(c.top, c.y - 60 * dt);
    if (c.y === c.top) go('wait');
  }
  if ((c.state === 'down' || c.state === 'rise') && !hero.dead && bodyHit(c.x - 16, c.y, c.x + 16, c.y + 32, hero)) {
    const away = dx < 0 ? -1 : 1;
    hero.x = away < 0 ? Math.max(c.x - 24.1, hero.x - 260 * dt) : Math.min(c.x + 24.1, hero.x + 260 * dt);
    if (hero.vx * away < 0) hero.vx = 0;
  }
}
const flare = (f) => {
  const t = f.t % 2.8;
  return t < 1.5 ? 0 : t < 2 ? 1 : 2;
}; // resting, about to blow, burning
function updateFire(f, dt) {
  const was = flare(f);
  f.t += dt;
  const now = flare(f);
  if (now === 2 && was < 2 && Math.abs(hero.x - f.x) < 220 && Math.abs(hero.y - f.y) < 130) sfx('flame');
  if (now === 2 && bodyHit(f.x - 5, f.y - 20, f.x + 5, f.y - 2, hero)) hurtHero(f.x);
}
// Lightning: sparks on the deck give a second's warning, then the bolt hits. It stuns the Whale too.
function updateStorm(dt) {
  flash = Math.max(0, flash - dt * 2.5);
  gale = Math.max(0, Math.min(1, gale + (mode === 'won' ? -dt * 0.5 : dt)));
  const zone =
    !hero.dead &&
    mode === 'play' &&
    lv.bolts.find(([a, b, , late]) => hero.x > a * T && hero.x < b * T && (!late || (crab.hp > 0 && crab.hp <= crab.full / 2)));
  if (zone && (nextBolt -= dt) <= 0) {
    nextBolt = zone[3] ? 3.2 : 2.5;
    bolts.push({
      x: clamp(hero.x + rnd(-24, 64) * hero.dir, zone[0] * T + 12, zone[1] * T - 12),
      y: zone[2] * T,
      t: 0,
      seed: Math.random() * 99,
    });
  }
  for (const b of bolts) {
    const was = b.t;
    b.t += dt;
    if (was < 1 && b.t >= 1) {
      flash = 1;
      shake = Math.max(shake, 5);
      sfx('thunder');
      burst(b.x, b.y - 4, 10);
      if (crab.hp > 0 && Math.abs(crab.x - b.x) < 24 && crab.state !== 'hit') turn(crab, 'dizzy');
    }
    if (b.t >= 1 && b.t < 1.15 && Math.abs(hero.x - b.x) < 20 && hero.y <= b.y + 2) hurtHero(b.x, heavy());
  }
  bolts = bolts.filter((b) => b.t < 1.3);
}
const play = (e, name) => {
  if (e.anim !== name) {
    e.anim = name;
    e.at = 0;
  }
};
const hit = (ax0, ay0, ax1, ay1, bx0, by0, bx1, by1) => ax0 < bx1 && ax1 > bx0 && ay0 < by1 && ay1 > by0;
const bodyHit = (x0, y0, x1, y1, e) => hit(x0, y0, x1, y1, e.x - e.hw, e.y - e.h, e.x + e.hw, e.y);
const puff = (name, x, y, dir = 1, fps = 12, follow = null) => fx.push({ name, x, y, dir, fps, t: 0, follow });
const say = (text, high = 0.68) => {
  note = { text, high, t: 2.2 };
};
