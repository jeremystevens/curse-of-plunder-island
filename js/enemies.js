// Curse of Plunder Island. Copyright (C) 2026 Jeremy Stevens
// SPDX-License-Identifier: GPL-3.0-only
// Crabs, sharks, starfish, bombs, cannons, totems and seashells.

const turn = (c, s) => {
  c.state = s;
  c.st = 0;
  c.hitHero = false;
};
function updateFoe(c, dt) {
  const quicker = c.kind === 'captain' ? Math.min(pace(), 1.1) : pace();
  c.at += dt;
  c.st += dt * quicker;
  c.safe = Math.max(0, c.safe - dt);
  c.rest = Math.max(0, c.rest - dt * quicker);
  if (c.alert >= 0) c.alert += dt;
  if (c.ground && c.state !== 'leap') c.vx *= 0.8;
  (({ crab: crabMind, shark: sharkMind, star: starMind, bomber: bomberMind, captain: captainMind })[c.kind] ?? bossMind)(
    c,
    dt,
    hero.x - c.x,
  );
  if (c.state === 'dying') play(c, c.k.p + (c.ground && c.st > 0.1 ? 'Dead' : 'Deadhit'));
  if (c.state === 'hit') {
    if (c.st < dt * 1.5) c.anim = '';
    play(c, c.k.p + 'Hit');
  }
  const v = c.vx,
    quick = ['walk', 'chase', 'spin', 'charge'].includes(c.state);
  if (quick) c.vx *= quicker;
  move(c, dt);
  if (quick && c.vx) c.vx = v;
  c.x = clamp(c.x, c.a, c.b);
  if (c.hp > 0 && !['hit', 'dizzy', 'scare'].includes(c.state) && bodyHit(c.x - c.hw + 2, c.y - c.h + 3, c.x + c.hw - 2, c.y, hero))
    hurtHero(c.x);
  if (c.boss && c.hp <= 0 && c.ground && c.st > 0.5 && lv.ship && !key && !hasKey) {
    key = { x: clamp(c.x, c.a, c.b), y: c.y - 14, vy: -200, floor: c.y - 14, wait: 0.4 };
    sfx('coin');
  }
}
const mate = (c) => c.boss && foes.find((f) => f !== c && f.boss && f.hp > 0),
  busy = (c) => ['ready', 'snap', 'crouch', 'leap', 'brace', 'charge', 'blow'].includes(mate(c)?.state); // a pair takes turns to attack
const enraged = (c) => c.hp <= c.full / 2 || (c.boss && !!crab.pair && !mate(c));
function meet(c) {
  if (!bossSeen) {
    bossSeen = true;
    c.alert = 0;
    say(lv.intro, 0.2);
    sfx('roar');
  }
}
const sees = (c, range, high = 60) =>
  !hero.dead &&
  mode === 'play' &&
  Math.abs(hero.x - c.x) < range &&
  Math.abs(hero.y - c.y) < high &&
  hero.x > c.a - 2 * T &&
  hero.x < c.b + 2 * T;
function patrol(c, speed) {
  play(c, c.k.p + 'Run');
  c.vx = speed * c.dir;
  if (c.x < c.a + 14) c.dir = 1;
  if (c.x > c.b - 14) c.dir = -1;
}
// Bombs fly in an arc, roll, and blow up when the fuse runs out. Knock one back and it goes off against the first pirate it meets.
function lob(x, y, tx, ty, fuse = 1.7) {
  const t = 0.8;
  bombs.push({
    x,
    y,
    vx: clamp((tx - x) / t, -250, 250),
    vy: clamp((ty - y) / t, -140, 120) - 360,
    hw: 6,
    h: 14,
    t: 0,
    fuse,
    ground: false,
    mine: false,
  });
  sfx('swing');
}
function explode(b) {
  b.gone = true;
  puff('blast', b.x, b.y + 22, 1, 14);
  shake = Math.max(shake, 5);
  sfx('blast');
  sfx('boom');
  const x0 = b.x - 28,
    x1 = b.x + 28,
    y0 = b.y - 38,
    y1 = b.y + 6;
  if (bodyHit(x0, y0, x1, y1, hero)) hurtHero(b.x, heavy());
  if (b.mine)
    for (const c of foes)
      if (c.hp > 0 && bodyHit(x0, y0, x1, y1, c)) {
        c.hp = Math.max(0, c.hp - 2);
        c.safe = 0.2;
        c.dir = c.x > b.x ? -1 : 1;
        if (!c.hp) {
          turn(c, 'dying');
          c.vx = -90 * c.dir;
          c.vy = -230;
          c.ground = false;
          sfx('down');
        } else turn(c, c.kind === 'captain' ? 'scare' : c.kind === 'bombguy' ? 'dizzy' : 'hit');
      }
  if (b.mine)
    for (const c of cannons)
      if (c.hp > 0 && hit(x0, y0, x1, y1, c.x - 14, c.y - 22, c.x + 14, c.y)) {
        c.hp = 0;
        c.gone = clock;
        puff('blast', c.x, c.y + 16, 1, 14);
      }
}
function updateBomb(b, dt) {
  const vy = b.vy;
  b.t += dt;
  move(b, dt);
  if (b.ground) {
    if (vy > 150) {
      b.vy = -vy * 0.35;
      b.ground = false;
    }
    b.vx *= Math.exp(-dt * 3);
  }
  if (b.t > b.fuse || b.y > SEA + 30 || (b.mine && foes.some((c) => c.hp > 0 && bodyHit(b.x - 8, b.y - 16, b.x + 8, b.y, c)))) explode(b);
}
// Saws slide along a slot in the floor, or up and down a chain across a gap.
function updateSaw(s, dt) {
  s.t += dt;
  const k = (1 - Math.cos(s.t * s.rate)) / 2;
  s.x = s.x0 + (s.x1 - s.x0) * k;
  s.y = s.y0 + (s.y1 - s.y0) * k;
  if (dt && bodyHit(s.x - 12, s.y - 13, s.x + 12, s.y + 13, hero)) hurtHero(s.x, heavy());
}
function bomberMind(c, dt, dx) {
  // a crab with a bomb: keeps his distance and throws
  if (c.state === 'hit') {
    if (c.st > 0.4) {
      turn(c, 'walk');
      c.rest = 0.6;
    }
    return;
  }
  if (c.state === 'dying') return;
  const near = sees({ ...c, a: c.a - 9 * T, b: c.b + 9 * T }, 330, 170);
  if (near) c.dir = Math.sign(dx) || 1;
  if (c.state === 'walk') {
    play(c, 'cIdle');
    if (near && !c.rest && Math.hypot(dx, hero.y - c.y) > 70) turn(c, 'ready');
  } // helpless once you are beside him
  else if (c.state === 'ready') {
    play(c, 'cReady');
    if (c.st > 0.45) {
      turn(c, 'toss');
      c.anim = '';
      play(c, 'cAtk');
      lob(c.x, c.y - 26, hero.x + hero.vx * 0.25, hero.y);
    }
  } else if (c.st > 0.4) {
    turn(c, 'walk');
    c.rest = 1.7;
  }
}
function starMind(c, dt, dx) {
  // winds up, then cartwheels across the floor and gets dizzy
  if (c.state === 'walk') {
    patrol(c, 26);
    if (!c.rest && sees(c, hard() ? 210 : 150, 50)) {
      c.alert = 0;
      c.dir = Math.sign(dx) || 1;
      turn(c, 'ready');
    }
  } else if (c.state === 'ready') {
    play(c, 'tReady');
    if (c.st > 0.5) {
      turn(c, 'spin');
      sfx('spin');
    }
  } else if (c.state === 'spin') {
    play(c, 'tAtk');
    c.vx = 175 * c.dir;
    if (c.st > (hard() ? 1.5 : 1) || (c.st > 0.1 && (c.dir < 0 ? c.x <= c.a + 1 : c.x >= c.b - 1))) {
      turn(c, 'dizzy');
      c.dir = -c.dir;
    }
  } else if (c.state === 'dizzy') {
    play(c, 'tIdle');
    if (c.st > (hard() ? 0.8 : 1)) {
      turn(c, 'walk');
      c.rest = 0.3;
    }
  } else if (c.state === 'hit' && c.st > 0.4) {
    turn(c, 'walk');
    c.rest = 0.35;
  }
}
function sharkMind(c, dt, dx) {
  // runs you down and bites
  const dist = Math.abs(dx),
    angry = hard() && enraged(c),
    near = sees(c, hard() ? 220 : 150);
  switch (c.state) {
    case 'walk':
      patrol(c, 30);
      if (near) {
        c.alert = 0;
        turn(c, 'alert');
      }
      break;
    case 'alert':
      play(c, 'sIdle');
      if (c.st > 0.5) turn(c, 'chase');
      break;
    case 'chase':
      if (!near) {
        turn(c, 'walk');
        break;
      }
      if (dist > 6) c.dir = Math.sign(dx);
      if (c.rest) {
        play(c, 'sIdle');
        break;
      }
      if (dist < 46 && Math.abs(hero.y - c.y) < 40) {
        turn(c, 'ready');
        break;
      }
      if (angry && c.st > 0.4 && dist > 60) {
        turn(c, 'crouch');
        break;
      }
      if (dist > 14) {
        play(c, 'sRun');
        c.vx = 72 * c.dir;
      } else play(c, 'sIdle');
      break;
    case 'ready':
      play(c, 'sReady');
      if (c.st > 0.42) {
        turn(c, 'snap');
        c.anim = '';
        play(c, 'sAtk');
        c.vx = 230 * c.dir;
        c.vy = -90;
        c.ground = false;
        puff('sFx', c.x + 16 * c.dir, c.y, -c.dir);
        sfx('bite');
      }
      break;
    case 'snap':
      if (c.st < 0.2 && !c.hitHero) {
        const e = c.x + 26 * c.dir;
        if (bodyHit(Math.min(c.x, e), c.y - 26, Math.max(c.x, e), c.y - 2, hero)) {
          c.hitHero = true;
          hurtHero(c.x);
        }
      }
      if (c.st > 0.5) {
        turn(c, 'chase');
        c.rest = 1;
      }
      break;
    case 'crouch':
      play(c, 'sReady');
      if (c.st > 0.4) {
        turn(c, 'leap');
        c.vy = -350;
        c.vx = clamp(dx / 0.76, -190, 190);
        c.ground = false;
        puff('dustJump', c.x, c.y);
        sfx('jump');
      }
      break;
    case 'leap':
      play(c, c.vy < 0 ? 'sJump' : 'sFall');
      if (c.ground && c.st > 0.1) {
        turn(c, 'landed');
        shake = 4;
        puff('dustFall', c.x, c.y);
        sfx('land');
      }
      break;
    case 'landed':
      play(c, 'sLand');
      if (c.st > 0.3) {
        turn(c, 'chase');
        c.rest = 0.8;
      }
      break;
    case 'hit':
      if (c.st > 0.38) {
        turn(c, 'chase');
        c.rest = 0.25;
      }
      break;
  }
}
function updateCannon(c, dt) {
  // lights the fuse while you stand in front of it
  c.hit += dt;
  if (c.hp <= 0) return;
  const ahead = (hero.x - c.x) * c.dir,
    aim = !hero.dead && mode === 'play' && ahead > 10 && ahead < 330 && Math.abs(hero.y - c.y) < 110;
  if (!aim && c.t < 2.1) return;
  const was = c.t;
  c.t += dt * pace();
  if (was < 2.4 && c.t >= 2.4) {
    balls.push({ x: c.x + 20 * c.dir, y: c.y - 13, vx: 165 * pace() * c.dir, t: 0 });
    puff('muzzle', c.x + 27 * c.dir, c.y + 1, -c.dir);
    sfx('boom');
    shake = Math.max(shake, 2);
  }
  if (c.t > 2.7) c.t = 0;
}
// A totem is a stack of heads that take turns to spit darts. Break one and those above it drop down.
const HEAD = { 1: [60, 26], 2: [24, 12], 3: [30, 19] },
  HEAD_H = 22; // frame width, and where the middle of the face is
function newTotem(x, row, kinds, hp) {
  const heads = kinds.map((kind, i) => ({ kind, hp, off: i * HEAD_H, fire: -1, hit: 9 }));
  return {
    plan: [x, row, kinds, hp],
    x: x * T,
    y: row * T,
    dir: -1,
    heads,
    full: kinds.length * hp,
    t: 0,
    turn: 0,
    get hp() {
      return this.heads.reduce((n, h) => n + h.hp, 0);
    },
  };
}
function updateTotem(t, dt) {
  t.heads.forEach((h, i) => {
    h.hit += dt;
    const goal = i * HEAD_H;
    if (h.off > goal) {
      h.off = Math.max(goal, h.off - 170 * dt);
      if (h.off === goal) {
        shake = Math.max(shake, 3);
        sfx('land');
      }
    }
    if (h.fire < 0) return;
    const was = h.fire;
    h.fire += dt;
    if (was < 0.4 && h.fire >= 0.4) {
      balls.push({ kind: 'dart', x: t.x + 16 * t.dir, y: t.y - h.off - 9, vx: 150 * t.dir, t: 0 });
      sfx('spit');
    }
    if (h.fire > 0.7) h.fire = -1;
  });
  const ahead = (hero.x - t.x) * t.dir,
    range = 290;
  if (!t.heads.length || hero.dead || mode !== 'play' || ahead < -4 || ahead > range || Math.abs(hero.y - t.y) > 130) return;
  t.t += dt * pace();
  const n = t.heads.length;
  if (t.t > 1.15) {
    t.t = 0;
    let k = t.turn++ % 2;
    if (k >= n) k = 0;
    t.heads[k].fire = 0;
  }
}
function breakHead(t, h) {
  const i = t.heads.indexOf(h),
    y = t.y - h.off - 12;
  t.heads.splice(i, 1);
  if (i === 0) t.t = Math.min(t.t, 0.1);
  puff('blast', t.x, y + 28, 1, 14);
  sfx('blast');
  shake = 4;
  freeze = 0.07;
  for (const f of [i === t.heads.length ? 2 : 3, 4, 5])
    bits.push({ name: `h${h.kind}Bits`, f, w: 24, up: 24, x: t.x, y, vx: rnd(-90, 90), vy: rnd(-260, -140), hw: 5, h: 8, life: 2.2 });
}
// A seashell spits pearls from afar, and opens wide before it bites anyone who stands too close.
function updateShell(s, dt) {
  s.hit += dt;
  if (s.hp <= 0) return;
  const dx = hero.x - s.x,
    live = !hero.dead && mode === 'play' && Math.abs(hero.y - s.y) < 70,
    close = live && Math.abs(dx) < 46,
    was = s.t;
  s.t += dt * pace();
  const go = (n) => {
    s.state = n;
    s.t = 0;
  };
  if (s.state === 'shut') {
    if (close && s.t > 0.5) {
      if (Math.abs(dx) > 6) s.dir = Math.sign(dx);
      go('open');
    } else if (live && dx * s.dir > 0 && Math.abs(dx) < 270 && s.t > 1.3) go('fire');
  } else if (s.state === 'open') {
    if (s.t > 0.5) {
      go('bite');
      sfx('snap');
    }
  } else if (s.state === 'bite') {
    const e = s.x + 26 * s.dir;
    if (s.t > 0.1 && s.t < 0.32 && bodyHit(Math.min(e, s.x - 8), s.y - 22, Math.max(e, s.x + 8), s.y, hero)) hurtHero(s.x);
    if (s.t > 0.6) go('shut');
  } else {
    if (was < 0.3 && s.t >= 0.3) {
      balls.push({ kind: 'pearl', x: s.x + 20 * s.dir, y: s.y - 11, vx: 170 * s.dir, t: 0 });
      sfx('spit');
    }
    if (s.t > 0.6) go('shut');
  }
}
const shatter = (b) => {
  for (const f of [1, 2])
    bits.push({ name: b.kind + 'Bits', f, w: 8, up: 12, x: b.x, y: b.y, vx: rnd(-80, 80), vy: rnd(-180, -80), hw: 2, h: 4, life: 0.9 });
};
function updateBall(b, dt) {
  b.t += dt;
  b.x += b.vx * dt;
  const touched = !hero.dead && hero.safe <= 0 && bodyHit(b.x - 5, b.y - 5, b.x + 5, b.y + 5, hero);
  if (!b.gone && (touched || solid(Math.floor((b.x + 7 * Math.sign(b.vx)) / T), Math.floor(b.y / T)) || b.t > 5)) {
    b.gone = true;
    if (b.kind) shatter(b);
    else {
      puff('blast', b.x, b.y + 32, 1, 14);
      sfx('blast');
    }
    if (touched) hurtHero(b.x - Math.sign(b.vx) * 20);
  }
}
function crabMind(c, dt, dx) {
  const dist = Math.abs(dx),
    near = sees(c, 190, 110),
    angry = enraged(c);
  switch (c.state) {
    case 'walk':
      patrol(c, 32);
      if (near) {
        c.alert = 0;
        turn(c, 'alert');
      }
      break;
    case 'alert':
      play(c, 'cIdle');
      if (c.st > 0.6) turn(c, 'chase');
      break;
    case 'chase': {
      if (!near) {
        turn(c, 'walk');
        break;
      }
      c.dir = Math.sign(dx) || 1;
      if (c.rest) {
        play(c, 'cIdle');
        break;
      }
      if (dist < 40 && Math.abs(hero.y - c.y) < 40) {
        turn(c, 'ready');
        break;
      }
      if (angry && dist > 75 && c.st > 0.5) {
        turn(c, 'crouch');
        break;
      }
      if (dist > 30) {
        play(c, 'cRun');
        c.vx = (angry ? 78 : 60) * c.dir;
      } else play(c, 'cIdle');
      break;
    }
    case 'ready':
      play(c, 'cReady');
      if (c.st > 0.48) {
        turn(c, 'snap');
        c.anim = '';
        play(c, 'cAtk');
        puff('cFx', c.x, c.y - 21);
        sfx('snap');
      }
      break;
    case 'snap':
      if (c.st < 0.2 && !c.hitHero && bodyHit(c.x - 36, c.y - 20, c.x + 36, c.y, hero)) {
        c.hitHero = true;
        hurtHero(c.x);
      }
      if (c.st > 0.4) {
        turn(c, 'chase');
        c.rest = angry ? 0.55 : 0.85;
      }
      break;
    case 'crouch':
      play(c, 'cReady');
      if (c.st > 0.4) {
        turn(c, 'leap');
        c.vy = -330;
        c.vx = clamp(dx / 0.72, -150, 150);
        c.ground = false;
        puff('dustJump', c.x, c.y);
        sfx('jump');
      }
      break;
    case 'leap':
      play(c, c.vy < 0 ? 'cJump' : 'cFall');
      if (c.ground && c.st > 0.1) {
        turn(c, 'landed');
        shake = 4;
        puff('dustFall', c.x, c.y);
        sfx('land');
      }
      break;
    case 'dizzy':
      play(c, 'cIdle');
      if (c.st > 1.4) turn(c, 'chase');
      break;
    case 'landed':
      play(c, 'cLand');
      if (c.st > 0.3) {
        turn(c, 'chase');
        c.rest = 0.7;
      }
      break;
    case 'hit':
      if (c.st > 0.38) turn(c, dist < 48 ? 'ready' : 'chase');
      break;
  }
}
