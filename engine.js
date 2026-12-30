/* Wubwood sound engine: every sound is synthesized live with Web Audio. No samples. */
(function () {
  'use strict';

  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const SCALES = {
    'Minor': [0, 2, 3, 5, 7, 8, 10],
    'Phrygian (dark)': [0, 1, 3, 5, 7, 8, 10],
    'Harmonic minor': [0, 2, 3, 5, 7, 8, 11],
    'Minor pentatonic': [0, 3, 5, 7, 10],
    'Dorian (hopeful)': [0, 2, 3, 5, 7, 9, 10],
    'Major': [0, 2, 4, 5, 7, 9, 11],
  };

  // First three resonances of spoken vowels, in Hz (adult voice).
  const VOWELS = {
    ee: [270, 2300, 3000], oo: [300, 870, 2250], ih: [400, 2000, 2550],
    eh: [530, 1850, 2500], uh: [640, 1200, 2400], ah: [660, 1700, 2400],
  };

  const DEF = {
    kick: { f0: 190, f1: 48, sweep: 0.045, dec: 0.32, click: 0.5, drive: 2, lvl: 0.95 },
    snare: { body: 195, bdec: 0.11, blvl: 0.7, noise: 0.6, nf: 2200, nq: 0.6, ndec: 0.16, clap: 0, drive: 1.5, lvl: 0.75, rv: 0.25, dl: 0 },
    hat: { dec: 0.05, hp: 8000, metal: 0.5, tone: 1, a: 0.001, lvl: 0.32, rv: 0.04, dl: 0 },
    perc: { f: 400, sweep: 1.6, st: 0.02, dec: 0.12, fm: 0, ratio: 1.4, noise: 0.1, nf: 2500, lvl: 0.55, rv: 0.2, dl: 0.1 },
    mallet: { base: 60, h2: 0.45, r2: 2, h3: 0.22, r3: 3.01, h4: 0, r4: 5.4, dec: 1.6, tick: 0.15, vib: 0, lvl: 0.38, rv: 0.5, dl: 0.35 },
    bass: {
      base: 24, oct: 1, wave: 'sawtooth', uni: 2, det: 12, ratio: 1, fm: 0, fmLfo: 0,
      ft: 'lowpass', cut: 420, q: 5, env: 0, envT: 0.1, depth: 1800, shape: 'wub', rates: [2],
      talk: 0, v1: 'oo', v2: 'ah', amp: 0, drive: 2.2, curve: 'tanh', sub: 0.75,
      a: 0.006, r: 0.08, lvl: 0.42, rv: 0.03, dl: 0.03, min: 1, glide: 0,
    },
    tone: {
      base: 60, wave: 'sawtooth', uni: 1, det: 8, cut: 2500, q: 0.8, env: 0, envT: 0.4, lr: 0.15, ld: 300,
      breath: 0, vib: 0, vr: 5.2, vd: 0.25, form: '', form2: '', a: 0.02, r: 0.3, lvl: 0.24, rv: 0.6, dl: 0.3, glide: 0, min: 0.5,
    },
    fx: {
      wave: 'sine', f0: 600, f1: 200, dur: 0.4, lr: 0, ld: 0, lw: 'sine', fm: 0, ratio: 1.5, osc: 1, noise: 0,
      nf0: 1500, nf1: 1500, nq: 1, rep: 1, repT: 0.08, repP: 0, repV: 0.85, a: 0.004, sus: 0, lvl: 0.35, rv: 0.4, dl: 0.35,
    },
  };

  class Engine {
    constructor(ctx) {
      this.ctx = ctx;
      this.bpm = 140;
      this.key = 5;
      this.scale = 'Minor';
      this.mono = {};
      this.active = new Set();
      this.notes = [];                                   // pitched notes that are sounding or about to
      this._curves = {};
      this._buildNoise();
      this._buildLfoWaves();
      this._buildBuses();
    }

    /* ---------- shared building blocks ---------- */
    _buildNoise() {
      const len = this.ctx.sampleRate * 2;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }

    _buildLfoWaves() {
      const N = 24, mk = fn => {
        const re = new Float32Array(N), im = new Float32Array(N);
        for (let n = 1; n < N; n++) fn(n, re, im);
        return this.ctx.createPeriodicWave(re, im);
      };
      this.lfoWaves = {
        wub: mk((n, re) => { if (n === 1) re[1] = 1; }),                 // starts open, closes, reopens
        yoy: mk((n, re) => { if (n === 1) re[1] = -1; }),                // starts closed, opens
        saw: mk((n, re, im) => { im[n] = 2 / (Math.PI * n); }),          // snaps open, falls shut
        ramp: mk((n, re, im) => { im[n] = -2 / (Math.PI * n); }),        // creeps open, snaps shut
        square: mk((n, re, im) => { if (n % 2) im[n] = 4 / (Math.PI * n); }),
      };
    }

    curve(kind, k) {
      const id = kind + k.toFixed(1);
      if (this._curves[id]) return this._curves[id];
      const n = 2048, c = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1)) * 2 - 1;
        if (kind === 'fold') c[i] = Math.sin(x * k * 1.6) * 0.9;
        else if (kind === 'crush') { const s = 7; c[i] = Math.round(Math.tanh(x * k) * s) / s; }
        else c[i] = Math.tanh(x * k) / Math.tanh(Math.max(1, k));
      }
      return (this._curves[id] = c);
    }

    _gain(v, to) { const g = this.ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }

    _const(v) { const c = this.ctx.createConstantSource(); c.offset.value = v; c.start(); return c; }

    _buildBuses() {
      const c = this.ctx;
      this.analyser = c.createAnalyser();
      this.analyser.fftSize = 2048;
      this.analyser.smoothingTimeConstant = 0.78;
      this.out = this._gain(1);
      this.out.connect(this.analyser);
      this.out.connect(c.destination);

      const clip = c.createWaveShaper();
      clip.curve = this.curve('tanh', 1);
      clip.connect(this.out);
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -10; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.14; comp.knee.value = 8;
      comp.connect(clip);
      this.master = this._gain(0.7, comp);

      this.drums = this._gain(1, this.master);
      this.duck = this._gain(1, this.master);
      this.subBus = this._gain(1, this.duck);

      // The Drive knob pushes synths into this shared distortion.
      this.driveOut = this._gain(1, this.duck);
      const sh = c.createWaveShaper(); sh.curve = this.curve('tanh', 3); sh.oversample = '2x';
      sh.connect(this.driveOut);
      this.synths = this._gain(0.33, sh);

      // Reverb: a generated room that darkens as it fades.
      const len = Math.floor(c.sampleRate * 3.4), ir = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch); let lp = 0;
        for (let i = 0; i < len; i++) {
          const x = i / len, a = 0.75 * Math.pow(1 - x, 1.5) + 0.03;
          lp += a * ((Math.random() * 2 - 1) - lp);
          d[i] = lp * Math.pow(1 - x, 3.2);
        }
      }
      const conv = c.createConvolver(); conv.buffer = ir;
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 220;
      this.revIn = this._gain(0.4, hp); hp.connect(conv); conv.connect(this._gain(0.9, this.duck));

      // Echo: bounces left and right in time with the beat.
      this.dlIn = this._gain(0.4);
      const pan = v => { const p = c.createStereoPanner(); p.pan.value = v; p.connect(this.duck); return p; };
      this.dA = c.createDelay(2); this.dB = c.createDelay(2);
      const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 1100; f1.Q.value = 0.4;
      this.dlFb = this._gain(0.5, this.dA);
      this.dlIn.connect(f1); f1.connect(this.dA); this.dA.connect(this.dB); this.dB.connect(this.dlFb);
      this.dA.connect(pan(-0.7)); this.dB.connect(pan(0.7));
      this.dA.connect(this._gain(0.25, this.revIn));

      // Live knobs. Every playing voice listens to these.
      this.mWob = this._const(0);
      this.mCut = this._const(0);
      this.mGrowl = this._const(1);
      this.mTalk = this._const(0);
      this.mVow = this._const(0);
      this.mBend = this._const(0);
      this.setBpm(this.bpm);
    }

    setBpm(b) {
      this.bpm = b;
      const t = this.ctx.currentTime, d = Math.min(1.9, (60 / b) * 0.75);
      this.dA.delayTime.setTargetAtTime(d, t, 0.05);
      this.dB.delayTime.setTargetAtTime(d, t, 0.05);
    }

    /* Knob values run 0..1 and arrive here by name. */
    setMacro(name, v) {
      const t = this.ctx.currentTime, set = (p, x, k = 0.02) => p.setTargetAtTime(x, t, k);
      if (name === 'wobble') {
        const mult = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4][Math.round(v * 7)];
        this.mWob.offset.setTargetAtTime(1200 * Math.log2(mult), t, 0.005);
      } else if (name === 'tone') set(this.mCut.offset, (v - 0.5) * 6000);
      else if (name === 'growl') set(this.mGrowl.offset, Math.pow(v * 2, 1.5));
      else if (name === 'talk') { set(this.mTalk.offset, v * 1.4); set(this.mVow.offset, (v - 0.3) * 500); }
      else if (name === 'drive') { set(this.synths.gain, 0.33 * Math.pow(7, v)); set(this.driveOut.gain, 1 / Math.pow(2.1, v)); }
      else if (name === 'space') set(this.revIn.gain, v * v * 1.7);
      else if (name === 'echo') { set(this.dlIn.gain, v * 1.1); set(this.dlFb.gain, 0.25 + v * 0.47); }
      else if (name === 'volume') set(this.master.gain, v * v * 1.1);
    }

    semis(deg) {
      const s = SCALES[this.scale], n = s.length, o = Math.floor(deg / n);
      return s[deg - o * n] + o * 12;
    }

    _notes(p, o) {
      const base = p.base + this.key;
      if (o.semi != null) {
        const ch = p.ch || [0];
        return ch.map(d => base + o.semi + this.semis(d) - this.semis(ch[0]));
      }
      const d = (o.deg != null ? o.deg : (p.deg || 0));
      return (p.ch || [0]).map(x => base + this.semis(d + x));
    }

    kickDuck(t, depth) {
      const g = this.duck.gain;
      g.cancelScheduledValues(t);
      g.setTargetAtTime(1 - depth, t, 0.004);
      g.setTargetAtTime(1, t + 0.06, 0.07);
    }

    /* ---------- playing ---------- */
    play(sound, opts) {
      const o = Object.assign({ time: this.ctx.currentTime, vel: 1, dur: null, src: 'live' }, opts);
      o.time = Math.max(o.time, this.ctx.currentTime);
      const p = Object.assign({}, DEF[sound.k], sound.p);
      const h = this['_' + sound.k](p, o) || { release() {} };
      if (sound.k === 'bass') this._track(this._notes(p, o).slice(0, 1), o.time, h, Infinity);
      else if (sound.k === 'tone') this._track(this._notes(p, o), o.time, h, Infinity);
      else if (sound.k === 'mallet') this._track(this._notes(p, o), o.time, h, o.time + p.dec * 0.5);
      return h;
    }

    /* Remembers which notes sound when, for anything that wants to draw them. */
    _track(midis, t, h, end) {
      if (this.notes.length > 160) this.sounding(this.ctx.currentTime - 1);
      for (const midi of midis) this.notes.push({ midi, t, h, end });
    }
    /* Notes sounding at a moment, lowest first: [{ midi, t }]. Forgets the ones that are over. */
    sounding(now) {
      this.notes = this.notes.filter(n => Math.min(n.end, n.h.end == null ? Infinity : n.h.end) > now);
      return this.notes.filter(n => n.t <= now).sort((a, b) => a.midi - b.midi);
    }

    _noise(t, stop) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuf; n.loop = true;
      n.start(t, Math.random() * 1.9); n.stop(stop);
      return n;
    }

    _osc(type, f, t, stop) {
      const o = this.ctx.createOscillator();
      o.type = type; o.frequency.value = f; o.start(t);
      if (stop) o.stop(stop);
      return o;
    }

    _filt(type, f, q) {
      const b = this.ctx.createBiquadFilter();
      b.type = type; b.frequency.value = clamp(f, 20, this.ctx.sampleRate * 0.45); b.Q.value = q;
      return b;
    }

    _sends(node, p) {
      if (p.rv > 0.001) node.connect(this._gain(p.rv, this.revIn));
      if (p.dl > 0.001) node.connect(this._gain(p.dl, this.dlIn));
    }

    _decay(param, v, t, dec) {
      param.setValueAtTime(v, t);
      param.exponentialRampToValueAtTime(0.0008, t + dec);
      param.linearRampToValueAtTime(0, t + dec + 0.01);
    }

    _shape(kind, k, over) {
      const s = this.ctx.createWaveShaper();
      s.curve = this.curve(kind, k); if (over) s.oversample = '2x';
      return s;
    }

    _kick(p, o) {
      const t = o.time, end = t + p.dec + 0.05;
      const g = this._gain(0), sh = this._shape('tanh', p.drive), out = this._gain(p.lvl * o.vel, this.drums);
      const osc = this._osc('sine', p.f0, t, end);
      osc.frequency.setValueAtTime(p.f0 * 1.6, t);
      osc.frequency.exponentialRampToValueAtTime(p.f0, t + 0.006);
      osc.frequency.exponentialRampToValueAtTime(p.f1, t + 0.006 + p.sweep);
      g.gain.setValueAtTime(1, t); g.gain.setValueAtTime(1, t + p.dec * 0.25);
      g.gain.exponentialRampToValueAtTime(0.001, t + p.dec);
      osc.connect(g); g.connect(sh); sh.connect(out);
      if (p.click > 0) {
        const n = this._noise(t, t + 0.03), nf = this._filt('bandpass', 4500, 0.7), ng = this._gain(0, out);
        this._decay(ng.gain, p.click, t, 0.014); n.connect(nf); nf.connect(ng);
      }
      this.kickDuck(t, 0.72 * o.vel);
      osc.onended = () => out.disconnect();
    }

    _snare(p, o) {
      const t = o.time, end = t + Math.max(p.bdec, p.ndec) + 0.3;
      const out = this._gain(p.lvl * o.vel, this.drums), sh = this._shape('tanh', p.drive);
      sh.connect(out); this._sends(out, p);
      if (p.blvl > 0.01) {
        const b = this._osc('triangle', p.body, t, t + p.bdec + 0.05), g = this._gain(0, sh);
        b.frequency.setValueAtTime(p.body * 2, t); b.frequency.exponentialRampToValueAtTime(p.body, t + 0.018);
        this._decay(g.gain, p.blvl, t, p.bdec); b.connect(g);
      }
      const n = this._noise(t, end), f = this._filt('bandpass', p.nf, p.nq), hp = this._filt('highpass', 500, 0.5), g = this._gain(0, sh);
      n.connect(f); f.connect(hp); hp.connect(g);
      const N = p.noise * 1.5;
      if (p.clap > 0.05) {
        // Several quick bursts, like hands landing slightly apart.
        for (let i = 0; i < 3; i++) {
          const s = t + i * 0.011 * (0.6 + p.clap);
          g.gain.setValueAtTime(N * 0.8, s); g.gain.exponentialRampToValueAtTime(N * 0.12, s + 0.009);
        }
        const s = t + 0.034 * (0.6 + p.clap) ; g.gain.setValueAtTime(N, s); g.gain.exponentialRampToValueAtTime(0.001, s + p.ndec);
      } else this._decay(g.gain, N, t, p.ndec);
      this.kickDuck(t, 0.3 * o.vel);
      n.onended = () => out.disconnect();
    }

    _hat(p, o) {
      const t = o.time, end = t + p.a + p.dec + 0.05;
      const out = this._gain(p.lvl * o.vel, this.drums), hp = this._filt('highpass', p.hp, 0.8), g = this._gain(0, out);
      this._sends(out, p);
      hp.connect(g);
      g.gain.setValueAtTime(0.0008, t); g.gain.exponentialRampToValueAtTime(1, t + p.a);
      g.gain.exponentialRampToValueAtTime(0.0008, t + p.a + p.dec);
      const n = this._noise(t, end); n.connect(this._gain((1 - p.metal) * 1.6, hp));
      if (p.metal > 0.03) {
        const mg = this._gain(p.metal * 0.45, hp);
        for (const r of [2, 3, 4.16, 5.43, 6.79, 8.21]) this._osc('square', 62 * r * 1.6 * p.tone, t, end).connect(mg);
      }
      n.onended = () => out.disconnect();
    }

    _perc(p, o) {
      const t = o.time, end = t + p.dec + 0.06, out = this._gain(p.lvl * o.vel, this.drums), g = this._gain(0, out);
      this._sends(out, p);
      const b = this._osc('sine', p.f, t, end);
      b.frequency.setValueAtTime(p.f * p.sweep, t); b.frequency.exponentialRampToValueAtTime(p.f, t + p.st);
      if (p.fm > 0) {
        const m = this._osc('sine', p.f * p.ratio, t, end), mg = this._gain(0, b.frequency);
        this._decay(mg.gain, p.f * p.fm, t, p.dec * 0.6); m.connect(mg);
      }
      this._decay(g.gain, 0.9, t, p.dec); b.connect(g);
      if (p.noise > 0.01) {
        const n = this._noise(t, t + 0.08), f = this._filt('bandpass', p.nf, 1), ng = this._gain(0, out);
        this._decay(ng.gain, p.noise * 1.5, t, 0.03); n.connect(f); f.connect(ng);
      }
      b.onended = () => out.disconnect();
    }

    _mallet(p, o) {
      const t = o.time, end = t + p.dec + 0.1, out = this._gain(p.lvl * o.vel, this.synths);
      this._sends(out, p);
      let last;
      for (const m of this._notes(p, o)) {
        const f = mtof(m);
        [[1, 1, 1], [p.r2, p.h2, 0.7], [p.r3, p.h3, 0.45], [p.r4, p.h4, 0.25]].forEach(([r, h, d]) => {
          if (h < 0.01 || f * r > 16000) return;
          const x = this._osc('sine', f * r, t, end), g = this._gain(0, out);
          this.mBend.connect(x.detune);
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(h * 0.7, t + 0.003);
          g.gain.exponentialRampToValueAtTime(0.0005, t + 0.003 + p.dec * d);
          x.connect(g);
          x.addEventListener('ended', () => { try { this.mBend.disconnect(x.detune); } catch (e) {} });
          if (r === 1) last = x;
        });
      }
      if (p.tick > 0) {
        const n = this._noise(t, t + 0.05), f = this._filt('bandpass', 3200, 1.2), g = this._gain(0, out);
        this._decay(g.gain, p.tick, t, 0.02); n.connect(f); f.connect(g);
      }
      last.addEventListener('ended', () => out.disconnect());
    }

    /* Shared wrapper for voices that hold until released. */
    _held(o, minBeats, rel, oscs, links, nodes, envs) {
      const minT = o.time + (o.min != null ? o.min : minBeats) * 60 / this.bpm, self = this;
      const h = {
        end: Infinity,
        release(at, fast) {
          const r = fast ? 0.012 : rel;
          let t = Math.max(at == null ? self.ctx.currentTime : at, self.ctx.currentTime);
          if (!fast) t = Math.max(t, o.dur != null ? 0 : minT);
          if (t >= h.end) return;
          h.end = t;
          for (const g of envs) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, r / 2.5); }
          for (const x of oscs) x.stop(t + r * 3 + 0.05);
        },
      };
      oscs[0].onended = () => {
        for (const [s, d] of links) { try { s.disconnect(d); } catch (e) {} }
        for (const n of nodes) n.disconnect();
        self.active.delete(h);
      };
      this.active.add(h);
      if (o.dur != null) h.release(o.time + o.dur);
      else for (const x of oscs) x.stop(o.time + 40);
      return h;
    }

    _bass(p, o) {
      const c = this.ctx, t = o.time, note = this._notes(p, o)[0], f = mtof(note), fo = f * Math.pow(2, p.oct), beat = 60 / this.bpm;
      const prev = this.mono[o.src];
      if (prev) prev.release(t, true);
      const oscs = [], links = [], link = (s, d) => { s.connect(d); links.push([s, d]); };
      const bus = this._gain(p.lvl * 0.8 * o.vel, this.synths), amp = this._gain(0, bus);
      const subOut = this._gain(p.sub * 0.42 * o.vel, this.subBus), subAmp = this._gain(0, subOut);
      this._sends(bus, p);

      // Wobble: an LFO locked to the song tempo. `rates` holds cycles per beat, one entry per beat.
      const lfo = c.createOscillator();
      lfo.setPeriodicWave(this.lfoWaves[p.shape] || this.lfoWaves.wub);
      const R = p.rates.length ? p.rates : [1];
      for (let i = 0; i < (R.length > 1 ? 64 : 1); i++) lfo.frequency.setValueAtTime(Math.max(0.01, R[i % R.length] / beat), t + i * beat);
      link(this.mWob, lfo.detune);
      lfo.start(t); oscs.push(lfo);

      // Oscillators, with FM for growl.
      const src = this._gain(1);
      const mod = this._osc('sine', fo * p.ratio, t), vca = this._gain(0), fmG = this._gain(fo * p.fm, vca);
      mod.connect(fmG); link(this.mGrowl, vca.gain); oscs.push(mod);
      if (p.fmLfo) lfo.connect(this._gain(p.fmLfo, vca.gain));
      link(this.mBend, mod.detune);
      const N = Math.round(clamp(p.uni, 1, 5));
      for (let i = 0; i < N; i++) {
        const x = this._osc(p.wave, fo, t);
        x.detune.value = N > 1 ? (i / (N - 1) - 0.5) * 2 * p.det : 0;
        if (p.glide) { x.frequency.setValueAtTime(fo * p.glide, t); x.frequency.exponentialRampToValueAtTime(fo, t + 0.09); }
        vca.connect(x.frequency); link(this.mBend, x.detune);
        x.connect(this._gain(0.8 / Math.sqrt(N), src)); oscs.push(x);
      }

      // Main filter, opened and closed by the wobble.
      const flt = this._filt(p.ft, p.cut, p.q), mix = this._gain(1);
      lfo.connect(this._gain(p.depth, flt.detune)); link(this.mCut, flt.detune);
      if (p.env) { flt.detune.setValueAtTime(p.env, t); flt.detune.setTargetAtTime(0, t, p.envT); }
      src.connect(flt); flt.connect(this._gain(1 - clamp(p.talk, 0, 1) * 0.65, mix));

      // Vowel filters that slide between two mouth shapes, so the bass "talks".
      const talk = this._gain(p.talk * 2.2, mix); link(this.mTalk, talk.gain);
      const A = VOWELS[p.v1] || VOWELS.oo, B = VOWELS[p.v2] || VOWELS.ah;
      [0, 1, 2].forEach(i => {
        const bp = this._filt('bandpass', Math.sqrt(A[i] * B[i]), [5, 9, 11][i]);
        lfo.connect(this._gain(600 * Math.log2(B[i] / A[i]), bp.detune)); link(this.mVow, bp.detune);
        src.connect(bp); bp.connect(this._gain([1.6, 1.3, 0.7][i], talk));
      });

      const sh = this._shape(p.curve, p.drive, true), hp = this._filt('highpass', p.sub > 0.3 ? 95 : 35, 0.6);
      mix.connect(this._gain(0.6, sh)); sh.connect(hp);
      if (p.amp > 0) {
        const chop = this._gain(1 - p.amp / 2, amp); lfo.connect(this._gain(p.amp / 2, chop.gain)); hp.connect(chop);
      } else hp.connect(amp);

      // Clean sub underneath, with a touch of warmth so small speakers hint at it.
      const s = this._osc('sine', f, t), ss = this._shape('tanh', 1.6);
      if (p.glide) { s.frequency.setValueAtTime(f * p.glide, t); s.frequency.exponentialRampToValueAtTime(f, t + 0.09); }
      link(this.mBend, s.detune); s.connect(ss); oscs.push(s);
      if (p.amp > 0.75) { // rolling basses pulse all the way down
        const sc = this._gain(1 - p.amp / 2, subAmp); lfo.connect(this._gain(p.amp / 2, sc.gain)); ss.connect(sc);
      } else ss.connect(subAmp);

      for (const g of [amp, subAmp]) { g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(1, t, p.a / 2.5); }
      return (this.mono[o.src] = this._held(o, p.min, p.r, oscs, links, [bus, subOut], [amp, subAmp]));
    }

    _tone(p, o) {
      const t = o.time, oscs = [], links = [], link = (s, d) => { s.connect(d); links.push([s, d]); };
      const notes = this._notes(p, o), out = this._gain(p.lvl * o.vel / Math.sqrt(notes.length), this.synths), amp = this._gain(0, out);
      this._sends(out, p);
      const flt = this._filt('lowpass', p.cut, p.q), slow = this._osc('sine', p.lr, t);
      oscs.push(slow);
      slow.connect(this._gain(p.ld, flt.detune)); link(this.mCut, flt.detune);
      if (p.env) { flt.detune.setValueAtTime(p.env, t); flt.detune.setTargetAtTime(0, t, p.envT); }
      let vg = null;
      if (p.vib > 0) {
        const v = this._osc('sine', p.vr, t); vg = this._gain(0); v.connect(vg); oscs.push(v);
        vg.gain.setValueAtTime(0, t); vg.gain.setTargetAtTime(p.vib, t + p.vd, 0.15);
      }
      const src = this._gain(1);
      for (const m of notes) {
        const f = mtof(m), N = Math.round(clamp(p.uni, 1, 4));
        for (let i = 0; i < N; i++) {
          const x = this._osc(p.wave, f, t);
          x.detune.value = N > 1 ? (i / (N - 1) - 0.5) * 2 * p.det : 0;
          if (p.glide) { x.frequency.setValueAtTime(f * p.glide, t); x.frequency.exponentialRampToValueAtTime(f, t + 0.12); }
          if (vg) vg.connect(x.detune);
          link(this.mBend, x.detune);
          x.connect(this._gain(0.8 / Math.sqrt(N), src)); oscs.push(x);
        }
      }
      if (p.breath > 0) {
        const n = this.ctx.createBufferSource(); n.buffer = this.noiseBuf; n.loop = true; n.start(t, Math.random());
        const bf = this._filt('bandpass', mtof(notes[0]) * 2, 3); n.connect(bf); bf.connect(this._gain(p.breath * 2, src)); oscs.push(n);
      }
      if (p.form) {
        const A = VOWELS[p.form], B = VOWELS[p.form2] || A;
        A.forEach((fq, i) => {
          const bp = this._filt('bandpass', Math.sqrt(fq * B[i]), [4, 8, 10][i]);
          slow.connect(this._gain(600 * Math.log2(B[i] / fq), bp.detune)); link(this.mVow, bp.detune);
          src.connect(bp); bp.connect(this._gain([2.4, 1.8, 1][i], flt));
        });
      } else src.connect(flt);
      flt.connect(amp);
      amp.gain.setValueAtTime(0, t); amp.gain.setTargetAtTime(1, t, p.a / 2.5);
      return this._held(o, p.min, p.r, oscs, links, [out], [amp]);
    }

    _fx(p, o) {
      const shift = o.semi != null ? Math.pow(2, o.semi / 12) : (o.deg ? Math.pow(2, this.semis(o.deg) / 12) : 1);
      const reps = Math.round(clamp(p.rep, 1, 16)), all = [];
      const master = this._gain(p.lvl * o.vel, this.synths);
      this._sends(master, p);
      for (let i = 0; i < reps; i++) {
        const t = o.time + i * p.repT, end = t + p.dur + 0.06, mul = shift * Math.pow(2, i * p.repP / 1200), g = this._gain(0, master), v = Math.pow(p.repV, i);
        g.gain.setValueAtTime(0.0008, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(p.a, p.dur * 0.9));
        if (p.sus) { g.gain.setValueAtTime(v, t + Math.max(p.a, p.dur * 0.75)); g.gain.linearRampToValueAtTime(0, t + p.dur); }
        else g.gain.exponentialRampToValueAtTime(0.0008, t + p.dur);
        if (p.osc > 0.01) {
          const x = this._osc(p.wave, p.f0, t, end);
          x.frequency.setValueAtTime(clamp(p.f0 * mul, 12, 18000), t);
          x.frequency.exponentialRampToValueAtTime(clamp(p.f1 * mul, 12, 18000), t + p.dur);
          if (p.ld) { const l = this._osc(p.lw, p.lr, t, end); l.connect(this._gain(p.ld, x.detune)); all.push(l); }
          if (p.fm) { const m = this._osc('sine', p.f0 * mul * p.ratio, t, end); m.connect(this._gain(p.f0 * mul * p.fm, x.frequency)); all.push(m); }
          x.connect(this._gain(p.osc * 0.8, g)); all.push(x);
        }
        if (p.noise > 0.01) {
          const n = this._noise(t, end), f = this._filt('bandpass', p.nf0, p.nq);
          f.frequency.setValueAtTime(clamp(p.nf0, 30, 18000), t); f.frequency.exponentialRampToValueAtTime(clamp(p.nf1, 30, 18000), t + p.dur);
          if (p.ld && p.osc <= 0.01) { const l = this._osc(p.lw, p.lr, t, end); l.connect(this._gain(p.ld, f.detune)); all.push(l); }
          n.connect(f); f.connect(this._gain(p.noise * (1 + p.nq * 0.35), g)); all.push(n);
        }
        if (i === reps - 1) all[all.length - 1].onended = () => master.disconnect();
      }
      return {
        release: (at, fast) => {
          if (!fast) return;
          master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
          for (const x of all) { try { x.stop(this.ctx.currentTime + 0.15); } catch (e) {} }
        },
      };
    }

    click(t, hi) {
      const x = this._osc('sine', hi ? 1500 : 1000, t, t + 0.06), g = this._gain(0, this.out);
      this._decay(g.gain, 0.25, t, 0.04); x.connect(g);
    }

    panic() {
      for (const h of [...this.active]) h.release(this.ctx.currentTime, true);
      this.mono = {};
    }

    /* ---------- mutate: a new sound from an old one ---------- */
    static mutate(sound, amount = 0.45) {
      const LIM = {
        f0: [30, 9000], f1: [25, 9000], sweep: [0.01, 4], dec: [0.02, 3], click: [0, 1], drive: [1, 9], body: [120, 400], bdec: [0.04, 0.3],
        nf: [400, 9000], ndec: [0.04, 0.5], hp: [3000, 12000], metal: [0, 1], tone: [0.5, 2], f: [80, 3000], fm: [0, 6], ratio: [0.25, 7],
        cut: [120, 6000], q: [0.4, 14], env: [-3000, 4200], envT: [0.02, 0.6], depth: [300, 3600], talk: [0, 1], amp: [0, 1], det: [2, 45], fmLfo: [-2, 2],
        sub: [0.3, 1], h2: [0, 0.8], h3: [0, 0.6], h4: [0, 0.4], r3: [2.5, 4.2], r4: [4, 9], breath: [0, 0.8], vib: [0, 60], ld: [0, 3000], lr: [0.05, 40],
        nf0: [80, 12000], nf1: [80, 12000], noise: [0, 1], dur: [0.05, 8], repT: [0.02, 0.3], repP: [-500, 500], uni: [1, 4],
      };
      const p = Object.assign({}, DEF[sound.k], sound.p), pick = a => a[Math.floor(Math.random() * a.length)];
      const held = sound.k === 'tone' || sound.k === 'bass';
      for (const key of Object.keys(LIM)) {
        if (typeof p[key] !== 'number' || Math.random() < 0.35) continue;
        const [lo, hi] = LIM[key], v = p[key] * Math.pow(2, (Math.random() * 2 - 1) * amount * 2) + (p[key] === 0 && Math.random() < 0.3 ? Math.random() * Math.min(1, hi) * amount : 0);
        p[key] = +clamp(v, lo, hi).toFixed(4);
      }
      if (sound.k === 'bass') {
        if (Math.random() < 0.6) p.shape = pick(['wub', 'yoy', 'saw', 'ramp', 'square']);
        if (Math.random() < 0.6) p.rates = pick([[1], [2], [3], [4], [2, 3], [1, 2, 3, 4], [4, 2, 3, 2], [3, 3, 2, 4], [2, 2, 6, 3], [6, 3], [1, 4]]);
        if (Math.random() < 0.4) p.wave = pick(['sawtooth', 'square', 'triangle']);
        if (Math.random() < 0.35) p.curve = pick(['tanh', 'fold', 'crush']);
        if (Math.random() < 0.6) { p.v1 = pick(Object.keys(VOWELS)); p.v2 = pick(Object.keys(VOWELS)); }
      }
      if ((sound.k === 'fx' || held) && sound.k !== 'bass' && Math.random() < 0.3) p.wave = pick(['sine', 'triangle', 'sawtooth', 'square']);
      return { n: sound.n, k: sound.k, p, mut: true };
    }
  }

  window.Wub = { Engine, SCALES, VOWELS, DEF, clamp, mtof };
})();
