/* Wubwood core: transport, beat grid, loop layers, song, MIDI, My Pack, track recording. No DOM. */
(function () {
  'use strict';
  const Wub = window.Wub = window.Wub || {};
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const mod = (n, m) => ((n % m) + m) % m;

  Wub.PACKS = Wub.PACKS || {};
  Wub.PACK_ORDER = ['deep140', 'heavy', 'forest', 'house', 'wobble', 'growl', 'pressure', 'roller', 'dream', 'weird', 'mine'];
  Wub.ROWS = [0, 2, 3, 4, 5, 6, 8];
  Wub.ROW_NAMES = ['Kick', 'Snare', 'Clap', 'Hat', 'Open hat', 'Shaker', 'Perc'];
  Wub.MACROS = [
    { id: 'wobble', label: 'Wobble', def: 3 / 7 }, { id: 'growl', label: 'Growl', def: 0.5 },
    { id: 'tone', label: 'Tone', def: 0.5 }, { id: 'talk', label: 'Talk', def: 0 },
    { id: 'drive', label: 'Drive', def: 0.25 }, { id: 'space', label: 'Space', def: 0.45 },
    { id: 'echo', label: 'Echo', def: 0.35 }, { id: 'volume', label: 'Volume', def: 0.8 },
  ];

  const LOOP = 64, BAR = 16, LAYERS = 5, AHEAD = 0.12, TICK = 25, MAX_CAPTURE_MIN = 30;
  const MAX_SECTIONS = 24, MAX_BLOCKS = 64, MAX_REPS = 16;
  const PITCHED = { bass: 1, tone: 1, mallet: 1, fx: 1 }, HELD = { bass: 1, tone: 1 };
  const VEL = { '.': 0, o: 0.45, x: 0.8, X: 1 };
  const STORE = { session: 'wubwood.session', mine: 'wubwood.mine', prev: 'wubwood.mine.prev', map: 'wubwood.midimap', song: 'wubwood.song' };
  const GROOVE = ['bpm', 'key', 'scale', 'swing', 'kit', 'grid', 'beatMuted', 'layers'];   // what a section remembers

  /* ---------- storage ---------- */
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} },
  };

  /* ---------- cleaning sounds from files or storage ---------- */
  const WAVES = ['sine', 'triangle', 'sawtooth', 'square'];
  const ENUMS = {
    wave: WAVES, lw: WAVES, shape: ['wub', 'yoy', 'saw', 'ramp', 'square'], curve: ['tanh', 'fold', 'crush'],
    ft: ['lowpass', 'highpass', 'bandpass', 'notch'],
  };
  const RANGE = {
    f0: [12, 18000], f1: [12, 18000], f: [20, 12000], nf: [30, 18000], nf0: [30, 18000], nf1: [30, 18000], hp: [20, 16000], cut: [20, 18000], body: [30, 2000],
    sweep: [0.005, 16], st: [0.002, 1], dec: [0.01, 12], bdec: [0.01, 4], ndec: [0.01, 6], dur: [0.02, 16], repT: [0.005, 2], envT: [0.005, 6], vd: [0, 5],
    a: [0.0005, 8], r: [0.005, 10], min: [0, 16], click: [0, 2], noise: [0, 2], clap: [0, 2], tick: [0, 1], osc: [0, 2], breath: [0, 2],
    blvl: [0, 1.5], lvl: [0, 1], rv: [0, 1.5], dl: [0, 1.5], sub: [0, 1.2], drive: [0.5, 12], metal: [0, 1], tone: [0.1, 6], talk: [0, 1.5], amp: [0, 1],
    fm: [0, 16], fmLfo: [-8, 8], ratio: [0.05, 24], q: [0.05, 30], nq: [0.05, 30], env: [-9600, 9600], depth: [-7200, 7200], ld: [-9600, 9600], lr: [0, 400],
    uni: [1, 5], det: [0, 200], oct: [-2, 5], base: [0, 108], glide: [0, 8], vib: [0, 400], vr: [0.1, 40],
    rep: [1, 16], repP: [-2400, 2400], repV: [0.05, 1.2], sus: [0, 1],
    h2: [0, 1.5], h3: [0, 1.5], h4: [0, 1.5], r2: [0.25, 16], r3: [0.25, 16], r4: [0.25, 24],
  };
  const cleanName = (n, fallback, max) =>
    (typeof n === 'string' ? n.replace(/[^\p{L}\p{N} .,!?+#()-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max || 14).trim() : '') || fallback;

  /* Returns a safe copy, or throws with a reason. Unknown params are dropped, wrong types are refused. */
  function cleanSound(s) {
    if (!isObj(s)) throw new Error('a sound is not an object');
    if (typeof s.k !== 'string' || !has(Wub.DEF, s.k)) throw new Error('unknown kind of sound');
    const src = s.p == null ? {} : s.p, def = Wub.DEF[s.k], p = {};
    if (!isObj(src)) throw new Error('sound settings are not an object');
    const num = (v, lo, hi) => {
      if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('a sound setting is not a number');
      return clamp(v, lo, hi);
    };
    for (const key of Object.keys(def)) {
      if (!has(src, key)) continue;
      const v = src[key];
      if (key === 'rates') {
        if (!Array.isArray(v) || !v.length || v.length > 16) throw new Error('bad wobble pattern');
        p.rates = v.map(x => num(x, 0.05, 32));
      } else if (typeof def[key] === 'string') {
        const ok = ENUMS[key] || Object.keys(Wub.VOWELS).concat('');
        if (!ok.includes(v)) throw new Error('unknown setting for ' + key);
        p[key] = v;
      } else {
        const R = RANGE[key] || [-1000, 1000];
        p[key] = num(v, R[0], R[1]);
      }
    }
    if (PITCHED[s.k]) {
      if (has(src, 'deg')) p.deg = Math.round(num(src.deg, -28, 42));
      if (has(src, 'ch')) {
        if (!Array.isArray(src.ch) || !src.ch.length || src.ch.length > 6) throw new Error('bad chord');
        p.ch = src.ch.map(x => Math.round(num(x, -21, 35)));
      }
    }
    const out = { n: cleanName(s.n, 'Sound'), k: s.k, p };
    if (s.mut === true) out.mut = true;
    return out;
  }
  const trySound = s => { try { return cleanSound(s); } catch (e) { return null; } };

  /* ---------- WAV ---------- */
  function encodeWav(chunks, sampleRate) {
    const n = chunks.reduce((a, c) => a + c.length, 0), head = new DataView(new ArrayBuffer(44));
    const str = (o, s) => { for (let i = 0; i < s.length; i++) head.setUint8(o + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); head.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt ');
    head.setUint32(16, 16, true); head.setUint16(20, 1, true); head.setUint16(22, 2, true);
    head.setUint32(24, sampleRate, true); head.setUint32(28, sampleRate * 4, true);
    head.setUint16(32, 4, true); head.setUint16(34, 16, true); str(36, 'data'); head.setUint32(40, n * 2, true);
    return new Blob([head.buffer].concat(chunks), { type: 'audio/wav' });   // Int16Array is little-endian on every target machine
  }
  function toInt16(L, R) {
    const out = new Int16Array(L.length * 2);
    for (let i = 0; i < L.length; i++) {
      out[i * 2] = Math.round(clamp(L[i], -1, 1) * 32767);
      out[i * 2 + 1] = Math.round(clamp(R[i], -1, 1) * 32767);
    }
    return out;
  }
  const WORKLET = `
    class WubTap extends AudioWorkletProcessor {
      constructor() {
        super(); this.n = 0; this.on = true; this.L = new Float32Array(4096); this.R = new Float32Array(4096);
        this.port.onmessage = () => { this.on = false; this.flush(); this.port.postMessage('done'); };
      }
      flush() {
        if (!this.n) return;
        const l = this.L.slice(0, this.n), r = this.R.slice(0, this.n); this.n = 0;
        this.port.postMessage([l, r], [l.buffer, r.buffer]);
      }
      process(inputs) {
        if (!this.on) return false;
        const i = inputs[0], l = i && i[0], r = (i && i[1]) || l;
        if (l) { this.L.set(l, this.n); this.R.set(r, this.n); } else { this.L.fill(0, this.n, this.n + 128); this.R.fill(0, this.n, this.n + 128); }
        this.n += 128;
        if (this.n >= 4096) this.flush();
        return true;
      }
    }
    registerProcessor('wub-tap', WubTap);`;

  class Core {
    constructor() {
      this.ctx = null; this.engine = null;
      this.playing = false; this.bpm = 140; this.key = 5; this.scale = 'Minor'; this.lock = true; this.swing = 0;
      this.step = 0; this.loopStep = 0;
      this.kit = 'deep140'; this.grid = this._emptyGrid(); this.beatMuted = false;
      this.layers = Array.from({ length: LAYERS }, (_, i) => this._emptyLayer(i));
      this.macros = {}; for (const m of Wub.MACROS) this.macros[m.id] = m.def;
      this.decks = { left: 'deep140', right: 'wobble' }; this.midiDeck = 'left';
      this.capturing = false; this.learn = null;
      this.midi = { state: 'off', devices: [] };
      this.last = null;                                  // last pad hit of any kind, drums included

      this._armed = { pk: 'wobble', pad: 0, deck: 'right' };
      this._over = {};                                   // mutated versions of pads, by "pack:pad"
      this._fns = {}; this._held = new Map(); this._sus = {}; this._fired = [];
      this._hist = []; this._queue = []; this._nextAbs = 0; this._nextTime = 0; this._take = 0;

      const mine = store.get(STORE.mine);
      this._mine = Array.from({ length: 16 }, (_, i) => (Array.isArray(mine) && mine[i] ? trySound(mine[i]) : null));
      Wub.PACKS.mine = { id: 'mine', name: 'My Pack', blurb: 'Sounds you kept. Yours to save and share.', hue: 46, kind: 'weird', sounds: this._mine };

      this.song = this._loadSong();                      // { sections: [{ id, name, hue, g }], order: [{ id, reps }] }
      this._run = null;                                  // set while the song plays

      this._map = {};
      const map = store.get(STORE.map);
      if (isObj(map)) for (const id of Object.keys(map)) { const t = this._cleanTarget(map[id]); if (t) this._map[id] = t; }
    }

    async init() {
      if (this.ctx) return this;
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC({ latencyHint: 'interactive' });
      this.engine = new Wub.Engine(this.ctx);
      this.engine.setBpm(this.bpm); this.engine.key = this.key; this.engine.scale = this.scale;
      for (const m of Wub.MACROS) this.engine.setMacro(m.id, this.macros[m.id]);
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      this._startTimer();
      return this;
    }

    /* A worker keeps time even when the browser slows timers in background tabs. */
    _startTimer() {
      const tick = () => this._tick();
      try {
        const url = URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${TICK})`], { type: 'text/javascript' }));
        this._worker = new Worker(url);
        this._worker.onmessage = tick;
        this._worker.onerror = () => { if (!this._timer) this._timer = setInterval(tick, TICK); };
      } catch (e) { this._timer = setInterval(tick, TICK); }
    }

    /* ---------- events ---------- */
    on(ev, fn) {
      const set = this._fns[ev] || (this._fns[ev] = new Set());
      set.add(fn);
      return () => set.delete(fn);
    }
    _emit(ev, data) {
      for (const fn of [...(this._fns[ev] || [])]) { try { fn(data || {}); } catch (e) { console.error(e); } }
    }
    _change(what, save) {
      this._emit('change', { what });
      if (save) this._touch();
      if (save && this._run && !this._run.told) { this._run.told = true; this._toast('Changes made while the song plays are just for now. Open a section to keep them.'); }
    }
    _toast(msg) { this._emit('toast', { msg }); }

    /* ---------- sounds ---------- */
    _base(pk, pad) { const p = has(Wub.PACKS, pk) && Wub.PACKS[pk]; return (p && p.sounds && p.sounds[pad]) || null; }
    _soundOf(pk, pad) { const b = this._base(pk, pad); return b && (this._over[pk + ':' + pad] || b); }
    _hue(pk) { const p = Wub.PACKS[pk]; return p && Number.isFinite(p.hue) ? p.hue : 90; }
    _where(pk, prefer) {
      if (prefer && this.decks[prefer] === pk) return prefer;
      return this.decks.left === pk ? 'left' : this.decks.right === pk ? 'right' : null;
    }
    _ref(r) {
      const s = r && this._soundOf(r.pk, r.pad);
      return s ? { sound: s, deck: this._where(r.pk, r.deck), pad: r.pad, pk: r.pk } : null;
    }
    get armed() { return this._ref(this._armed) || this._ref({ pk: 'wobble', pad: 0, deck: 'right' }); }
    sound(deck, pad) { return this._soundOf(this.decks[deck], pad); }

    /* ---------- playing live ---------- */
    trigger(deck, pad, vel, srcId) {
      const pk = this.decks[deck], s = this._soundOf(pk, pad);
      if (!s || !this.engine) { if (pk === 'mine' && !s) this._toast('Empty pad. Find a sound you like, then press Keep.'); return; }
      const id = srcId || 'pad:' + deck + ':' + pad;
      this.release(id);
      const was = this.last;
      this.last = { sound: s, deck, pad, pk };
      if (PITCHED[s.k]) {
        const a = this._armed;
        if (a.pk !== pk || a.pad !== pad || a.deck !== deck) this._armed = { pk, pad, deck };
      }
      if (!was || was.pk !== pk || was.pad !== pad || was.deck !== deck) this._emit('sound', this.armed);
      this._live(id, s, { pk, pad, deck }, clamp(vel == null ? 1 : vel, 0.05, 1), {});
    }

    noteOn(midi, vel, srcId) {
      const a = this.armed;
      if (!a || !this.engine) return;
      const id = srcId || 'key:' + midi;
      this.release(id);
      const rel = midi - (48 + this.key);
      const pitch = this.lock ? { deg: this._snap(rel) } : { semi: rel };
      this._live(id, a.sound, { pk: a.pk, pad: a.pad, deck: a.deck, midi }, clamp(vel == null ? 1 : vel, 0.05, 1), Object.assign({ min: 0.12 }, pitch));
      this._emit('note', { midi, on: true });
    }
    noteOff(srcId) { this.release(typeof srcId === 'number' ? 'key:' + srcId : srcId); }

    /* Semitones above the root -> nearest scale degree. */
    _snap(rel) {
      const s = Wub.SCALES[this.scale], oct = Math.floor(rel / 12), pc = rel - oct * 12;
      let best = 0, dist = 99;
      s.concat(12).forEach((x, i) => { const d = Math.abs(x - pc); if (d < dist) { dist = d; best = i; } });
      return oct * s.length + best;
    }

    _live(id, s, at, vel, opts) {
      const h = this.engine.play(s, Object.assign({ vel, src: 'live' }, opts));
      const rec = { h, at, s, ev: null, pos: 0, min: 0 };
      this._held.set(id, rec);
      this._record(rec, s, at, vel, opts);
      this._emit('hit', { deck: at.deck, pad: at.deck ? at.pad : null, hue: this._hue(at.pk), live: true, vel });
    }

    release(srcId) {
      const r = this._held.get(srcId);
      if (!r) return;
      this._held.delete(srcId);
      r.h.release();
      this._finish(r);
      this._emit('release', { deck: r.at.deck, pad: r.at.deck ? r.at.pad : null });
      if (r.at.midi != null) this._emit('note', { midi: r.at.midi, on: false });
    }

    panic() {
      for (const id of [...this._held.keys()]) this.release(id);
      this._sus = {};
      this._cut();
      if (this.engine) this.engine.panic();
    }

    /* ---------- transport ---------- */
    get _dur() { return 60 / this.bpm / 4; }

    togglePlay() { if (this.playing) this._stop(); else this._play(false); }

    _play(countIn) {
      if (!this.engine) return;
      if (this.ctx.state !== 'running') { const r = this.ctx.resume(); if (r && r.catch) r.catch(() => {}); }
      const beat = 60 / this.bpm, t0 = this.ctx.currentTime + 0.08;
      this.playing = true; this._hist = []; this._queue = []; this._nextAbs = 0;
      this._nextTime = t0 + (countIn ? beat * 4 : 0);
      if (countIn) {
        for (let i = 0; i < 4; i++) { this.engine.click(t0 + i * beat, i === 0); this._at(t0 + i * beat, 'count', { n: 4 - i }); }
        this._at(t0 + 4 * beat, 'count', { n: 0 });
      }
      this._change('transport');
      this._tick();
    }

    /* ringOut lets the last notes fade instead of cutting them. */
    _stop(ringOut) {
      this.playing = false;
      const counting = this._queue.some(q => q.ev === 'count');
      this._queue = [];
      for (const r of this._held.values()) this._finish(r);
      const wasRec = this.layers.some(l => l.rec);
      for (const l of this.layers) { l.rec = false; for (const e of l.ev) delete e.from; }
      if (ringOut) this._fired = []; else this._cut();
      this.step = 0; this.loopStep = 0; this._hist = [];
      if (counting) this._emit('count', { n: 0 });
      if (this._run) this._endRun();
      this._change('transport');
      if (wasRec) this._change('layers', true);
    }

    /* Silence loop voices, all of them or one layer's. */
    _cut(layer) {
      this._fired = this._fired.filter(f => {
        if (layer != null && f.layer !== layer) return true;
        f.h.release(undefined, true);
        return false;
      });
    }

    _at(time, ev, data) { this._queue.push({ time, ev, data }); }

    _tick() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      if (this.playing) {
        while (this._nextTime < now + AHEAD && !(this._run && this._run.done)) {
          if (this._run && mod(this._nextAbs, LOOP) === 0 && !this._advance()) break;
          const dur = this._dur, late = this._nextTime < now - 0.03;   // after sleep, catch up silently
          if (!late) this._schedule(this._nextAbs, this._nextTime, dur);
          this._hist.push({ abs: this._nextAbs, time: this._nextTime, dur });
          if (this._hist.length > 48) this._hist.shift();
          this._nextTime += dur; this._nextAbs++;
        }
      }
      if (this._fired.length > 40) this._fired = this._fired.filter(f => f.end > now);
      if (this._queue.length) {
        const heard = now - this._lag, due = this._queue.filter(q => q.time <= heard);
        if (due.length) {
          this._queue = this._queue.filter(q => q.time > heard);
          due.sort((a, b) => a.time - b.time);
          for (const q of due) {
            if (q.ev === 'step') { this.step = q.data.step; this.loopStep = q.data.loopStep; }
            this._emit(q.ev, q.data);
            if (q.ev === 'songend') { this._stop(true); break; }
          }
        }
      }
    }

    /* Delay between scheduling and the speakers. */
    get _lag() { const l = this.ctx.outputLatency; return Number.isFinite(l) ? clamp(l, 0, 0.4) : 0; }

    _schedule(abs, time, dur) {
      const step = mod(abs, BAR), loop = mod(abs, LOOP), t = time + (abs % 2 ? this.swing * dur : 0);
      this._at(t, 'step', { step, loopStep: loop, time: t });
      if (!this.beatMuted) {
        for (const row of Wub.ROWS) {
          const v = this.grid[row][step], s = v > 0 && ((this._run && this._run.drums[row]) || this._soundOf(this.kit, row));
          if (!s) continue;
          this.engine.play(s, { time: t, vel: v, dur, src: 'grid' + row });
          this._ping(t, this.kit, row, v);
        }
      }
      this.layers.forEach((l, i) => {
        if (l.muted) return;
        for (const e of l.ev) {
          if (Math.floor(e.t) !== loop || e.held || (e.from != null && abs < e.from)) continue;
          const at = t + (e.t - loop) * dur, o = { time: at, vel: e.v, dur: e.d * dur, src: 'layer' + i };
          if (e.deg != null) o.deg = e.deg;
          if (e.semi != null) o.semi = e.semi;
          this._fired.push({ layer: i, h: this.engine.play(e.s, o), end: at + e.d * dur + 8 });
          this._ping(at, e.pk, e.pad, e.v);
        }
      });
    }

    _ping(time, pk, pad, vel) {
      const deck = this._where(pk);
      this._at(time, 'hit', { deck, pad: deck ? pad : null, hue: this._hue(pk), live: false, vel });
    }

    /* Song position at a moment, in 16ths since play started. */
    _pos(t) {
      for (let i = this._hist.length - 1; i >= 0; i--) { const h = this._hist[i]; if (h.time <= t) return h.abs + (t - h.time) / h.dur; }
      const n = this._hist[0] || { abs: this._nextAbs, time: this._nextTime, dur: this._dur };
      return n.abs - (n.time - t) / n.dur;
    }

    /* ---------- loop recording ---------- */
    _record(r, s, at, vel, opts) {
      const layer = this.layers.find(l => l.rec);
      if (!layer || !this.playing) return;
      const pos = this._pos(this.ctx.currentTime - this._lag);
      if (pos < -0.75) return;                            // still counting in
      const abs = Math.max(0, Math.round(pos)), t = abs % LOOP;
      const pass = this._take + ':' + Math.floor(abs / LOOP);
      if (layer._pass !== pass) { layer._pass = pass; this._snapshot(layer); }
      const ev = { t, d: 1, s, v: vel, pk: at.pk, pad: at.pad, from: abs + 1, held: true };
      if (opts.deg != null) ev.deg = opts.deg;
      if (opts.semi != null) ev.semi = opts.semi;
      if (!layer.ev.length) layer.name = this._layerName(at.pk, s);
      layer.ev = layer.ev.filter(e => !(e.t === t && e.pk === ev.pk && e.pad === ev.pad && e.deg === ev.deg && e.semi === ev.semi));
      layer.ev.push(ev);
      r.ev = ev; r.pos = pos;
      r.min = HELD[s.k] ? (opts.min != null ? opts.min : (s.p && s.p.min != null ? s.p.min : Wub.DEF[s.k].min)) * 4 : 1;
      if (!HELD[s.k]) { ev.held = false; r.ev = null; }    // one-shots need no release
      this._change('layers', true);
    }

    _finish(r) {
      const ev = r.ev;
      if (!ev) return;
      r.ev = null;
      const len = this._pos(this.ctx.currentTime - this._lag) - r.pos;
      ev.d = +clamp(Math.max(len, r.min), 0.25, LOOP).toFixed(2);
      delete ev.held;
      this._change('layers', true);
    }

    _layerName(pk, s) {
      if (s.k === 'bass') return 'Bass';
      if (s.k === 'tone' || s.k === 'mallet') return 'Melody';
      return s.k === 'fx' ? 'Weird' : 'Drums';
    }
    _snapshot(l) { l._undo.push({ ev: l.ev.map(e => { const c = Object.assign({}, e); delete c.held; return c; }), name: l.name }); if (l._undo.length > 24) l._undo.shift(); }

    toggleRec(i) {
      const l = this.layers[i];
      if (!l || !this.engine) return;
      if (this._run) { this._toast('Stop the song before you record a loop.'); return; }
      const on = !l.rec;
      for (const r of this._held.values()) this._finish(r);
      for (const x of this.layers) x.rec = false;
      if (on) { l.rec = true; l.muted = false; this._take++; }
      this._change('layers');
      if (on && !this.playing) this._play(true);
    }
    clearLayer(i) {
      const l = this.layers[i];
      if (!l) return;
      if (l.ev.length) this._snapshot(l);
      this._dropHeld(l);
      l.ev = []; l._pass = null; l.name = 'Loop ' + (i + 1);
      this._cut(i); this._change('layers', true);
    }
    toggleMute(i) {
      const l = this.layers[i];
      if (!l) return;
      l.muted = !l.muted;
      if (l.muted) this._cut(i);
      this._change('layers', true);
    }
    undoLayer(i) {
      const l = this.layers[i];
      if (!l || !l._undo.length) return false;
      this._dropHeld(l);
      const u = l._undo.pop();
      l.ev = u.ev; l.name = u.name; l._pass = null;
      this._cut(i); this._change('layers', true);
      return true;
    }
    _dropHeld(l) { for (const r of this._held.values()) if (r.ev && l.ev.includes(r.ev)) r.ev = null; }

    /* ---------- settings ---------- */
    setBpm(v) {
      if (!Number.isFinite(+v)) return;
      this.bpm = Math.round(clamp(+v, 60, 180));
      if (this.engine) this.engine.setBpm(this.bpm);
      this._change('tempo', true);
    }
    setKey(k) {
      if (!Number.isFinite(+k)) return;
      this.key = mod(Math.round(+k), 12);
      if (this.engine) this.engine.key = this.key;
      this._change('key', true);
    }
    setScale(s) {
      if (!has(Wub.SCALES, s)) return;
      this.scale = s;
      if (this.engine) this.engine.scale = s;
      this._change('key', true);
    }
    setLock(b) { this.lock = !!b; this._change('key'); this._touch(); }
    setSwing(v) { if (Number.isFinite(+v)) { this.swing = clamp(+v, 0, 0.35); this._change('tempo', true); } }
    setKit(id) { if (has(Wub.PACKS, id)) { this.kit = id; this._change('kit', true); } }
    setCell(row, step, vel) {
      if (!this.grid[row] || !(step >= 0 && step < BAR)) return;
      this.grid[row][step] = clamp(+vel || 0, 0, 1);
      this._change('grid', true);
    }
    clearGrid() { this.grid = this._emptyGrid(); this._change('grid', true); }
    toggleBeatMute() { this.beatMuted = !this.beatMuted; this._change('grid', true); }
    setMacro(id, v) {
      if (!has(this.macros, id) || !Number.isFinite(+v)) return;
      this.macros[id] = clamp(+v, 0, 1);
      if (this.engine) this.engine.setMacro(id, this.macros[id]);
      this._emit('macro', { id, value: this.macros[id] });
    }
    setDeck(side, id) {
      if (!has(this.decks, side) || !has(Wub.PACKS, id)) return;
      this.decks[side] = id; this._change('decks', true);
    }
    setMidiDeck(side) { if (has(this.decks, side)) { this.midiDeck = side; this._change('decks', true); } }

    _emptyGrid() { const g = {}; for (const r of Wub.ROWS) g[r] = new Array(BAR).fill(0); return g; }
    _emptyLayer(i) { return { name: 'Loop ' + (i + 1), ev: [], muted: false, rec: false, _undo: [], _pass: null }; }

    loadStarter(id) {
      const st = (Wub.STARTERS || []).find(x => x.id === id);
      if (!st) return false;
      if (this._run) this._stop();
      for (const r of this._held.values()) r.ev = null;
      this._cut();
      this.bpm = Math.round(clamp(+st.bpm || 140, 60, 180));
      this.key = mod(st.key | 0, 12);
      this.scale = has(Wub.SCALES, st.scale) ? st.scale : 'Minor';
      this.swing = clamp(+st.swing || 0, 0, 0.35);
      if (has(Wub.PACKS, st.kit)) this.kit = st.kit;
      const d = st.decks || [];
      if (has(Wub.PACKS, d[0])) this.decks.left = d[0];
      if (has(Wub.PACKS, d[1])) this.decks.right = d[1];
      this.beatMuted = false;
      this.grid = this._emptyGrid();
      for (const r of Wub.ROWS) { const g = (st.grid || {})[r]; if (g) for (let i = 0; i < BAR; i++) this.grid[r][i] = VEL[g[i]] || 0; }
      this.layers = Array.from({ length: LAYERS }, (_, i) => {
        const l = this._emptyLayer(i), src = (st.layers || [])[i];
        if (!src) return l;
        l.name = src.name || l.name;
        for (const [t, len, pk, pad, deg, v] of src.ev) {
          const s = this._soundOf(pk, pad);
          if (s) l.ev.push(Object.assign({ t: clamp(t, 0, LOOP - 0.01), d: len, s, v: v == null ? 0.9 : v, pk, pad }, deg != null ? { deg } : {}));
        }
        return l;
      });
      if (this.engine) { this.engine.setBpm(this.bpm); this.engine.key = this.key; this.engine.scale = this.scale; }
      if (this.playing) this._nextAbs = 0;                // new beat starts from its own bar 1
      this._change('all');                                // not autosaved, so browsing starters never overwrites your last jam
      return true;
    }

    clearAll() {
      if (this._run) this._stop();
      this.grid = this._emptyGrid(); this.beatMuted = false;
      for (const r of this._held.values()) r.ev = null;
      this._cut();
      this.layers = this.layers.map((l, i) => Object.assign(this._emptyLayer(i), { rec: l.rec }));
      this._change('all', true);
    }

    /* ---------- song: grooves saved as sections, lined up with repeats ---------- */
    get songPlaying() { return !!this._run; }
    section(id) { return this.song.sections.find(s => s.id === id) || null; }
    _songBusy() { if (this._run) this._toast('Stop the song before you change it.'); return !!this._run; }
    _songChanged() {
      if (!store.set(STORE.song, Object.assign({ v: 1 }, this.song))) this._toast('This browser is out of space, so your song won’t be here next time.');
      this._emit('song', { i: -1 });
    }

    hasGroove() { return this.layers.some(l => l.ev.length) || Wub.ROWS.some(r => this.grid[r].some(v => v > 0)); }
    /* Is the groove in the editor already safe in a section? */
    grooveSaved() { const g = JSON.stringify(this._packGroove(this)); return this.song.sections.some(s => JSON.stringify(s.g) === g); }

    saveSection(name) {
      if (this._songBusy()) return null;
      if (!this.hasGroove()) { this._toast('Nothing to save yet. Add some drums or a loop first.'); return null; }
      const list = this.song.sections;
      if (list.length >= MAX_SECTIONS) { this._toast('That’s the most sections a song can have. Delete one first.'); return null; }
      let n = 0; const auto = () => 'Part ' + String.fromCharCode(65 + n);
      while (list.some(s => s.name === auto())) n++;
      let id; do id = 's' + Math.random().toString(36).slice(2, 10); while (this.section(id));
      list.push({ id, name: cleanName(name, auto(), 18), hue: Math.round(mod(80 + (list.length ? list[list.length - 1].hue - 80 + 137.5 : 0), 360)), g: this._packGroove(this) });
      this._songChanged();
      return id;
    }
    updateSection(id) {
      const s = this.section(id);
      if (!s || this._songBusy()) return false;
      if (!this.hasGroove()) { this._toast('The groove is empty, so ' + s.name + ' was left as it is.'); return false; }
      s.g = this._packGroove(this); this._songChanged();
      return true;
    }
    openSection(id) {
      const s = this.section(id);
      if (!s) return false;
      if (this._run) this._stop();
      for (const r of this._held.values()) r.ev = null;
      this._cut();
      const g = this._cleanGroove(s.g);
      for (const row of Wub.ROWS) { const k = g.kit + ':' + row; if (g.drums[row]) this._over[k] = g.drums[row]; else delete this._over[k]; }
      this._useGroove(g);
      if (this.playing) this._nextAbs = 0;
      this._change('all', true);
      return true;
    }
    renameSection(id, name) { const s = this.section(id); if (s) { s.name = cleanName(name, s.name, 18); this._songChanged(); } }
    removeSection(id) {
      if (this._songBusy() || !this.section(id)) return;
      this.song.sections = this.song.sections.filter(s => s.id !== id);
      this.song.order = this.song.order.filter(b => b.id !== id);
      this._songChanged();
    }
    addBlock(id, reps) {
      if (this._songBusy() || !this.section(id)) return false;
      if (this.song.order.length >= MAX_BLOCKS) { this._toast('The song is full. Use repeats to make it longer.'); return false; }
      this.song.order.push({ id, reps: clamp(Math.round(reps) || 1, 1, MAX_REPS) }); this._songChanged();
      return true;
    }
    moveBlock(from, to) {
      const o = this.song.order;
      if (!o[from] || !o[to] || from === to || this._songBusy()) return;
      o.splice(to, 0, o.splice(from, 1)[0]); this._songChanged();
    }
    setReps(i, n) {
      const b = this.song.order[i];
      if (!b || this._songBusy()) return;
      b.reps = clamp(Math.round(n) || 1, 1, MAX_REPS); this._songChanged();
    }
    removeBlock(i) { if (this.song.order[i] && !this._songBusy()) { this.song.order.splice(i, 1); this._songChanged(); } }
    songLength() {
      let bars = 0, sec = 0;
      for (const b of this.song.order) { const s = this.section(b.id); if (s) { bars += b.reps * LOOP / BAR; sec += b.reps * LOOP * 15 / s.g.bpm; } }
      return { bars, sec };
    }

    /* Plays the line-up from block `from`. The groove being worked on is set aside and comes back when the song stops. */
    playSong(from) {
      if (!this.engine) return false;
      if (this.playing) this._stop();
      const i = clamp(from | 0, 0, Math.max(0, this.song.order.length - 1));
      if (!this.song.order.length) { this._toast('Add a section to the song first.'); return false; }
      const stash = {}; for (const k of GROOVE) stash[k] = this[k];
      this._run = { i, rep: -1, drums: {}, stash, done: false, told: false };
      this._play(false);
      return true;
    }
    /* Called as each 4-bar pass is about to be scheduled. False once the song is over. */
    _advance() {
      const run = this._run, order = this.song.order, fresh = run.rep < 0;
      run.rep++;
      const next = run.rep >= order[run.i].reps;
      if (next) { run.i++; run.rep = 0; }
      if (run.i >= order.length) { run.done = true; this._at(this._nextTime, 'songend'); return false; }
      if (fresh || next) {
        const g = this._cleanGroove(this.section(order[run.i].id).g);
        run.drums = {};
        for (const row of Wub.ROWS) run.drums[row] = g.drums[row] || this._base(g.kit, row);
        this._useGroove(g);
        this._at(this._nextTime, 'change', { what: 'all' });
      }
      this._at(this._nextTime, 'song', { i: run.i, rep: run.rep });
      return true;
    }
    _endRun() {
      const stash = this._run.stash;
      this._run = null;
      this._useGroove(stash);
      this._change('all');
      this._emit('song', { i: -1 });
    }
    _useGroove(g) {
      for (const k of GROOVE) this[k] = g[k];
      if (this.engine) { this.engine.setBpm(this.bpm); this.engine.key = this.key; this.engine.scale = this.scale; }
    }
    _loadSong() {
      const s = store.get(STORE.song), song = { sections: [], order: [] };
      if (!isObj(s) || s.v !== 1) return song;
      for (const x of Array.isArray(s.sections) ? s.sections.slice(0, MAX_SECTIONS) : []) {
        if (!isObj(x) || !isObj(x.g) || typeof x.id !== 'string' || !/^s[a-z0-9]{1,12}$/.test(x.id) || song.sections.some(y => y.id === x.id)) continue;
        song.sections.push({ id: x.id, name: cleanName(x.name, 'Part', 18), hue: Number.isFinite(x.hue) ? mod(x.hue, 360) : 80, g: this._packGroove(this._cleanGroove(x.g)) });
      }
      for (const b of Array.isArray(s.order) ? s.order.slice(0, MAX_BLOCKS) : []) {
        if (isObj(b) && song.sections.some(x => x.id === b.id)) song.order.push({ id: b.id, reps: clamp(Math.round(b.reps) || 1, 1, MAX_REPS) });
      }
      return song;
    }

    /* ---------- shaping sounds and My Pack ---------- */
    /* Shaping acts on the last pad hit (drums too), unless 'armed' is asked for. */
    get shaping() { return (this.last && this._ref(this.last)) || this.armed; }
    _target(which) { return which === 'armed' ? this.armed : this.shaping; }

    mutate(which) {
      const a = this._target(which);
      if (!a) return;
      this._over[a.pk + ':' + a.pad] = Wub.Engine.mutate(a.sound);
      this._shaped(a);
    }
    resetSound(which) {
      const a = this._target(which);
      if (!a || !has(this._over, a.pk + ':' + a.pad)) return;
      delete this._over[a.pk + ':' + a.pad];
      this._shaped(a);
    }
    _shaped(a) {
      const s = this._soundOf(a.pk, a.pad);
      if (this.last && this.last.pk === a.pk && this.last.pad === a.pad) this.last.sound = s;
      this._emit('sound', this.armed);
      if (a.pk === 'mine') this._change('mine');
      this._touch();
      if (this.engine) {
        this.engine.play(s, { vel: 0.9, dur: 120 / this.bpm, src: 'live' });
        this._emit('hit', { deck: a.deck, pad: a.deck ? a.pad : null, hue: this._hue(a.pk), live: true, vel: 0.9 });
      }
    }
    keep(which) {
      const a = this._target(which), i = this._mine.indexOf(null);
      if (!a) return -1;
      if (i < 0) { this._toast('My Pack is full. Clear a pad first.'); return -1; }
      const s = a.sound;
      this._mine[i] = { n: s.n, k: s.k, p: JSON.parse(JSON.stringify(s.p || {})) };
      delete this._over['mine:' + i];
      this._saveMine();
      this._toast(s.n + ' saved to My Pack, pad ' + (i + 1));
      return i;
    }
    clearMine(pad) {
      if (!this._mine[pad]) return;
      this._mine[pad] = null; delete this._over['mine:' + pad];
      this._saveMine();
      this._emit('sound', this.armed);
    }
    _saveMine() { store.set(STORE.mine, this._mine); this._change('mine'); }

    hasMine() { return this._mine.some(Boolean); }
    exportPack() {
      const sounds = this._mine.map((s, i) => { const x = s && this._soundOf('mine', i); return x ? { n: x.n, k: x.k, p: x.p } : null; });
      return new Blob([JSON.stringify({ app: 'wubwood', v: 1, sounds }, null, 1)], { type: 'application/json' });
    }
    importPack(text) {
      let sounds;
      try {
        if (typeof text !== 'string' || text.length > 300000) throw new Error('the file is too big');
        let j; try { j = JSON.parse(text); } catch (e) { throw new Error('it is not a Wubwood pack'); }
        if (!isObj(j) || j.app !== 'wubwood' || j.v !== 1 || !Array.isArray(j.sounds) || j.sounds.length > 16) throw new Error('it is not a Wubwood pack');
        sounds = j.sounds.map(s => (s === null ? null : cleanSound(s)));
        if (!sounds.some(Boolean)) throw new Error('it has no sounds in it');
      } catch (e) { this._toast('Could not load that pack: ' + e.message + '.'); return false; }
      if (this._mine.some(Boolean)) store.set(STORE.prev, this._mine);
      this._setMine(sounds);
      this._toast('Loaded ' + sounds.filter(Boolean).length + ' sounds into My Pack');
      return true;
    }
    /* Brings back the My Pack that an import replaced. */
    undoImport() {
      const p = store.get(STORE.prev);
      if (!Array.isArray(p)) return false;
      this._setMine(p.map(s => (s ? trySound(s) : null)));
      store.del(STORE.prev);
      return true;
    }
    _setMine(sounds) {
      for (let i = 0; i < 16; i++) { this._mine[i] = sounds[i] || null; delete this._over['mine:' + i]; }
      this._saveMine();
      this._emit('sound', this.armed);
    }

    /* ---------- recording the finished track ---------- */
    async startCapture() {
      if (this.capturing || !this.engine) return false;
      this.capturing = true;
      try {
        if (!this._tapReady) {
          const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }));
          await this.ctx.audioWorklet.addModule(url);
          URL.revokeObjectURL(url);
          this._tapReady = true;
        }
        const node = new AudioWorkletNode(this.ctx, 'wub-tap', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit' });
        const cap = this._cap = { node, chunks: [], frames: 0, max: this.ctx.sampleRate * 60 * MAX_CAPTURE_MIN, done: null };
        node.port.onmessage = e => {
          if (e.data === 'done') { if (cap.done) cap.done(); return; }
          if (cap.frames >= cap.max) return;
          const chunk = toInt16(e.data[0], e.data[1]);
          cap.chunks.push(chunk); cap.frames += chunk.length / 2;
          if (cap.frames >= cap.max) this._toast('Recording reached ' + MAX_CAPTURE_MIN + ' minutes. Press stop to save it.');
        };
        this.engine.out.connect(node);
        node.connect(this.ctx.destination);               // silent output, keeps the tap running
      } catch (e) {
        console.error(e);
        this.capturing = false;
        this._toast('This browser could not start recording.');
        this._change('capture');
        return false;
      }
      this._change('capture');
      return true;
    }
    async stopCapture() {
      const cap = this._cap;
      if (!this.capturing || !cap) return null;
      this._cap = null;
      await new Promise(res => { cap.done = res; cap.node.port.postMessage('stop'); setTimeout(res, 1000); });
      try { this.engine.out.disconnect(cap.node); cap.node.disconnect(); } catch (e) {}
      this.capturing = false;
      this._change('capture');
      return encodeWav(cap.chunks, this.ctx.sampleRate);
    }

    /* ---------- MIDI ---------- */
    async connectMidi() {
      if (this._access) return this.midi.state;
      if (typeof navigator === 'undefined' || !navigator.requestMIDIAccess) { this.midi = { state: 'unsupported', devices: [] }; this._change('midi'); return 'unsupported'; }
      try {
        const acc = this._access = await navigator.requestMIDIAccess({ sysex: false });
        const attach = () => {
          const names = [];
          acc.inputs.forEach(inp => {
            if (inp.state === 'disconnected') return;
            const name = cleanName(inp.name, 'MIDI device', 40);
            names.push(name);
            inp.onmidimessage = m => this.handleMidi(m.data, name);
          });
          const gone = this.midi.devices.filter(n => !names.includes(n)), fresh = names.filter(n => !this.midi.devices.includes(n));
          const news = gone.length || fresh.length || this.midi.state !== 'ready';
          this.midi = { state: 'ready', devices: names };
          if (gone.length) for (const id of [...this._held.keys()]) if (gone.some(n => id.startsWith('midi:' + n + ':'))) this.release(id);
          if (fresh.length) this._toast(fresh.join(' and ') + ' connected');
          if (news) this._change('midi');
        };
        acc.onstatechange = attach;
        attach();
      } catch (e) {
        this._access = null;
        this.midi = { state: 'denied', devices: [] };
        this._change('midi');
      }
      return this.midi.state;
    }

    _cleanTarget(t) {
      if (!isObj(t)) return null;
      if (t.type === 'pad' && has(this.decks, t.deck) && Number.isInteger(t.pad) && t.pad >= 0 && t.pad < 16) return { type: 'pad', deck: t.deck, pad: t.pad };
      if (t.type === 'macro' && Wub.MACROS.some(m => m.id === t.id)) return t.auto === true ? { type: 'macro', id: t.id, auto: true } : { type: 'macro', id: t.id };
      if (t.type === 'action' && /^(play|mutate|rec[0-4])$/.test(t.id)) return { type: 'action', id: t.id };
      return null;
    }
    startLearn(target) { this.learn = this._cleanTarget(target); this._change('learn'); return !!this.learn; }
    cancelLearn() { this.learn = null; this._change('learn'); }
    clearMidiMap() { this._map = {}; this._full = false; store.del(STORE.map); this._change('midi'); }
    _bind(id, target) { this._map[id] = target; store.set(STORE.map, this._map); this._change('midi'); }
    _label(t) {
      if (t.type === 'macro') return Wub.MACROS.find(m => m.id === t.id).label;
      if (t.type === 'pad') { const s = this.sound(t.deck, t.pad); return s ? s.n : 'pad ' + (t.pad + 1); }
      return t.id === 'play' ? 'Play' : t.id === 'mutate' ? 'Mutate' : 'Record loop ' + (+t.id[3] + 1);
    }
    _action(id) {
      if (id === 'play') this.togglePlay();
      else if (id === 'mutate') this.mutate();
      else this.toggleRec(+id[3]);
    }

    handleMidi(data, device) {
      if (!data || data.length < 2 || data[0] < 0x80 || data[0] >= 0xf0) return;
      const type = data[0] & 0xf0, ch = data[0] & 0x0f, num = data[1] & 0x7f, val = (data[2] || 0) & 0x7f, dev = device || 'MIDI';
      if (type === 0xe0) {
        if (this.engine) this.engine.mBend.offset.setTargetAtTime(((((val << 7) | num) - 8192) / 8192) * 200, this.ctx.currentTime, 0.005);
        return;
      }
      const isNote = type === 0x90 || type === 0x80, isCc = type === 0xb0;
      if (!isNote && !isCc) return;
      if (isCc && num >= 120) return;
      const on = type === 0x90 && val > 0, id = [dev, isNote ? 'n' : 'c', ch, num].join('|');

      if (this.learn && (on || isCc)) {
        const t = this.learn;
        if (t.type === 'macro' && isNote) { this._toast('Move a knob or slider for this one.'); return; }
        if (t.type !== 'macro' && isCc && val === 0) return;
        for (const k of Object.keys(this._map)) if (this._map[k].auto && this._map[k].id === t.id) delete this._map[k];
        this.learn = null;
        this._bind(id, t);
        this._change('learn');
        this._toast('Got it. That now controls ' + this._label(t) + '.');
        if (t.type === 'macro') this.setMacro(t.id, val / 127);
        return;
      }

      const t = has(this._map, id) ? this._map[id] : null, src = 'midi:' + dev + ':' + ch + ':' + (isNote ? 'n' : 'c') + num;
      if (t) {
        const down = isNote ? on : val > 0;
        if (t.type === 'macro') { if (isCc) this.setMacro(t.id, val / 127); }
        else if (t.type === 'pad') { if (down) { if (isNote || !this._held.has(src)) this.trigger(t.deck, t.pad, val / 127, src); } else this.release(src); }
        else if (isNote ? on : (val > 63 && !this._sus[src])) this._action(t.id);
        if (isCc) this._sus[src] = val > 63;
        return;
      }

      if (isNote) {
        const pads = ch === 9;
        if (on) {
          if (this._pend) this._pend.delete(src);
          if (pads) this.trigger(this.midiDeck, mod(num - 36, 16), val / 127, src); else this.noteOn(num, val / 127, src);
        } else if (!pads && this._sus['pedal:' + dev]) (this._pend || (this._pend = new Set())).add(src);
        else this.release(src);
        return;
      }
      if (num === 1) return this.setMacro('growl', val / 127);
      if (num === 64) {
        this._sus['pedal:' + dev] = val > 63;
        if (val <= 63 && this._pend) for (const s of [...this._pend]) if (s.startsWith('midi:' + dev + ':')) { this._pend.delete(s); this.release(s); }
        return;
      }
      if (num >= 96 && num <= 101) return;                 // data entry housekeeping, not a slider
      if (val === 0 || val === 127) return;                // could be a button; a real slider sends in-between values too
      const used = new Set(Object.values(this._map).filter(x => x.type === 'macro').map(x => x.id));
      const free = Wub.MACROS.find(m => !used.has(m.id));
      if (!free) {
        if (!this._full) { this._full = true; this._toast('Every knob already has a slider. Use MIDI map to change one.'); }
        return;
      }
      this._bind(id, { type: 'macro', id: free.id, auto: true });
      this._toast('That slider now controls ' + free.label);
      this.setMacro(free.id, val / 127);
    }

    /* ---------- autosave ---------- */
    _touch() { clearTimeout(this._saveT); this._saveT = setTimeout(() => this._save(), 600); }
    /* A groove as plain data that can be stored. */
    _packGroove(g) {
      const ev = e => {
        const o = { t: e.t, d: e.d, v: +e.v.toFixed(3), pk: e.pk, pad: e.pad };
        if (e.deg != null) o.deg = e.deg;
        if (e.semi != null) o.semi = e.semi;
        if (e.s !== this._base(e.pk, e.pad) || e.pk === 'mine') o.s = e.s;   // only altered sounds need storing
        return o;
      };
      const drums = {}, grid = {};
      for (const r of Wub.ROWS) {
        grid[r] = g.grid[r].slice();
        const s = g.drums ? g.drums[r] : this._over[g.kit + ':' + r];
        if (s) drums[r] = s;                               // this kit piece was mutated
      }
      const { bpm, key, scale, swing, kit, beatMuted } = g;
      return { bpm, key, scale, swing, kit, beatMuted, grid, drums, layers: g.layers.map(l => ({ name: l.name, muted: l.muted, ev: l.ev.map(ev) })) };
    }
    /* The reverse: whatever was stored becomes a safe, playable groove. */
    _cleanGroove(s) {
      const n = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d), g = {};
      g.bpm = Math.round(clamp(n(s.bpm, 140), 60, 180)); g.key = mod(Math.round(n(s.key, 5)), 12);
      g.scale = has(Wub.SCALES, s.scale) ? s.scale : 'Minor';
      g.swing = clamp(n(s.swing, 0), 0, 0.35); g.beatMuted = s.beatMuted === true;
      g.kit = typeof s.kit === 'string' && has(Wub.PACKS, s.kit) ? s.kit : 'deep140';
      g.grid = this._emptyGrid(); g.drums = {};
      for (const r of Wub.ROWS) {
        if (isObj(s.grid) && Array.isArray(s.grid[r])) for (let i = 0; i < BAR; i++) g.grid[r][i] = clamp(n(s.grid[r][i], 0), 0, 1);
        const d = isObj(s.drums) && s.drums[r] && trySound(s.drums[r]);
        if (d) g.drums[r] = d;
      }
      g.layers = Array.from({ length: LAYERS }, (_, i) => {
        const l = this._emptyLayer(i), src = Array.isArray(s.layers) && s.layers[i];
        if (!isObj(src)) return l;
        l.name = cleanName(src.name, l.name, 24); l.muted = src.muted === true;
        for (const e of Array.isArray(src.ev) ? src.ev.slice(0, 2000) : []) {
          if (!isObj(e)) continue;
          const snd = e.s ? trySound(e.s) : this._base(e.pk, e.pad);
          if (!snd) continue;
          const o = { t: clamp(n(e.t, 0), 0, LOOP - 0.01), d: clamp(n(e.d, 1), 0.1, LOOP), s: snd, v: clamp(n(e.v, 0.9), 0, 1), pk: String(e.pk), pad: e.pad | 0 };
          if (Number.isFinite(e.deg)) o.deg = Math.round(clamp(e.deg, -40, 60));
          if (Number.isFinite(e.semi)) o.semi = Math.round(clamp(e.semi, -72, 72));
          l.ev.push(o);
        }
        return l;
      });
      return g;
    }

    _save() {
      const { lock, macros, decks, midiDeck } = this;
      // While the song plays, the groove being worked on is the one set aside.
      store.set(STORE.session, Object.assign({ v: 1, lock, macros, decks, midiDeck, over: this._over, armed: this._armed }, this._packGroove(this._run ? this._run.stash : this)));
    }
    hasSession() { const s = store.get(STORE.session); return isObj(s) && s.v === 1 && Array.isArray(s.layers); }

    restoreSession() {
      const s = store.get(STORE.session);
      if (!this.hasSession()) return false;
      const n = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
      if (this.playing) this._stop();
      this.lock = s.lock !== false;
      const pack = (id, d) => (typeof id === 'string' && has(Wub.PACKS, id) ? id : d);
      if (isObj(s.decks)) this.decks = { left: pack(s.decks.left, 'deep140'), right: pack(s.decks.right, 'wobble') };
      this.midiDeck = s.midiDeck === 'right' ? 'right' : 'left';
      this._over = {};
      if (isObj(s.over)) for (const k of Object.keys(s.over)) { const c = /^[a-z0-9]+:\d+$/.test(k) && trySound(s.over[k]); if (c) this._over[k] = c; }
      if (isObj(s.armed) && Number.isInteger(s.armed.pad) && pack(s.armed.pk)) this._armed = { pk: s.armed.pk, pad: s.armed.pad, deck: s.armed.deck === 'left' ? 'left' : 'right' };
      this._useGroove(this._cleanGroove(s));
      if (isObj(s.macros)) for (const m of Wub.MACROS) this.setMacro(m.id, n(s.macros[m.id], m.def));
      this._change('all');
      this._emit('sound', this.armed);
      return true;
    }
  }

  Core._test = { encodeWav, toInt16, cleanSound };
  Wub.Core = Core;
})();
