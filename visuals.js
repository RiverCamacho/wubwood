/* Wubwood visuals: a bioluminescent swamp at night (WebGL) and the creature that listens (2D canvas). */
(function () {
  'use strict';
  window.Wub = window.Wub || {};

  const HITS = 8;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = (dt, k) => 1 - Math.exp(-dt * k);          // frame-rate independent smoothing
  const mod360 = h => ((h % 360) + 360) % 360;

  function rgb(h, s, l) {
    h = mod360(h) / 30;
    const a = s * Math.min(l, 1 - l);
    const f = n => { const k = (n + h) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
    return [f(0), f(8), f(4)];
  }
  // Warm accents get a mint partner, cool accents get an amber one.
  const partner = h => (mod360(h) < 62 || mod360(h) > 320 ? 166 : 36);

  const VERT = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }';

  const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uT;
uniform float uBass;
uniform float uMid;
uniform float uHigh;
uniform vec3 uA;
uniform vec3 uB;
uniform vec4 uHit[${HITS}];
uniform vec3 uHitC[${HITS}];

float hash(vec2 p){
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p){
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7;
    a *= 0.5;
  }
  return v;
}

// Everything above the waterline. p.y = 0 is the water's edge.
vec3 scene(vec2 p){
  vec2 q = p * vec2(1.5, 2.3);
  vec2 w = vec2(fbm(q + vec2(0.0, uT * 0.050)),
                fbm(q + vec2(5.2, 1.3) - vec2(uT * 0.040, 0.0)));
  float f = fbm(q + 1.9 * w + vec2(uT * 0.030, 0.0));

  vec3 c = mix(vec3(0.010, 0.042, 0.034), vec3(0.006, 0.016, 0.018), clamp(p.y * 1.3, 0.0, 1.0));
  float low = exp(-p.y * 1.7);
  c += uA * smoothstep(0.34, 0.86, f) * (0.17 + 0.34 * uBass) * low;
  c += uB * w.x * w.x * w.y * (0.20 + 0.40 * uMid) * exp(-p.y * 0.9);
  // Bright veins where the fog folds over itself.
  float vein = 1.0 - abs(2.0 * f - 1.0);
  c += mix(uA, uB, w.y) * pow(clamp(vein, 0.0, 1.0), 14.0) * (0.05 + 0.16 * uBass);

  // Three rows of leaning trunks, far to near, with light catching their edges.
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float x = p.x * (5.4 - fi * 1.5) + fi * 17.3 + uT * (0.006 + 0.006 * fi);
    float id = floor(x);
    float r1 = hash(vec2(id, 3.0 + fi));
    float r2 = hash(vec2(id, 11.0 + fi));
    float lean = (noise(vec2(id * 3.1 + fi, p.y * 2.2)) - 0.5) * 0.20;
    float wid = 0.035 + 0.075 * r2 + 0.09 * exp(-p.y * 10.0);
    float d = abs(fract(x) - 0.5 - (r1 - 0.5) * 0.30 - lean) - wid;
    float tree = 1.0 - smoothstep(-0.014, 0.014, d);
    float keep = step(0.22, hash(vec2(id, 29.0 + fi)));
    vec3 bark = vec3(0.010, 0.034, 0.030) + uA * 0.045 * (1.0 - fi * 0.42) * low;
    c = mix(c, bark, tree * keep * (0.50 + 0.21 * fi));
    c += uA * exp(-abs(d) * 46.0) * keep * low * (0.030 + 0.110 * uBass);
  }

  // Glowing fungi along the bank.
  float mx = p.x * 7.0;
  float mi = floor(mx);
  float mr = hash(vec2(mi, 71.0));
  vec2 md = vec2((fract(mx) - 0.5 - (mr - 0.5) * 0.4) / 7.0, p.y - 0.018 - 0.085 * hash(vec2(mi, 5.0)));
  float edge = 1.0 - smoothstep(0.30, 0.50, abs(fract(mx) - 0.5));
  float pulse = 0.65 + 0.35 * sin(uT * 0.9 + mr * 6.283);
  c += uB * edge * step(0.38, mr) * (0.00016 / (dot(md, md) + 0.00022)) * pulse * (0.35 + 0.75 * uMid);

  // Canopy closing in overhead.
  float can = smoothstep(0.0, 0.34, p.y - 0.62 + 0.34 * fbm(vec2(p.x * 4.2, p.y * 3.0 + 9.0)));
  return c * (1.0 - 0.72 * can);
}

vec3 spores(vec2 p){
  vec3 c = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float s = 5.0 + fi * 4.0;
    vec2 q = p * s + vec2(sin(uT * 0.11 + fi * 2.0) * 0.7, -uT * (0.16 + 0.07 * fi));
    vec2 id = floor(q);
    float r = hash(id + fi * 37.0);
    vec2 o = 0.24 * vec2(sin(uT * 0.5 + r * 40.0), cos(uT * 0.4 + r * 70.0));
    vec2 d = fract(q) - 0.5 - o;
    float dd = dot(d, d);
    float tw = 0.45 + 0.55 * sin(uT * (0.6 + r) + r * 60.0);
    float g = (0.0016 / (dd + 0.0012)) * (1.0 - smoothstep(0.02, 0.065, dd));
    c += mix(uA, uB, step(0.55, fract(r * 7.0))) * g * step(0.52, r) * tw * (0.30 + 0.85 * uHigh) / (1.0 + fi * 0.35);
  }
  return c;
}

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  vec2 p = vec2((uv.x - 0.5) * asp, uv.y);
  // The whole swamp breathes in slightly with the bass.
  p = (p - vec2(0.0, 0.45)) * (1.0 - 0.018 * uBass) + vec2(0.0, 0.45);

  vec2 push = vec2(0.0);
  vec3 rings = vec3(0.0);
  for (int i = 0; i < ${HITS}; i++) {
    vec4 h = uHit[i];
    vec2 v = p - h.xy;
    float d = length(v);
    float k = (d - h.z) / (0.016 + 0.075 * h.z);
    float ring = exp(-k * k) * h.w;
    float halo = exp(-d * d * 26.0) * h.w * h.w;
    push += (v / max(d, 0.001)) * ring;
    rings += uHitC[i] * (ring * 0.42 + halo * 0.30);
  }
  p -= push * 0.035;

  const float shore = 0.27;
  float y = p.y - shore;
  float under = 1.0 - step(0.0, y);
  float depth = clamp(-y / shore, 0.0, 1.0);
  float rip = noise(vec2(p.x * 7.0 + uT * 0.12, y * 70.0 + uT * 0.9)) - 0.5;
  vec2 sp = vec2(p.x + under * rip * (0.022 + 0.075 * depth) * (1.0 + 0.8 * uBass), abs(y) * mix(1.0, 1.35, under));
  vec3 c = scene(sp);
  c = mix(c, c * mix(0.78, 0.34, depth) + vec3(0.000, 0.010, 0.010), under);
  c += uA * under * smoothstep(0.30, 0.50, rip) * (0.03 + 0.10 * uHigh) * (1.0 - depth);
  c += mix(uA, uB, 0.4) * exp(-abs(y) * 70.0) * (0.07 + 0.13 * uBass);

  c += spores(p);
  c += rings;

  vec2 vg = uv - 0.5;
  c *= 1.0 - 0.95 * dot(vg, vg);
  c = 1.0 - exp(-c * 1.45);
  c += (hash(gl_FragCoord.xy + fract(uT) * 61.0) - 0.5) / 170.0;
  gl_FragColor = vec4(clamp(c, 0.0, 0.86), 1.0);
}`;

  class Visuals {
    constructor(opts) {
      this.bg = opts.bg;
      this.eye = opts.eye;
      this.ex = this.eye ? this.eye.getContext('2d') : null;
      this.an = null;
      this.freq = null;
      this.bass = this.mid = this.high = 0;
      this.bands = new Float32Array(40);
      this.hue = 82;
      this.colA = rgb(82, 0.95, 0.55);
      this.colB = rgb(partner(82), 0.95, 0.58);
      this.playing = false;
      this.running = false;
      this.flow = 20;
      this.time = 0;
      this.last = 0;
      this.scale = 0.55;
      this.slow = 0;
      this.hits = [];
      this.nextHit = 0;
      for (let i = 0; i < HITS; i++) this.hits.push({ x: 0, y: 0, age: 99, s: 0, c: [0, 0, 0] });
      this.hitPos = new Float32Array(HITS * 4);
      this.hitCol = new Float32Array(HITS * 3);

      this.look = { x: 0, y: 0, tx: 0, ty: 0, next: 1.5 };
      this.blink = { t: -1, next: 3 };
      this.open = 0;
      this.tex = null; this.oldTex = null; this.texMix = 1;

      const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
      this.calm = !!(mq && mq.matches);
      if (mq && mq.addEventListener) mq.addEventListener('change', e => { this.calm = e.matches; });

      this._initBg();
      this._buildEyeArt(this.hue);
      this._resize = this._resize.bind(this);
      this._frame = this._frame.bind(this);
      window.addEventListener('resize', this._resize);
      if (window.ResizeObserver && this.eye) new ResizeObserver(this._resize).observe(this.eye);
      document.addEventListener('visibilitychange', () => { this.last = 0; this.slow = 0; });
      this._resize();
    }

    /* ---------- public ---------- */
    setAnalyser(node) {
      this.an = node;
      this.freq = node ? new Uint8Array(node.frequencyBinCount) : null;
    }

    setPlaying(on) { this.playing = !!on; }

    setHue(h) {
      h = mod360(+h || 0);
      if (Math.abs(h - this.hue) < 1) return;
      this.hue = h;
      this._buildEyeArt(h);
    }

    hit(x, y, hue, strength) {
      x = clamp(+x || 0, 0, 1); y = clamp(+y || 0, 0, 1);
      const s = clamp(strength == null ? 1 : +strength || 0, 0, 1.2) * (this.calm ? 0.35 : 1);
      const h = this.hits[this.nextHit];
      this.nextHit = (this.nextHit + 1) % HITS;
      h.x = x; h.y = y; h.age = 0; h.s = s;
      h.c = rgb(hue == null ? this.hue : hue, 0.95, 0.56);
      // The creature glances at whoever just played.
      if (this.eye && !this.calm) {
        const r = this.eye.getBoundingClientRect();
        const dx = x - (r.left + r.width / 2) / window.innerWidth, dy = y - (r.top + r.height / 2) / window.innerHeight;
        this.look.tx = clamp(dx * 1.5, -0.62, 0.62);
        this.look.ty = clamp(dy * 0.9, -0.3, 0.3);
        this.look.next = this.time + 0.9 + Math.random() * 0.8;
      }
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.last = 0;
      requestAnimationFrame(this._frame);
    }

    /* ---------- WebGL ---------- */
    _initBg() {
      if (!this.bg) return;
      let gl = null;
      try {
        const o = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' };
        gl = this.bg.getContext('webgl', o) || this.bg.getContext('experimental-webgl', o);
      } catch (e) { console.warn('Wubwood visuals: WebGL unavailable', e); }
      if (!gl) return this._fallback(false);
      this.gl = gl;
      this.bg.addEventListener('webglcontextlost', e => { e.preventDefault(); this.prog = null; });
      this.bg.addEventListener('webglcontextrestored', () => { if (!this._program()) this._fallback(true); });
      if (!this._program()) this._fallback(true);
    }

    _program() {
      const gl = this.gl;
      const make = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
          console.error('Wubwood visuals: shader failed to compile\n' + gl.getShaderInfoLog(s));
          return null;
        }
        return s;
      };
      const vs = make(gl.VERTEX_SHADER, VERT), fs = make(gl.FRAGMENT_SHADER, FRAG);
      if (!vs || !fs) return false;
      const p = gl.createProgram();
      gl.attachShader(p, vs); gl.attachShader(p, fs);
      gl.bindAttribLocation(p, 0, 'a');
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        if (gl.isContextLost()) return true;               // the restore event will rebuild it
        console.error('Wubwood visuals: shader failed to link\n' + gl.getProgramInfoLog(p));
        return false;
      }
      gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      this.u = {};
      for (const n of ['uRes', 'uT', 'uBass', 'uMid', 'uHigh', 'uA', 'uB']) this.u[n] = gl.getUniformLocation(p, n);
      this.u.uHit = gl.getUniformLocation(p, 'uHit[0]');
      this.u.uHitC = gl.getUniformLocation(p, 'uHitC[0]');
      this.prog = p;
      return true;
    }

    // A canvas that has held WebGL can't switch to 2D, so swap in a fresh one.
    _fallback(replace) {
      this.gl = null; this.prog = null;
      if (replace) {
        const fresh = this.bg.cloneNode(false);
        if (this.bg.parentNode) this.bg.replaceWith(fresh);
        this.bg = fresh;
      }
      this.b2 = this.bg.getContext('2d');
      if (this._resize) this._resize();
    }

    _resize() {
      if (this.bg) {
        const w = this.bg.clientWidth || window.innerWidth, h = this.bg.clientHeight || window.innerHeight;
        const k = this.gl ? Math.min(this.scale, 1100 / Math.max(w, 1)) : 0.25;
        const W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k));
        if (this.bg.width !== W || this.bg.height !== H) { this.bg.width = W; this.bg.height = H; }
      }
      if (this.eye) {
        const d = Math.min(2, window.devicePixelRatio || 1);
        const W = Math.round(this.eye.clientWidth * d), H = Math.round(this.eye.clientHeight * d);
        if (W && H && (this.eye.width !== W || this.eye.height !== H)) { this.eye.width = W; this.eye.height = H; }
      }
    }

    /* ---------- frame ---------- */
    _listen(dt) {
      let b = 0, m = 0, h = 0;
      const n = this.bands.length;
      if (this.an) {
        this.an.getByteFrequencyData(this.freq);
        const F = this.freq, hz = this.an.context.sampleRate / this.an.fftSize;
        const avg = (lo, hi) => {
          const i0 = Math.max(1, Math.round(lo / hz)), i1 = Math.min(F.length, Math.max(i0 + 1, Math.round(hi / hz)));
          let s = 0;
          for (let i = i0; i < i1; i++) s += F[i];
          return s / (i1 - i0) / 255;
        };
        b = clamp((avg(30, 150) - 0.35) * 1.65, 0, 1);
        m = clamp((avg(250, 2200) - 0.18) * 1.7, 0, 1);
        h = clamp((avg(3500, 11000) - 0.08) * 2.1, 0, 1);
        for (let i = 0; i < n; i++) {
          const lo = 38 * Math.pow(230, i / n), v = clamp((avg(lo, lo * 1.15) - 0.12) * 1.25, 0, 1);
          this.bands[i] += (v - this.bands[i]) * ease(dt, v > this.bands[i] ? 26 : 8);
        }
      } else for (let i = 0; i < n; i++) this.bands[i] *= 1 - ease(dt, 8);
      if (this.calm) { b *= 0.4; m *= 0.4; h *= 0.4; }
      // Rise quickly, settle slowly: movement without flicker.
      this.bass += (b - this.bass) * ease(dt, b > this.bass ? 15 : 5);
      this.mid += (m - this.mid) * ease(dt, m > this.mid ? 9 : 4);
      this.high += (h - this.high) * ease(dt, h > this.high ? 9 : 4);
    }

    _frame(now) {
      if (!this.running) return;
      requestAnimationFrame(this._frame);
      const raw = this.last ? (now - this.last) / 1000 : 1 / 60;
      this.last = now;
      const dt = clamp(raw, 0.001, 0.05);
      this.time += dt;
      this.flow += dt * (this.calm ? 0.2 : 0.7 + (this.playing ? 0.35 : 0) + this.mid * 0.7);
      if (this.flow > 3000) this.flow = 20;
      this._listen(dt);

      // Step the resolution down if this machine can't keep up.
      if (raw < 0.2) this.slow += (raw - this.slow) * 0.02;
      if (this.gl && !this.capped && this.slow > 0.024) {
        // Drop resolution only while it helps. If it doesn't, the screen itself is capped, so go back to sharp.
        if (this.tried && this.slow > this.tried * 0.92) { this.capped = true; this.scale = 0.55; this._resize(); }
        else if (this.scale > 0.3) { this.tried = this.slow; this.scale *= 0.7; this.slow = 0; this._resize(); }
      }

      const A = rgb(this.hue, 0.95, 0.52), B = rgb(partner(this.hue), 0.95, 0.56), k = ease(dt, 2.2);
      for (let i = 0; i < 3; i++) { this.colA[i] += (A[i] - this.colA[i]) * k; this.colB[i] += (B[i] - this.colB[i]) * k; }
      for (const h of this.hits) h.age += dt;

      if (this.gl) this._drawSwamp(); else if (this.b2) this._drawFallback();
      if (this.ex) this._drawEye(dt);
    }

    _drawSwamp() {
      const gl = this.gl, u = this.u;
      if (!this.prog || gl.isContextLost()) return;
      const W = this.bg.width, H = this.bg.height, asp = W / H;
      for (let i = 0; i < HITS; i++) {
        const h = this.hits[i], life = clamp(1 - h.age / 1.5, 0, 1);
        const rise = clamp(h.age / 0.05, 0, 1);
        this.hitPos.set([(h.x - 0.5) * asp, 1 - h.y, 0.02 + 0.62 * (1 - Math.exp(-h.age * 1.9)), h.s * life * life * rise], i * 4);
        this.hitCol.set(h.c, i * 3);
      }
      gl.viewport(0, 0, W, H);
      gl.uniform2f(u.uRes, W, H);
      gl.uniform1f(u.uT, this.flow);
      gl.uniform1f(u.uBass, this.bass);
      gl.uniform1f(u.uMid, this.mid);
      gl.uniform1f(u.uHigh, this.high);
      gl.uniform3fv(u.uA, this.colA);
      gl.uniform3fv(u.uB, this.colB);
      gl.uniform4fv(u.uHit, this.hitPos);
      gl.uniform3fv(u.uHitC, this.hitCol);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    _css(c, a) { return `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`; }

    _drawFallback() {
      const x = this.b2, W = this.bg.width, H = this.bg.height;
      x.globalCompositeOperation = 'source-over';
      x.fillStyle = '#07100d'; x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = 'lighter';
      const blob = (px, py, r, c, a) => {
        const g = x.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, this._css(c, a)); g.addColorStop(1, this._css(c, 0));
        x.fillStyle = g; x.fillRect(0, 0, W, H);
      };
      const t = this.flow * 0.2;
      blob(W * (0.3 + 0.1 * Math.sin(t)), H * 0.78, H * 0.8, this.colA, 0.13 + 0.16 * this.bass);
      blob(W * (0.72 + 0.1 * Math.cos(t * 0.8)), H * 0.7, H * 0.7, this.colB, 0.09 + 0.12 * this.mid);
      for (const h of this.hits) {
        const life = clamp(1 - h.age / 1.2, 0, 1);
        if (life > 0) blob(h.x * W, h.y * H, H * (0.08 + 0.3 * h.age), h.c, 0.4 * life * life * h.s);
      }
    }

    /* ---------- the creature ---------- */
    _buildEyeArt(hue) {
      const S = 512, c = document.createElement('canvas');
      c.width = c.height = S;
      const x = c.getContext('2d'), p = partner(hue), R = S / 2 - 6;
      x.translate(S / 2, S / 2);
      const g = x.createRadialGradient(0, 0, R * 0.1, 0, 0, R);
      g.addColorStop(0, `hsl(${p} 95% 66%)`);
      g.addColorStop(0.32, `hsl(${p} 90% 46%)`);
      g.addColorStop(0.6, `hsl(${hue} 88% 40%)`);
      g.addColorStop(0.88, `hsl(${hue} 80% 17%)`);
      g.addColorStop(1, '#03100c');
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill();
      x.save(); x.clip();
      // Fibres: fine, wavering strands running out from the pupil.
      x.lineCap = 'round';
      for (let i = 0; i < 420; i++) {
        const a = (i / 420) * TAU + (Math.random() - 0.5) * 0.03, r0 = R * (0.1 + Math.random() * 0.22), r1 = R * (0.55 + Math.random() * 0.42);
        const bend = a + (Math.random() - 0.5) * 0.16, light = Math.random() < 0.62;
        x.strokeStyle = light ? `hsla(${Math.random() < 0.5 ? p : hue} 100% ${62 + Math.random() * 22}% / ${0.10 + Math.random() * 0.28})` : `rgba(2,14,10,${0.15 + Math.random() * 0.35})`;
        x.lineWidth = 0.8 + Math.random() * 2.4;
        x.beginPath(); x.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        x.quadraticCurveTo(Math.cos(bend) * (r0 + r1) / 2, Math.sin(bend) * (r0 + r1) / 2, Math.cos(a) * r1, Math.sin(a) * r1);
        x.stroke();
      }
      // Flecks, like light through pond water.
      for (let i = 0; i < 70; i++) {
        const a = Math.random() * TAU, r = R * (0.35 + Math.random() * 0.5);
        x.fillStyle = `hsla(${Math.random() < 0.5 ? p : hue} 100% 78% / ${0.12 + Math.random() * 0.3})`;
        x.beginPath(); x.ellipse(Math.cos(a) * r, Math.sin(a) * r, 2 + Math.random() * 7, 1 + Math.random() * 2.5, a, 0, TAU); x.fill();
      }
      const v = x.createRadialGradient(0, 0, R * 0.7, 0, 0, R);
      v.addColorStop(0, 'rgba(2,10,8,0)'); v.addColorStop(1, 'rgba(2,10,8,.92)');
      x.fillStyle = v; x.fillRect(-R, -R, R * 2, R * 2);
      x.restore();

      const dot = (h) => {
        const d = document.createElement('canvas'); d.width = d.height = 48;
        const y = d.getContext('2d'), q = y.createRadialGradient(24, 24, 0, 24, 24, 24);
        q.addColorStop(0, `hsla(${h} 100% 88% / 1)`); q.addColorStop(0.18, `hsla(${h} 100% 62% / .75)`); q.addColorStop(1, `hsla(${h} 100% 50% / 0)`);
        y.fillStyle = q; y.fillRect(0, 0, 48, 48);
        return d;
      };
      this.oldTex = this.tex; this.tex = c; this.texMix = this.oldTex ? 0 : 1;
      this.dotA = dot(hue); this.dotB = dot(p);
    }

    // Point and outward normal on a lid curve. side: -1 upper, 1 lower.
    _lid(t, W, H, side) {
      const m = 1 - t, y1 = side * H * 1.34;
      const X = -W * m * m * m - W * 0.46 * 3 * m * m * t + W * 0.46 * 3 * m * t * t + W * t * t * t;
      const Y = y1 * 3 * m * t;
      const dx = 3 * m * m * (W * 0.54) + 6 * m * t * (W * 0.92) + 3 * t * t * (W * 0.54), dy = y1 * 3 * (1 - 2 * t);
      const l = Math.hypot(dx, dy) || 1;
      let nx = -dy / l, ny = dx / l;
      if (ny * side < 0) { nx = -nx; ny = -ny; }
      return [X, Y, nx, ny];
    }

    _drawEye(dt) {
      const x = this.ex, cw = this.eye.width, ch = this.eye.height;
      if (!cw || !ch) return;
      const t = this.time, L = this.look, calm = this.calm;

      // Attention: drift between resting points, or toward the last hit.
      if (t > L.next) {
        const rest = Math.random() < 0.45;
        L.tx = rest || calm ? 0 : (Math.random() - 0.5) * 0.9;
        L.ty = rest || calm ? 0 : (Math.random() - 0.5) * 0.36;
        L.next = t + 1.4 + Math.random() * 3;
      }
      L.x += (L.tx - L.x) * ease(dt, 9); L.y += (L.ty - L.y) * ease(dt, 9);

      const B = this.blink;
      if (B.t < 0 && t > B.next) B.t = 0;
      let shut = 0;
      if (B.t >= 0) {
        B.t += dt / 0.3;
        shut = Math.sin(clamp(B.t, 0, 1) * Math.PI);
        if (B.t >= 1) { B.t = -1; B.next = t + (Math.random() < 0.18 ? 0.25 : 2.8 + Math.random() * 5); }
      }
      const want = this.playing ? 0.86 + 0.14 * this.bass : 0.56 + 0.05 * Math.sin(t * 0.9);
      this.open += (want - this.open) * ease(dt, 4);
      const open = Math.max(0.03, this.open * (1 - shut * 0.97));

      const S = Math.min(ch, cw * 0.72) * 0.86, W = Math.min(cw * 0.36, S * 0.56), H = S * 0.29 * open, R = S * 0.245;
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, cw, ch);
      x.translate(cw / 2, ch / 2 + S * 0.05);
      x.lineCap = 'round';

      // Halo of swamp light behind the eye.
      const halo = x.createRadialGradient(0, 0, R * 0.4, 0, 0, S * 0.62);
      halo.addColorStop(0, this._css(this.colA, 0.16 + 0.22 * this.bass)); halo.addColorStop(1, this._css(this.colA, 0));
      x.fillStyle = halo; x.fillRect(-cw / 2, -ch / 2 - S * 0.05, cw, ch);

      // Lashes: glowing feelers, one per slice of the spectrum. Lows sit in the middle.
      x.globalCompositeOperation = 'lighter';
      const n = this.bands.length;
      for (const side of [-1, 1]) {
        const count = side < 0 ? 45 : 31, reach = side < 0 ? 0.2 : 0.14;
        for (let i = 0; i < count; i++) {
          const u = 0.05 + 0.9 * i / (count - 1), mid = Math.abs(u - 0.5) * 2;
          const v = this.bands[Math.min(n - 1, Math.floor(mid * n))];
          const [px, py, nx, ny] = this._lid(u, W, H, side);
          const sway = Math.sin(t * 1.3 + i * 0.55) * 0.10 + (u - 0.5) * 0.55;
          const len = S * (0.035 + reach * v * (1 - mid * 0.3) * (calm ? 0.5 : 1));
          const tx = px + (nx + sway) * len, ty = py + ny * len;
          const col = mid < 0.45 ? this.colB : this.colA;
          x.strokeStyle = this._css(col, 0.28 + 0.5 * v);
          x.lineWidth = S * (0.0045 + 0.005 * v);
          x.beginPath(); x.moveTo(px, py);
          x.quadraticCurveTo(px + nx * len * 0.65, py + ny * len * 0.65, tx, ty); x.stroke();
          const ds = S * (0.018 + 0.05 * v);
          x.drawImage(mid < 0.45 ? this.dotB : this.dotA, tx - ds / 2, ty - ds / 2, ds, ds);
        }
      }
      x.globalCompositeOperation = 'source-over';

      const almond = () => {
        x.beginPath(); x.moveTo(-W, 0);
        x.bezierCurveTo(-W * 0.46, -H * 1.34, W * 0.46, -H * 1.34, W, 0);
        x.bezierCurveTo(W * 0.46, H * 1.34, -W * 0.46, H * 1.34, -W, 0);
        x.closePath();
      };

      x.save();
      almond(); x.clip();
      const wet = x.createRadialGradient(0, 0, R * 0.6, 0, 0, W);
      wet.addColorStop(0, '#16382c'); wet.addColorStop(0.55, '#0b2019'); wet.addColorStop(1, '#030b08');
      x.fillStyle = wet; x.fillRect(-W, -S / 2, W * 2, S);
      // Fine veins from the corners.
      x.strokeStyle = this._css(this.colA, 0.13 + 0.14 * this.mid); x.lineWidth = S * 0.0035;
      for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) {
        x.beginPath(); x.moveTo(s * W, 0);
        x.bezierCurveTo(s * W * 0.85, i * S * 0.035, s * W * 0.7, i * S * 0.022 + Math.sin(i * 9) * S * 0.02, s * R * 1.05, i * S * 0.055);
        x.stroke();
      }

      // Iris.
      const ix = L.x * (W - R * 0.75), iy = L.y * S * 0.22;
      x.translate(ix, iy);
      const swell = R * (1 + 0.035 * this.bass);
      this.texMix = Math.min(1, this.texMix + dt * 2.2);
      if (this.oldTex && this.texMix < 1) x.drawImage(this.oldTex, -swell, -swell, swell * 2, swell * 2);
      x.globalAlpha = this.texMix;
      x.drawImage(this.tex, -swell, -swell, swell * 2, swell * 2);
      x.globalAlpha = 1;
      if (this.texMix >= 1) this.oldTex = null;

      // Slit pupil: opens up as the bass hits.
      const ph = swell * 0.84, pw = swell * (0.09 + 0.50 * this.bass);
      x.shadowColor = this._css(this.colB, 0.9); x.shadowBlur = S * 0.035;
      x.fillStyle = '#010403';
      x.beginPath(); x.moveTo(0, -ph);
      x.bezierCurveTo(pw * 1.3, -ph * 0.42, pw * 1.3, ph * 0.42, 0, ph);
      x.bezierCurveTo(-pw * 1.3, ph * 0.42, -pw * 1.3, -ph * 0.42, 0, -ph);
      x.fill();
      x.shadowBlur = 0; x.shadowColor = 'transparent';

      // Wet highlights stay put while the eye moves underneath.
      x.translate(-ix * 0.35, -iy * 0.35);
      x.fillStyle = 'rgba(236,255,246,.82)';
      x.beginPath(); x.ellipse(-R * 0.36, -R * 0.4, R * 0.15, R * 0.095, -0.6, 0, TAU); x.fill();
      x.fillStyle = 'rgba(236,255,246,.26)';
      x.beginPath(); x.ellipse(R * 0.36, R * 0.38, R * 0.075, R * 0.05, -0.6, 0, TAU); x.fill();
      x.restore();

      // Shadow cast by the upper lid, then the lid rims.
      x.save(); almond(); x.clip();
      const sh = x.createLinearGradient(0, -H, 0, H * 0.35);
      sh.addColorStop(0, 'rgba(1,6,4,.85)'); sh.addColorStop(1, 'rgba(1,6,4,0)');
      x.fillStyle = sh; x.fillRect(-W, -S / 2, W * 2, S);
      x.restore();
      almond();
      x.lineJoin = 'round';
      x.strokeStyle = '#04100c'; x.lineWidth = S * 0.028; x.stroke();
      x.strokeStyle = this._css(this.colA, 0.5 + 0.35 * this.bass); x.lineWidth = S * 0.007; x.stroke();
    }
  }

  window.Wub.Visuals = Visuals;
})();
