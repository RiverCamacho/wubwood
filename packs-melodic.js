/* Wubwood melodic and weird packs. Pad 0 is bottom-left. */
(function () {
  'use strict';
  const Wub = (window.Wub = window.Wub || {});
  Wub.PACKS = Wub.PACKS || {};

  // Handpan: a round fundamental with a tuned octave and twelfth ringing above it.
  const pan = deg => ({ base: 48, deg, r2: 2, h2: 0.55, r3: 3, h3: 0.28, r4: 5.02, h4: 0.05, dec: 2.4, tick: 0.12, lvl: 0.42, rv: 0.55, dl: 0.3 });

  Wub.PACKS.dream = {
    id: 'dream', name: 'Dream Canopy', hue: 165, kind: 'melody',
    blurb: 'Handpans, flutes, strings and voices for fans of Of The Trees, Savej, Josh Teed and rSUN',
    sounds: [
      { n: 'Handpan root', k: 'mallet', p: pan(0) },
      { n: 'Handpan 3rd', k: 'mallet', p: pan(2) },
      { n: 'Handpan 5th', k: 'mallet', p: pan(4) },
      { n: 'Handpan high', k: 'mallet', p: pan(7) },

      { n: 'Forest flute', k: 'tone', p: { base: 60, deg: 4, wave: 'triangle', cut: 3200, breath: 0.3, vib: 22, vr: 5, vd: 0.35, a: 0.06, r: 0.25, glide: 0.94, lr: 0.3, ld: 250, lvl: 0.34, rv: 0.75, dl: 0.45 } },
      { n: 'Night violin', k: 'tone', p: { base: 60, deg: 0, wave: 'sawtooth', uni: 2, det: 5, cut: 2900, q: 1.6, breath: 0.03, vib: 28, vr: 5.8, vd: 0.3, a: 0.13, r: 0.35, glide: 0.97, lr: 0.4, ld: 350, lvl: 0.24, rv: 0.7, dl: 0.25 } },
      { n: 'Mist choir', k: 'tone', p: { base: 48, deg: 0, ch: [0, 4, 7], wave: 'sawtooth', uni: 3, det: 14, cut: 3400, form: 'oo', form2: 'ah', lr: 0.18, ld: 200, breath: 0.08, vib: 9, a: 0.4, r: 1.1, lvl: 0.32, rv: 0.95, dl: 0.2, min: 2 } },
      { n: 'Throat drone', k: 'tone', p: { base: 36, deg: 0, wave: 'sawtooth', uni: 2, det: 6, cut: 3000, q: 1.2, form: 'oo', form2: 'ee', lr: 0.35, ld: 500, breath: 0.05, vib: 6, vr: 4, a: 0.15, r: 0.5, lvl: 0.4, rv: 0.45, dl: 0.12, min: 2 } },

      { n: 'Home chord', k: 'tone', p: { base: 48, deg: 0, ch: [0, 2, 4, 6], wave: 'sawtooth', uni: 2, det: 11, cut: 1100, env: 900, envT: 0.5, lr: 0.12, ld: 700, a: 0.18, r: 0.9, lvl: 0.3, rv: 0.75, dl: 0.25, min: 2 } },
      { n: 'Lift chord', k: 'tone', p: { base: 48, deg: -2, ch: [0, 2, 4, 8], wave: 'sawtooth', uni: 2, det: 15, cut: 1500, env: 700, envT: 0.6, lr: 0.2, ld: 800, a: 0.25, r: 1, lvl: 0.28, rv: 0.8, dl: 0.3, min: 2 } },
      { n: 'Open chord', k: 'tone', p: { base: 48, deg: 2, ch: [0, 4, 7, 9], wave: 'triangle', uni: 2, det: 9, cut: 2600, breath: 0.06, lr: 0.1, ld: 500, a: 0.22, r: 1.1, lvl: 0.36, rv: 0.85, dl: 0.35, min: 2 } },
      { n: 'Tension chord', k: 'tone', p: { base: 48, deg: -1, ch: [0, 3, 4, 7], wave: 'square', uni: 2, det: 8, cut: 850, q: 1.5, env: 1300, envT: 0.35, lr: 0.25, ld: 900, a: 0.08, r: 0.8, lvl: 0.26, rv: 0.7, dl: 0.3, min: 2 } },

      { n: 'Kalimba', k: 'mallet', p: { base: 60, deg: 0, r2: 2.76, h2: 0.18, r3: 5.4, h3: 0.1, dec: 0.75, tick: 0.35, lvl: 0.42, rv: 0.4, dl: 0.5 } },
      { n: 'Vocal chop', k: 'tone', p: { base: 60, deg: 2, wave: 'sawtooth', uni: 2, det: 7, cut: 4200, form: 'eh', form2: 'ah', lr: 2.2, ld: 300, breath: 0.12, vib: 14, vd: 0.1, glide: 0.9, a: 0.015, r: 0.14, lvl: 0.36, rv: 0.65, dl: 0.6, min: 0.4 } },
      { n: 'Glass bell', k: 'mallet', p: { base: 72, deg: 4, r2: 2.4, h2: 0.35, r3: 3.9, h3: 0.25, r4: 6.7, h4: 0.14, dec: 2.8, tick: 0.05, lvl: 0.27, rv: 0.85, dl: 0.45 } },
      { n: 'Dusty keys', k: 'tone', p: { base: 48, deg: 0, ch: [0, 4, 9], wave: 'triangle', uni: 2, det: 6, cut: 750, q: 1, env: 2400, envT: 0.09, vib: 8, vr: 4.5, vd: 0.05, a: 0.005, r: 0.4, lvl: 0.4, rv: 0.35, dl: 0.25, min: 0.75 } },
    ],
  };

  Wub.PACKS.weird = {
    id: 'weird', name: 'Swamp Creatures', hue: 78, kind: 'weird',
    blurb: 'Drips, croaks, zaps, sirens and things moving in the dark',
    sounds: [
      { n: 'Water drip', k: 'fx', p: { wave: 'sine', f0: 480, f1: 1900, dur: 0.075, lvl: 0.45, rv: 0.75, dl: 0.7 } },
      { n: 'Bubble run', k: 'fx', p: { wave: 'sine', f0: 260, f1: 720, dur: 0.09, rep: 6, repT: 0.085, repP: 260, repV: 0.92, lvl: 0.42, rv: 0.45, dl: 0.4 } },
      { n: 'Bog croak', k: 'fx', p: { wave: 'sawtooth', f0: 135, f1: 62, dur: 0.55, lr: 27, ld: 1300, lw: 'square', fm: 1.6, ratio: 0.5, a: 0.02, lvl: 0.34, rv: 0.3, dl: 0.25 } },
      { n: 'Laser zap', k: 'fx', p: { wave: 'sawtooth', f0: 5400, f1: 85, dur: 0.24, lvl: 0.28, rv: 0.35, dl: 0.55 } },
      { n: 'Riser', k: 'fx', p: { wave: 'sawtooth', f0: 90, f1: 1400, dur: 3.4, lr: 7, ld: 90, osc: 0.35, noise: 0.5, nf0: 350, nf1: 8500, nq: 1.4, a: 2.9, sus: 1, lvl: 0.34, rv: 0.5, dl: 0.2 } },
      { n: 'Downlifter', k: 'fx', p: { wave: 'triangle', f0: 1500, f1: 45, dur: 2.8, osc: 0.4, noise: 0.6, nf0: 7500, nf1: 180, nq: 1.1, a: 0.01, lvl: 0.36, rv: 0.7, dl: 0.3 } },
      { n: 'Deep impact', k: 'fx', p: { wave: 'sine', f0: 125, f1: 28, dur: 1.9, osc: 1, noise: 0.45, nf0: 1800, nf1: 90, nq: 0.6, a: 0.002, lvl: 0.6, rv: 0.9, dl: 0.15 } },
      { n: 'Dub siren', k: 'fx', p: { wave: 'square', f0: 620, f1: 700, dur: 1.7, lr: 3.5, ld: 650, lw: 'triangle', sus: 1, a: 0.02, lvl: 0.17, rv: 0.45, dl: 0.95 } },

      { n: 'Glitch stutter', k: 'fx', p: { wave: 'square', f0: 900, f1: 420, dur: 0.032, fm: 2.6, ratio: 2.7, rep: 14, repT: 0.043, repP: -130, repV: 0.95, a: 0.001, lvl: 0.24, rv: 0.12, dl: 0.3 } },
      { n: 'Alien chatter', k: 'fx', p: { wave: 'triangle', f0: 850, f1: 1250, dur: 0.2, lr: 17, ld: 1900, lw: 'square', rep: 4, repT: 0.23, repP: -190, repV: 0.95, sus: 1, lvl: 0.28, rv: 0.4, dl: 0.45 } },
      { n: 'Lost ghost', k: 'fx', p: { wave: 'sine', f0: 560, f1: 380, dur: 2.6, lr: 5.5, ld: 75, noise: 0.05, nf0: 1100, nf1: 760, nq: 6, a: 0.7, sus: 1, lvl: 0.3, rv: 1, dl: 0.55 } },
      { n: 'Tape stop', k: 'fx', p: { wave: 'sawtooth', f0: 420, f1: 18, dur: 0.95, lr: 11, ld: 45, noise: 0.15, nf0: 2600, nf1: 120, nq: 1, sus: 1, lvl: 0.28, rv: 0.12, dl: 0.12 } },

      { n: 'Frog chorus', k: 'fx', p: { wave: 'square', f0: 210, f1: 265, dur: 0.17, lr: 46, ld: 850, fm: 0.8, ratio: 2, rep: 8, repT: 0.31, repP: 45, repV: 0.94, a: 0.03, sus: 1, lvl: 0.17, rv: 0.55, dl: 0.3 } },
      { n: 'Crickets', k: 'fx', p: { wave: 'sine', f0: 4500, f1: 4650, dur: 0.036, rep: 16, repT: 0.062, repV: 0.98, a: 0.01, lvl: 0.12, rv: 0.6, dl: 0.55 } },
      { n: 'Night rain', k: 'fx', p: { osc: 0, noise: 0.8, nf0: 5200, nf1: 3800, nq: 0.35, dur: 7, lr: 0.4, ld: 700, a: 1.4, sus: 1, lvl: 0.2, rv: 0.35, dl: 0 } },
      { n: 'Swamp breath', k: 'fx', p: { wave: 'triangle', f0: 55, f1: 82, dur: 2.3, lr: 13, ld: 160, osc: 0.45, noise: 0.7, nf0: 260, nf1: 1500, nq: 3, a: 1.9, sus: 1, lvl: 0.34, rv: 0.8, dl: 0.2 } },
    ],
  };
})();
