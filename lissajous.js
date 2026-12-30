/* Wubwood note shapes: the lowest note swings the pen sideways, each higher note swings it up and down.
   Notes whose speeds make a simple ratio, like 3:2, draw a simple knot. Clashing notes draw a tangle. */
(function () {
  'use strict';
  const Wub = window.Wub, TAU = Math.PI * 2;
  const NOTE = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  // How fast the higher note swings compared with the lower one, by semitones apart.
  const RATIO = [[1, 1], [16, 15], [9, 8], [6, 5], [5, 4], [4, 3], [7, 5], [3, 2], [8, 5], [5, 3], [16, 9], [15, 8]];
  const NAME = ['octave', 'semitone', 'whole tone', 'minor third', 'major third', 'fourth', 'tritone', 'fifth', 'minor sixth', 'major sixth', 'minor seventh', 'major seventh'];
  const mod = (n, m) => ((n % m) + m) % m;
  const hueOf = midi => mod(midi * 7, 12) * 30 + 80;          // neighbours on the circle of fifths get neighbouring colours

  /* Anything wider than two octaves folds down, so a bass and a bell still make a readable shape. */
  function interval(low, high) {
    const d = high - low, pc = mod(d, 12), up = d >= 12 ? 2 : 1;
    let p = RATIO[pc][0] * up, q = RATIO[pc][1];
    if (p % 2 === 0 && q % 2 === 0) { p /= 2; q /= 2; }
    return { p, q, name: d === 0 ? 'same note' : NAME[pc] };
  }

  class NoteShapes {
    constructor(box, engine) {
      this.engine = engine;
      this.cv = box.querySelector('canvas'); this.cap = box.querySelector('figcaption'); this.x = this.cv.getContext('2d');
      this.phase = Math.PI / 2; this.last = 0; this.capAt = 0;
      const mq = matchMedia('(prefers-reduced-motion: reduce)');
      this.calm = mq.matches; mq.addEventListener('change', e => { this.calm = e.matches; });
      const size = () => {
        const d = Math.min(2, devicePixelRatio || 1), w = Math.round(this.cv.clientWidth * d), h = Math.round(this.cv.clientHeight * d);
        if (w && h && (this.cv.width !== w || this.cv.height !== h)) { this.cv.width = w; this.cv.height = h; }
      };
      new ResizeObserver(size).observe(this.cv); size();
      this._frame = this._frame.bind(this);
      requestAnimationFrame(this._frame);
    }

    /* The lowest note and up to three above it, one per pitch. */
    _heard() {
      const c = this.engine.ctx, lag = Number.isFinite(c.outputLatency) ? Math.min(0.4, c.outputLatency) : 0, now = c.currentTime - lag, seen = new Map();
      for (const n of this.engine.sounding(now)) { const was = seen.get(n.midi); if (!was || n.t > was.t) seen.set(n.midi, n); }
      return [...seen.values()].slice(0, 4).map(n => ({ midi: n.midi, age: now - n.t }));
    }

    _frame(ms) {
      requestAnimationFrame(this._frame);
      const dt = Math.min(0.05, (ms - this.last) / 1000 || 0), x = this.x, W = this.cv.width, H = this.cv.height;
      this.last = ms;
      if (!W || !H) return;
      const notes = this._heard();
      if (!this.calm) this.phase = (this.phase + dt * 0.55) % TAU;

      // Fade what was drawn before, so shapes leave a glowing trail.
      x.globalCompositeOperation = 'destination-out';
      x.fillStyle = `rgba(0,0,0,${this.calm ? 1 : 1 - Math.exp(-dt * 11)})`; x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = 'source-over';         // adding light here would wash busy chords out to white
      const R = Math.min(W, H) * 0.45, unit = Math.min(W, H) / 170;
      x.lineJoin = 'round';
      if (notes.length === 1) this._curve(W / 2, H / 2, R * 0.8, { p: 1, q: 1 }, Math.PI / 2, notes[0], unit);
      else for (const n of notes.slice(1)) this._curve(W / 2, H / 2, R, interval(notes[0].midi, n.midi), this.phase, n, unit);

      if (ms - this.capAt > 160) { this.capAt = ms; this._caption(notes); }
    }

    _curve(cx, cy, R, r, phase, note, unit) {
      const x = this.x, steps = Math.min(900, 70 * Math.max(r.p, r.q)), glow = 0.35 + 0.65 * Math.exp(-Math.max(0, note.age) * 2.5), h = hueOf(note.midi);
      x.beginPath();
      for (let i = 0; i <= steps; i++) {
        const a = i / steps * TAU, px = cx + R * Math.sin(r.q * a + phase), py = cy - R * Math.sin(r.p * a);
        if (i) x.lineTo(px, py); else x.moveTo(px, py);
      }
      x.strokeStyle = `hsla(${h} 100% 55% / ${0.16 * glow})`; x.lineWidth = unit * 6; x.stroke();
      x.strokeStyle = `hsla(${h} 100% 72% / ${0.7 * glow})`; x.lineWidth = unit * 1.5; x.stroke();
    }

    _caption(notes) {
      const n = m => NOTE[mod(m, 12)];
      let t = 'Play two notes to see their shape';
      if (notes.length === 1) t = n(notes[0].midi);
      else if (notes.length === 2) { const r = interval(notes[0].midi, notes[1].midi); t = `${n(notes[0].midi)} + ${n(notes[1].midi)}: ${r.name}, ${r.p}:${r.q}`; }
      else if (notes.length) t = notes.map(k => n(k.midi)).join(' + ');
      if (this.cap.textContent !== t) this.cap.textContent = t;
    }
  }

  window.addEventListener('wub:ready', () => {
    try { Wub.app.shapes = new NoteShapes(document.querySelector('#liss'), Wub.app.core.engine); } catch (e) { console.warn('Note shapes are off:', e); }
  }, { once: true });
  NoteShapes.interval = interval;
  Wub.NoteShapes = NoteShapes;
})();
