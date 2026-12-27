/* Wubwood bass packs. Recipes only: engine.js turns these into sound.
   rates = wobbles per beat, one entry per beat. base 24 + key = the sub note. */
(function () {
  'use strict';
  const PACKS = (window.Wub.PACKS = window.Wub.PACKS || {});

  // Measured level trims, so pads in a pack land at a similar loudness.
  const LEVELS = /*LEVELS*/{
    wobble: [0.41, 0.46, 0.41, 0.41, 0.21, 0.34, 0.49, 0.3, 0.41, 0.85, 0.38, 0.47, 0.33, 0.41, 0.47, 0.58],
    growl: [0.35, 0.19, 0.47, 0.33, 0.27, 0.23, 0.33, 0.41, 0.33, 0.28, 0.26, 0.24, 0.26, 0.29, 0.34, 0.33],
    pressure: [0.7, 0.48, 0.5, 0.41, 0.65, 0.58, 0.53, 0.7, 0.68, 0.54, 0.23, 0.56, 0.42, 0.29, 0.7, 0.32],
    roller: [0.79, 0.62, 0.26, 0.43, 0.71, 0.26, 0.33, 0.31, 0.36, 0.61, 0.25, 0.72, 0.43, 0.37, 0.26, 0.29],
  }/*END*/;

  const pack = (id, name, blurb, hue, list) => {
    PACKS[id] = {
      id, name, blurb, hue, kind: 'bass',
      sounds: list.map(([n, p], i) => {
        const lvl = LEVELS[id] && LEVELS[id][i];
        return { n, k: 'bass', p: lvl ? Object.assign({}, p, { lvl }) : p };
      }),
    };
  };

  /* ---------------- WOBBLE: round, rhythmic, melodic ---------------- */
  pack('wobble', 'Wobble Lab', 'Round rolling wobbles, for fans of Ganja White Knight, Boogie T, The Widdler', 82, [
    // Bottom row: smooth wobbles whose speed changes every beat
    ['Rolling Wub', { wave: 'sawtooth', uni: 2, det: 9, cut: 380, q: 4, depth: 1900, shape: 'wub', rates: [2, 3, 4, 3], drive: 2.4, sub: 0.85 }],
    ['Triplet Sway', { wave: 'square', uni: 2, det: 7, cut: 330, q: 5, depth: 2000, shape: 'wub', rates: [3, 3, 6, 3], drive: 2, sub: 0.85 }],
    ['Slow Giant', { wave: 'sawtooth', uni: 3, det: 16, cut: 300, q: 3.5, depth: 2300, shape: 'yoy', rates: [1, 1, 2, 1], drive: 3, sub: 0.95 }],
    ['Shape Shifter', { wave: 'sawtooth', uni: 2, det: 11, cut: 430, q: 6, depth: 1900, shape: 'wub', rates: [1, 2, 3, 6], drive: 2.8, sub: 0.8, talk: 0.25, v1: 'oo', v2: 'ah' }],
    // Second row: singing and swaggering
    ['Singing Wub', { wave: 'square', uni: 1, oct: 2, cut: 620, q: 9, depth: 1700, shape: 'wub', rates: [2, 2, 3, 4], drive: 1.8, sub: 0.9, rv: 0.12, dl: 0.1 }],
    ['Swagger', { wave: 'square', uni: 2, det: 6, cut: 480, q: 7, depth: 2100, shape: 'saw', rates: [2, 1, 2, 4], drive: 3.2, sub: 0.75, glide: 1.5 }],
    ['Old School', { wave: 'square', uni: 1, cut: 360, q: 3, depth: 1700, shape: 'wub', rates: [2], drive: 1.6, sub: 1 }],
    ['Yoi Yoi', { wave: 'sawtooth', uni: 2, det: 8, cut: 700, q: 4, depth: 1200, shape: 'yoy', rates: [2, 2, 4, 2], talk: 0.9, v1: 'oo', v2: 'ee', drive: 2.4, sub: 0.75 }],
    // Third row: movement and pace
    ['Fast Flutter', { wave: 'sawtooth', uni: 2, det: 10, cut: 460, q: 4, depth: 1500, shape: 'wub', rates: [6, 6, 4, 8], drive: 2.2, sub: 0.8 }],
    ['Dub Pulse', { wave: 'triangle', uni: 1, cut: 520, q: 2, depth: 1400, shape: 'wub', rates: [1, 2], amp: 0.8, drive: 3.4, sub: 0.9, dl: 0.3, rv: 0.1 }],
    ['Reverse Pull', { wave: 'sawtooth', uni: 3, det: 13, cut: 420, q: 6, depth: 2200, shape: 'ramp', rates: [1, 1, 2, 2], drive: 2.6, sub: 0.8 }],
    ['Hollow Log', { wave: 'square', uni: 1, ft: 'bandpass', cut: 420, q: 2.2, depth: 1500, shape: 'wub', rates: [3, 2, 3, 4], drive: 4, sub: 0.9 }],
    // Top row: bigger statements
    ['Drop Slide', { wave: 'sawtooth', uni: 3, det: 14, cut: 500, q: 5, depth: 1900, shape: 'wub', rates: [4, 3, 2, 1], glide: 2.8, drive: 3.2, sub: 0.85 }],
    ['Wide Choir Wub', { wave: 'sawtooth', uni: 5, det: 28, oct: 2, cut: 800, q: 2, depth: 1700, shape: 'wub', rates: [2, 3], talk: 0.5, v1: 'uh', v2: 'ah', drive: 1.6, sub: 0.85, rv: 0.2, dl: 0.12 }],
    ['Gated Stomp', { wave: 'square', uni: 2, det: 10, cut: 560, q: 4, depth: 1000, shape: 'square', rates: [2, 4, 2, 3], amp: 0.95, drive: 3.4, sub: 0.7 }],
    ['Half-Time Haze', { wave: 'triangle', uni: 2, det: 14, cut: 700, q: 7, depth: 2400, shape: 'yoy', rates: [0.5, 0.5], drive: 4.5, sub: 0.95, rv: 0.16 }],
  ]);

  /* ---------------- GROWL: metallic, vocal, rubbery ---------------- */
  pack('growl', 'Growl Lab', 'Snarls, robots and rubber, for fans of Subtronics, Criso, Liquid Stranger, Flintwick', 8, [
    ['Main Growl', { wave: 'sawtooth', uni: 2, det: 12, fm: 1.6, ratio: 1, fmLfo: 0.8, cut: 900, q: 3, depth: 1600, shape: 'saw', rates: [2], talk: 0.55, v1: 'uh', v2: 'ah', drive: 4, sub: 0.75 }],
    ['Robot Yell', { wave: 'square', uni: 1, fm: 2.6, ratio: 2, fmLfo: 1.2, cut: 1500, q: 4, depth: 1500, shape: 'yoy', rates: [1, 2], talk: 0.8, v1: 'oo', v2: 'ee', drive: 4.5, sub: 0.7 }],
    ['Stomp Chop', { wave: 'square', uni: 2, det: 8, fm: 1.2, ratio: 3, cut: 850, q: 5, depth: 1100, shape: 'square', rates: [4, 4, 2, 4], amp: 1, drive: 3.6, sub: 0.7 }],
    ['Rubber Band', { wave: 'triangle', uni: 1, fm: 1.4, ratio: 0.5, fmLfo: -0.6, cut: 750, q: 11, depth: 2300, shape: 'saw', rates: [2, 3, 2, 4], glide: 1.8, drive: 2.4, sub: 0.85 }],

    ['Metal Fold', { wave: 'sine', uni: 1, fm: 2.2, ratio: 1.5, fmLfo: 1, cut: 1800, q: 2, depth: 1800, shape: 'saw', rates: [2, 2, 3, 3], curve: 'fold', drive: 2.6, sub: 0.75 }],
    ['Squish', { wave: 'square', uni: 1, oct: 2, fm: 0.5, ratio: 1, cut: 480, q: 13, depth: 2600, shape: 'yoy', rates: [4, 2, 3, 2], drive: 1.7, sub: 0.85 }],
    ['Alien Talk', { wave: 'sawtooth', uni: 1, fm: 0.8, ratio: 1.41, fmLfo: 0.8, cut: 1200, q: 3, depth: 900, shape: 'wub', rates: [3, 1, 4, 2], talk: 1, v1: 'ee', v2: 'uh', drive: 3, sub: 0.75, dl: 0.08 }],
    ['Bit Snarl', { wave: 'sawtooth', uni: 2, det: 18, fm: 1, ratio: 2, cut: 1100, q: 4, depth: 2000, shape: 'saw', rates: [2, 4], curve: 'crush', drive: 3.4, sub: 0.7 }],

    ['Machine Gun', { wave: 'square', uni: 1, fm: 3, ratio: 0.5, cut: 1600, q: 2, depth: 1300, shape: 'saw', rates: [6, 6, 8, 6], amp: 0.95, drive: 4, sub: 0.6 }],
    ['Springy Pop', { wave: 'triangle', uni: 1, oct: 2, fm: 0.9, ratio: 2, cut: 420, q: 9, env: 3400, envT: 0.09, depth: 700, shape: 'wub', rates: [4], glide: 0.5, drive: 2.6, sub: 0.9, min: 0.4 }],
    ['Throat Rip', { wave: 'sawtooth', uni: 3, det: 32, fm: 4, ratio: 0.25, cut: 1000, q: 2, depth: 1400, shape: 'ramp', rates: [1], talk: 0.7, v1: 'ah', v2: 'eh', drive: 5.5, sub: 0.65 }],
    ['Glass Teeth', { wave: 'sine', uni: 2, det: 10, oct: 2, fm: 3.2, ratio: 3.5, fmLfo: 1.6, cut: 3200, q: 1.5, depth: 2000, shape: 'saw', rates: [3, 4], drive: 2.4, sub: 0.8 }],

    ['Dying Robot', { wave: 'square', uni: 2, det: 20, fm: 2, ratio: 1.02, cut: 1700, q: 5, env: 1800, envT: 0.5, depth: 1500, shape: 'square', rates: [8, 6, 4, 2], glide: 4, curve: 'crush', drive: 2.6, sub: 0.65 }],
    ['Elastic Snap', { wave: 'sawtooth', uni: 1, fm: 0.7, ratio: 1, cut: 360, q: 12, env: 2600, envT: 0.05, depth: 2100, shape: 'ramp', rates: [2, 6, 2, 3], glide: 2.5, drive: 3, sub: 0.85 }],
    ['Hollow Screech', { wave: 'square', uni: 1, oct: 2, ft: 'bandpass', fm: 2.4, ratio: 1.25, cut: 1500, q: 4, depth: 2100, shape: 'yoy', rates: [2, 1], drive: 5, sub: 0.75 }],
    ['Heavy Fold', { wave: 'triangle', uni: 2, det: 9, fm: 0.8, ratio: 0.5, cut: 700, q: 5, depth: 2300, shape: 'wub', rates: [1, 3, 2, 4], curve: 'fold', drive: 4.2, sub: 0.8 }],
  ]);

  /* ---------------- PRESSURE: dark, warm, minimal ---------------- */
  pack('pressure', 'Deep Pressure', 'Dark warm subs and dungeon mids, for fans of Kwizma and Atyya', 172, [
    ['Pure Sub', { wave: 'sine', uni: 1, cut: 220, q: 0.7, depth: 0, rates: [1], drive: 1.2, sub: 1, a: 0.015, r: 0.18 }],
    ['Warm Mid', { wave: 'sawtooth', uni: 2, det: 8, cut: 260, q: 1.2, depth: 350, shape: 'wub', rates: [0.5], drive: 2, sub: 0.95, r: 0.15 }],
    ['Dungeon Pulse', { wave: 'square', uni: 1, cut: 240, q: 3, depth: 900, shape: 'wub', rates: [2, 2, 3, 3], amp: 0.5, drive: 2.2, sub: 1 }],
    ['Dark Reese', { wave: 'sawtooth', uni: 3, det: 26, cut: 420, q: 1.5, depth: 700, shape: 'yoy', rates: [0.25], drive: 2.6, sub: 0.9, r: 0.2 }],

    ['Sub Dive', { wave: 'sine', uni: 1, cut: 400, q: 0.7, depth: 0, rates: [1], glide: 3, drive: 2.4, sub: 1, r: 0.25 }],
    ['Saturated 808', { wave: 'triangle', uni: 1, cut: 300, q: 1, env: 2400, envT: 0.08, depth: 0, rates: [1], glide: 1.6, drive: 6, sub: 1, r: 0.35, min: 1.5 }],
    ['Smoke Stab', { wave: 'sawtooth', uni: 2, det: 14, cut: 180, q: 2, env: 2600, envT: 0.07, depth: 0, rates: [1], drive: 2.4, sub: 0.9, rv: 0.3, dl: 0.35, min: 0.3, r: 0.06 }],
    ['Low Hum', { wave: 'triangle', uni: 2, det: 5, cut: 340, q: 4, depth: 500, shape: 'wub', rates: [1, 0.5, 0.5, 1], talk: 0.45, v1: 'oo', v2: 'uh', drive: 2.6, sub: 0.95 }],

    ['Stepper', { wave: 'square', uni: 1, cut: 200, q: 2, env: 1700, envT: 0.05, depth: 300, shape: 'saw', rates: [4], amp: 0.7, drive: 2, sub: 0.9, min: 0.5 }],
    ['Cave Breath', { wave: 'sawtooth', uni: 3, det: 20, ft: 'bandpass', cut: 330, q: 1.6, depth: 1300, shape: 'yoy', rates: [0.5], drive: 3, sub: 0.9, rv: 0.35, a: 0.12, r: 0.4 }],
    ['Wood Pluck', { wave: 'triangle', uni: 1, oct: 2, cut: 260, q: 1, env: 2400, envT: 0.06, depth: 0, rates: [1], drive: 3, sub: 1, min: 0.35, dl: 0.2 }],
    ['Shuffle Weight', { wave: 'sawtooth', uni: 1, cut: 270, q: 5, depth: 1300, shape: 'saw', rates: [3, 3, 3, 6], amp: 0.35, drive: 2.4, sub: 0.95 }],

    ['Tunnel FM', { wave: 'sine', uni: 1, fm: 1.6, ratio: 1, fmLfo: 1, cut: 480, q: 1, depth: 600, shape: 'yoy', rates: [1, 1, 2, 2], drive: 1.8, sub: 0.95 }],
    ['Iron Floor', { wave: 'square', uni: 2, det: 18, fm: 0.8, ratio: 0.5, cut: 340, q: 2, depth: 400, shape: 'wub', rates: [1], drive: 5, sub: 0.85 }],
    ['Tremble', { wave: 'triangle', uni: 1, cut: 420, q: 1, depth: 300, shape: 'wub', rates: [8, 8, 6, 6], amp: 0.8, drive: 3, sub: 1 }],
    ['Fog Horn', { wave: 'sawtooth', uni: 4, det: 12, cut: 520, q: 3, env: -1800, envT: 0.35, depth: 0, rates: [1], drive: 3.4, sub: 0.9, rv: 0.3, a: 0.05, r: 0.35, min: 2 }],
  ]);

  /* ---------------- ROLLER: straight-ahead dance floor ---------------- */
  // Hold a "roll" pad and it plays running 16ths; tap a stab or pluck for single notes.
  pack('roller', 'Night Rollers', 'Psytrance rolls, acid squelch and tech house grooves', 38, [
    ['Psy Roll', { wave: 'sawtooth', uni: 1, cut: 420, q: 0.8, depth: 1900, shape: 'saw', rates: [4], amp: 1, drive: 2, sub: 0.55, a: 0.002, r: 0.03 }],
    ['Psy Pluck', { wave: 'sawtooth', uni: 1, cut: 150, q: 0.7, env: 3600, envT: 0.045, depth: 0, rates: [1], drive: 1.8, sub: 0.75, min: 0.2, a: 0.002, r: 0.03 }],
    ['Acid Line', { wave: 'sawtooth', uni: 1, oct: 2, cut: 380, q: 13, env: 2400, envT: 0.1, depth: 0, rates: [1], drive: 3.2, sub: 0.35, min: 0.22, r: 0.04, dl: 0.12 }],
    ['House Bounce', { wave: 'square', uni: 1, cut: 210, q: 2, env: 2100, envT: 0.08, depth: 0, rates: [1], drive: 2.6, sub: 0.95, min: 0.35, r: 0.05 }],

    ['Gallop Roll', { wave: 'sawtooth', uni: 1, cut: 360, q: 2, depth: 2000, shape: 'saw', rates: [4, 4, 4, 6], amp: 1, drive: 2.6, sub: 0.55, a: 0.002, r: 0.03 }],
    ['Acid Roll', { wave: 'square', uni: 1, oct: 2, cut: 720, q: 12, depth: 1700, shape: 'saw', rates: [4], amp: 0.8, drive: 3, sub: 0.4, dl: 0.1 }],
    ['Chord Stab', { wave: 'sawtooth', uni: 5, det: 38, oct: 3, cut: 520, q: 1.4, env: 2600, envT: 0.09, depth: 0, rates: [1], drive: 1.8, sub: 0.35, min: 0.25, r: 0.08, rv: 0.3, dl: 0.35 }],
    ['Funk Slap', { wave: 'square', uni: 2, det: 6, fm: 0.9, ratio: 2, cut: 260, q: 5, env: 3200, envT: 0.05, depth: 0, rates: [1], glide: 1.25, drive: 2.8, sub: 0.85, min: 0.25, r: 0.04 }],

    ['Organ Bass', { wave: 'sine', uni: 1, oct: 2, fm: 0.9, ratio: 2, cut: 1300, q: 0.7, depth: 0, rates: [1], drive: 1.6, sub: 0.95, min: 0.35, r: 0.06 }],
    ['Offbeat Pump', { wave: 'sawtooth', uni: 2, det: 10, cut: 420, q: 2, depth: 1400, shape: 'ramp', rates: [1], amp: 1, drive: 2.6, sub: 0.6 }],
    ['Squelch Up', { wave: 'sawtooth', uni: 1, oct: 2, cut: 900, q: 14, depth: 1900, shape: 'yoy', rates: [0.5], drive: 2.6, sub: 0.4, dl: 0.15 }],
    ['Triplet Roll', { wave: 'sawtooth', uni: 1, cut: 400, q: 3, depth: 1900, shape: 'saw', rates: [3], amp: 1, drive: 2.4, sub: 0.55, a: 0.002, r: 0.03 }],

    ['Goa Buzz', { wave: 'sawtooth', uni: 2, det: 9, oct: 2, fm: 1.8, ratio: 1.5, cut: 1500, q: 7, depth: 1300, shape: 'saw', rates: [4, 4, 2, 4], amp: 0.6, drive: 2.4, sub: 0.4, dl: 0.2, rv: 0.12 }],
    ['Talkbox Groove', { wave: 'sawtooth', uni: 1, cut: 800, q: 3, depth: 500, shape: 'yoy', rates: [2, 1], talk: 1, v1: 'oo', v2: 'eh', drive: 2.4, sub: 0.8, min: 0.5 }],
    ['Warehouse', { wave: 'square', uni: 2, det: 24, fm: 1.4, ratio: 0.5, cut: 300, q: 3, env: 1500, envT: 0.2, depth: 700, shape: 'wub', rates: [4], drive: 4.6, sub: 0.75, min: 0.5 }],
    ['Laser Drop', { wave: 'sawtooth', uni: 1, oct: 2, cut: 1100, q: 9, env: 2600, envT: 0.18, depth: 900, shape: 'saw', rates: [4], glide: 6, drive: 2.6, sub: 0.5, rv: 0.15, dl: 0.2 }],
  ]);
})();
