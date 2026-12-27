/* Starter beats: a drum pattern plus loops you can mute, change or replace. */
(function () {
  'use strict';
  const W = window.Wub = window.Wub || {};
  // Repeat a phrase at each bar in `bars` (0-3).
  const at = (bars, ev) => bars.flatMap(b => ev.map(e => [e[0] + b * 16, ...e.slice(1)]));
  // Rows: 0 kick, 2 snare, 3 clap, 4 hat, 5 open hat, 6 shaker, 8 perc.
  const S = [];

  S.push({
    id: 'deep-wobble', name: 'Deep Wobble', blurb: 'Rolling half-time wubs with room to breathe', bpm: 140, key: 5, scale: 'Minor', swing: 0.1,
    kit: 'deep140', decks: ['deep140', 'wobble'],
    grid: { 0: 'X.....x...x.....', 2: '........X.......', 3: '........x.......', 4: 'x.o.x.o...o.x.oo', 5: '......x.......x.', 6: 'o.oxo.ox..oxo.ox', 8: '...o......o..x..' },
    layers: [
      { name: 'Bass', ev: [
        [0, 7, 'wobble', 0, 0, 1], [10, 5, 'wobble', 7, 0, .9], [16, 7, 'wobble', 1, 0, 1], [26, 3, 'wobble', 4, 2, .9], [29, 3, 'wobble', 4, 1, .9],
        [32, 7, 'wobble', 0, 0, 1], [42, 5, 'wobble', 7, 0, .9], [48, 8, 'wobble', 3, -2, 1], [58, 6, 'wobble', 12, -1, 1]] },
      { name: 'Melody', ev: [
        [4, 2, 'dream', 12, 4, .7], [7, 2, 'dream', 12, 6, .6], [20, 2, 'dream', 12, 4, .7], [23, 2, 'dream', 12, 3, .6], [25, 2, 'dream', 12, 2, .55],
        [36, 2, 'dream', 12, 4, .7], [39, 2, 'dream', 12, 6, .6], [41, 2, 'dream', 12, 7, .6], [56, 6, 'dream', 4, 4, .6]] },
      { name: 'Creatures', ev: [[14, 1, 'weird', 0, 0, .7], [46, 1, 'weird', 1, 0, .6], [60, 2, 'weird', 2, 0, .7]] },
    ],
  });

  S.push({
    id: 'heavy-stomp', name: 'Heavy Stomp', blurb: 'Growls that argue with each other', bpm: 145, key: 3, scale: 'Phrygian (dark)', swing: 0,
    kit: 'heavy', decks: ['heavy', 'growl'],
    grid: { 0: 'X.....x.o..x....', 2: '........X.......', 3: '........X.......', 4: 'x...x...x...x.x.', 5: '..x...x...x...x.', 6: '................', 8: '.............o..' },
    layers: [
      { name: 'Growl', ev: [
        [0, 4, 'growl', 0, 0, 1], [4, 3, 'growl', 2, 0, 1], [10, 3, 'growl', 1, 0, .95], [13, 3, 'growl', 4, 1, .95],
        [16, 4, 'growl', 0, 0, 1], [20, 3, 'growl', 2, 0, 1], [26, 6, 'growl', 8, 0, .95],
        [32, 4, 'growl', 0, 0, 1], [36, 3, 'growl', 2, 0, 1], [42, 3, 'growl', 1, 0, .95], [45, 3, 'growl', 4, 1, .95],
        [48, 6, 'growl', 12, 0, 1], [57, 2, 'growl', 9, 0, 1], [59, 2, 'growl', 9, 1, 1], [61, 3, 'growl', 7, 0, 1]] },
      { name: 'Dread', ev: [[0, 30, 'dream', 6, 0, .45], [32, 15, 'dream', 6, 1, .45], [48, 14, 'dream', 6, 0, .45]] },
      { name: 'Hype', ev: [[0, 1, 'weird', 6, 0, .8], [31, 1, 'weird', 3, 0, .7], [56, 1, 'heavy', 14, 0, .7]] },
    ],
  });

  S.push({
    id: 'forest-ritual', name: 'Forest Ritual', blurb: 'Slow handpan, flute and earth bass', bpm: 94, key: 2, scale: 'Minor', swing: 0.14,
    kit: 'forest', decks: ['forest', 'dream'],
    grid: { 0: 'X..x......x.....', 2: '........X.......', 3: '................', 4: '..o...o...o...o.', 5: '....o.......x...', 6: 'xooxooxoxooxooxo', 8: '.....x....o..x.o' },
    layers: [
      { name: 'Bass', ev: [
        [0, 6, 'pressure', 5, 0, 1], [10, 4, 'pressure', 1, 0, .85], [16, 6, 'pressure', 5, 0, 1], [26, 5, 'pressure', 1, 2, .85],
        [32, 6, 'pressure', 5, -2, 1], [42, 4, 'pressure', 1, -2, .85], [48, 6, 'pressure', 5, -1, 1], [58, 5, 'wobble', 2, -1, .85]] },
      { name: 'Handpan', ev: at([0, 1, 2], [[0, 2, 'dream', 0, 0, .8], [3, 2, 'dream', 0, 4, .65], [6, 2, 'dream', 0, 7, .7], [9, 2, 'dream', 0, 4, .55], [11, 2, 'dream', 0, 2, .65], [14, 2, 'dream', 0, 3, .6]])
        .concat([[48, 2, 'dream', 0, 1, .8], [51, 2, 'dream', 0, 3, .65], [54, 2, 'dream', 0, 6, .7], [57, 2, 'dream', 0, 8, .7], [60, 4, 'dream', 0, 7, .75]]) },
      { name: 'Flute', ev: [[20, 4, 'dream', 4, 4, .7], [24, 2, 'dream', 4, 6, .65], [26, 5, 'dream', 4, 7, .75], [52, 3, 'dream', 4, 6, .65], [55, 7, 'dream', 4, 4, .7]] },
      { name: 'Drone', ev: [[0, 31, 'dream', 7, 0, .5], [32, 30, 'dream', 7, 0, .5], [40, 1, 'weird', 12, 0, .5]] },
    ],
  });

  S.push({
    id: 'dungeon-roller', name: 'Dungeon Roller', blurb: 'Deep, dark and patient', bpm: 140, key: 4, scale: 'Phrygian (dark)', swing: 0.16,
    kit: 'deep140', decks: ['deep140', 'pressure'],
    grid: { 0: 'X..x......x.....', 2: '........X.......', 3: '................', 4: 'x.ox.ox...ox.ox.', 5: '....x.......x...', 6: '..x...x...x...x.', 8: '.x....o....x..o.' },
    layers: [
      { name: 'Bass', ev: [
        [0, 6, 'pressure', 2, 0, 1], [11, 4, 'pressure', 11, 0, .9], [16, 6, 'pressure', 2, 0, 1], [27, 2, 'pressure', 6, 1, .9], [30, 2, 'pressure', 6, 0, .9],
        [32, 6, 'pressure', 2, 0, 1], [43, 4, 'pressure', 11, 0, .9], [48, 7, 'pressure', 3, -2, 1], [58, 6, 'pressure', 4, 0, 1]] },
      { name: 'Stabs', ev: [[6, 1, 'dream', 15, 0, .5], [22, 1, 'dream', 15, 0, .45], [38, 1, 'dream', 15, 1, .5], [54, 1, 'dream', 15, 0, .45]] },
      { name: 'Dub', ev: [[24, 1, 'deep140', 14, 0, .6], [47, 1, 'weird', 7, 0, .45], [60, 1, 'deep140', 10, 0, .7]] },
    ],
  });

  S.push({
    id: 'dream-drip', name: 'Dream Drip', blurb: 'Big feelings over a soft wobble', bpm: 140, key: 9, scale: 'Minor', swing: 0.08,
    kit: 'deep140', decks: ['dream', 'wobble'],
    grid: { 0: 'X.........x.....', 2: '........X.......', 3: '........o.......', 4: 'o.o.o.oo..o.o.oo', 5: '............x...', 6: '..x...x...x...x.', 8: '......o......o..' },
    layers: [
      { name: 'Chords', ev: [[0, 15, 'dream', 8, 0, .6], [16, 15, 'dream', 8, 5, .6], [32, 15, 'dream', 8, 2, .6], [48, 15, 'dream', 8, 6, .6]] },
      { name: 'Bass', ev: [
        [0, 7, 'wobble', 4, 0, .95], [10, 5, 'wobble', 0, 0, .9], [16, 7, 'wobble', 4, -2, .95], [26, 5, 'wobble', 0, -2, .9],
        [32, 7, 'wobble', 4, 2, .95], [42, 5, 'wobble', 0, 2, .9], [48, 7, 'wobble', 4, -1, .95], [58, 6, 'wobble', 1, -1, .9]] },
      { name: 'Violin', ev: [[4, 4, 'dream', 5, 4, .7], [8, 6, 'dream', 5, 7, .75], [20, 4, 'dream', 5, 7, .7], [24, 6, 'dream', 5, 5, .7], [36, 4, 'dream', 5, 4, .7], [40, 7, 'dream', 5, 6, .75], [52, 10, 'dream', 5, 3, .7]] },
      { name: 'Bells', ev: at([0, 2], [[2, 1, 'dream', 14, 4, .45], [5, 1, 'dream', 14, 7, .4], [13, 1, 'dream', 14, 2, .4]]) },
    ],
  });

  S.push({
    id: 'squish-hop', name: 'Squish Hop', blurb: 'Rubbery, silly, very funky', bpm: 100, key: 7, scale: 'Minor pentatonic', swing: 0.24,
    kit: 'heavy', decks: ['heavy', 'growl'],
    grid: { 0: 'X.....x..xx.....', 2: '....X.......X...', 3: '............o...', 4: 'x.xxx.x.x.xxx.x.', 5: '..............x.', 6: '................', 8: '...o...x......o.' },
    layers: [
      { name: 'Rubber', ev: [
        [0, 3, 'growl', 3, 0, 1], [3, 1, 'growl', 9, 2, .9], [6, 3, 'growl', 5, 0, 1], [10, 2, 'growl', 13, 1, .95], [14, 2, 'growl', 9, 3, .85],
        [16, 3, 'growl', 3, 0, 1], [19, 1, 'growl', 9, 2, .9], [22, 4, 'growl', 6, 0, 1], [28, 3, 'growl', 13, -1, .95],
        [32, 3, 'growl', 3, 0, 1], [35, 1, 'growl', 9, 2, .9], [38, 3, 'growl', 5, 0, 1], [42, 2, 'growl', 13, 1, .95], [46, 2, 'growl', 9, 3, .85],
        [48, 4, 'growl', 12, 0, 1], [54, 2, 'growl', 9, 1, .9], [56, 2, 'growl', 9, 2, .9], [58, 2, 'growl', 9, 3, .9], [60, 4, 'growl', 3, 0, 1]] },
      { name: 'Keys', ev: [[2, 1, 'dream', 12, 3, .7], [5, 1, 'dream', 12, 5, .7], [12, 1, 'dream', 12, 4, .65], [34, 1, 'dream', 12, 3, .7], [37, 1, 'dream', 12, 5, .7], [44, 1, 'dream', 12, 6, .7], [52, 1, 'dream', 13, 2, .6]] },
      { name: 'Critters', ev: [[13, 1, 'weird', 0, 0, .7], [30, 1, 'weird', 9, 0, .5], [47, 1, 'weird', 1, 0, .6]] },
    ],
  });

  S.push({
    id: 'tech-house', name: 'Warehouse Bounce', blurb: 'Tech house: four on the floor and a cheeky bassline', bpm: 126, key: 7, scale: 'Minor', swing: 0.14,
    kit: 'house', decks: ['house', 'roller'],
    grid: { 0: 'X...X...X...X...', 2: '................', 3: '....X.......X...', 4: 'o.o.o.o.o.o.o.oo', 5: '..x...x...x...x.', 6: 'oxoooxoooxoooxoo', 8: '...x..x....x..o.' },
    layers: [
      { name: 'Bass', ev: at([0, 1, 2], [[2, 1, 'roller', 3, 0, 1], [3, 1, 'roller', 3, 0, .85], [6, 2, 'roller', 3, 0, 1], [10, 1, 'roller', 3, 2, .95], [11, 1, 'roller', 3, 0, .85], [14, 2, 'roller', 7, -1, .95]])
        .concat([[50, 1, 'roller', 3, 0, 1], [51, 1, 'roller', 3, 0, .85], [54, 2, 'roller', 3, 3, 1], [58, 1, 'roller', 7, 4, .95], [59, 1, 'roller', 7, 3, .9], [61, 1, 'roller', 7, 2, .9], [62, 2, 'roller', 7, -1, .95]]) },
      { name: 'Stabs', ev: [[7, 1, 'dream', 15, 0, .55], [23, 1, 'dream', 15, 0, .5], [39, 1, 'dream', 15, 0, .55], [42, 1, 'dream', 15, 2, .5], [55, 1, 'dream', 15, 0, .5]] },
      { name: 'Voice', ev: [[13, 1, 'dream', 13, 0, .6], [15, 1, 'dream', 13, 2, .5], [45, 1, 'dream', 13, 0, .6], [47, 1, 'dream', 13, 4, .5]] },
    ],
  });

  S.push({
    id: 'psy-voyage', name: 'Psy Voyage', blurb: 'Psytrance: a galloping bass that never stops', bpm: 142, key: 4, scale: 'Phrygian (dark)', swing: 0,
    kit: 'house', decks: ['roller', 'weird'],
    grid: { 0: 'X...X...X...X...', 2: '................', 3: '....x.......x...', 4: 'o.o.o.o.o.o.o.o.', 5: '..x...x...x...x.', 6: 'oooooooooooooooo', 8: '................' },
    layers: [
      { name: 'Roll', ev: [...Array(16)].map((_, b) => [b * 4 + 1, 3, 'roller', 0, b === 14 ? 1 : 0, 1]) },
      { name: 'Acid', ev: [
        [2, 1, 'roller', 2, 7, .55], [5, 1, 'roller', 2, 7, .5], [8, 1, 'roller', 2, 8, .6], [11, 2, 'roller', 2, 7, .55], [14, 1, 'roller', 2, 10, .55],
        [34, 1, 'roller', 2, 7, .55], [37, 1, 'roller', 2, 7, .5], [40, 1, 'roller', 2, 8, .6], [43, 2, 'roller', 2, 11, .55], [46, 1, 'roller', 2, 10, .55], [50, 6, 'roller', 10, 7, .5]] },
      { name: 'Space', ev: [[16, 1, 'weird', 9, 0, .45], [28, 1, 'weird', 3, 0, .5], [44, 1, 'weird', 3, 0, .45], [56, 1, 'weird', 8, 0, .5]] },
      { name: 'Air', ev: [[0, 30, 'dream', 6, 0, .35], [32, 30, 'dream', 6, 1, .35]] },
    ],
  });

  W.STARTERS = S;
})();
