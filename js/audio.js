// Curse of Plunder Island. Copyright (C) 2026 Jeremy Stevens
// SPDX-License-Identifier: GPL-3.0-only
// Music and sound effects.

const TITLE_MUSIC = ['title', (240 * 60) / 190, 0.36];
const VOLUME = { swing: 0.55, death: 0.7, crabDeath: 0.45, win: 0.45 };
let audio = null,
  muted = false,
  out,
  musicGain,
  music = null,
  fanfare = null,
  playing = null;
const clips = {};
const loading = new Set();
function loadSound(name) {
  // each is unpacked only when needed: all the music at once would fill a phone's memory
  if (clips[name] || loading.has(name) || !SOUND_FILES[name]) return;
  loading.add(name);
  const done = () => loading.delete(name);
  const url = SOUND_FILES[name],
    bytes = url.startsWith('data:')
      ? Promise.resolve(Uint8Array.from(atob(url.split(',')[1]), (c) => c.charCodeAt(0)).buffer)
      : fetch(url).then((reply) => (reply.ok ? reply.arrayBuffer() : Promise.reject()));
  bytes
    .then((b) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(b))
    .catch(() => ({ file: url })) // a page opened by double-click may not read files, only play them
    .then((clip) => {
      done();
      clips[name] = clip;
      if (lv && !music && name === wantedMusic()[0]) startMusic();
    });
}
const isMusic = (name) => name === TITLE_MUSIC[0] || LEVELS.some((l) => l.music[0] === name || l.bossMusic[0] === name);
function loadMusic() {
  // this level's two tracks, the next level's first, and the title's while it is up; the others are let go
  const want = [lv.music[0], lv.bossMusic[0], LEVELS[stage + 1]?.music[0], (mode === 'press' || mode === 'title') && TITLE_MUSIC[0]].filter(
    Boolean,
  );
  for (const name in clips) if (isMusic(name) && !want.includes(name)) delete clips[name];
  want.forEach(loadSound);
}
for (const name in SOUND_FILES) if (!isMusic(name)) loadSound(name);
function wakeSound() {
  try {
    if (!audio) {
      audio = new AudioContext();
      out = audio.createGain();
      out.gain.value = muted ? 0 : 1;
      out.connect(audio.destination);
      musicGain = audio.createGain();
      musicGain.connect(out);
    }
    if (audio.state === 'suspended' && !paused) audio.resume().catch(() => {});
  } catch {
    audio = null;
  }
}
function setMuted(v) {
  muted = v;
  if (audio) out.gain.value = v ? 0 : 1;
}
function setPaused(v) {
  paused = v;
  if (audio) {
    (v ? audio.suspend() : audio.resume()).catch(() => {});
    if (!v && !music) startMusic();
  }
} // music holds its place
const wantedMusic = () => (mode === 'title' ? TITLE_MUSIC : bossSeen && crab?.hp > 0 ? lv.bossMusic : lv.music);
function startMusic() {
  // from the top, once the game is under way
  if (!audio) return;
  music?.stop();
  fanfare?.stop();
  music = fanfare = playing = null;
  musicGain.gain.cancelScheduledValues(0);
  musicGain.gain.value = 1;
  if (mode === 'play' || mode === 'title') playTrack(wantedMusic(), 0.4);
}
function playTrack(track, wait) {
  const [clip, length, volume, opening = 0] = track;
  if (!clips[clip]) return;
  if (clips[clip].file) {
    music = playFile(clips[clip].file, volume, 0.12 + opening, length, wait);
    playing = track;
    return;
  }
  music = audio.createBufferSource();
  music.buffer = clips[clip];
  music.loop = true;
  music.loopStart = 0.12 + opening;
  music.loopEnd = 0.12 + opening + length;
  music.knob = audio.createGain();
  music.knob.gain.value = volume;
  music.connect(music.knob);
  music.knob.connect(musicGain);
  music.start(audio.currentTime + wait, 0.25);
  playing = track;
}
// Plays straight from a file, for a page that was opened by double-click. It follows the same volume, pause and mute as the rest.
function playFile(url, volume, loopStart = 0, length = 0, wait = 0) {
  const player = new Audio(url),
    from = audio.currentTime + wait;
  let level = volume,
    goal = volume,
    end = Infinity;
  if (length) player.currentTime = 0.25;
  const timer = setInterval(() => {
    const now = audio.currentTime;
    if (now >= end || (!length && player.ended)) {
      player.pause();
      clearInterval(timer);
      return;
    }
    level += (goal - level) * 0.2;
    player.volume = clamp(muted ? 0 : level * (length ? musicGain.gain.value : 1), 0, 1);
    if (length && player.currentTime >= loopStart + length) player.currentTime -= length;
    if (audio.state !== 'running') player.pause();
    else if (now >= from && player.paused && !player.ended) player.play().catch(() => {});
  }, 25);
  player.volume = muted ? 0 : clamp(volume, 0, 1);
  if (!length) player.play().catch(() => {});
  return {
    knob: {
      gain: {
        setTargetAtTime(v) {
          goal = v;
        },
      },
    },
    stop(at = 0) {
      end = at;
    },
  };
}
function updateMusic() {
  // the boss has a track of its own (bossMusic); the level's returns when the fight is over
  const want = wantedMusic();
  if (!audio || !music || playing === want || !clips[want[0]]) return;
  const t = audio.currentTime;
  music.knob.gain.setTargetAtTime(0, t, 0.12);
  music.stop(t + 0.8);
  playTrack(want, playing === lv.music ? 0.35 : 0.8);
}
function victory() {
  // the music makes way for the victory clip, then returns quietly
  fanfare = sfx('win') ?? null;
  if (!audio) return;
  const g = musicGain.gain,
    t = audio.currentTime;
  g.setTargetAtTime(0, t, 0.06);
  g.setTargetAtTime(0.4, t + (clips.win?.duration ?? 5) + 0.3, 0.8);
}
// each note: wave, start pitch, end pitch, length, volume, delay
const SOUNDS = {
  start: [
    ['square', 330, 330, 0.09, 0.05, 0],
    ['square', 494, 494, 0.09, 0.05, 0.09],
    ['square', 659, 659, 0.2, 0.05, 0.18],
  ],
  jump: [['square', 220, 480, 0.13, 0.04, 0]],
  land: [['triangle', 120, 60, 0.07, 0.1, 0]],
  swing: [['sawtooth', 700, 180, 0.09, 0.03, 0]],
  strike: [
    ['square', 200, 70, 0.12, 0.08, 0],
    ['sawtooth', 900, 300, 0.06, 0.04, 0],
  ],
  hurt: [['sawtooth', 320, 90, 0.22, 0.07, 0]],
  coin: [
    ['square', 988, 988, 0.06, 0.04, 0],
    ['square', 1319, 1319, 0.16, 0.04, 0.06],
  ],
  heal: [['triangle', 440, 880, 0.3, 0.1, 0]],
  sword: [
    ['square', 523, 523, 0.09, 0.05, 0],
    ['square', 659, 659, 0.09, 0.05, 0.09],
    ['square', 784, 784, 0.09, 0.05, 0.18],
    ['square', 1047, 1047, 0.3, 0.05, 0.27],
  ],
  snap: [['square', 140, 420, 0.1, 0.07, 0]],
  splash: [['sawtooth', 500, 60, 0.3, 0.05, 0]],
  over: [
    ['triangle', 392, 392, 0.3, 0.12, 0.1],
    ['triangle', 330, 330, 0.3, 0.12, 0.42],
    ['triangle', 262, 262, 0.3, 0.12, 0.74],
    ['triangle', 196, 185, 1.1, 0.13, 1.06],
  ],
  death: [
    ['square', 440, 415, 0.16, 0.05, 0],
    ['square', 330, 311, 0.16, 0.05, 0.17],
    ['square', 220, 110, 0.5, 0.05, 0.34],
  ],
  roar: [
    ['sawtooth', 150, 70, 0.45, 0.07, 0],
    ['square', 90, 55, 0.5, 0.05, 0.04],
  ],
  gust: [
    ['sawtooth', 90, 240, 0.5, 0.02, 0],
    ['triangle', 300, 160, 1, 0.05, 0.1],
  ],
  flame: [
    ['sawtooth', 120, 320, 0.3, 0.03, 0],
    ['triangle', 90, 200, 0.35, 0.06, 0],
  ],
  crack: [
    ['square', 180, 60, 0.12, 0.06, 0],
    ['sawtooth', 700, 120, 0.08, 0.04, 0],
  ],
  thunder: [
    ['sawtooth', 90, 28, 0.9, 0.12, 0],
    ['square', 60, 25, 0.7, 0.08, 0.05],
    ['sawtooth', 1400, 80, 0.12, 0.05, 0],
  ],
  boom: [
    ['sawtooth', 160, 40, 0.28, 0.1, 0],
    ['square', 90, 35, 0.22, 0.07, 0],
  ],
  blast: [['sawtooth', 240, 30, 0.4, 0.1, 0]],
  spin: [['triangle', 260, 620, 0.25, 0.08, 0]],
  spit: [['square', 520, 200, 0.08, 0.04, 0]],
  bite: [['square', 300, 90, 0.1, 0.07, 0]],
  down: [['square', 360, 60, 0.35, 0.07, 0]],
  key: [
    ['square', 784, 784, 0.07, 0.05, 0],
    ['square', 988, 988, 0.07, 0.05, 0.08],
    ['square', 1568, 1568, 0.25, 0.04, 0.16],
  ],
  win: [523, 659, 784, 1047, 784, 1047].map((f, i) => ['square', f, f, i === 5 ? 0.5 : 0.12, 0.05, i * 0.12]),
};
function sfx(name) {
  if (!audio) return;
  if (clips[name]?.file) return playFile(clips[name].file, VOLUME[name]);
  if (clips[name]) {
    const s = audio.createBufferSource(),
      g = audio.createGain();
    s.buffer = clips[name];
    g.gain.value = VOLUME[name];
    s.connect(g).connect(out);
    s.start();
    return s;
  }
  for (const [type, f0, f1, len, vol, wait] of SOUNDS[name]) {
    const o = audio.createOscillator(),
      g = audio.createGain(),
      t = audio.currentTime + wait;
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + len);
  }
}
