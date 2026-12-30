/* Wubwood interface. All names go in with textContent, since shared packs are untrusted. */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const W = window.Wub, SIDES = ['left', 'right'];
  const KEYS = {
    left: ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'Digit1', 'Digit2', 'Digit3', 'Digit4'],
    right: ['KeyM', 'Comma', 'Period', 'Slash', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'Digit7', 'Digit8', 'Digit9', 'Digit0'],
  };
  const CAP = { Comma: ',', Period: '.', Slash: '/', Semicolon: ';' };
  const capOf = c => CAP[c] || c.replace(/^(Key|Digit)/, '');
  const NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const MOOD = { 'Minor': 'Minor (moody)', 'Major': 'Major (happy)', 'Harmonic minor': 'Harmonic minor (mystic)', 'Minor pentatonic': 'Pentatonic (easiest)' };

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
  const opt = (v, t) => { const o = el('option', '', t); o.value = v; return o; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let core, visuals = { setAnalyser() {}, hit() {}, setHue() {}, setPlaying() {}, start() {} };
  let mapMode = false, dirty = false, pointerLast = true, recT0 = 0, recTimer = 0, takeUrl = '';
  const held = new Set();      // sources currently holding a pad or key
  const pads = { left: [], right: [] }, cells = {}, knobs = {}, layerEls = [], pianoEls = {};

  function toast(msg) {
    const t = el('div', 'toast', msg), box = $('#toasts');
    box.append(t);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => t.remove(), 3600);
  }

  /* ---------- build ---------- */
  function buildDecks() {
    for (const side of SIDES) {
      const root = $(`.deck[data-deck="${side}"]`), head = el('div', 'dhead'), sel = el('select');
      sel.setAttribute('aria-label', side === 'left' ? 'Left sound pack' : 'Right sound pack');
      for (const id of W.PACK_ORDER) if (id === 'mine' || W.PACKS[id]) sel.append(opt(id, id === 'mine' ? 'My Pack' : W.PACKS[id].name));
      sel.addEventListener('change', () => core.setDeck(side, sel.value));
      head.append(sel, el('span', 'blurb'), el('span', 'midi-here', 'MIDI pads'));
      const grid = el('div', 'pads');
      for (const row of [3, 2, 1, 0]) for (let c = 0; c < 4; c++) grid.append(makePad(side, row * 4 + c));
      root.append(head, grid);
    }
  }

  function makePad(side, i) {
    const b = el('button', 'pad'), src = 'p-' + side + i + '-';
    b.dataset.deck = side; b.dataset.pad = i;
    const glow = el('i', 'glow'), nm = el('span', 'nm');
    b.append(glow, el('span', 'kc', capOf(KEYS[side][i])), nm);
    const up = e => letGo(src + e.pointerId);
    b.addEventListener('pointerdown', e => {
      if (e.button) return;
      try { b.setPointerCapture(e.pointerId); } catch (x) { /* pointer already gone */ }
      press(src + e.pointerId, side, i);
    });
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
    b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('keydown', e => {
      if (e.code !== 'Enter' && e.code !== 'Space') return;
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) press('f-' + e.code, side, i);
    });
    b.addEventListener('keyup', e => { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); letGo('f-' + e.code); } });
    b.addEventListener('blur', () => { letGo('f-Enter'); letGo('f-Space'); });
    pads[side][i] = { b, glow, nm };
    return b;
  }

  function press(src, side, i) { letGo(src); held.add(src); core.trigger(side, i, 1, src); }
  function pressNote(src, m) { letGo(src); held.add(src); core.noteOn(m, 0.9, src); }
  function letGo(src) { if (held.delete(src)) (src[0] === 'n' ? core.noteOff(src) : core.release(src)); }
  function letGoAll() { for (const s of [...held]) letGo(s); $$('.pad.held').forEach(p => p.classList.remove('held')); $$('.pk.down').forEach(p => p.classList.remove('down')); }

  const HELP = {
    wobble: 'How fast the bass wobbles', growl: 'How nasty the bass gets', tone: 'Dark to bright', talk: 'Makes the bass sound like a mouth',
    drive: 'Crunch and heat', space: 'Size of the room', echo: 'Repeats in time with the beat', volume: 'How loud everything is',
  };
  const showVal = (id, v) => id === 'wobble' ? '×' + ['¼', '½', '¾', '1', '1½', '2', '3', '4'][Math.round(v * 7)] : id === 'tone' ? (v < 0.48 ? 'dark' : v > 0.52 ? 'bright' : 'even') : Math.round(v * 100) + '%';

  function buildKnobs() {
    for (const m of W.MACROS) {
      const k = el('div', 'knob'), dial = el('div', 'dial'), val = el('span');
      dial.append(el('i')); k.append(dial, el('b', '', m.label), val);
      k.dataset.macro = m.id; k.tabIndex = 0; k.title = (HELP[m.id] || m.label) + '. Drag up or down, double-click to reset.';
      k.setAttribute('role', 'slider'); k.setAttribute('aria-label', m.label);
      k.setAttribute('aria-valuemin', 0); k.setAttribute('aria-valuemax', 100);
      const step = m.id === 'wobble' ? 1 / 7 : 0.04, set = v => core.setMacro(m.id, Math.min(1, Math.max(0, v))), get = () => core.macros[m.id];
      let drag = null, wheel = 0;
      k.addEventListener('pointerdown', e => { if (e.button) return; try { k.setPointerCapture(e.pointerId); } catch (x) { /* gone */ } drag = { id: e.pointerId, y: e.clientY, v: get() }; });
      k.addEventListener('pointermove', e => { if (drag && drag.id === e.pointerId) set(drag.v + (drag.y - e.clientY) / (e.shiftKey ? 600 : 150)); });
      const end = () => { drag = null; };
      k.addEventListener('pointerup', end); k.addEventListener('pointercancel', end); k.addEventListener('lostpointercapture', end);
      k.addEventListener('dblclick', () => set(m.def));
      k.addEventListener('wheel', e => {
        e.preventDefault(); wheel -= e.deltaY;
        const unit = m.id === 'wobble' ? 40 : 8;
        if (Math.abs(wheel) >= unit) { set(get() + Math.sign(wheel) * (m.id === 'wobble' ? step : step / 2)); wheel = 0; }
      }, { passive: false });
      k.addEventListener('keydown', e => {
        const d = { ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step, PageUp: step * 4, PageDown: -step * 4 }[e.key];
        if (d) set(get() + d); else if (e.key === 'Home') set(0); else if (e.key === 'End') set(1); else return;
        e.preventDefault();
      });
      knobs[m.id] = { k, val };
      $('#knobs').append(k);
    }
  }

  function buildGrid() {
    let paint = null;
    W.ROWS.forEach((row, r) => {
      const line = el('div', 'grow-row'); line.append(el('span', '', W.ROW_NAMES[r])); cells[row] = [];
      for (let s = 0; s < 16; s++) {
        const c = el('button', 'cell' + (s % 4 ? '' : ' beat1'));
        c.dataset.row = row; c.dataset.step = s; c.setAttribute('aria-label', `${W.ROW_NAMES[r]}, step ${s + 1}`);
        const flip = () => { const v = core.grid[row][s] > 0 ? 0 : 0.85; dirty = true; core.setCell(row, s, v); return v; };
        c.addEventListener('pointerdown', e => { if (e.button) return; const v = flip(); if (e.pointerType === 'mouse') paint = v; });
        c.addEventListener('pointerenter', () => { if (paint != null && core.grid[row][s] > 0 !== paint > 0) core.setCell(row, s, paint); });
        c.addEventListener('click', e => { if (e.detail === 0) flip(); });   // keyboard only
        line.append(c); cells[row].push(c);
      }
      $('#grid').append(line);
    });
    const stop = () => { paint = null; };
    window.addEventListener('pointerup', stop); window.addEventListener('pointercancel', stop); window.addEventListener('blur', stop);
  }

  function buildLayers() {
    for (let i = 0; i < 5; i++) {
      const row = el('div', 'layer'), rec = el('button', 'rec'), ln = el('span', 'ln'), lane = el('div', 'lane'), mute = el('button', 'btn small mute', 'Mute'), undo = el('button', 'btn small quiet', 'Undo'), clr = el('button', 'btn small quiet', 'Clear');
      row.dataset.layer = i;
      rec.setAttribute('aria-label', `Record loop ${i + 1}`); rec.title = 'Record this loop';
      mute.setAttribute('aria-label', `Mute loop ${i + 1}`); undo.setAttribute('aria-label', `Undo in loop ${i + 1}`); clr.setAttribute('aria-label', `Clear loop ${i + 1}`);
      rec.addEventListener('click', () => { dirty = true; core.toggleRec(i); });
      mute.addEventListener('click', () => core.toggleMute(i));
      undo.addEventListener('click', () => core.undoLayer(i));
      clr.addEventListener('click', () => core.clearLayer(i));
      row.append(rec, ln, lane, mute, undo, clr);
      layerEls.push({ row, rec, ln, lane, mute, undo, clr });
      $('#layers').append(row);
    }
  }

  function buildPiano() {
    const root = $('#piano'), lo = 48, hi = 84, black = [1, 3, 6, 8, 10], isB = m => black.includes(m % 12);
    let whites = 0, x = 0;
    for (let m = lo; m <= hi; m++) if (!isB(m)) whites++;
    const w = 100 / whites;
    for (let m = lo; m <= hi; m++) {
      const b = isB(m), k = el('button', 'pk ' + (b ? 'b' : 'w'));
      k.dataset.note = m; k.tabIndex = -1; k.setAttribute('aria-label', NOTE[m % 12] + (Math.floor(m / 12) - 1));
      k.style.width = (b ? w * 0.62 : w) + '%'; k.style.left = (b ? x - w * 0.31 : x) + '%';
      if (!b) x += w;
      pianoEls[m] = k; root.append(k);
    }
    const down = new Map(), at = e => { const t = document.elementFromPoint(e.clientX, e.clientY), k = t && t.closest('.pk'); return k ? +k.dataset.note : null; };
    root.addEventListener('pointerdown', e => {
      if (e.button) return;
      const m = at(e); if (m == null) return;
      try { root.setPointerCapture(e.pointerId); } catch (x2) { /* gone */ }
      down.set(e.pointerId, m); pressNote('n' + e.pointerId, m);
    });
    root.addEventListener('pointermove', e => {
      if (!down.has(e.pointerId)) return;
      const m = at(e); if (m == null || m === down.get(e.pointerId)) return;
      down.set(e.pointerId, m); pressNote('n' + e.pointerId, m);
    });
    const up = e => { if (down.delete(e.pointerId)) letGo('n' + e.pointerId); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => root.addEventListener(n, up));
  }

  /* ---------- refresh from core state ---------- */
  function hueOf(side, i) { const p = W.PACKS[core.decks[side]]; return ((p ? p.hue : 160) + Math.floor(i / 4) * 12) % 360; }

  function drawDecks() {
    for (const side of SIDES) {
      const id = core.decks[side], pack = W.PACKS[id], root = $(`.deck[data-deck="${side}"]`);
      $('select', root).value = id;
      $('.blurb', root).textContent = pack && pack.blurb ? pack.blurb : 'Sounds you keep show up here';
      $('.midi-here', root).hidden = !(core.midi.state === 'ready' && core.midi.devices.length && core.midiDeck === side);
      pads[side].forEach((p, i) => {
        const s = core.sound(side, i), a = core.armed;
        p.nm.textContent = s ? s.n : 'empty';
        p.b.classList.toggle('empty', !s);
        p.b.classList.toggle('armed', !!(s && a && a.deck === side && a.pad === i && a.sound && a.sound.n === s.n));
        p.b.style.setProperty('--h', hueOf(side, i));
        p.b.setAttribute('aria-label', (s ? s.n : 'Empty pad') + ', key ' + capOf(KEYS[side][i]));
      });
    }
    const p = W.PACKS[core.decks.right] || W.PACKS[core.decks.left];
    if (p) visuals.setHue(p.hue);
  }

  function drawSound() {
    const a = core.shaping, s = a && a.sound, k = core.armed && core.armed.sound;
    $('#keys-name').textContent = k ? k.n : 'nothing yet';
    $('#armed-name').textContent = s ? s.n + (s.mut ? ' (mutated)' : '') : 'Nothing yet';
    $('#mutate').disabled = $('#keep').disabled = !s;
    $('#reset').disabled = !(s && s.mut);
    $('#unkeep').hidden = !(a && a.deck && core.decks[a.deck] === 'mine' && core.sound(a.deck, a.pad));
  }

  function drawTransport() {
    $('#play').classList.toggle('on', core.playing); $('#play .lbl').textContent = core.playing ? 'Stop' : 'Play';
    visuals.setPlaying(core.playing);
    if (!core.playing) { $$('.cell.now').forEach(c => c.classList.remove('now')); $('#layers').style.setProperty('--p', 0); $('#count').textContent = ''; }
  }

  function drawTempo() {
    if (document.activeElement !== $('#bpm')) $('#bpm').value = Math.round(core.bpm);
    $('#swing').value = core.swing;
  }

  function drawKey() {
    $('#key').value = core.key; $('#scale').value = core.scale; $('#lock').checked = core.lock;
    const sc = W.SCALES[core.scale] || [];
    for (const m in pianoEls) { const d = (m - core.key + 120) % 12; pianoEls[m].classList.toggle('in', sc.includes(d)); pianoEls[m].classList.toggle('root', d === 0); }
  }

  function drawGrid() {
    $('#kit').value = core.kit;
    for (const r of W.ROWS) cells[r].forEach((c, s) => {
      const v = core.grid[r][s] || 0;
      c.style.setProperty('--vel', v ? 0.35 + v * 0.65 : 0); c.setAttribute('aria-pressed', v > 0);
    });
    $('#beat-mute').setAttribute('aria-pressed', !!core.beatMuted); $('#beat-mute').textContent = core.beatMuted ? 'Unmute beat' : 'Mute beat';
    $('#grid').style.opacity = core.beatMuted ? 0.45 : 1;
  }

  function drawLayers() {
    core.layers.forEach((l, i) => {
      const e = layerEls[i], name = l.name || 'Loop ' + (i + 1);
      e.ln.textContent = name; e.ln.title = name;
      e.row.classList.toggle('muted', !!l.muted);
      e.rec.setAttribute('aria-pressed', !!l.rec); e.mute.setAttribute('aria-pressed', !!l.muted);
      e.undo.disabled = e.clr.disabled = !l.ev.length;
      e.lane.textContent = '';
      l.ev.forEach(ev => {
        const n = el('i'), pitch = ev.deg != null ? ev.deg : (ev.semi || 0);
        n.style.left = ev.t / 64 * 100 + '%'; n.style.width = Math.max(1, ev.d || 1) / 64 * 100 + '%';
        n.style.top = Math.min(80, Math.max(2, 48 - pitch * 5)) + '%';
        e.lane.append(n);
      });
      e.lane.append(el('b'));
    });
  }

  function drawCapture() {
    const b = $('#record'); b.classList.toggle('on', core.capturing); clearInterval(recTimer);
    const show = () => { const s = Math.floor((performance.now() - recT0) / 1000); $('#record .lbl').textContent = `Stop ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    if (core.capturing) { recT0 = recT0 || performance.now(); show(); recTimer = setInterval(show, 500); } else { recT0 = 0; $('#record .lbl').textContent = 'Record track'; }
  }

  function drawMidi() {
    const m = core.midi, n = m.devices.length, live = m.state === 'ready' && n > 0;
    $('#midi').classList.toggle('live', live);
    $('#midi .lbl').textContent = live ? 'MIDI on' : 'MIDI';
    $('#midi-info').textContent = live ? 'Connected: ' + m.devices.join(', ') + '. Move a slider and it picks up the next free knob.'
      : m.state === 'ready' ? 'Ready. Plug in your MIDI keyboard and it will show up here.'
      : m.state === 'denied' ? 'Chrome blocked MIDI. Click the icon beside the web address, allow MIDI, then connect again.'
      : m.state === 'unsupported' ? 'This browser can’t use MIDI keyboards. Open Wubwood in Chrome instead.' : 'Plug in your MIDI keyboard, then connect.';
    $('#midi-connect').hidden = m.state === 'ready' || m.state === 'unsupported';
    $('#midi-map').hidden = $('#midi-clear').hidden = m.state !== 'ready';
    $$('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.side === core.midiDeck));
    $$('.learning').forEach(x => x.classList.remove('learning'));
    const t = core.learn, target = t && (t.type === 'pad' ? pads[t.deck][t.pad].b : t.type === 'macro' ? knobs[t.id].k : t.id === 'play' ? $('#play') : t.id === 'mutate' ? $('#mutate') : layerEls[+t.id.slice(3)].rec);
    if (target) target.classList.add('learning');
    $('#map-text').textContent = target ? 'Now press or move the control on your MIDI keyboard.' : 'Click a pad, knob or button here, then press or move the one on your MIDI keyboard.';
  }

  function drawMacro(id, v) {
    const k = knobs[id]; if (!k) return;
    k.k.style.setProperty('--v', v); k.val.textContent = showVal(id, v);
    k.k.setAttribute('aria-valuenow', Math.round(v * 100)); k.k.setAttribute('aria-valuetext', showVal(id, v));
  }

  const DRAW = { transport: drawTransport, tempo: drawTempo, key: drawKey, kit: drawGrid, grid: drawGrid, layers: drawLayers, capture: drawCapture, midi() { drawMidi(); drawDecks(); }, learn: drawMidi, decks() { drawDecks(); drawSound(); }, mine() { drawDecks(); drawSound(); } };
  function drawAll() { for (const m of W.MACROS) drawMacro(m.id, core.macros[m.id]); [drawTransport, drawTempo, drawKey, drawGrid, drawLayers, drawCapture, drawMidi, drawDecks, drawSound].forEach(f => f()); }

  function listen() {
    core.on('change', e => { const w = e && e.what; if (w === 'all' || !DRAW[w]) drawAll(); else DRAW[w](); });
    core.on('macro', e => drawMacro(e.id, e.value));
    core.on('sound', () => { drawSound(); drawDecks(); });
    core.on('toast', e => toast(e.msg));
    core.on('count', e => { $('#count').textContent = e.n > 0 ? e.n : ''; });
    let last = -1;
    core.on('step', e => {
      for (const r of W.ROWS) { if (last >= 0) cells[r][last].classList.remove('now'); cells[r][e.step].classList.add('now'); }
      last = e.step; $('#layers').style.setProperty('--p', e.loopStep / 64);
    });
    core.on('hit', e => {
      const p = e.deck && e.pad != null && pads[e.deck] && pads[e.deck][e.pad], v = e.vel == null ? 1 : e.vel;
      let r;
      if (p) {
        if (e.live && held.size) p.b.classList.add('held');
        p.glow.animate({ opacity: [0.35 + 0.6 * v, 0] }, { duration: reduced ? 250 : 480, easing: 'ease-out' });
        r = p.b.getBoundingClientRect();
      } else r = $('#eye').getBoundingClientRect();
      visuals.hit((r.left + r.width / 2) / innerWidth, (r.top + r.height / 2) / innerHeight, p ? hueOf(e.deck, e.pad) : (e.hue == null ? 80 : e.hue), v * (e.live ? 1 : 0.5));
    });
    core.on('release', e => { const p = e.deck && pads[e.deck] && pads[e.deck][e.pad]; if (p) p.b.classList.remove('held'); });
    core.on('note', e => {
      const k = pianoEls[e.midi]; if (!k) return;
      k.classList.toggle('down', !!e.on);
      if (e.on) { const r = k.getBoundingClientRect(); visuals.hit((r.left + r.width / 2) / innerWidth, r.top / innerHeight, 165, 0.7); }
    });
  }

  /* ---------- controls ---------- */
  function download(blob, name) { const a = el('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }

  function askReplace(what) {
    if (!dirty || !core.hasGroove() || core.grooveSaved()) return Promise.resolve(true);
    const d = $('#ask');
    $('#ask-what').textContent = what || 'Loading a starter beat clears the loops and drum beat you have now.';
    return new Promise(res => { let ok = false; $('#ask-yes').onclick = () => { ok = true; d.close(); }; $('#ask-no').onclick = () => d.close(); d.onclose = () => res(ok); d.showModal(); });
  }

  function setMap(on) {
    mapMode = on; document.body.classList.toggle('mapping', on); $('#map-banner').hidden = !on;
    if (on) { $('#midi-pop').hidden = true; $('#midi').setAttribute('aria-expanded', 'false'); } else core.cancelLearn();
    drawMidi();
  }

  function mapTarget(node) {
    const p = node.closest('.pad'); if (p) return { type: 'pad', deck: p.dataset.deck, pad: +p.dataset.pad };
    const k = node.closest('.knob'); if (k) return { type: 'macro', id: k.dataset.macro };
    if (node.closest('#play')) return { type: 'action', id: 'play' };
    if (node.closest('#mutate')) return { type: 'action', id: 'mutate' };
    const r = node.closest('.rec'); if (r) return { type: 'action', id: 'rec' + r.closest('.layer').dataset.layer };
    return null;
  }

  function wire() {
    const on = (id, ev, fn) => $(id).addEventListener(ev, fn);
    on('#play', 'click', () => core.togglePlay());
    const tempo = () => { const v = +$('#bpm').value; if (v) core.setBpm(Math.min(180, Math.max(60, v))); $('#bpm').value = Math.round(core.bpm); };
    on('#bpm', 'change', tempo); on('#bpm', 'keydown', e => { if (e.key === 'Enter') { tempo(); e.target.blur(); } });
    on('#bpm-down', 'click', () => core.setBpm(Math.max(60, core.bpm - 1))); on('#bpm-up', 'click', () => core.setBpm(Math.min(180, core.bpm + 1)));
    on('#key', 'change', e => core.setKey(+e.target.value)); on('#scale', 'change', e => core.setScale(e.target.value));
    on('#lock', 'change', e => core.setLock(e.target.checked)); on('#swing', 'input', e => core.setSwing(+e.target.value));
    on('#kit', 'change', e => core.setKit(e.target.value)); on('#beat-mute', 'click', () => core.toggleBeatMute());
    on('#grid-clear', 'click', () => core.clearGrid());
    on('#starter', 'change', async e => {
      const id = e.target.value;
      if (!(await askReplace())) { e.target.value = ''; return; }
      dirty = false;
      if (id === '_empty') { core.clearAll(); return; }
      if (id) { core.loadStarter(id); if (!core.playing) core.togglePlay(); }
    });
    on('#record', 'click', async () => {
      if (!core.capturing) { core.startCapture(); return; }
      const blob = await core.stopCapture(); if (!blob) return;
      if (takeUrl) URL.revokeObjectURL(takeUrl);
      takeUrl = URL.createObjectURL(blob); $('#take-audio').src = takeUrl; $('#take-save').href = takeUrl; $('#take').showModal();
    });
    on('#take-close', 'click', () => $('#take').close()); on('#take', 'close', () => $('#take-audio').pause());
    on('#learn', 'click', () => W.Lesson && (W.Lesson.active ? W.Lesson.stop() : W.Lesson.start()));
    on('#panic', 'click', () => { letGoAll(); core.panic(); });

    on('#mutate', 'click', () => {
      core.mutate();   // core plays the new version
    });
    on('#reset', 'click', () => core.resetSound()); on('#keep', 'click', () => core.keep());
    on('#unkeep', 'click', () => core.clearMine(core.shaping.pad));
    on('#pack-save', 'click', () => { const b = core.exportPack(); if (b) download(b, 'my-wubwood-pack.json'); });
    on('#pack-load', 'click', () => $('#pack-file').click());
    on('#pack-file', 'change', async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      if (f.size > 1e6) { toast('That file is too big to be a Wubwood pack.'); return; }
      if (core.hasMine() && !confirm('Opening this pack replaces the sounds in My Pack. Save yours first if you want to keep them.\n\nReplace them?')) return;
      try { await core.importPack(await f.text()); } catch (x) { toast('That file isn’t a Wubwood pack.'); }
    });

    on('#midi', 'click', () => { const p = $('#midi-pop'); p.hidden = !p.hidden; $('#midi').setAttribute('aria-expanded', String(!p.hidden)); });
    on('#midi-connect', 'click', () => core.connectMidi()); on('#midi-map', 'click', () => setMap(true)); on('#map-done', 'click', () => setMap(false));
    on('#midi-clear', 'click', () => core.clearMidiMap());
    $$('.seg button').forEach(b => b.addEventListener('click', () => core.setMidiDeck(b.dataset.side)));

    // In map mode, clicks choose what to map instead of playing it.
    document.addEventListener('pointerdown', e => {
      pointerLast = true;
      if (!e.target.closest('.pop-wrap')) { $('#midi-pop').hidden = true; $('#midi').setAttribute('aria-expanded', 'false'); }
      const t = mapMode && mapTarget(e.target);
      if (t) { e.preventDefault(); e.stopPropagation(); core.startLearn(t); drawMidi(); }
    }, true);
    document.addEventListener('click', e => { if (mapMode && mapTarget(e.target)) { e.preventDefault(); e.stopPropagation(); } }, true);
    // Give the keyboard back to the pads after a mouse click.
    const unfocus = () => { const a = document.activeElement; if (pointerLast && a && /^(BUTTON|SELECT)$/.test(a.tagName) && !a.closest('dialog')) a.blur(); };
    document.addEventListener('click', e => { if (e.target.tagName !== 'SELECT' && e.target.tagName !== 'OPTION') unfocus(); });
    document.addEventListener('change', unfocus);

    const byCode = {};
    for (const side of SIDES) KEYS[side].forEach((c, i) => { byCode[c] = [side, i]; });
    document.addEventListener('keydown', e => {
      if (e.key === 'Tab' || e.key.startsWith('Arrow')) pointerLast = false;
      if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
      const t = e.target, typing = /^(SELECT|TEXTAREA)$/.test(t.tagName) || (t.tagName === 'INPUT' && !/^(checkbox|range)$/.test(t.type)) || t.isContentEditable;
      if (typing) return;
      if (e.code === 'Escape') { if (mapMode) setMap(false); else { letGoAll(); core.panic(); } return; }
      if (e.code === 'Space') { if (/^(BUTTON|A)$/.test(t.tagName) || t.type === 'checkbox') return; e.preventDefault(); if (!e.repeat) core.togglePlay(); return; }
      const hit = byCode[e.code]; if (!hit) return;
      e.preventDefault();
      if (e.repeat) return;
      if (mapMode) { core.startLearn({ type: 'pad', deck: hit[0], pad: hit[1] }); drawMidi(); } else press('k-' + e.code, hit[0], hit[1]);
    });
    document.addEventListener('keyup', e => letGo('k-' + e.code));
    window.addEventListener('blur', letGoAll);
    document.addEventListener('visibilitychange', () => { if (document.hidden) letGoAll(); });
  }

  /* ---------- start ---------- */
  function build() {
    NOTE.forEach((n, i) => $('#key').append(opt(i, n[1] ? n[0] + '♯ / ' + NOTE[i + 1][0] + '♭' : n)));
    for (const s of Object.keys(W.SCALES)) $('#scale').append(opt(s, MOOD[s] || s));
    $('#starter').append(opt('', 'Pick one…'), ...(W.STARTERS || []).map(s => opt(s.id, `${s.name} (${s.bpm})`)), opt('_empty', 'Empty: start from scratch'));
    for (const id of W.PACK_ORDER) if (W.PACKS[id] && W.PACKS[id].kind === 'drums') $('#kit').append(opt(id, W.PACKS[id].name));
    buildDecks(); buildKnobs(); buildGrid(); buildLayers(); buildPiano(); wire(); listen(); drawAll();
  }

  let waking = false;
  async function wake(mode) {
    if (waking) return; waking = true;
    $('#wake-err').textContent = '';
    $$('#wake button').forEach(b => { b.disabled = true; });
    try {
      await core.init();
      if (!knobs.wobble) build();
      visuals.setAnalyser(core.engine.analyser);
      const first = (W.STARTERS || [])[0];
      if (mode === 'continue') core.restoreSession();
      else if (mode === 'jam' && first) { core.loadStarter(first.id); $('#starter').value = first.id; if (!core.playing) core.togglePlay(); }
      dirty = mode === 'continue';
      drawAll();
      $('#rig').inert = false; document.body.classList.remove('asleep'); $('#wake').classList.add('gone');
      setTimeout(() => $('#wake').remove(), 600);
      W.app = { core, visuals, toast, askReplace };
      window.dispatchEvent(new Event('wub:ready'));
      if (mode === 'learn' && W.Lesson) W.Lesson.start();
      Promise.resolve(core.connectMidi()).catch(() => {});
    } catch (x) {
      console.error(x); waking = false;
      $$('#wake button').forEach(b => { b.disabled = false; });
      $('#wake-err').textContent = 'The sound couldn’t start. Check your speakers are connected, then try again.';
    }
  }

  try { visuals = new W.Visuals({ bg: $('#bg'), eye: $('#eye') }); visuals.start(); } catch (x) { console.warn('Visuals are off:', x); }
  core = new W.Core();
  try { $('#wake-continue').hidden = !core.hasSession(); } catch (x) { /* storage blocked */ }
  $('#wake-jam').addEventListener('click', () => wake('jam'));
  $('#wake-learn').addEventListener('click', () => wake('learn'));
  $('#wake-continue').addEventListener('click', () => wake('continue'));
})();
