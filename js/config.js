// Curse of Plunder Island. Copyright (C) 2026 Jeremy Stevens
// SPDX-License-Identifier: GPL-3.0-only
// The game's title and credit, a few numbers that shape how it plays, and small helpers.

const TITLE_LINES = [
  ['CURSE OF', -1],
  ['PLUNDER', 0],
  ['ISLAND', 0],
]; // the title screen: [text, size step]
const CREDIT = ['CREATED BY', 'JEREMY STEVENS'];

const T = 32; // tile size in pixels
const RUN = 128,
  JUMP = 385,
  GRAVITY = 900,
  HERO_HP = 5;
const canvas = document.getElementById('game'),
  ctx = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
