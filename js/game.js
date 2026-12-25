// Curse of Plunder Island. Copyright (C) 2026 Jeremy Stevens
// SPDX-License-Identifier: GPL-3.0-only
// One step of the game: everything moves, and things are picked up, opened and won.

function step(dt) {
  clock += dt;
  if (note && (note.t -= dt) <= 0) note = null;
  shake = Math.max(0, shake - dt * 18);
  if (mode === 'press' || mode === 'title' || paused) return follow(dt);
  if (mode === 'over') overT += dt;
  if (freeze > 0) {
    freeze -= dt;
    return;
  }
  if (mode === 'play') run.time += dt;
  for (const f of rafts) floatRaft(f, dt);
  if (lv.storm) updateStorm(dt);
  for (const b of bombs) updateBomb(b, dt);
  bombs = bombs.filter((b) => !b.gone);
  for (const w of waves) updateWave(w, dt);
  waves = waves.filter((w) => !w.gone);
  for (const b of rocks) updateRock(b, dt);
  rocks = rocks.filter((b) => !b.gone);
  for (const s of saws) updateSaw(s, dt);
  for (const s of swings) updateSwing(s, dt);
  for (const c of crushers) updateCrusher(c, dt);
  for (const f of fires) updateFire(f, dt);
  for (const s of stones) updateStone(s, dt);
  stones = stones.filter((s) => !(s.called && s.state === 'gone'));
  updateHero(dt);
  updateMusic();
  for (const c of foes) updateFoe(c, dt);
  for (const c of cannons) updateCannon(c, dt);
  for (const t of totems) updateTotem(t, dt);
  for (const s of shells) updateShell(s, dt);
  if (skull) {
    const home = mode === 'won',
      k = 1 - Math.exp(-dt * 4);
    skull.x += ((home ? chest.x : hero.x - 24 * hero.dir) - skull.x) * k;
    skull.y += ((home ? chest.y - 20 : hero.y - 46) - skull.y) * k;
  }
  for (const b of balls) updateBall(b, dt);
  balls = balls.filter((b) => !b.gone);
  const h = hero,
    touchHero = (x, y, r) => !h.dead && bodyHit(x - r, y - r, x + r, y + r, h);

  if (sword && Math.abs(h.x - sword.x) < 16 && h.y > 4 * T) {
    // too tall to jump over, so it is never missed
    puff('potionFx', sword.x, h.y);
    sword = null;
    h.armed = true;
    run.spot = { x: lv.sword[0] * T, y: lv.sword[1] * T, armed: true };
    sfx('sword');
    say('GOT THE SWORD!');
  }
  if (lv.deep)
    lv.checkpoints.forEach(([x, row], i) => {
      if (h.ground && !h.dead && i > (run.spot.n ?? -1) && Math.abs(h.y - row * T) < 4 && Math.abs(h.x - x * T) < 3 * T)
        run.spot = { x: x * T, y: row * T, armed: true, n: i };
    });
  else
    for (const [x, row] of lv.checkpoints)
      if (h.x > x * T - 10 && h.ground && !h.dead && run.spot.x < x * T) run.spot = { x: x * T, y: row * T, armed: true };
  coins = coins.filter((c) => {
    if (c.loose) {
      c.wait -= dt;
      c.vy += 700 * dt;
      c.y += c.vy * dt;
      if (c.y > c.floor) {
        c.y = c.floor;
        c.vy *= -0.4;
      }
      if (c.wait > 0) return true;
    }
    if (!touchHero(c.x, c.y, 7)) return true;
    run.coins++;
    puff('coinFx', c.x, c.y);
    sfx('coin');
  });
  potions = potions.filter((p) => {
    if (h.hp >= HERO_HP || !touchHero(p.x, p.y - 8, 8)) return true;
    h.hp = Math.min(HERO_HP, h.hp + 2);
    puff('potionFx', h.x, h.y);
    sfx('heal');
  });
  for (const m of maps)
    if (!m.got && !m.hidden) {
      m.wait = Math.max(0, m.wait - dt);
      if (m.floor) {
        m.vy += 700 * dt;
        m.y = Math.min(m.floor, m.y + m.vy * dt);
      }
      if (!m.wait && touchHero(m.x, m.y, 10)) {
        m.got = true;
        puff('mapFx', m.x, m.y + 10);
        sfx('key');
        const n = maps.filter((q) => !q.got).length;
        say(n ? `${n} MORE TO FIND` : 'THE MAP IS WHOLE!');
      }
    }
  if (gate) {
    const near = gate.t < 0 && !h.dead && h.x > gate.x - 34 && h.x < gate.x,
      n = maps.filter((q) => !q.got).length;
    if (near && n && !note) say(`${n} MORE MAP PIECE${n > 1 ? 'S' : ''}`);
    if (near && !n) {
      gate.t = 0;
      puff('mapOpen', h.x, h.y - 34, 1, 3);
      sfx('sword');
    }
    if (gate.t >= 0 && gate.t < 9) {
      const was = gate.t;
      gate.t += dt;
      if (was < 0.8 && gate.t >= 0.8) sfx('boom');
      if (gate.t > 0.8 && gate.t < 2) shake = Math.max(shake, 2);
      if (was < 1.7 && gate.t >= 1.7) for (let y = 0; y < 3; y++) grid[gate.y / T + y][gate.x / T] = 0;
    }
  }
  if (key) {
    key.wait -= dt;
    key.vy += 700 * dt;
    key.y = Math.min(key.floor, key.y + key.vy * dt);
    if (key.y === key.floor) key.vy = 0;
    if (key.wait < 0 && touchHero(key.x, key.y, 9)) {
      puff('keyFx', key.x, key.y + 12);
      key = null;
      hasKey = true;
      sfx('key');
      say('GOT THE KEY!');
    }
  }
  for (const b of barrels) b.t += dt;
  if (dropped) {
    move(dropped, dt);
    if (dropped.ground) dropped.vx = 0;
  }
  bits = bits.filter((b) => {
    b.life -= dt;
    if (b.spark) {
      b.vy += 500 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    } else {
      move(b, dt);
      if (b.ground) b.vx *= 0.85;
    }
    return b.life > 0;
  });
  fx = fx.filter((f) => (f.t += dt) * f.fps < ATLAS[f.name][4]);

  if (mode === 'play' && !h.dead && Math.abs(h.x - chest.x) < 26) {
    if (crab.hp > 0 || (lv.ship && !hasKey)) {
      if (!note) say(crab.hp > 0 ? lv.locked : 'PICK UP THE KEY');
    } else if (h.ground) {
      mode = 'won';
      chest.t = 0;
      victory();
      h.attack = 0;
    }
  }
  if (mode === 'won') {
    chest.t += dt;
    if (chest.t > (lv.ship ? 0.5 : 0) && chest.t < 1.6 && Math.random() < dt * 22)
      bits.push({
        gold: true,
        spark: true,
        gem: (lv.cursed || lv.storm || lv.dusk || lv.deep || lv.raid) && ['gemB', 'gemR', 'gemG', 'coin'][Math.floor(Math.random() * 4)],
        x: chest.x + rnd(-8, 8),
        y: chest.y - 24,
        vx: rnd(-90, 90),
        vy: rnd(-300, -160),
        life: 1.1,
      });
  }
  follow(dt);
}
function follow(dt, snap) {
  const h = hero,
    L = W * T,
    floor = H * T - 34;
  const tx = clamp(h.x + h.dir * 28 - view.w / 2, 0, Math.max(0, L - view.w));
  const ty = lv.deep
    ? Math.max(-40, h.y - 14 - view.h * (mode !== 'play' ? 0.8 : h.x < 28 * T && h.y > 7 * T ? 0.4 : 0.72))
    : lv.ship || lv.raid
      ? h.y - 14 - view.h * (mode === 'play' ? 0.62 : 0.8)
      : Math.min(
          h.y - 14 - view.h * (mode === 'play' ? 0.5 : 0.76),
          Math.max(floor - view.h, 330 - view.h * (mode === 'play' ? 0.56 : 0.8)),
        );
  const k = snap ? 1 : 1 - Math.exp(-dt * 6);
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
}
