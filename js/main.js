// Curse of Plunder Island. Copyright (C) 2026 Jeremy Stevens
// SPDX-License-Identifier: GPL-3.0-only
// Loads the pictures and runs the game.

let last = 0,
  spare = 0;
function tick(now) {
  if (!demo.manual) {
    spare += Math.min(0.1, (now - last) / 1000 || 0);
    last = now;
    while (spare >= 1 / 60) {
      step(1 / 60);
      spare -= 1 / 60;
    }
    draw();
  }
  requestAnimationFrame(tick);
}
const demo = (window.demo = {
  manual: false,
  step,
  draw,
  get hero() {
    return hero;
  },
  get crab() {
    return crab;
  },
  get foes() {
    return foes;
  },
  get cannons() {
    return cannons;
  },
  get balls() {
    return balls;
  },
  get totems() {
    return totems;
  },
  get shells() {
    return shells;
  },
  get rafts() {
    return rafts;
  },
  get bolts() {
    return bolts;
  },
  get maps() {
    return maps;
  },
  get swings() {
    return swings;
  },
  get crushers() {
    return crushers;
  },
  get fires() {
    return fires;
  },
  get bombs() {
    return bombs;
  },
  get saws() {
    return saws;
  },
  get waves() {
    return waves;
  },
  get rocks() {
    return rocks;
  },
  get stones() {
    return stones;
  },
  get gate() {
    return gate;
  },
  get key() {
    return hasKey || key;
  },
  get stage() {
    return stage;
  },
  enter,
  get run() {
    return run;
  },
  get mode() {
    return mode;
  },
  get lives() {
    return lives;
  },
  get easy() {
    return easy;
  },
  set easy(v) {
    easy = v;
  },
  get grid() {
    return grid;
  },
  get lv() {
    return lv;
  },
  get paused() {
    return paused;
  },
  view,
}); // for testing
function start() {
  reset(0);
  resize();
  const sign = document.getElementById('wait');
  Promise.all(
    Object.entries(SHEETS).map(
      ([id, url]) =>
        new Promise((done, fail) => {
          const i = (sheets[id] = new Image());
          i.onload = done;
          i.onerror = () => fail(url);
          i.src = url;
        }),
    ),
  ).then(
    () => {
      sign.remove();
      requestAnimationFrame(tick);
    },
    (url) => {
      sign.textContent = 'Could not load ' + String(url).slice(0, 80);
    },
  );
}
start();
