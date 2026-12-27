/* Wubwood drum packs. Index order is shared by every kit so the beat grid can swap kits freely:
   0 kick, 1 kick alt, 2 snare, 3 clap, 4 closed hat, 5 open hat, 6 shaker, 7 tambourine,
   8 perc hi, 9 perc lo, 10 rim, 11 ghost snare, 12 tom, 13 crash, 14 extra, 15 fx hit */
(function () {
  'use strict';
  const W = window.Wub = window.Wub || {};
  W.PACKS = W.PACKS || {};
  const s = (n, k, p) => ({ n, k, p });

  W.PACKS.deep140 = {
    id: 'deep140', name: 'Deep 140', kind: 'drums', hue: 165,
    blurb: 'Dark, roomy half-time drums for fans of Kwizma, The Widdler and Atyya',
    sounds: [
      s('Round Kick', 'kick', { f0: 150, f1: 47, sweep: 0.05, dec: 0.34, click: 0.28, drive: 1.6, lvl: 0.95 }),
      s('Hollow Kick', 'kick', { f0: 118, f1: 55, sweep: 0.03, dec: 0.2, click: 0.12, drive: 1.2, lvl: 0.88 }),
      s('Weight Snare', 'snare', { body: 176, bdec: 0.15, blvl: 0.85, noise: 0.45, nf: 1700, nq: 0.6, ndec: 0.19, drive: 1.7, lvl: 0.76, rv: 0.34, dl: 0.04 }),
      s('Room Clap', 'snare', { blvl: 0, noise: 0.85, nf: 1500, nq: 0.9, ndec: 0.17, clap: 0.7, drive: 1.3, lvl: 0.62, rv: 0.55, dl: 0.08 }),
      s('Dusty Hat', 'hat', { dec: 0.035, hp: 7200, metal: 0.25, tone: 0.9, lvl: 0.27 }),
      s('Smoke Hat', 'hat', { dec: 0.24, hp: 6300, metal: 0.4, tone: 0.85, lvl: 0.24, rv: 0.16 }),
      s('Soft Shaker', 'hat', { a: 0.022, dec: 0.06, hp: 5200, metal: 0, lvl: 0.27, rv: 0.08 }),
      s('Dark Tamb', 'hat', { a: 0.003, dec: 0.12, hp: 6800, metal: 0.75, tone: 1.35, lvl: 0.22, rv: 0.14 }),
      s('Dub Block', 'perc', { f: 760, sweep: 1.15, st: 0.01, dec: 0.07, noise: 0.08, nf: 3000, lvl: 0.46, rv: 0.3, dl: 0.5 }),
      s('Low Conga', 'perc', { f: 165, sweep: 1.4, st: 0.03, dec: 0.2, noise: 0.12, nf: 1200, lvl: 0.6, rv: 0.22, dl: 0.08 }),
      s('Echo Rim', 'perc', { f: 1650, sweep: 1.1, st: 0.004, dec: 0.03, noise: 0.35, nf: 3800, lvl: 0.42, rv: 0.25, dl: 0.55 }),
      s('Ghost Tap', 'snare', { body: 205, bdec: 0.06, blvl: 0.4, noise: 0.3, nf: 2400, ndec: 0.06, drive: 1.1, lvl: 0.38, rv: 0.18 }),
      s('Cave Tom', 'perc', { f: 88, sweep: 1.7, st: 0.07, dec: 0.46, noise: 0.06, nf: 900, lvl: 0.72, rv: 0.45, dl: 0.12 }),
      s('Fog Crash', 'hat', { a: 0.004, dec: 1.7, hp: 4200, metal: 0.3, tone: 0.8, lvl: 0.24, rv: 0.4 }),
      s('Dub Snare', 'snare', { body: 235, bdec: 0.08, blvl: 0.55, noise: 0.55, nf: 2800, nq: 1.1, ndec: 0.1, drive: 1.4, lvl: 0.55, rv: 0.4, dl: 0.85 }),
      s('Deep Thud', 'fx', { wave: 'sine', f0: 105, f1: 30, dur: 1.3, noise: 0.35, nf0: 700, nf1: 90, nq: 0.7, a: 0.004, lvl: 0.62, rv: 0.8, dl: 0.2 }),
    ],
  };

  W.PACKS.heavy = {
    id: 'heavy', name: 'Heavy Hitters', kind: 'drums', hue: 8,
    blurb: 'Loud, clipped festival drums for fans of Subtronics and Criso',
    sounds: [
      s('Slab Kick', 'kick', { f0: 270, f1: 52, sweep: 0.034, dec: 0.27, click: 0.95, drive: 4.6, lvl: 0.95 }),
      s('Whack Kick', 'kick', { f0: 390, f1: 72, sweep: 0.022, dec: 0.13, click: 1, drive: 6, lvl: 0.72 }),
      s('Crack Snare', 'snare', { body: 198, bdec: 0.13, blvl: 1, noise: 0.95, nf: 3100, nq: 0.5, ndec: 0.21, drive: 4.2, lvl: 0.78, rv: 0.22 }),
      s('Stack Clap', 'snare', { body: 185, blvl: 0.3, bdec: 0.07, noise: 1, nf: 2300, nq: 0.7, ndec: 0.24, clap: 1, drive: 3.4, lvl: 0.68, rv: 0.32 }),
      s('Razor Hat', 'hat', { dec: 0.028, hp: 10200, metal: 0.65, tone: 1.35, lvl: 0.34 }),
      s('Sizzle Hat', 'hat', { dec: 0.33, hp: 8600, metal: 0.8, tone: 1.2, lvl: 0.29, rv: 0.06 }),
      s('Grit Shaker', 'hat', { a: 0.008, dec: 0.042, hp: 7600, metal: 0.12, tone: 1.7, lvl: 0.34 }),
      s('Chain Tamb', 'hat', { a: 0.002, dec: 0.16, hp: 9000, metal: 1, tone: 1.75, lvl: 0.26, rv: 0.1 }),
      s('Steel Ping', 'perc', { f: 1180, sweep: 1.3, st: 0.008, dec: 0.17, fm: 2.6, ratio: 2.73, noise: 0.15, nf: 5200, lvl: 0.36, rv: 0.24, dl: 0.14 }),
      s('Anvil', 'perc', { f: 310, sweep: 1.5, st: 0.015, dec: 0.24, fm: 4.2, ratio: 1.47, noise: 0.35, nf: 2600, lvl: 0.46, rv: 0.28, dl: 0.06 }),
      s('Bolt Rim', 'perc', { f: 2150, sweep: 1.7, st: 0.006, dec: 0.035, fm: 1.1, ratio: 1.9, noise: 0.8, nf: 5200, lvl: 0.42, rv: 0.1 }),
      s('Snap Ghost', 'snare', { body: 255, bdec: 0.045, blvl: 0.5, noise: 0.6, nf: 4200, ndec: 0.05, drive: 2.6, lvl: 0.42, rv: 0.08 }),
      s('Cannon Tom', 'perc', { f: 72, sweep: 3.4, st: 0.05, dec: 0.4, fm: 0.5, ratio: 0.5, noise: 0.55, nf: 1700, lvl: 0.82, rv: 0.25 }),
      s('Big Crash', 'hat', { dec: 2.3, hp: 5400, metal: 0.5, tone: 1.1, lvl: 0.32, rv: 0.25 }),
      s('Snare Roll', 'fx', { wave: 'triangle', f0: 310, f1: 185, dur: 0.1, osc: 0.7, noise: 1, nf0: 3400, nf1: 2200, nq: 0.6, rep: 8, repT: 0.052, repP: 60, repV: 1.05, a: 0.002, lvl: 0.4, rv: 0.18, dl: 0 }),
      s('Drop Impact', 'fx', { wave: 'square', f0: 190, f1: 27, dur: 1.7, noise: 1, nf0: 5200, nf1: 130, nq: 0.5, a: 0.002, lvl: 0.55, rv: 0.6, dl: 0.1 }),
    ],
  };

  W.PACKS.forest = {
    id: 'forest', name: 'Forest Floor', kind: 'drums', hue: 88,
    blurb: 'Hands, wood, seeds and leaves for fans of Savej and Of The Trees',
    sounds: [
      s('Hide Drum', 'kick', { f0: 125, f1: 60, sweep: 0.06, dec: 0.42, click: 0.1, drive: 1.1, lvl: 0.92 }),
      s('Log Kick', 'kick', { f0: 215, f1: 82, sweep: 0.025, dec: 0.15, click: 0.35, drive: 1.3, lvl: 0.84 }),
      s('Bark Snare', 'snare', { body: 225, bdec: 0.09, blvl: 0.75, noise: 0.5, nf: 1250, nq: 1.4, ndec: 0.12, drive: 1.2, lvl: 0.74, rv: 0.45, dl: 0.06 }),
      s('Hand Clap', 'snare', { blvl: 0, noise: 0.75, nf: 1150, nq: 1.7, ndec: 0.1, clap: 0.45, drive: 1.1, lvl: 0.66, rv: 0.5 }),
      s('Dry Leaf', 'hat', { a: 0.004, dec: 0.04, hp: 5600, metal: 0, lvl: 0.29, rv: 0.12 }),
      s('Reed Brush', 'hat', { a: 0.035, dec: 0.2, hp: 4300, metal: 0.04, lvl: 0.25, rv: 0.28 }),
      s('Seed Shaker', 'hat', { a: 0.03, dec: 0.075, hp: 6600, metal: 0, lvl: 0.31, rv: 0.15 }),
      s('Ankle Bells', 'hat', { a: 0.002, dec: 0.28, hp: 7000, metal: 0.95, tone: 1.9, lvl: 0.19, rv: 0.4, dl: 0.1 }),
      s('Wood Block', 'perc', { f: 930, sweep: 1.08, st: 0.006, dec: 0.085, fm: 0.35, ratio: 2.4, noise: 0.12, nf: 2600, lvl: 0.5, rv: 0.4, dl: 0.2 }),
      s('Clay Udu', 'perc', { f: 135, sweep: 0.62, st: 0.09, dec: 0.32, noise: 0.05, nf: 700, lvl: 0.72, rv: 0.38, dl: 0.1 }),
      s('Stick Click', 'perc', { f: 1420, sweep: 1.25, st: 0.004, dec: 0.028, noise: 0.5, nf: 2400, lvl: 0.44, rv: 0.35, dl: 0.12 }),
      s('Finger Tap', 'perc', { f: 335, sweep: 1.2, st: 0.012, dec: 0.065, noise: 0.28, nf: 1800, lvl: 0.4, rv: 0.25 }),
      s('Talking Drum', 'perc', { f: 205, sweep: 0.55, st: 0.16, dec: 0.38, fm: 0.12, ratio: 1.5, noise: 0.1, nf: 1100, lvl: 0.62, rv: 0.4, dl: 0.15 }),
      s('Soft Gong', 'perc', { f: 146, sweep: 1.02, st: 0.05, dec: 2.8, fm: 1.7, ratio: 1.41, noise: 0.04, nf: 1500, lvl: 0.34, rv: 0.75, dl: 0.12 }),
      s('Frog Guiro', 'fx', { osc: 0, noise: 1, nf0: 1300, nf1: 2300, nq: 4, dur: 0.028, rep: 10, repT: 0.024, repV: 0.97, a: 0.002, lvl: 0.42, rv: 0.3, dl: 0.12 }),
      s('Rain Stick', 'fx', { osc: 0, noise: 0.9, nf0: 6800, nf1: 3000, nq: 1.6, dur: 1.9, lr: 21, ld: 1300, lw: 'square', a: 0.25, sus: 1, lvl: 0.24, rv: 0.6, dl: 0.2 }),
    ],
  };

  W.PACKS.house = {
    id: 'house', name: 'Four on the Floor', kind: 'drums', hue: 38,
    blurb: 'Tech house bounce and a zappy psytrance kick',
    sounds: [
      s('Tech Kick', 'kick', { f0: 205, f1: 50, sweep: 0.04, dec: 0.24, click: 0.6, drive: 2.4, lvl: 0.95 }),
      s('Psy Kick', 'kick', { f0: 640, f1: 51, sweep: 0.052, dec: 0.155, click: 0.8, drive: 1.9, lvl: 0.95 }),
      s('Tight Snare', 'snare', { body: 212, bdec: 0.07, blvl: 0.6, noise: 0.65, nf: 3500, nq: 0.7, ndec: 0.09, drive: 1.8, lvl: 0.62, rv: 0.1 }),
      s('Club Clap', 'snare', { blvl: 0, noise: 0.95, nf: 1850, nq: 1.2, ndec: 0.14, clap: 0.85, drive: 1.9, lvl: 0.7, rv: 0.2 }),
      s('Tick Hat', 'hat', { dec: 0.022, hp: 9300, metal: 0.55, tone: 1.1, lvl: 0.31 }),
      s('Offbeat Hat', 'hat', { dec: 0.15, hp: 7800, metal: 0.6, tone: 1.05, lvl: 0.36, rv: 0.05 }),
      s('16th Shaker', 'hat', { a: 0.014, dec: 0.038, hp: 7000, metal: 0.05, lvl: 0.3 }),
      s('Disco Tamb', 'hat', { a: 0.002, dec: 0.1, hp: 8000, metal: 0.88, tone: 1.5, lvl: 0.25, rv: 0.1 }),
      s('High Bongo', 'perc', { f: 435, sweep: 1.28, st: 0.012, dec: 0.1, noise: 0.18, nf: 2200, lvl: 0.52, rv: 0.12, dl: 0.05 }),
      s('Tumba', 'perc', { f: 232, sweep: 1.22, st: 0.018, dec: 0.17, noise: 0.14, nf: 1500, lvl: 0.58, rv: 0.12 }),
      s('Clave', 'perc', { f: 2450, sweep: 1.01, st: 0.004, dec: 0.055, noise: 0.05, nf: 4000, lvl: 0.32, rv: 0.2, dl: 0.12 }),
      s('Skip Snare', 'snare', { body: 285, bdec: 0.035, blvl: 0.35, noise: 0.5, nf: 5200, nq: 0.8, ndec: 0.04, drive: 1.3, lvl: 0.36, rv: 0.06 }),
      s('Rubber Tom', 'perc', { f: 118, sweep: 2.3, st: 0.045, dec: 0.22, noise: 0.05, nf: 1200, lvl: 0.68, rv: 0.12, dl: 0.1 }),
      s('Ride Wash', 'hat', { dec: 0.95, hp: 6200, metal: 0.9, tone: 1.28, lvl: 0.21, rv: 0.12 }),
      s('Cowbell', 'perc', { f: 565, sweep: 1.01, st: 0.004, dec: 0.17, fm: 0.85, ratio: 1.504, noise: 0.05, nf: 3000, lvl: 0.36, rv: 0.12, dl: 0.12 }),
      s('Laser Zap', 'fx', { wave: 'sawtooth', f0: 5200, f1: 90, dur: 0.15, osc: 0.8, rep: 3, repT: 0.105, repP: -260, repV: 0.65, a: 0.002, lvl: 0.28, rv: 0.4, dl: 0.55 }),
    ],
  };
})();
