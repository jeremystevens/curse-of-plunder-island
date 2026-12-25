// Curse of Plunder Island. Copyright (C) 2026 Jeremy Stevens
// SPDX-License-Identifier: GPL-3.0-only
// The boss of each level.

// Bosses. Each has a close blow (hot: when it lands, reach and high: how far) and turns every few seconds to one of its own moves:
// brace > charge, crouch > leap, toss (bombs), blow (a gust that shoves him back), gulp (draws him in), lift > hurl (a boulder). From half health it uses the `mad` list.
const BOSSES = {
  bald: {
    reach: 36,
    high: 46,
    near: 46,
    wind: 0.46,
    hot: [0.18, 0.32],
    snap: 0.6,
    run: 64,
    fast: 84,
    every: 2.6,
    calm: ['brace'],
    mad: ['brace', 'crouch'],
  },
  bombguy: { shy: 105, run: 84, fast: 100, every: 1.15, calm: ['toss', 'toss', 'crouch'], mad: ['toss', 'crouch'] },
  cucumber: {
    reach: 34,
    high: 50,
    near: 44,
    wind: 0.42,
    hot: [0.15, 0.32],
    snap: 0.55,
    run: 66,
    fast: 88,
    every: 2.4,
    calm: ['blow'],
    mad: ['blow', 'crouch'],
  },
  whale: {
    reach: 44,
    high: 34,
    near: 56,
    wind: 0.45,
    hot: [0.15, 0.3],
    snap: 0.55,
    run: 58,
    fast: 74,
    every: 2.1,
    jump: 430,
    calm: ['crouch', 'gulp'],
    mad: ['crouch', 'gulp', 'brace'],
  },
  bigguy: {
    reach: 50,
    high: 48,
    near: 56,
    wind: 0.44,
    hot: [0.15, 0.28],
    snap: 0.6,
    run: 56,
    fast: 74,
    every: 2.2,
    calm: ['lift', 'crouch'],
    mad: ['crouch', 'lift', 'brace'],
  },
};
function bossMind(c, dt, dx) {
  const m = BOSSES[c.kind],
    p = c.k.p,
    dist = Math.abs(dx),
    angry = enraged(c),
    near = sees(c, bossSeen ? 700 : 250, 190),
    toward = Math.sign(dx) || 1;
  if (c.state === 'chase') c.plan = (c.plan ?? m.every - 1) + dt;
  switch (c.state) {
    case 'walk':
      play(c, p + 'Idle');
      if (near) {
        meet(c);
        turn(c, 'alert');
      }
      break;
    case 'alert':
      play(c, p + 'Idle');
      c.dir = toward;
      if (c.st > 0.8) turn(c, 'chase');
      break;
    case 'chase':
      if (!near) {
        turn(c, 'walk');
        break;
      }
      if (dist > 8) c.dir = toward;
      if (c.rest || (busy(c) && dist < 150)) {
        play(c, p + 'Idle');
        break;
      }
      if ((c.plan > m.every * (angry ? 0.75 : 1) || c.jabs > 1) && !busy(c)) {
        const list = angry ? m.mad : m.calm;
        c.plan = c.jabs = 0;
        c.move = (c.move ?? -1) + 1;
        turn(c, list[c.move % list.length]);
        break;
      }
      if (m.shy) {
        // Bomb Guy keeps his distance, and jumps clear once he is cornered
        const away = -toward;
        if (dist > m.shy) {
          play(c, p + 'Idle');
          break;
        }
        if (away < 0 ? c.x < c.a + 20 : c.x > c.b - 20) {
          turn(c, 'crouch');
          break;
        }
        play(c, p + 'Run');
        c.dir = away;
        c.vx = (angry ? m.fast : m.run) * away;
        break;
      }
      if (dist < m.near && Math.abs(hero.y - c.y) < 60) {
        turn(c, 'ready');
        break;
      }
      play(c, p + 'Run');
      c.vx = (angry ? m.fast : m.run) * c.dir;
      break;
    case 'ready':
      play(c, p + 'Ready');
      if (c.st > m.wind * (angry ? 0.8 : 1)) {
        turn(c, 'snap');
        c.anim = '';
        play(c, p + 'Atk');
      }
      break;
    case 'snap': {
      const e = c.x + m.reach * c.dir;
      if (c.st > m.hot[0] && c.st < m.hot[1] && !c.hitHero && bodyHit(Math.min(c.x, e), c.y - m.high, Math.max(c.x, e), c.y - 4, hero)) {
        c.hitHero = true;
        hurtHero(c.x, heavy());
      }
      if (c.st > m.hot[0] && !c.swung) {
        c.swung = true;
        sfx(c.kind === 'whale' ? 'bite' : 'swing');
      }
      if (c.st > m.snap) {
        c.swung = false;
        turn(c, 'chase');
        c.jabs = (c.jabs ?? 0) + 1;
        c.rest = angry ? 0.55 : 0.85;
      }
      break;
    }
    case 'brace':
      play(c, p + 'Ready');
      c.dir = toward;
      if (Math.random() < dt * 20) puff('dustRun', c.x - 14 * c.dir, c.y, c.dir);
      if (c.st > 0.65) {
        turn(c, 'charge');
        sfx('spin');
      }
      break;
    case 'charge':
      play(c, p + 'Run');
      c.vx = (angry ? 225 : 195) * c.dir;
      if (Math.random() < dt * 14) puff('dustRun', c.x - 14 * c.dir, c.y, c.dir);
      if (c.dir < 0 ? c.x <= c.a + 1 : c.x >= c.b - 1) {
        tire(c);
        shake = 6;
        sfx('land');
        puff('dustFall', c.x, c.y);
      }
      break;
    case 'crouch':
      play(c, p + 'Ready');
      if (c.st > 0.42) {
        const to = m.shy ? clamp(hero.x + (dx > 0 ? 1 : -1) * 130, c.a, c.b) : hero.x; // Bomb Guy leaps over him, the others land on him
        turn(c, 'leap');
        c.vy = -(m.jump ?? 400);
        c.vx = clamp((to - c.x) / ((-c.vy / GRAVITY) * 2), -215, 215);
        c.ground = false;
        puff('dustJump', c.x, c.y);
        sfx('jump');
      }
      break;
    case 'leap':
      play(c, p + (c.vy < 0 ? 'Jump' : 'Fall'));
      if (c.ground && c.st > 0.1) {
        turn(c, 'landed');
        shake = 6;
        puff('dustFall', c.x, c.y);
        sfx(m.shy ? 'land' : 'boom');
        if (c.kind === 'whale') for (const dir of [-1, 1]) waves.push({ x: c.x + 24 * dir, y: c.y, dir, t: 0, a: c.a - 20, b: c.b + 20 });
        if (c.kind === 'bigguy') caveIn();
      }
      break;
    case 'landed':
      play(c, p + 'Land');
      if (c.st > (m.shy ? 0.2 : 0.5)) {
        turn(c, 'chase');
        c.rest = m.shy ? 0.1 : 0.45;
      }
      break;
    case 'dizzy':
      play(c, p + 'Idle');
      if (c.st > (angry ? 1.2 : 1.6) || c.mark - c.hp > 2) {
        c.mark = null;
        turn(c, 'chase');
        c.rest = 0.3;
      }
      break; // three hits, and it comes to its senses
    case 'toss': // the last frames of his flinch are an arm thrown forward
      c.dir = toward;
      play(c, p + (c.st < 0.4 ? 'Ready' : 'Toss'));
      if (c.st > 0.4 && !c.threw) {
        c.threw = true;
        for (const o of angry ? [-34, 40] : [0]) lob(c.x + 12 * c.dir, c.y - 42, clamp(hero.x + o, c.a - 20, c.b + 20), hero.y, 1.9);
      }
      if (c.st > 0.85) {
        c.threw = false;
        turn(c, 'chase');
      }
      break;
    case 'blow': {
      if (c.st < 0.6) {
        c.dir = toward;
        play(c, p + 'Puff');
        c.shots = 0;
        break;
      }
      if (c.anim !== p + 'Gust') sfx('gust');
      play(c, p + 'Gust');
      const ahead = (hero.x - c.x) * c.dir;
      if (ahead > 0 && ahead < 330 && !hero.dead && mode === 'play' && Math.abs(hero.y - c.y) < 90) hero.wind = 62 * c.dir;
      if (Math.random() < dt * 40)
        bits.push({
          spark: true,
          big: 2 + Math.floor(rnd(0, 2)),
          tone: '#e8eef5',
          x: c.x + 18 * c.dir,
          y: c.y - rnd(22, 46),
          vx: rnd(230, 330) * c.dir,
          vy: rnd(-60, 10),
          life: rnd(0.4, 0.9),
        });
      if (c.st > 0.7 + c.shots * 0.5 && c.shots < (angry ? 3 : 2)) {
        c.shots++;
        balls.push({ kind: 'pearl', x: c.x + 22 * c.dir, y: c.y - 11, vx: 175 * c.dir, t: 0 });
        sfx('spit');
      }
      if (c.st > (angry ? 2.1 : 1.7)) {
        turn(c, 'chase');
        c.rest = 0.7;
      }
      break;
    }
    case 'gulp': {
      if (c.st < 0.5) {
        c.dir = toward;
        play(c, p + 'Ready');
        break;
      }
      if (c.anim !== p + 'Gulp') sfx('gust');
      play(c, p + 'Gulp');
      const ahead = (hero.x - c.x) * c.dir;
      if (ahead > 0 && ahead < 300 && !hero.dead && mode === 'play' && Math.abs(hero.y - c.y) < 100) hero.wind = -(angry ? 92 : 78) * c.dir;
      if (Math.random() < dt * 40) {
        const far = rnd(90, 200);
        bits.push({
          spark: true,
          big: 2,
          tone: '#e8eef5',
          x: c.x + far * c.dir,
          y: c.y - rnd(8, 50),
          vx: -far * 2 * c.dir,
          vy: -20,
          life: 0.42,
        });
      }
      if (ahead > 0 && ahead < 42 && Math.abs(hero.y - c.y) < 40) {
        turn(c, 'snap');
        c.st = m.hot[0];
        c.anim = '';
        play(c, p + 'Atk');
        c.at = 0.15;
        break;
      }
      if (c.st > 1.9) tire(c);
      break;
    } // out of breath: the moment to strike
    case 'lift':
      play(c, p + (c.st < 0.45 ? 'Pick' : 'Carry'));
      c.dir = toward;
      if (c.st > 0.85) {
        turn(c, 'hurl');
        c.anim = '';
        play(c, p + 'Toss');
      }
      break;
    case 'hurl':
      if (c.st > 0.16 && !c.threw) {
        c.threw = true;
        sfx('swing');
        const far = clamp(dist * 1.15, 90, 260);
        rocks.push({ x: c.x + 24 * c.dir, y: c.y - 24, vx: far * c.dir, vy: -170, dir: c.dir, hw: 9, h: 18, t: 0, ground: false });
      }
      if (c.st > 0.6) {
        c.threw = false;
        turn(c, 'chase');
        c.rest = 0.5;
      }
      break;
    case 'hit':
      if (c.st > 0.36) {
        c.rest = 0;
        turn(c, m.shy ? 'crouch' : dist < m.near && !(c.jabs > 1) ? 'ready' : 'chase');
      }
      break;
  }
}
function tire(c) {
  turn(c, 'dizzy');
  c.mark = c.hp;
}
// The Whale's landing sends a wave along the deck each way, and Big Guy's boulders bounce and roll. Jump both; a boulder also breaks when struck.
function updateWave(w, dt) {
  w.t += dt;
  w.x += 150 * w.dir * dt;
  w.gone = w.t > 2.6 || w.x < w.a || w.x > w.b || solid(Math.floor(w.x / T), Math.floor((w.y - 4) / T));
  if (bodyHit(w.x - 8, w.y - 14, w.x + 8, w.y, hero)) hurtHero(w.x - 10 * w.dir);
}
function updateRock(b, dt) {
  const vy = b.vy,
    vx = b.vx;
  b.t += dt;
  move(b, dt);
  if (b.ground) {
    if (vy > 140) {
      b.vy = -vy * 0.4;
      b.ground = false;
      shake = Math.max(shake, 2);
      sfx('land');
    }
    b.vx = Math.max(125, Math.abs(vx) - 120 * dt) * b.dir;
  }
  if (bodyHit(b.x - 8, b.y - 17, b.x + 8, b.y, hero)) {
    hurtHero(b.x - 10 * b.dir, heavy());
    crumble(b);
  }
  if (Math.abs(b.vx) < 1 || b.t > 4) crumble(b);
}
function crumble(b) {
  if (b.gone) return;
  b.gone = true;
  sfx('land');
  for (let i = 0; i < 10; i++)
    bits.push({
      spark: true,
      big: (i % 3) + 2,
      tone: ['#716b8e', '#9197b0', '#5a4e73'][i % 3],
      x: b.x,
      y: b.y - 9,
      vx: rnd(-120, 120),
      vy: rnd(-200, -60),
      life: rnd(0.4, 0.7),
    });
}

function captainMind(c, dt, dx) {
  // the rival captain: slashes, hurls bombs, charges; a bomb of his own sends him running
  const dist = Math.abs(dx),
    angry = c.hp <= c.full / 2,
    near = sees(c, bossSeen ? 700 : 300, 190);
  if (c.state === 'chase') c.plan = (c.plan ?? 1) + dt;
  if (angry && c.hp > 0 && !c.help && !easy) {
    // half way, on Hard: one of the crew drops in on the far side of the cabin
    c.help = true;
    say('HE CALLS FOR HELP!');
    {
      const f = newFoe('shark', hero.x > 161 * T ? 154 : 168, 11, 152, 169.4, 2);
      f.y = 6 * T;
      f.called = true;
      f.ground = false;
      foes.push(f);
    }
  }
  switch (c.state) {
    case 'walk':
      play(c, 'kIdle');
      if (near) {
        meet(c);
        turn(c, 'alert');
      }
      break;
    case 'alert':
      play(c, 'kIdle');
      c.dir = Math.sign(dx) || 1;
      if (c.st > 0.5) turn(c, 'chase');
      break;
    case 'chase':
      if (!near) {
        turn(c, 'walk');
        break;
      }
      if (dist > 8) c.dir = Math.sign(dx);
      if (c.rest) {
        play(c, 'kIdle');
        break;
      }
      if (c.plan > (angry ? 1.3 : 2) || c.jabs > 1) {
        c.plan = c.jabs = 0;
        c.move = (c.move ?? -1) + 1;
        turn(c, (angry ? ['call', 'brace', 'crouch'] : ['call', 'brace'])[c.move % (angry ? 3 : 2)]);
        break;
      }
      if (dist < 50 && Math.abs(hero.y - c.y) < 60) {
        turn(c, 'ready');
        break;
      }
      play(c, 'kRun');
      c.vx = (angry ? 92 : 72) * c.dir;
      break;
    case 'ready':
      play(c, 'kReady');
      if (c.st > (angry ? 0.3 : 0.4)) {
        turn(c, 'snap');
        c.anim = '';
        play(c, 'kAtk');
      }
      break;
    case 'snap':
      if (c.st > 0.18 && c.st < 0.32 && !c.hitHero) {
        const e = c.x + 46 * c.dir;
        if (bodyHit(Math.min(c.x, e), c.y - 58, Math.max(c.x, e), c.y - 4, hero)) {
          c.hitHero = true;
          hurtHero(c.x, easy ? 1 : 2);
        }
      }
      if (c.st > 0.2 && c.st < 0.22) sfx('swing');
      if (c.st > 0.45) {
        turn(c, 'chase');
        c.jabs = (c.jabs ?? 0) + 1;
        c.rest = angry ? 0.6 : 0.85;
      }
      break;
    case 'call':
      play(c, 'kCall');
      if (c.st > 0.55) {
        for (const o of angry ? [0, 80, -80] : [0, 70]) lob(c.x + 10 * c.dir, c.y - 60, clamp(hero.x + o, c.a - 20, c.b + 20), hero.y, 1.9);
        turn(c, 'chase');
        c.rest = 0.8;
      }
      break;
    case 'brace':
      play(c, 'kReady');
      if (Math.random() < dt * 20) puff('dustRun', c.x - 14 * c.dir, c.y, c.dir);
      if (c.st > 0.6) {
        turn(c, 'charge');
        sfx('spin');
      }
      break;
    case 'charge':
      play(c, 'kRun');
      c.vx = (angry ? 250 : 215) * c.dir;
      if (c.dir < 0 ? c.x <= c.a + 1 : c.x >= c.b - 1) {
        turn(c, 'dizzy');
        shake = 6;
        sfx('land');
        puff('dustFall', c.x, c.y);
      }
      break;
    case 'crouch':
      play(c, 'kReady');
      if (c.st > 0.4) {
        turn(c, 'leap');
        c.vy = -390;
        c.vx = clamp(dx / 0.85, -210, 210);
        c.ground = false;
        puff('dustJump', c.x, c.y);
        sfx('jump');
      }
      break;
    case 'leap':
      play(c, c.vy < 0 ? 'kJump' : 'kFall');
      if (c.ground && c.st > 0.1) {
        turn(c, 'landed');
        shake = 7;
        puff('dustFall', c.x, c.y);
        sfx('boom');
      }
      break;
    case 'landed':
      play(c, 'kLand');
      if (c.st > 0.45) {
        turn(c, 'chase');
        c.rest = 0.5;
      }
      break;
    case 'dizzy':
      play(c, 'kIdle');
      if (c.st > (angry ? 1.2 : 1.6)) turn(c, 'chase');
      break;
    case 'scare':
      if (c.st < 0.3) play(c, 'kHit');
      else {
        play(c, 'kScare');
        c.dir = dx > 0 ? -1 : 1;
        c.vx = 105 * c.dir;
      }
      if (c.st > 1.7) turn(c, 'chase');
      break;
    case 'hit':
      if (c.st > 0.35) {
        c.rest = 0;
        turn(c, dist < 56 && !(c.jabs > 1) ? 'ready' : 'chase');
      }
      break;
  }
}
