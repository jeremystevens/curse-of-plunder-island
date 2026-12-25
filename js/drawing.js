// Curse of Plunder Island. Copyright (C) 2026 Jeremy Stevens
// SPDX-License-Identifier: GPL-3.0-only
// Everything you see.

const sheets = {},
  sheetOf = (name) => sheets[ATLAS[name][6] ?? 0];
const view = { w: 480, h: 270, scale: 2, css: 2 };
function resize() {
  const dpr = devicePixelRatio || 1,
    w = Math.max(1, Math.round(innerWidth * dpr)),
    h = Math.max(1, Math.round(innerHeight * dpr));
  view.scale = Math.max(1, Math.floor(Math.min(w / 300, h / 225)));
  canvas.width = w;
  canvas.height = h;
  view.w = Math.ceil(w / view.scale);
  view.h = Math.ceil(h / view.scale);
  view.css = view.scale / dpr;
  if (hero) follow(0, true);
}
addEventListener('resize', resize);

function spr(name, f, x, y, dir = 1) {
  const [ax, ay, w, h, n, per] = ATLAS[name];
  f = clamp(f, 0, n - 1);
  const sx = ax + (f % per) * w,
    sy = ay + Math.floor(f / per) * h;
  x = Math.round(x);
  y = Math.round(y);
  if (dir > 0) return ctx.drawImage(sheetOf(name), sx, sy, w, h, x, y, w, h);
  ctx.save();
  ctx.translate(x + w, y);
  ctx.scale(-1, 1);
  ctx.drawImage(sheetOf(name), sx, sy, w, h, 0, 0, w, h);
  ctx.restore();
}
const loop = (name, fps = 10) => Math.floor(clock * fps) % ATLAS[name][4];
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890-+*/=()#@!?.,:'$";
function text(str, x, y, s = 1, big = false) {
  // the set's own two pixel fonts
  const name = big ? 'big' : 'small',
    [ax, ay, w, h, , per] = ATLAS[name];
  for (const ch of str) {
    const i = GLYPHS.indexOf(ch);
    if (i >= 0)
      ctx.drawImage(sheetOf(name), ax + (i % per) * w, ay + Math.floor(i / per) * h, w, h, Math.round(x), Math.round(y), w * s, h * s);
    x += (w + 1) * s;
  }
}
const wide = (str, s = 1, big = false) => (str.length * ((big ? 10 : 5) + 1) - 1) * s;
function paper(x, y, w, h) {
  // stretch the parchment by repeating its middle
  const [ax, ay] = ATLAS.paper,
    X = [13, 102],
    Y = [15, 98],
    c = 20;
  x = Math.round(x);
  y = Math.round(y);
  const cut = (size, full) => {
    const out = [[0, 0, Math.min(c, size / 2)]];
    let p = c;
    while (p < size - c) {
      const l = Math.min(full - 2 * c, size - c - p);
      out.push([c, p, l]);
      p += l;
    }
    const e = Math.min(c, size / 2);
    out.push([full - e, size - e, e]);
    return out;
  };
  for (const [sy, dy, ph] of cut(h, Y[1]))
    for (const [sx, dx, pw] of cut(w, X[1]))
      ctx.drawImage(sheetOf('paper'), ax + X[0] + sx, ay + Y[0] + sy, pw, ph, x + dx, y + dy, pw, ph);
}
const small = () => (6 * view.css < 11 ? 2 : 1); // keep lettering readable on small screens
function panel(lines, cx, y, s, pad = 9) {
  const w = Math.ceil(Math.max(...lines.map((l) => wide(l, s))) / 2) * 2 + pad * 2,
    h = lines.length * 10 * s - 4 * s + pad * 2;
  paper(cx - w / 2, y, w, h);
  lines.forEach((l, i) => text(l, cx - wide(l, s) / 2, y + pad + i * 10 * s, s));
  return h;
}

function backdrop() {
  if (lv.ship) {
    ctx.fillStyle = '#33323d';
    ctx.fillRect(0, 0, view.w, view.h);
    return;
  }
  const hz = Math.round(Math.min(view.h * 0.66 - (cam.y - 170) * 0.18, SEA - cam.y - 6)),
    [bx, by, bw, bh] = ATLAS.bg;
  ctx.fillStyle = '#ddc6a1';
  ctx.fillRect(0, 0, view.w, hz);
  ctx.fillStyle = '#92a9ce';
  ctx.fillRect(0, hz, view.w, view.h - hz);
  for (let x = 0; x < view.w; x += bw) ctx.drawImage(sheetOf('bg'), bx, by, bw, bh, x, hz - 87, bw, bh);
  const drift = calm.matches ? 0 : clock;
  if (lv.storm) {
    // a second, darker bank of cloud behind the first
    const w = ATLAS.clouds[2];
    for (let x = -((cam.x * 0.1 + drift * 9) % w); x < view.w; x += w) spr('clouds', 0, x, hz - 200);
    ctx.fillStyle = '#f5f1de';
    ctx.fillRect(0, hz - 99, view.w, 99);
    tint('#c2c4d8', 0, hz - view.h);
  }
  [
    ['cloud2', 40, 172, 3],
    ['cloud1', 330, 200, 5],
    ['cloud3', 560, 150, 4],
  ].forEach(([n, x, up, v]) => {
    const span = Math.max(820, view.w + 160);
    spr(n, 0, ((((x + drift * v - cam.x * 0.08) % span) + span) % span) - 150, hz - up);
  });
  const cw = ATLAS.clouds[2];
  for (let x = -((cam.x * 0.15 + drift * 2) % cw); x < view.w; x += cw) spr('clouds', 0, x, hz - 102);
  for (let i = -1; i < view.w / 260 + 1; i++) {
    const x = i * 260 - ((cam.x * 0.25) % 260);
    spr('glint', loop('glint', 5), x + 40, hz + 12);
    spr('glintM', loop('glintM', 5), x + 190, hz + 34);
  }
  if (lv.cursed) {
    tint('#7466a8');
    ctx.fillStyle = '#fff6d8';
    const mx = Math.round(view.w * 0.72),
      my = Math.round(hz - Math.min(190, view.h * 0.5)),
      R = 17;
    for (let y = -R; y <= R; y++) {
      const w = Math.round(Math.sqrt(R * R - y * y));
      ctx.fillRect(mx - w, my + y, w * 2, 1);
    }
    ctx.fillStyle = '#e3d3bd';
    ctx.fillRect(mx - 8, my - 6, 6, 5);
    ctx.fillRect(mx + 3, my + 3, 8, 6);
    ctx.fillRect(mx - 5, my + 8, 4, 3);
    ctx.fillStyle = '#fff6d8';
    for (let i = 0; i < 40; i++) {
      const x = (i * i * 37 + i * 97) % view.w,
        y = (i * i * 11 + i * 53) % Math.max(40, hz - 90);
      if (calm.matches || (i + Math.floor(clock * 2)) % 9) ctx.fillRect(x, y, 1, 1);
    }
  }
  if (lv.dusk) {
    // a low sun
    tint('#ffb78f', 0, hz - view.h);
    tint('#dba0cf', 0, hz);
    ctx.fillStyle = '#ffe9b0';
    const mx = Math.round(view.w * 0.3 - cam.x * 0.02),
      my = hz - 58,
      R = 20;
    for (let y = -R; y <= R; y++) {
      const w = Math.round(Math.sqrt(R * R - y * y));
      ctx.fillRect(mx - w, my + y, w * 2, 1);
    }
  }
  if (gale) {
    tint('#5f6a94', 0, 0, gale);
  }
}
function drawStorm(cx, cy) {
  // the bolts, then the rain over everything
  for (const b of bolts) {
    if (b.t < 1) {
      ctx.fillStyle = '#fff6b0';
      const n = calm.matches ? 0 : Math.floor(clock * 20);
      for (let i = 0; i < 7; i++) {
        const k = (n * 7 + i * 13 + Math.floor(b.seed)) % 29;
        ctx.fillRect(Math.round(b.x) - 14 + k, b.y - 2 - ((k * (i + 3)) % (5 + Math.floor(b.t * 18))), 2, 2);
      }
      continue;
    }
    if (b.t > 1.18) continue;
    let x = b.x,
      k = 0;
    for (let y = b.y; y > cy - 8; y -= 6, k++) {
      const nx = b.x + Math.sin(b.seed + k * 2.1) * 5 + Math.sin(b.seed * 3 + k * 0.7) * 6,
        l = Math.round(Math.min(x, nx)),
        w = Math.round(Math.abs(nx - x));
      ctx.fillStyle = '#9fd4ff';
      ctx.fillRect(l - 3, y - 6, w + 7, 6);
      ctx.fillStyle = '#fff';
      ctx.fillRect(l - 1, y - 6, w + 3, 6);
      x = nx;
    }
  }
  if (gale && !calm.matches) {
    ctx.fillStyle = `rgba(214,228,255,${0.42 * gale})`;
    for (let i = 0, n = Math.round((view.w * view.h) / 1500); i < n; i++) {
      const v = 380 + (i % 5) * 45,
        w = view.w + 60,
        y = ((i * 61.7 + clock * v) % (view.h + 20)) - 10,
        x = ((((i * 97.3 - clock * v * 0.35 - cx * (0.6 + (i % 5) * 0.1)) % w) + w) % w) - 20;
      for (let j = 0; j < 4; j++) ctx.fillRect(Math.round(cx + x) - j, Math.round(cy + y) + j * 3, 1, 3);
    }
  }
  if (flash && !calm.matches) {
    ctx.fillStyle = `rgba(235,240,255,${flash * 0.22})`;
    ctx.fillRect(cx, cy, view.w, view.h);
  }
}
function tint(colour, x = 0, y = 0, a = 1) {
  ctx.globalAlpha = a;
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, view.w, view.h);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}
function draw() {
  ctx.setTransform(view.scale, 0, 0, view.scale, 0, 0);
  ctx.imageSmoothingEnabled = false;
  backdrop();
  const jolt = calm.matches ? 0 : shake,
    cx = Math.round(cam.x + (jolt ? rnd(-jolt, jolt) * 0.5 : 0)),
    cy = Math.round(cam.y + (jolt ? rnd(-jolt, jolt) * 0.5 : 0));
  ctx.save();
  ctx.translate(-cx, -cy);
  const seen = (x, r = 80) => x > cx - r && x < cx + view.w + r;
  if (lv.ship) drawHull(cx, cy, seen);
  const bob = calm.matches ? 0 : Math.round(Math.sin(clock * 1.6) * 1.5);
  if (lv.boat) {
    spr('sail', loop('sail', 8), 56, SEA - 62 + bob);
    spr('boat', loop('boat', 8), 24, SEA - 18 + bob);
  }
  if (lv.flag) spr('flag', loop('flag'), lv.flag[0] * T, lv.flag[1] * T - 92);
  for (const [n, x, r] of lv.sidePalms) if (seen(x * T)) spr(n, loop(n, 6), n === 'palmBackL' ? x * T - 2 : x * T - 50, r * T - 26);
  for (const [n, x, r] of lv.backPalms) if (seen(x * T)) spr(n, loop(n, 6), x * T - 32, r * T - 62);
  for (const [x0, x1, y0, y1] of lv.caves ?? [])
    if (x1 * T + T > cx && x0 * T < cx + view.w) {
      // a stony back wall
      ctx.fillStyle = '#4a4660';
      ctx.fillRect(x0 * T, y0 * T - 3, (x1 - x0 + 1) * T + 3, (y1 - y0 + 1) * T + 6);
      ctx.fillStyle = '#5a5674';
      for (let x = Math.max(x0, Math.floor(cx / T)); x <= Math.min(x1, (cx + view.w) / T); x++)
        for (let y = Math.max(y0, Math.floor(cy / T)); y <= Math.min(y1, (cy + view.h) / T); y++) {
          const k = (x * 7 + y * 13) % 11;
          ctx.fillRect(x * T + k * 2, y * T + ((k * 5) % 24), 7, 4);
          ctx.fillRect(x * T + k * 2 + 1, y * T + ((k * 5) % 24) - 1, 5, 6);
          if (k % 3 === 0) ctx.fillRect(x * T + 24 - k, y * T + 20 - k, 4, 3);
        }
    }
  if (lv.caves) {
    for (const [x, row] of lv.chains) if (seen(x * T)) spr('chain', loop('chain', 8), x * T - 16, row * T);
    for (const [x, y] of lv.candles)
      if (seen(x * T)) {
        if (!lv.deep) spr('candleLight', loop('candleLight', 6), x * T - 16, y * T - 9);
        spr('candle', loop('candle'), x * T - 16, y * T);
      }
  }
  if (gate && gate.t < 1.7) {
    // ship's timber, drawn up into the rock
    const up = Math.round((Math.max(0, gate.t - 0.8) / 0.9) * 96),
      [ax, ay] = ATLAS.ship;
    for (let y = 0; y < 3; y++) ctx.drawImage(sheetOf('ship'), ax + 5 * T, ay + (1 + y) * T, T, T, gate.x, gate.y + y * T - up, T, T);
  }
  if (lv.raid) drawHull(cx, cy, seen);
  for (const s of saws)
    if (seen(s.x)) {
      if (s.air) for (let y = Math.min(s.y0, s.y1) - 12; y <= Math.max(s.y0, s.y1) + 12; y += 8) spr('ballChain', 0, s.x - 4, y - 4);
      else {
        ctx.fillStyle = '#26232f';
        ctx.fillRect(Math.round(s.x0) - 14, s.y - 1, Math.round(s.x1 - s.x0) + 28, 3);
      }
      spr('saw', loop('saw', 24), s.x - 19, s.y - 19);
    }
  for (const s of spikes) spr('spikes', 0, s.x, s.y - 32);
  for (const [x, row, n] of lv.masts ?? [])
    if (seen(x * T))
      for (let i = 0; i < n; i++) spr(gale > 0.3 ? 'gale' : 'sail', loop(gale > 0.3 ? 'gale' : 'sail', 9), x * T, row * T - 50 * (i + 1));
  for (const [x, row] of lv.fallen ?? []) spr('sailDown', 0, x * T - 28, row * T - 18);
  const timber = lv.ship || lv.storm || lv.raid,
    [tx0, ty0] = timber ? [ATLAS.ship[0] + T, ATLAS.ship[1] + T] : ATLAS.terrain; // both sets share one layout
  for (let y = Math.max(0, Math.floor(cy / T)); y < Math.max(H, (cy + view.h) / T) && y * T < cy + view.h; y++)
    for (let x = Math.max(0, Math.floor(cx / T)); x < Math.min(W, (cx + view.w) / T + 1); x++)
      if (grid[Math.min(y, H - 1)][x] === 1) {
        const [c, r] = tileFor(x, Math.min(y, H - 1));
        const bare = lv.deep && y > 8;
        ctx.drawImage(
          sheetOf(bare ? 'stone' : timber ? 'ship' : 'terrain'),
          (bare ? ATLAS.stone[0] : tx0) + c * T,
          (bare ? ATLAS.stone[1] : ty0) + r * T,
          T,
          T,
          x * T,
          y * T,
          T,
          T,
        );
      }
  for (const t of tops)
    if (t.palm && seen(t.palm.x)) {
      const p = t.palm,
        [ax, ay] = ATLAS.palmBase;
      ctx.drawImage(sheetOf('palmBase'), ax, ay, 32, 60, p.x - 15, p.y - 42, 32, 60);
      spr('palmTop', loop('palmTop', 6), p.x - 19, p.y - 69);
    } else if (t.plank) {
      const [ax, ay] = ATLAS.planks,
        [a, b] = t.plank;
      for (let x = a; x <= b; x++)
        ctx.drawImage(sheetOf('planks'), ax + (a === b ? 4 : x === a ? 1 : x === b ? 3 : 2) * T, ay + 2 * T, T, 14, x * T, t.y - 1, T, 14);
    }
  for (const f of rafts)
    if (f.boat) {
      const x = Math.round(f.x0) - 1,
        y = Math.round(f.y);
      spr('gale', loop('gale', 9), x + 32, y - 46);
      spr('boat', loop('boat', 8), x, y - 2);
    } else if (f.y < SEA + 40) {
      const [ax, ay] = ATLAS.planks,
        [a, b] = f.raft,
        j = f.t && f.t < 0.7 && !calm.matches ? Math.floor(clock * 30) % 2 : 0;
      for (let x = a; x <= b; x++)
        ctx.drawImage(sheetOf('planks'), ax + (x === a ? 1 : x === b ? 3 : 2) * T, ay + T, T, 14, x * T + j, Math.round(f.y) - 1, T, 14);
    }
  for (const s of swings)
    if (seen(s.x, 220)) {
      for (let d = 4; d < s.len - 10; d += 9)
        spr('ballChain', 0, s.x + ((s.bx - s.x) * d) / s.len - 4, s.y + ((s.by - s.y) * d) / s.len - 4);
      spr('spikeBall', 0, s.bx - 14, s.by - 14);
    }
  for (const c of crushers)
    if (seen(c.x)) {
      const n = c.state === 'down' && c.t < 0.3 ? 'faceSlam' : c.state === 'wake' ? 'faceBlink' : 'face';
      spr(n, Math.floor(c.t * 13), c.x - 21 + (c.state === 'wake' && !calm.matches ? Math.floor(clock * 30) % 2 : 0), c.y - 5);
    }
  for (const f of fires)
    if (seen(f.x)) {
      const k = flare(f);
      spr(k === 2 ? 'ventOn' : k ? 'ventWake' : 'vent', k === 2 ? loop('ventOn', 12) : k ? loop('ventWake', 12) : 0, f.x - 8, f.y - 20);
    }
  for (const s of stones)
    if (s.state !== 'gone' && seen(s.x))
      drawStone(Math.round(s.x) + (s.state === 'shake' && !calm.matches ? (Math.floor(clock * 30) % 3) - 1 : 0), Math.round(s.y));
  if (gale) tint('#a9b4dc', cx, cy, gale);
  if (lv.cursed) tint('#c3b2ea', cx, cy); // night falls on the scenery, not on the fighters
  if (mode !== 'press' && mode !== 'title')
    for (const s of lv.signs)
      if (seen(s.x * T, 160) && !(s.key[0] === 'MY SWORD!' && !sword))
        panel(touchMode ? s.touch : s.key, s.x * T, s.y * T - (small() - 1) * 24, small(), 7);
  if (lv.ship) drawLocker();
  else if (mode === 'won') spr('chestOpen', Math.floor(chest.t * 10), chest.x - 32, chest.y - 35);
  else spr('chestShut', 9, chest.x - 32, chest.y - 35);
  for (const b of barrels)
    if (b.hp > 0)
      spr(
        (b.box ? 'box' : 'barrel') + (b.t < 0.4 ? 'Hit' : ''),
        b.t < 0.4 ? Math.floor(b.t * 10) : 0,
        b.x - (b.box ? 14 : 13),
        b.y - (b.box ? 20 : 28),
      );
  for (const c of coins) spr('coin', loop('coin'), c.x - 8, c.y - 8 + (c.loose || calm.matches ? 0 : Math.sin(clock * 3 + c.x) * 1.5));
  for (const p of potions) spr('potion', loop('potion'), p.x - 6, p.y - 17);
  for (const b of bombs) drawBomb(b.x, b.y, b.fuse - b.t < 0.6);
  for (const c of foes)
    if (c.kind === 'bomber' && c.state === 'ready') drawBomb(c.x, c.y - 21);
    else if (c.kind === 'bombguy' && c.state === 'toss' && c.st < 0.4) drawBomb(c.x + 20 * c.dir, c.y - 22);
  for (const w of waves)
    for (const [o, n] of [
      [0, 14],
      [7, 9],
      [14, 5],
    ]) {
      const x = Math.round(w.x - o * w.dir),
        k = n + (Math.floor(clock * 16 + o) % 3);
      ctx.fillStyle = '#33323d';
      ctx.fillRect(x - 5, w.y - k - 1, 10, k + 1);
      ctx.fillStyle = '#8ebed5';
      ctx.fillRect(x - 4, w.y - k, 8, k);
      ctx.fillStyle = '#fff';
      ctx.fillRect(x - 4, w.y - k, 8, 3);
    }
  for (const b of rocks) drawRock(b.x, b.y, b.t);
  maps.forEach((m, i) => {
    if (!m.got && !m.hidden) spr(`map${i + 1}`, loop('map1', 8), m.x - 10, m.y - 10 + (calm.matches ? 0 : Math.sin(clock * 3 + i) * 2));
  });
  if (key) spr('key', loop('key'), key.x - 12, key.y - 12);
  for (const c of cannons)
    if (c.hp > 0) {
      const f = Math.floor((c.t - 2.1) * 10),
        n = c.hit < 0.4 ? 'cannonHit' : f >= 0 ? 'cannonFire' : 'cannon';
      spr(n, n === 'cannonHit' ? Math.floor(c.hit * 10) : Math.max(0, f), c.x - 20, c.y - 26, -c.dir);
    }
  for (const s of shells)
    if (s.hp > 0 && seen(s.x)) {
      const n =
        s.hit < 0.3 && s.state !== 'bite'
          ? 'shellHit'
          : { shut: 'shell', open: 'shellOpen', bite: 'shellBite', fire: 'shellFire' }[s.state];
      spr(n, Math.floor((n === 'shellHit' ? s.hit : s.t) * 10), s.x - (s.dir < 0 ? 25 : 23), s.y - 38, -s.dir);
    }
  for (const t of totems)
    if (seen(t.x))
      t.heads.forEach((h, i) => {
        const [w, mid] = HEAD[h.kind],
          base = `h${h.kind}${i === t.heads.length - 1 ? 'F' : 'N'}`,
          n = h.hit < 0.3 ? 'Hit' : h.fire >= 0 ? 'Atk' : 'Idle';
        const lean = h.fire >= 0 && h.fire < 0.4 ? Math.floor(clock * 30) % 2 : 0; // it trembles before it spits
        spr(
          base + n,
          n === 'Hit' ? Math.floor(h.hit * 12) : Math.floor(Math.max(0, h.fire - 0.1) * 10),
          t.x - (t.dir < 0 ? mid : w - mid) + lean,
          t.y - h.off - 32,
          -t.dir,
        );
      });
  for (const b of balls) spr(b.kind ?? 'ball', 0, b.x - 8, b.y - 8, b.kind ? -Math.sign(b.vx) : 1);
  if (skull && !(mode === 'won' && chest.t > 1))
    spr('skull', loop('skull'), skull.x - 12, skull.y - 14 + (calm.matches ? 0 : Math.sin(clock * 3) * 3));
  if (sword) spr('sword', loop('sword', 8), sword.x - 10, sword.y - 10 + Math.sin(clock * 3) * 2);
  for (const c of foes)
    if (seen(c.x)) {
      const k = c.k,
        look = k.mid && !k.left ? c.dir : -c.dir,
        x = !k.mid ? c.x - k.w / 2 : look > 0 ? c.x - k.mid : c.x - k.w + k.mid,
        y = c.y - k.feet,
        base = c.anim.slice(1);
      if (c.safe > 0.12 && c.hp > 0) spr(k.p + 'Hit', 0, x, y, look);
      else
        spr(
          c.anim || k.p + 'Idle',
          ['Run', 'Idle', 'Scare', 'Gust', 'Gulp', 'Carry'].includes(base) || c.anim === 'tAtk'
            ? loop(c.anim, c.anim === 'tAtk' ? 14 : c.state === 'charge' ? 18 : 10)
            : Math.floor(c.at * (k.mid && base === 'Atk' ? 20 : 10)),
          x,
          base === 'Dead' ? c.y - k.dead : y,
          look,
        );
      if (c.kind === 'bigguy' && ((c.state === 'lift' && c.st > 0.3) || (c.state === 'hurl' && c.st < 0.16)))
        drawRock(c.x + 14 * c.dir, c.y - 26, 0);
      if (c.boss && c.state === 'dizzy')
        for (let i = 0; i < 3; i++) {
          const q = clock * 5 + i * 2.1;
          ctx.fillStyle = i ? '#f7d14c' : '#fff';
          ctx.fillRect(Math.round(c.x + Math.cos(q) * 16), Math.round(c.y - k.h - 10 + Math.sin(q) * 4), 3, 3);
        }
      if (c.map) spr('map4', loop('map4', 8), c.x - 10, c.y - c.h - 26);
      if (c.alert >= 0 && c.alert < 0.8 && !c.map) spr('alert', Math.min(2, Math.floor(c.alert * 10)), c.x - 7, c.y - k.h - 28);
    }
  if (dropped)
    spr(
      dropped.ground ? 'sword' : 'spin',
      dropped.ground ? 0 : Math.floor(clock * 14) % 4,
      dropped.x - 10,
      dropped.y - (dropped.ground ? 13 : 14),
    );
  const h = hero,
    ring = /^(idle|run)/.test(h.anim),
    f = Math.floor(h.at * (h.attack ? 12.5 : 10));
  if (!h.sunk && !(h.safe > 0 && !h.hurt && mode === 'play' && Math.floor(clock * 14) % 2))
    spr(h.anim || 'idle', ring ? f % ATLAS[h.anim][4] : f, h.x - 32, h.y - (h.anim === 'dead' ? 34 : 32), h.dir);
  for (const b of bits)
    if (b.gold) {
      const n = b.gem || 'coin',
        w = ATLAS[n][2] / 2;
      spr(n, loop(n, 16), b.x - w, b.y - w);
    } else if (b.spark) {
      ctx.fillStyle = b.tone ?? '#fff';
      ctx.fillRect(Math.round(b.x), Math.round(b.y), b.big ?? 2, b.big ?? 2);
    } else spr(b.name, b.f, b.x - (b.w ?? 8), b.y - (b.up ?? 12));
  for (const e of fx) {
    const [, , w, hh] = ATLAS[e.name],
      k = Math.floor(e.t * e.fps);
    if (e.follow) spr(e.name, k, e.dir > 0 ? e.follow.x + e.x : e.follow.x - e.x - w, e.follow.y + e.y, e.dir);
    else spr(e.name, k, e.x - w / 2, e.name === 'cFx' ? e.y : e.name === 'coinFx' ? e.y - 8 : e.y - hh, e.dir);
  }
  if (lv.water) {
    ctx.beginPath();
    ctx.rect(lv.water[0] * T, 0, (lv.water[1] - lv.water[0] + 1) * T, H * T);
    ctx.clip();
  }
  const ww = ATLAS.water[2],
    wf = loop('water', 4);
  if (lv.raid) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(10 * T, 0, 7 * T, 9999);
    ctx.rect(lv.pool[0] * T, 0, (lv.pool[1] + 1 - lv.pool[0]) * T, 9999);
    ctx.rect(-999, 0, 999 + 3 * T, 9999);
    ctx.clip();
  } // the ships are cut open, so the sea stays between them
  for (let x = Math.floor(cx / ww) * ww; x < cx + view.w; x += ww) spr('water', wf, x, SEA);
  ctx.fillStyle = 'rgba(142,190,213,.698)';
  ctx.fillRect(cx, SEA + 32, view.w, Math.max(0, cy + view.h - SEA - 32));
  if (lv.cursed) tint('#8d83cc', cx, Math.max(cy, SEA + 2));
  if (lv.dusk) tint('#d8b4e0', cx, Math.max(cy, SEA + 2));
  if (gale) tint('#8592c4', cx, Math.max(cy, SEA + 2), gale);
  if (lv.raid) ctx.restore();
  if (lv.storm) drawStorm(cx, cy);
  ctx.restore();
  if (lv.deep) darkness(cx, cy);
  hud();
}
function drawBomb(x, y, soon) {
  // a cannonball with a fuse; it blinks just before it goes off
  spr('ball', 0, x - 8, y - 15);
  x = Math.round(x);
  y = Math.round(y);
  ctx.fillStyle = '#33323d';
  ctx.fillRect(x + 2, y - 17, 2, 3);
  ctx.fillRect(x + 4, y - 18, 2, 2);
  const f = Math.floor(clock * (soon ? 24 : 12)) % 2;
  ctx.fillStyle = f ? '#fff6d8' : '#f7b34c';
  ctx.fillRect(x + 5, y - 21, 3, 3);
  ctx.fillStyle = f ? '#f7b34c' : '#e8623d';
  ctx.fillRect(x + 6 + f, y - 23 + f, 1, 1);
  ctx.fillRect(x + 8, y - 19 - f, 1, 1);
  if (soon && f) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - 6, y - 10, 12, 6);
    ctx.fillRect(x - 3, y - 13, 6, 12);
    ctx.fillRect(x - 5, y - 12, 10, 10);
  }
}
function drawRock(x, y, t) {
  // a round boulder, turning a quarter at a time as it rolls
  x = Math.round(x);
  y = Math.round(y) - 9;
  const rows = [4, 6, 8, 9, 9, 9, 8, 6, 4],
    turnBy = Math.floor(t * 9) % 4;
  rows.forEach((w, i) => {
    ctx.fillStyle = '#33323d';
    ctx.fillRect(x - w - 1, y - 9 + i * 2, w * 2 + 2, 2);
    ctx.fillStyle = '#716b8e';
    ctx.fillRect(x - w, y - 9 + i * 2, w * 2, 2);
  });
  ctx.fillStyle = '#a9b6c3';
  ctx.fillRect(x - 5, y - 7, 6, 2);
  ctx.fillRect(x - 7, y - 5, 4, 4);
  const [a, b] = [
    [3, -4],
    [3, 3],
    [-5, 3],
    [-5, -4],
  ][turnBy];
  ctx.fillStyle = '#5a4e73';
  ctx.fillRect(x + a, y + b, 4, 3);
  ctx.fillRect(x - b, y + a, 2, 2);
}
function drawStone(x, y) {
  // a stalactite, 30 pixels long, in the colours of the rock
  for (let i = 0; i < 30; i += 2) {
    const w = Math.max(1, Math.round(8 * (1 - i / 32) + (i % 8 === 0 ? 1 : 0)));
    ctx.fillStyle = '#33323d';
    ctx.fillRect(x - w - 1, y + i, w * 2 + 2, 2);
    ctx.fillStyle = '#716b8e';
    ctx.fillRect(x - w, y + i, w * 2, 2);
    ctx.fillStyle = '#a9b6c3';
    ctx.fillRect(x - w, y + i, Math.ceil(w * 0.6), 2);
    ctx.fillStyle = '#5a4e73';
    ctx.fillRect(x + Math.ceil(w * 0.4), y + i, Math.floor(w * 0.6), 2);
  }
}
function darkness(cx, cy) {
  // below ground, only his lamp and the candles push back the dark
  const deep = clamp((hero.y - 9 * T) / (4 * T), 0, 1);
  if (!deep) return;
  lamp ??= document.createElement('canvas');
  if (lamp.width !== view.w || lamp.height !== view.h) {
    lamp.width = view.w;
    lamp.height = view.h;
  }
  const g = lamp.getContext('2d'),
    k = (c) => Math.round(255 + (c - 255) * deep);
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = `rgb(${k(116)},${k(111)},${k(158)})`;
  g.fillRect(0, 0, view.w, view.h);
  g.globalCompositeOperation = 'lighten';
  const glow = (x, y, rad, tones) => {
    if (x < -rad || y < -rad || x > view.w + rad || y > view.h + rad) return;
    tones.forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(Math.round(x), Math.round(y), rad * (1 - i * 0.17), 0, 7);
      g.fill();
    });
  };
  for (const [x, y] of lv.candles)
    glow(x * T - cx, y * T + 8 - cy, 58 + (calm.matches ? 0 : Math.floor(clock * 6 + x) % 2), [
      '#8f82a0',
      '#aa94a0',
      '#c9ab9c',
      '#e6c6a4',
      '#ffe2b0',
    ]);
  for (const f of fires) if (flare(f) === 2) glow(f.x - cx, f.y - 12 - cy, 66, ['#a5838e', '#cf9a86', '#f0b483', '#ffd59a', '#ffeccc']);
  glow(chest.x - cx, chest.y - 14 - cy, 60, ['#8f82a0', '#aa94a0', '#c9ab9c', '#e6c6a4', '#ffe2b0']);
  glow(hero.x - cx, hero.y - 14 - cy, 128, ['#8c87ae', '#a49dba', '#c0b8c8', '#dfd7d8', '#fff6e4']);
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(lamp, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
}
function drawHull(cx, cy, seen) {
  // back wall, portholes, chains and candles
  const [ax, ay] = ATLAS.ship;
  for (let y = 0; y < H; y++)
    for (let x = Math.max(0, Math.floor(cx / T)); x < Math.min(W, (cx + view.w) / T + 1); x++)
      if (lv.hold ? lv.hold.some(([x0, x1, y0, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1) : !grid[y][x])
        ctx.drawImage(sheetOf('ship'), ax + 2 * T, ay + 8 * T, T, T, x * T, y * T, T, T);
  for (const w of lv.windows) {
    const [x, row] = w.length ? w : [w, WINDOW_ROW(w)],
      y = row * T;
    if (!seen(x * T)) continue;
    spr('window', loop('window', 8), x * T - 16, y);
    spr('windowLight', 0, x * T - 78, y + 2);
  }
  for (const [x, row] of lv.chains) if (seen(x * T)) spr('chain', loop('chain', 8), x * T - 16, row * T);
  for (const [x, y] of lv.candles)
    if (seen(x * T)) {
      spr('candleLight', loop('candleLight', 6), x * T - 16, y * T - 9);
      spr('candle', loop('candle'), x * T - 16, y * T);
    }
  for (const [x, row, f] of lv.stores) spr('stores', f, x * T - 16, row * T - 32);
  const [dx, dy] = lv.door ?? lv.start;
  spr('door', lv.door ? clamp(Math.floor((hero.x / T - 43) * 2), 0, 4) : Math.floor(run.time * 6 - 1), dx * T - 32, dy * T - 64);
}
function drawLocker() {
  // the captain's chest: the key opens it, and the golden skull rises
  const t = mode === 'won' ? chest.t : -1;
  spr('lockChest', t < 0 ? 0 : Math.floor(t * 9), chest.x - 16, chest.y - 32);
  if (t > 0.7) {
    const up = Math.min(1, (t - 0.7) / 0.6);
    spr('skull', loop('skull'), chest.x - 12, chest.y - 34 - up * 22 + (calm.matches ? 0 : Math.sin(clock * 3) * 2));
  }
}
function bar(icon, x, y, part, colour) {
  spr('bar', icon, x, y - 7);
  spr('bar', 2, x + 32, y - 7);
  spr('bar', 3, x + 64, y - 7);
  const [ax, ay] = ATLAS.barFill,
    w = Math.round(75 * clamp(part, 0, 1));
  if (w) ctx.drawImage(sheetOf('barFill'), ax + colour * 32, ay, 1, 1, x + 17, y + 7, w, 2);
}
function credit(cx, s) {
  // on parchment at the foot of the screen, in two lines if it is narrow
  const one = CREDIT.join(' '),
    lines = wide(one, s) + 24 < view.w ? [one] : CREDIT;
  panel(lines, cx, view.h - (lines.length * 10 * s - 4 * s + 12) - 5, s, 6);
}
function hud() {
  const mid = Math.round(view.w / 2),
    s = small();
  if (mode === 'press' || mode === 'title') {
    const top = Math.max(14, Math.round(view.h * 0.14)),
      k = view.w > 420 && view.h > 300 ? 3 : 2;
    let y = top;
    for (const [line, size] of TITLE_LINES) {
      const z = k + size;
      text(line, mid - wide(line, z, true) / 2, y, z, true);
      y += 14 * z;
    }
    if (mode === 'press') {
      panel(
        [touchMode ? 'TAP TO START' : view.w < 260 * s ? 'PRESS ENTER' : 'PRESS ENTER OR CLICK TO START'],
        mid,
        y + 14 + (calm.matches ? 0 : Math.round(Math.sin(clock * 4) * 2)),
        s,
        12,
      );
      credit(mid, s);
      return;
    }
    const h = panel([touchMode ? 'TAP TO PLAY' : 'ENTER OR CLICK TO PLAY'], mid, y + 8, s, 8);
    const mh = panel(['MODE: ' + (easy ? 'EASY' : 'HARD')], mid, y + 8 + h, s, 6);
    modeSign = { x: mid - 60 * s, y: y + 8 + h, w: 120 * s, h: mh };
    y += mh;
    if (!touchMode)
      for (const d of [-1, 1])
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = '#33323d';
          ctx.fillRect(mid + d * (46 * s + 4 - i) - (d < 0 ? 1 : 0), modeSign.y + mh / 2 - i, 1, i * 2 + 1);
        } // left and right arrows
    credit(mid, s);
    return;
  }
  bar(0, 6, 6, hero.hp / HERO_HP, 0);
  spr('coin', 0, 7, 26);
  text(String(run.coins), 25, 29, 1, true);
  if (bossSeen && crab.hp > 0) bar(1, view.w - 102, 6, crab.hp / crab.full, 2);
  const full = Math.max(allLives(), lives),
    beside = view.w > 212 + 27 * full,
    left = lives - (hero.dead && mode === 'play' ? 1 : 0); // one hat for each life
  for (let i = 0; i < full; i++) {
    ctx.globalAlpha = i < left ? 1 : 0.25;
    ctx.drawImage(sheetOf('idle'), ATLAS.idle[0] + 20, ATLAS.idle[1] + 4, 24, 13, (beside ? 108 : 7) + i * 27, beside ? 8 : 44, 24, 13);
  }
  ctx.globalAlpha = 1;
  if (hasKey) spr('key', 0, 52, 23);
  maps.forEach((m, i) => {
    ctx.globalAlpha = m.got ? 1 : 0.35;
    spr(`map${i + 1}`, 0, 50 + i * 18, 23);
    ctx.globalAlpha = 1;
  });
  if (note && mode === 'play') panel([note.text], mid, Math.round(view.h * note.high), s);
  if (touchMode && mode === 'play' && !paused) {
    ctx.globalAlpha = 0.85;
    const p = pads();
    for (const k in p) {
      const [x, y, z, f] = p[k],
        [ax, ay, w, hh] = ATLAS.pad;
      ctx.drawImage(sheetOf('pad'), ax + f * w, ay, w, hh, x, y + (touch[k] ? 3 : 0), z, z);
    }
    ctx.globalAlpha = 1;
  }
  if (paused)
    panel(
      touchMode ? ['PAUSED', '', 'TAP TO GO ON'] : ['PAUSED', '', 'ENTER: GO ON', 'N: NEW GAME', 'M: SOUND'],
      mid,
      Math.round(view.h * 0.28),
      s,
      14,
    );
  if (mode === 'over') {
    ctx.fillStyle = `rgba(29,24,38,${Math.min(0.72, overT)})`;
    ctx.fillRect(0, 0, view.w, view.h);
    choices = [];
    const k = view.w > 420 ? 4 : 3;
    let y = Math.round(view.h * 0.2);
    text('GAME OVER', mid - wide('GAME OVER', k, true) / 2, y, k, true);
    y += 14 * k + 8;
    if (overT < 0.8) return;
    y += panel([lv.name], mid, y, s, 7) + 7;
    for (const [go, label] of [
      [0, touchMode ? 'CONTINUE' : 'ENTER: CONTINUE'],
      ...(easy ? [] : [['easy', touchMode ? 'GO ON IN EASY' : 'E: CONTINUE IN EASY']]),
      ['title', touchMode ? 'TITLE SCREEN' : 'T: TITLE SCREEN'],
    ]) {
      const w = Math.ceil(wide(label, s) / 2) * 2 + 20,
        h = panel([label], mid, y, s, 10);
      choices.push({ x: mid - w / 2, y, w, h, go });
      y += h + 5;
    }
  }
  if (mode === 'won' && chest.t > 1.2) {
    const y = Math.round(view.h * 0.16),
      sec = Math.floor(run.time);
    const { title, lines: story, short } = lv.end,
      next = stage + 1 < LEVELS.length;
    text(title, mid - wide(title, 2, true) / 2, y, 2, true);
    const tight = s > 1 && view.h < 300,
      again = (touchMode ? 'TAP' : 'ENTER') + (next ? ': NEXT LEVEL' : ': PLAY AGAIN'); // small screens get the short version
    const lines = [`COINS ${run.coins}/${coinTotal}`, `TIME ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`];
    lines.unshift(...(tight ? short : story));
    if (!tight) lines.push(`DEATHS ${run.falls}`, `MODE ${easy ? 'EASY' : 'HARD'}`, '');
    panel([...lines, again], mid, y + 28, s, 9);
    credit(mid, s);
  }
}
