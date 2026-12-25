// Curse of Plunder Island. Copyright (C) 2026 Jeremy Stevens
// SPDX-License-Identifier: GPL-3.0-only
// Keyboard, mouse and touch.

const down = new Set(),
  pointers = new Map(),
  touch = { left: false, right: false, a: false, b: false };
let touchMode = matchMedia('(pointer: coarse)').matches;
const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW', 'KeyK'],
  HIT_KEYS = ['KeyS', 'KeyR', 'KeyJ', 'KeyX', 'KeyF'];
const held = (...k) => k.some((c) => down.has(c));
const jumpHeld = () => held(...JUMP_KEYS) || touch.a;
let ready = -9;
function confirm(n = 0) {
  // Enter, click or tap on a panel
  if (paused) setPaused(false);
  else if (mode === 'press') {
    mode = 'title';
    ready = clock;
    sfx('start');
    startMusic();
  } // browsers keep a page silent until the first key, click or tap
  else if (mode === 'title') {
    if (clock - ready < 0.3) return;
    enter(n);
    sfx('start');
    if (playing !== lv.music) startMusic();
  } else if (mode === 'won' && chest.t > 1.6) {
    enter((stage + 1) % LEVELS.length, stage + 1 < LEVELS.length);
    startMusic();
  } else if (mode === 'over' && overT > 0.8) {
    if (n === 'title') {
      mode = 'title';
      reset(0);
      cam.x = cam.y = 0;
      follow(0, true);
    } else {
      if (n === 'easy') {
        setEasy(true);
        if (stage > 2) for (const f of foes) if (f.boss) f.full = Math.ceil(f.full * 0.75);
      }
      lives = allLives();
      mode = 'play';
      revive();
      follow(0, true);
    }
    sfx('start');
    startMusic();
  }
}
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const known = [
    ...JUMP_KEYS,
    ...HIT_KEYS,
    'ArrowLeft',
    'ArrowRight',
    'ArrowDown',
    'KeyA',
    'KeyD',
    'Enter',
    'KeyP',
    'Escape',
    'KeyM',
    'KeyN',
    'KeyT',
    'KeyE',
    'Digit1',
    'Numpad1',
    'Digit2',
    'Numpad2',
    'Digit3',
    'Numpad3',
    'Digit4',
    'Numpad4',
    'Digit5',
    'Numpad5',
    'Digit6',
    'Numpad6',
    'Digit7',
    'Numpad7',
  ];
  if (!known.includes(e.code)) return;
  e.preventDefault();
  if (e.repeat) return;
  wakeSound();
  touchMode = false;
  down.add(e.code);
  if (e.code === 'KeyM') {
    setMuted(!muted);
    say(muted ? 'SOUND OFF' : 'SOUND ON');
    return;
  }
  if ((e.code === 'KeyP' || e.code === 'Escape') && mode === 'play') {
    setPaused(!paused);
    return;
  }
  if (mode === 'title' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
    setEasy(!easy);
    sfx('coin');
    return;
  }
  if (mode === 'over' && e.code === 'KeyE' && !easy) return confirm('easy');
  if (mode === 'title' && /[1-7]$/.test(e.code)) return confirm(e.code.slice(-1) - 1); // a shortcut to each level; not shown on screen, on purpose
  if (paused && e.code === 'KeyN') {
    enter(stage);
    setPaused(false);
    startMusic();
    return;
  }
  if (mode === 'over' && (e.code === 'KeyT' || e.code === 'Escape')) return confirm('title');
  if (paused || mode !== 'play') {
    if (e.code === 'Enter' || e.code === 'Space') confirm();
    return;
  }
  if (JUMP_KEYS.includes(e.code)) hero.wantJump = 0.12;
  if (HIT_KEYS.includes(e.code)) hero.wantAttack = 0.18;
});
addEventListener('keyup', (e) => down.delete(e.code));
addEventListener('blur', () => {
  down.clear();
  pointers.clear();
  readTouch();
  if (mode === 'play') setPaused(true);
  else audio?.suspend().catch(() => {});
});
addEventListener('focus', () => {
  if (!paused) audio?.resume().catch(() => {});
});
function pads() {
  const m = Math.max(1, Math.ceil(50 / (28 * view.css))),
    s = 28 * m,
    g = Math.round(s * 0.16),
    y = view.h - s - g * 2;
  return { left: [g, y, s, 2], right: [g * 2 + s, y, s, 3], b: [view.w - s * 2 - g * 2, y, s, 5], a: [view.w - s - g, y, s, 4] };
}
function readTouch() {
  const was = { ...touch },
    p = pads();
  for (const k in touch) {
    const [x, y, s] = p[k],
      slack = s * 0.15;
    touch[k] = [...pointers.values()].some((q) => q.x > x - slack && q.x < x + s + slack && q.y > y - slack && q.y < y + s + slack);
  }
  if (mode !== 'play' || paused) return;
  if (touch.a && !was.a) hero.wantJump = 0.12;
  if (touch.b && !was.b) hero.wantAttack = 0.18;
}
let modeSign = null,
  choices = []; // and where the Game Over screen drew its two
const spot = (e) => ({ x: e.clientX / view.css, y: e.clientY / view.css });
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  canvas.focus();
  wakeSound();
  touchMode = e.pointerType !== 'mouse';
  if (mode !== 'play' || paused) {
    const q = spot(e);
    if (mode === 'over') {
      const k = choices.find((k) => q.x > k.x && q.x < k.x + k.w && q.y > k.y && q.y < k.y + k.h);
      return k && confirm(k.go);
    }
    if (
      mode === 'title' &&
      modeSign &&
      q.x > modeSign.x &&
      q.x < modeSign.x + modeSign.w &&
      q.y > modeSign.y &&
      q.y < modeSign.y + modeSign.h
    ) {
      setEasy(!easy);
      sfx('coin');
      return;
    }
    return confirm();
  }
  if (!touchMode) {
    if (e.button === 0) hero.wantAttack = 0.18;
    return;
  }
  pointers.set(e.pointerId, spot(e));
  readTouch();
});
canvas.addEventListener('pointermove', (e) => {
  if (pointers.has(e.pointerId)) {
    pointers.set(e.pointerId, spot(e));
    readTouch();
  }
});
for (const t of ['pointerup', 'pointercancel'])
  addEventListener(t, (e) => {
    if (pointers.delete(e.pointerId)) readTouch();
  });
for (const t of ['pointerup', 'touchend', 'click']) addEventListener(t, wakeSound); // a touch only counts as permission for sound once the finger lifts
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
