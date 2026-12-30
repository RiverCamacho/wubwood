/* Wubwood circle of fifths: a key picker where keys that sit side by side sound good side by side. */
(function () {
  'use strict';
  const Wub = window.Wub, TAU = Math.PI * 2, NS = 'http://www.w3.org/2000/svg';
  const $ = s => document.querySelector(s);
  const MAJOR = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];
  const MINOR = ['Am', 'Em', 'Bm', 'F♯m', 'C♯m', 'G♯m', 'D♯m', 'B♭m', 'Fm', 'Cm', 'Gm', 'Dm'];
  const SIGN = ['no sharps or flats', '1 sharp', '2 sharps', '3 sharps', '4 sharps', '5 sharps', '6 sharps', '5 flats', '4 flats', '3 flats', '2 flats', '1 flat'];
  const RINGS = { major: { r0: 100, r1: 146, names: MAJOR, root: 0 }, minor: { r0: 58, r1: 98, names: MINOR, root: 9 } };

  const mod = (n, m) => ((n % m) + m) % m;
  const keyAt = (ring, i) => mod(i * 7 + RINGS[ring].root, 12);          // place on the circle -> key number
  const placeOf = (ring, key) => mod((key - RINGS[ring].root) * 7, 12);  // and back: 7 undoes itself in twelves

  let core = null;
  const wedges = { major: [], minor: [] };

  const svg = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };

  function wedge(r0, r1, i) {
    const a = (i - 0.5) / 12 * TAU - TAU / 4 + 0.012, b = (i + 0.5) / 12 * TAU - TAU / 4 - 0.012;
    const p = (r, t) => (r * Math.cos(t)).toFixed(2) + ' ' + (r * Math.sin(t)).toFixed(2);
    return `M${p(r0, a)}L${p(r1, a)}A${r1} ${r1} 0 0 1 ${p(r1, b)}L${p(r0, b)}A${r0} ${r0} 0 0 0 ${p(r0, a)}Z`;
  }

  function where() {
    const ring = core.scale === 'Major' ? 'major' : 'minor';
    return { ring, i: placeOf(ring, core.key) };
  }

  /* Outer ring is major, inner is minor. A darker mood such as Dorian stays put when you move around the inner ring. */
  function pick(ring, i) {
    const scale = ring === 'major' ? 'Major' : core.scale === 'Major' ? 'Minor' : core.scale;
    if (scale !== core.scale) core.setScale(scale);
    core.setKey(keyAt(ring, i));
    const third = ring === 'major' ? 4 : 3;
    [0, third, 7, 12].forEach((semi, n) => core.engine.play({ k: 'mallet', p: { dec: 1.8 } }, { semi, vel: 0.75, src: 'circle', time: core.ctx.currentTime + n * 0.07 }));
  }

  function build() {
    const s = $('#circle-svg');
    for (const ring of ['major', 'minor']) {
      const R = RINGS[ring];
      R.names.forEach((name, i) => {
        const g = svg('g', { class: 'cw ' + ring, role: 'radio', 'aria-label': name.replace('♯', ' sharp').replace('♭', ' flat').replace(/m$/, '') + ' ' + ring, tabindex: -1 });
        g.style.setProperty('--h', i * 30 + 80);
        const t = i / 12 * TAU - TAU / 4, m = (R.r0 + R.r1) / 2;
        const tx = svg('text', { x: (m * Math.cos(t)).toFixed(1), y: (m * Math.sin(t)).toFixed(1) });
        tx.textContent = name;
        g.append(svg('path', { d: wedge(R.r0, R.r1, i) }), tx);
        g.addEventListener('click', () => { pick(ring, i); g.blur(); });
        g.addEventListener('keydown', e => key(e, ring, i));
        s.append(g); wedges[ring][i] = g;
      });
    }
  }

  function key(e, ring, i) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (e.key === 'Escape') { open(false); $('#circle').focus(); }
    else if (step) { const n = mod(i + step, 12); pick(ring, n); wedges[ring][n].focus(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { const to = e.key === 'ArrowUp' ? 'major' : 'minor'; pick(to, i); wedges[to][i].focus(); }
    else if (e.key === 'Enter' || e.key === ' ') pick(ring, i);
    else return;
    e.preventDefault(); e.stopPropagation();
  }

  function draw() {
    const at = where(), near = (ring, i) => (ring === at.ring ? [1, 11].includes(mod(i - at.i, 12)) : i === at.i);
    for (const ring of ['major', 'minor']) wedges[ring].forEach((g, i) => {
      const on = ring === at.ring && i === at.i;
      g.classList.toggle('on', on); g.classList.toggle('near', !on && near(ring, i));
      g.setAttribute('aria-checked', on); g.setAttribute('tabindex', on ? 0 : -1);
    });
    const R = RINGS[at.ring], names = d => R.names[mod(at.i + d, 12)];
    $('#circle-key').textContent = R.names[at.i];
    // Only plain major and minor use exactly the notes in the key signature.
    const plain = core.scale === 'Major' || core.scale === 'Minor';
    $('#circle-info').textContent = (plain ? `${R.names[at.i]} has ${SIGN[at.i]}. ` : '')
      + `Easy moves from here: ${names(-1)}, ${names(1)} or ${RINGS[at.ring === 'major' ? 'minor' : 'major'].names[at.i]}.`;
  }

  function open(on) {
    $('#circle-pop').hidden = !on;
    $('#circle').setAttribute('aria-expanded', String(on));
    if (on) draw();
  }

  window.addEventListener('wub:ready', () => {
    core = Wub.app.core;
    build(); draw();
    core.on('change', e => { if (e.what === 'key' || e.what === 'all') draw(); });
    $('#circle').addEventListener('click', () => open($('#circle-pop').hidden));
    document.addEventListener('pointerdown', e => { if (!e.target.closest('#circle-wrap')) open(false); }, true);
  }, { once: true });

  Wub.Circle = { open: () => open(true), keyAt, placeOf };
})();
