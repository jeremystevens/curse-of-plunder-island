// Curse of Plunder Island. Copyright (C) 2026 Jeremy Stevens
// SPDX-License-Identifier: GPL-3.0-only
// Captain Clown Nose: moving, fighting, getting hurt and coming back.

function hurtHero(from, amount = 1) {
  if (hero.safe > 0 || hero.dead || mode !== 'play') return;
  if (hard() && stage === LEVELS.length - 1 && !duel()) amount = 2; // aboard the last ship every hit counts double, until the duel
  hero.hp -= amount;
  hero.attack = 0;
  shake = 5;
  const away = hero.x < from ? -1 : 1;
  hero.vx = (hard() ? 215 : 110) * away;
  hero.vy = hard() ? -210 : -190;
  hero.ground = false;
  if (hero.hp <= 0) {
    hero.dead = true;
    hero.deadT = 0;
    hero.dir = -away;
    play(hero, 'deadhit');
    hero.at = 0;
    sfx('death');
    freeze = 0.09;
    // The death animation is drawn without the sword, so he lets go of it.
    if (hero.armed) {
      dropped = { x: hero.x, y: hero.y - 18, vx: -70 * away, vy: -270, hw: 5, h: 8, ground: false };
      hero.armed = false;
    }
  } else {
    hero.safe = hard() ? 1.3 : 1.2;
    hero.hurt = hard() ? 0.42 : 0.35;
    hero.anim = '';
    play(hero, hero.armed ? 'hitS' : 'hit');
    sfx('hurt');
    freeze = 0.05;
  }
}

const STRIKES = {
  // hit box ahead of him, and where the white slash goes
  1: { anim: 'atk1', fx: 'fx1', box: [2, -24, 46, -2], at: [12, -17] },
  2: { anim: 'atk2', fx: 'fx2', box: [2, -32, 44, 0], at: [2, -26] },
  3: { anim: 'atk3', fx: 'fx3', box: [2, -38, 44, -2], at: [2, -34] },
  4: { anim: 'air2', fx: 'fxa2', box: [-12, -24, 40, 12], at: [0, -12] },
};
const wet = (x) => !lv.water || (x > lv.water[0] * T && x < (lv.water[1] + 1) * T);
function updateHero(dt) {
  const h = hero;
  h.at += dt;
  if (h.dead) {
    h.deadT += dt;
    if (h.sunk) {
      h.vx = 0;
      h.y = SEA + 60;
      if (h.deadT > 1.6 && mode === 'play') respawn();
      return;
    }
    if (h.ground) {
      h.vx *= 0.86;
      play(h, 'dead');
    }
    move(h, dt);
    h.x = clamp(h.x, LEFT, RIGHT);
    if (h.y > SEA + 14 && wet(h.x) && !h.sunk) {
      h.sunk = true;
      puff('splash', h.x, SEA + 1);
      sfx('splash');
    }
    if (h.deadT > 2 && mode === 'play') respawn();
    return;
  }
  for (const k of ['coyote', 'wantJump', 'wantAttack', 'safe', 'hurt', 'land', 'comboT']) h[k] = Math.max(0, h[k] - dt);
  const free = mode === 'play' && !h.hurt;
  const want = free ? (held('ArrowRight', 'KeyD') || touch.right) - (held('ArrowLeft', 'KeyA') || touch.left) : 0;
  if (want && !h.attack) h.dir = want;
  const slow = h.attack && h.ground ? 0.25 : 1,
    rate = h.ground ? 1100 : 750,
    goal = want * RUN * slow;
  if (!h.hurt) h.vx += clamp(goal - h.vx, -rate * dt, rate * dt);

  if (h.ground) h.coyote = 0.1;
  if (free && h.wantJump && h.coyote) {
    h.vy = -JUMP;
    h.wantJump = h.coyote = 0;
    h.ground = false;
    if (h.attack && h.attack < 4) h.attack = 0;
    puff('dustJump', h.x, h.y);
    sfx('jump');
  }
  if (h.vy < -150 && !jumpHeld() && !h.hurt) h.vy = Math.max(h.vy - 0, -JUMP) * 0.82; // let go early for a lower hop

  if (free && h.wantAttack && !h.attack) {
    h.wantAttack = 0;
    if (h.armed) {
      h.combo = h.comboT ? (h.combo % 3) + 1 : 1;
      h.attack = h.ground ? h.combo : 4;
      h.attackT = 0;
      h.struck = new Set();
      h.hitFx = false;
      if (want) h.dir = want;
      sfx('swing');
    } else say('NO SWORD YET');
  }
  const was = h.ground,
    fall = h.vy;
  const wind = h.wind;
  h.wind = 0;
  h.vx += wind;
  move(h, dt);
  if (h.vx) h.vx -= wind;
  h.x = clamp(h.x, LEFT, RIGHT); // the Cucumber blows him away, the Whale draws him in
  if (!was && h.ground && fall > 160) {
    h.land = 0.16;
    puff('dustFall', h.x, h.y);
    sfx('land');
  }

  if (h.attack) {
    h.attackT += dt;
    const s = STRIKES[h.attack],
      frame = Math.floor(h.attackT / 0.08),
      live = h.attack === 4 ? frame === 0 : frame === 1;
    if (live) {
      if (!h.hitFx) {
        h.hitFx = true;
        puff(s.fx, s.at[0], s.at[1], h.dir, 16, h);
      }
      const a = h.x + s.box[0] * h.dir,
        b = h.x + s.box[2] * h.dir;
      strike(Math.min(a, b), h.y + s.box[1], Math.max(a, b), h.y + s.box[3]);
    }
    play(h, s.anim);
    if (h.attackT >= 0.24) {
      h.attack = 0;
      h.comboT = 0.4;
    } else if (h.attack === 4 && h.ground && !was) h.attack = 0;
  }
  if (!h.attack && !h.hurt) {
    const s = h.armed ? 'S' : '';
    play(h, (!h.ground ? (h.vy < 0 ? 'jump' : 'fall') : Math.abs(h.vx) > 12 && want ? 'run' : h.land ? 'land' : 'idle') + s);
    if (h.anim.startsWith('run') && (h.step += dt) > 0.3) {
      h.step = 0;
      puff('dustRun', h.x, h.y, h.dir);
    }
  }

  if (h.y > SEA + 14 && wet(h.x)) {
    drown();
    return;
  }
  for (const s of spikes) if (bodyHit(s.x + 3, s.y - 11, s.x + 29, s.y, h)) hurtHero(s.x + 16);
}
function drown() {
  // the sea takes a whole life, however healthy he is
  const h = hero;
  puff('splash', h.x, SEA + 1);
  sfx('splash');
  sfx('death');
  shake = 5;
  note = null;
  Object.assign(h, { hp: 0, dead: true, sunk: true, deadT: 0, attack: 0, vx: 0, vy: 0, ground: false, on: null });
}
function respawn() {
  run.falls++;
  if (--lives <= 0) {
    mode = 'over';
    overT = 0;
    note = null;
    startMusic();
    sfx('over');
    return;
  }
  revive();
}
function revive() {
  // back to the last checkpoint; beaten enemies stay beaten
  const s = run.spot;
  hero = newHero(s.x, s.y, s.armed);
  hero.safe = hard() ? 2 : 1;
  dropped = null;
  foes = foes.filter((f) => !f.called).map(fresh);
  totems = totems.map((t) => (t.hp > 0 ? newTotem(...t.plan) : t));
  crab = findBoss();
  if (crab.hp > 0) bossSeen = false;
  balls = [];
  bombs = [];
  waves = [];
  rocks = [];
  for (const c of cannons) c.t = 1;
  for (const c of crushers) Object.assign(c, { y: c.top, vy: 0, t: 0, state: 'wait' });
  stones = stones.filter((s) => !s.called);
  for (const s of stones) Object.assign(s, newStone(s.x, s.top));
  bolts = [];
  nextBolt = 1.5;
  for (const f of rafts)
    if (f.raft) {
      f.t = 0;
      f.y = f.home;
    }
}

function strike(x0, y0, x1, y1) {
  for (const c of foes)
    if (c.hp > 0 && !c.safe && !hero.struck.has(c) && bodyHit(x0, y0, x1, y1, c)) {
      hero.struck.add(c);
      c.hp--;
      c.safe = 0.2;
      shake = 3;
      freeze = 0.06;
      sfx(c.hp > 0 ? 'strike' : c.kind === 'crab' ? 'crabDeath' : 'down');
      c.dir = c.x > hero.x ? -1 : 1;
      burst(c.x - 8 * hero.dir, c.y - 12, 5);
      if (c.hp <= 0 && c.map) {
        c.map = false;
        Object.assign(
          maps.find((m) => m.hidden),
          { hidden: false, x: c.x, y: c.y - 16, vy: -260, floor: c.y - 14, wait: 0.5 },
        );
      }
      if (c.hp <= 0) {
        turn(c, 'dying');
        c.vx = 90 * hero.dir;
        c.vy = -230;
        c.ground = false;
        shake = c.boss ? 7 : 4;
        freeze = c.boss ? 0.14 : 0.08;
      } else if (
        !(
          c.boss
            ? [
                'snap',
                'leap',
                'ready',
                'crouch',
                'hit',
                'spin',
                'dizzy',
                'charge',
                'brace',
                'call',
                'scare',
                'toss',
                'blow',
                'gulp',
                'lift',
                'hurl',
                'landed',
              ]
            : hard()
              ? ['ready', 'snap', 'spin', 'crouch', 'leap', 'toss', 'hit']
              : ['hit']
        ).includes(c.state)
      ) {
        turn(c, 'hit');
        c.vx = 90 * hero.dir;
        c.vy = -90;
      } // a boss that winds up can't be interrupted
    }
  for (const b of bombs)
    if (!hero.struck.has(b) && hit(x0, y0, x1, y1, b.x - 12, b.y - 22, b.x + 12, b.y)) {
      hero.struck.add(b);
      b.mine = true;
      b.vx = 270 * hero.dir;
      b.vy = -190;
      b.ground = false;
      const to = foes
        .filter((c) => c.hp > 0 && (c.x - b.x) * hero.dir > 0 && Math.abs(c.x - b.x) < 300 && Math.abs(c.y - b.y) < 110)
        .sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x))[0];
      if (to) {
        const t = clamp(Math.abs(to.x - b.x) / 300, 0.4, 0.8);
        b.vx = (to.x - b.x) / t;
        b.vy = (to.y - to.h / 2 - b.y) / t - (GRAVITY * t) / 2;
      } // straight back at the nearest pirate
      b.t = Math.min(b.t, b.fuse - 0.75);
      shake = 3;
      freeze = 0.05;
      sfx('strike');
      burst(b.x - 8 * hero.dir, b.y - 14, 5);
    }
  for (const c of cannons)
    if (c.hp > 0 && !hero.struck.has(c) && hit(x0, y0, x1, y1, c.x - 14, c.y - 22, c.x + 14, c.y)) {
      hero.struck.add(c);
      c.hp--;
      c.hit = 0;
      shake = 3;
      freeze = 0.05;
      sfx(c.hp ? 'strike' : 'blast');
      if (!c.hp) {
        c.gone = clock;
        puff('blast', c.x, c.y + 16, 1, 14);
        for (const f of [1, 2, 3])
          bits.push({
            name: 'cannonDead',
            f,
            w: 20,
            up: f === 1 ? 20 : 17,
            x: c.x,
            y: c.y - 12,
            vx: rnd(-70, 70),
            vy: rnd(-240, -140),
            hw: 4,
            h: 8,
            life: 2.5,
          });
      }
    }
  for (const t of totems)
    for (const h of [...t.heads])
      if (!hero.struck.has(h) && hit(x0, y0, x1, y1, t.x - 11, t.y - h.off - 22, t.x + 11, t.y - h.off)) {
        hero.struck.add(h);
        h.hp--;
        h.hit = 0;
        shake = 3;
        freeze = 0.05;
        burst(t.x - 10 * hero.dir, t.y - h.off - 12, 4);
        if (h.hp > 0) sfx('strike');
        else breakHead(t, h);
      }
  for (const s of shells)
    if (s.hp > 0 && !hero.struck.has(s) && hit(x0, y0, x1, y1, s.x - 15, s.y - 20, s.x + 15, s.y)) {
      hero.struck.add(s);
      s.hp--;
      s.hit = 0;
      shake = 3;
      freeze = 0.05;
      sfx(s.hp ? 'strike' : 'down');
      burst(s.x - 10 * hero.dir, s.y - 10, 4);
      if (!s.hp) {
        coins.push({ x: s.x, y: s.y - 14, vy: -230, loose: true, floor: s.y - 9, wait: 0.35 });
        for (const f of [1, 2, 3, 4])
          bits.push({
            name: 'shellBits',
            f,
            w: 16,
            up: 15,
            x: s.x,
            y: s.y - 10,
            vx: rnd(-90, 90),
            vy: rnd(-240, -130),
            hw: 4,
            h: 6,
            life: 2.2,
          });
      }
    }
  for (const b of balls)
    if (!b.gone && hit(x0, y0, x1, y1, b.x - 7, b.y - 7, b.x + 7, b.y + 7)) {
      b.gone = true;
      sfx('strike');
      if (b.kind) shatter(b);
      else
        for (const f of [0, 1, 2])
          bits.push({ name: 'ballBits', f, w: 8, up: 12, x: b.x, y: b.y, vx: rnd(-90, 90), vy: rnd(-200, -90), hw: 3, h: 5, life: 1.4 });
    }
  for (const b of rocks)
    if (!b.gone && hit(x0, y0, x1, y1, b.x - 9, b.y - 18, b.x + 9, b.y)) {
      crumble(b);
      shake = 3;
      freeze = 0.05;
      sfx('strike');
    }
  for (const b of barrels)
    if (b.hp > 0 && !hero.struck.has(b) && hit(x0, y0, x1, y1, b.x - 11, b.y - 26, b.x + 11, b.y)) {
      hero.struck.add(b);
      b.hp--;
      b.t = 0;
      sfx('strike');
      freeze = 0.04;
      if (!b.hp) {
        for (let i = 1; i < 5; i++)
          bits.push({
            name: b.box ? 'boxBits' : 'barrelBits',
            f: i,
            x: b.x + rnd(-6, 6),
            y: b.y - 12,
            vx: rnd(-90, 90),
            vy: rnd(-240, -120),
            hw: 3,
            h: 6,
            life: 2.5,
          });
        coins.push({ x: b.x, y: b.y - 16, vy: -230, loose: true, floor: b.y - 9, wait: 0.35 });
      }
    }
}
const burst = (x, y, n) => {
  for (let i = 0; i < n; i++) bits.push({ spark: true, x, y, vx: rnd(-150, 150), vy: rnd(-200, -20), hw: 1, h: 2, life: rnd(0.2, 0.45) });
};
