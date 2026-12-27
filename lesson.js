/* Wubwood lesson: a small coach that walks a beginner through building a first drop.
   Steps advance by watching what the app is really doing, never by a Next button. */
(function () {
  'use strict';
  const Wub = (window.Wub = window.Wub || {});

  const CSS = `
  .wl-ring{position:fixed;z-index:9000;pointer-events:none;border:2px solid #ffb347;border-radius:12px;
    box-shadow:0 0 0 3px rgba(255,179,71,.18),0 0 26px rgba(255,179,71,.55);animation:wl-breathe 1.8s ease-in-out infinite}
  @keyframes wl-breathe{50%{box-shadow:0 0 0 7px rgba(255,179,71,.1),0 0 38px rgba(255,179,71,.75)}}
  .wl-card{position:fixed;z-index:9001;width:min(330px,calc(100vw - 24px));box-sizing:border-box;padding:14px 16px 12px;
    background:#0c1a15;color:#e9f5ec;border:1px solid rgba(198,255,74,.35);border-radius:14px;
    box-shadow:0 18px 50px rgba(0,0,0,.6);font:500 15px/1.4 "Avenir Next",Avenir,system-ui,sans-serif}
  .wl-top{display:flex;align-items:center;gap:10px;margin-bottom:8px}
  .wl-dots{display:flex;gap:4px;flex:1}
  .wl-dots i{height:4px;flex:1;border-radius:2px;background:rgba(233,245,236,.16)}
  .wl-dots i.done{background:#c6ff4a}.wl-dots i.now{background:#ffb347}
  .wl-card h2{margin:0 0 4px;font:700 22px/1.15 "Avenir Next Condensed","Avenir Next",sans-serif;color:#c6ff4a}
  .wl-card p{margin:0 0 8px}
  .wl-card .wl-hint{color:#ffb347;font-weight:600}
  .wl-card .wl-hint:empty,.wl-card .wl-why:empty{display:none}
  .wl-card .wl-why{color:#a9c4b4;font-size:13px}
  .wl-card.good{border-color:#4affd5}.wl-card.good .wl-hint{color:#4affd5}
  .wl-row{display:flex;gap:8px;flex-wrap:wrap}
  .wl-row button{font:600 13px "Avenir Next",Avenir,system-ui,sans-serif;padding:8px 12px;border-radius:9px;cursor:pointer;
    background:transparent;color:#e9f5ec;border:1px solid rgba(233,245,236,.28)}
  .wl-row button:hover{border-color:#c6ff4a}
  .wl-row button:focus-visible{outline:2px solid #4affd5;outline-offset:2px}
  .wl-row button.main{background:#c6ff4a;color:#07100d;border-color:#c6ff4a}
  @media (prefers-reduced-motion:reduce){.wl-ring{animation:none}}
  `;

  const $ = s => document.querySelector(s);
  const pack = id => (Wub.PACKS && Wub.PACKS[id]) || null;
  const on = v => (v || 0) > 0;
  const row = (c, r) => Array.from((c.grid && c.grid[r]) || []);
  const count = (c, r) => row(c, r).filter(on).length;
  const cell = (r, s) => `.cell[data-row="${r}"][data-step="${s}"]`;
  const recBtn = i => `.layer[data-layer="${i}"] .rec`;
  const deckSel = side => `.deck[data-deck="${side}"]`;
  const deckWith = (c, test) => ['right', 'left'].find(s => { const p = pack(c.decks[s]); return p && test(p); });

  /* Shared logic for "record something onto loop i". Returns {done, targets, hint}. */
  function recordFlow(c, m, i, test, pickHint, playHint) {
    const L = c.layers[i], len = L.ev.length;
    if (m.base == null) m.base = len;
    m.base = Math.min(m.base, len);
    const added = len - m.base, side = deckWith(c, test);
    if (added >= 3) {
      return L.rec
        ? { targets: [recBtn(i)], hint: 'Got it. Press the dot again to stop recording.' }
        : { done: true };
    }
    if (!side) return { targets: [deckSel('right') + ' select'], hint: pickHint };
    if (!L.rec) return { targets: [recBtn(i)], hint: `Press the record dot on loop ${i + 1}.` };
    return { targets: [deckSel(side)], hint: `${playHint} ${added} of 3 notes so far.` };
  }

  /* Each step: title, body (two short sentences at most), why (one line), look(core, memory). */
  const STEPS = [
    {
      title: 'Start from silence',
      body: 'Press Play, or tap the space bar. You won\'t hear anything yet.',
      why: 'The clock is running at 140 beats per minute, home speed for dubstep.',
      look: c => ({ done: c.playing, targets: ['#play'] }),
    },
    {
      title: 'Drop a kick', needsPlay: true,
      body: 'In the Kick row, click step 1. It repeats every bar.',
      why: 'The first beat is the anchor. Everyone nods to it without thinking.',
      look: c => ({
        done: on(row(c, 0)[0]), targets: [cell(0, 0)],
        hint: count(c, 0) ? 'Nice kick. Now put one on step 1, the very first box.' : '',
      }),
    },
    {
      title: 'Snare on step 9', needsPlay: true,
      body: 'In the Snare row, click step 9. That\'s halfway through the bar.',
      why: 'One snare per bar makes 140 feel slow and heavy. That\'s called half-time.',
      look: c => ({
        done: on(row(c, 2)[8]), targets: [cell(2, 8)],
        hint: count(c, 2) ? 'Close. Try step 9, right in the middle.' : '',
      }),
    },
    {
      title: 'Add some hats', needsPlay: true,
      body: 'Click at least four boxes in the Hat row. Uneven gaps are good.',
      why: 'Hats carry the groove between the big hits. Gaps give it bounce.',
      look: c => {
        const n = count(c, 4);
        return { done: n >= 4, targets: [cell(4, 0), cell(4, 15)], span: true, hint: n ? `${n} of 4 hats.` : '' };
      },
    },
    {
      title: 'Make it wobble', needsPlay: true,
      body: 'Hold a wobble pad and turn the Wobble knob. With a mouse, hold M on your keyboard while you drag the knob.',
      why: 'The knob sets how many wubs fit in each beat. Changing it is half of a wobble bassline.',
      enter(c, m, sub) {
        m.held = 0; m.last = -1e9; m.travel = 0; m.val = c.macros.wobble;
        sub(c.on('hit', e => {
          const p = e.live && e.deck && pack(c.decks[e.deck]);
          if (p && p.kind === 'bass') { m.held++; m.last = performance.now(); m.heard = true; }
        }));
        sub(c.on('release', e => {
          const p = e.deck && pack(c.decks[e.deck]);
          if (p && p.kind === 'bass') { m.held = Math.max(0, m.held - 1); m.last = performance.now(); }
        }));
        sub(c.on('macro', e => {
          if (e.id !== 'wobble') return;
          if (m.held || performance.now() - m.last < 3000) m.travel += Math.abs(e.value - m.val);
          m.val = e.value;
        }));
      },
      look(c, m) {
        const side = deckWith(c, p => p.kind === 'bass');
        if (!side) return { targets: [deckSel('right') + ' select'], hint: `Choose ${(pack('wobble') || { name: 'the wobble pack' }).name} here first.` };
        return {
          done: m.travel >= 0.28, targets: [deckSel(side), '.knob[data-macro="wobble"]'],
          hint: m.heard ? 'That\'s the sound. Now turn the knob while it plays.' : '',
        };
      },
    },
    {
      title: 'Record a bassline', needsPlay: true,
      body: 'Record at least three bass notes on loop 1. It loops every 4 bars and snaps to the beat for you.',
      why: 'Leave space. The gaps between bass notes make the next one hit harder.',
      leave: c => { if (c.layers[0].rec) c.toggleRec(0); },
      look: (c, m) => recordFlow(c, m, 0, p => p.kind === 'bass', 'Choose a bass pack here first.', 'Play some bass pads.'),
    },
    {
      title: 'Float a melody on top', needsPlay: true,
      body: 'Record at least three notes on loop 2. The pads already match your key, so they\'ll fit.',
      why: 'Bass gives a track its weight. A small repeating melody is what people remember.',
      leave: c => { if (c.layers[1].rec) c.toggleRec(1); },
      look: (c, m) => recordFlow(c, m, 1, p => p.id === 'dream',
        `Choose ${(pack('dream') || { name: 'the dream pack' }).name} here.`, 'Play the dreamy pads.'),
    },
    {
      title: 'Build up, then drop', needsPlay: true,
      body: 'Mute the beat and let the melody hang for a bar or two. Then bring the beat back.',
      why: 'Take something away, make people wait, give it back. That\'s all a drop is.',
      leave: c => { if (c.beatMuted) c.toggleBeatMute(); },
      look(c, m) {
        const now = performance.now(), bar = 240000 / c.bpm;
        if (c.beatMuted) {
          if (!m.at) m.at = now;
          return { targets: ['#beat-mute'], hint: now - m.at < bar ? 'Wait for it...' : 'Now! Bring the beat back.' };
        }
        if (m.at && now - m.at >= bar * 0.9) return { done: true };
        const early = !!m.at; m.at = 0; m.early = m.early || early;
        return { targets: ['#beat-mute'], hint: m.early ? 'A little longer this time. Leave it out for a whole bar.' : '' };
      },
    },
    {
      title: 'Record your track', needsPlay: true,
      body: 'Press Record, then perform: mute loops, twist knobs, hit pads. Press it again to save the file.',
      why: 'Try a quiet start, a build, a drop, then a quiet end. That shape is a song.',
      look(c, m) {
        if (c.capturing) { m.went = true; return { targets: ['#record'], hint: 'Recording. Press it again when you\'re done.' }; }
        return { done: !!m.went, targets: ['#record'] };
      },
    },
  ];

  let ui = null, core = null, idx = -1, mem = {}, subs = [], timer = 0, raf = 0, pause = 0, view = {}, placedFor = '', waiting = null;

  function make(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  function build() {
    if (!$('#wl-style')) { const s = make('style'); s.id = 'wl-style'; s.textContent = CSS; document.head.append(s); }
    const card = make('section', 'wl-card'), top = make('div', 'wl-top'), dots = make('div', 'wl-dots');
    card.setAttribute('aria-label', 'Lesson');
    STEPS.forEach(() => dots.append(make('i')));
    top.append(dots);
    const live = make('div'); live.setAttribute('aria-live', 'polite');
    const h = make('h2'), body = make('p'), hint = make('p', 'wl-hint'), why = make('p', 'wl-why'), btns = make('div', 'wl-row');
    live.append(h, body, hint);
    card.append(top, live, why, btns);
    // Keep Space and Enter on these buttons from also reaching the app's own shortcuts.
    for (const t of ['keydown', 'keyup']) card.addEventListener(t, e => { if (e.code === 'Space' || e.code === 'Enter') e.stopPropagation(); });
    document.body.append(card);
    ui = { card, dots, h, body, hint, why, btns, rings: [] };
  }

  const setText = (el, t) => { if (el.textContent !== (t || '')) el.textContent = t || ''; };

  function buttons(list) {
    ui.btns.replaceChildren(...list.map(([label, fn, main]) => {
      const b = make('button', main ? 'main' : '', label);
      b.type = 'button';
      b.addEventListener('click', () => { b.blur(); fn(); });
      return b;
    }));
  }

  function show(title, body, why, btns) {
    setText(ui.h, title); setText(ui.body, body); setText(ui.why, why); setText(ui.hint, '');
    ui.card.classList.remove('good');
    [...ui.dots.children].forEach((d, i) => { d.className = i < idx ? 'done' : i === idx ? 'now' : ''; });
    buttons(btns);
    placedFor = '';
  }

  /* ---------- glow and card placement ---------- */
  function rects() {
    const els = (view.targets || []).map(s => $(s)).filter(Boolean);
    let r = els.map(e => e.getBoundingClientRect()).filter(b => b.width && b.height)
      .map(b => ({ l: b.left, t: b.top, r: b.right, b: b.bottom }));
    if (view.span && r.length > 1) {
      r = [{ l: Math.min(...r.map(x => x.l)), t: Math.min(...r.map(x => x.t)), r: Math.max(...r.map(x => x.r)), b: Math.max(...r.map(x => x.b)) }];
    }
    return { els, r };
  }

  const offscreen = b => b.b < 8 || b.t > innerHeight - 8 || b.r < 8 || b.l > innerWidth - 8;

  function bringIntoView() {
    const el = rects().els[0];
    if (el) el.scrollIntoView({ block: 'center', inline: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  }

  function placeCard(r) {
    const w = ui.card.offsetWidth, h = ui.card.offsetHeight, g = 12, W = innerWidth, H = innerHeight;
    const spots = [[W - w - g, H - h - g], [g, H - h - g], [W - w - g, 64], [g, 64], [(W - w) / 2, H - h - g], [(W - w) / 2, 64]];
    const cover = ([x, y]) => r.reduce((a, b) => a +
      Math.max(0, Math.min(x + w, b.r + 10) - Math.max(x, b.l - 10)) * Math.max(0, Math.min(y + h, b.b + 10) - Math.max(y, b.t - 10)), 0);
    const best = spots.reduce((a, s) => (cover(s) < cover(a) ? s : a));
    ui.card.style.left = Math.max(g, best[0]) + 'px';
    ui.card.style.top = Math.max(g, best[1]) + 'px';
  }

  function frame() {
    if (!ui) return;
    const { r } = rects();
    while (ui.rings.length < r.length) { const d = make('div', 'wl-ring'); document.body.append(d); ui.rings.push(d); }
    ui.rings.forEach((d, i) => {
      const b = r[i], hide = !b || offscreen(b);
      d.style.display = hide ? 'none' : '';
      if (!hide) Object.assign(d.style, { left: b.l - 6 + 'px', top: b.t - 6 + 'px', width: b.r - b.l + 8 + 'px', height: b.b - b.t + 8 + 'px' });
    });
    const id = [idx, (view.targets || []).join(), innerWidth, innerHeight, ui.card.offsetHeight].join('|');
    if (id !== placedFor) {
      const moved = placedFor.split('|')[1] !== id.split('|')[1];
      placedFor = id;
      if (moved && r.length && offscreen(r[0])) { bringIntoView(); setTimeout(() => { placedFor = placedFor && placedFor + '|again'; }, 450); }
      placeCard(r);
    }
    raf = requestAnimationFrame(frame);
  }

  /* ---------- stepping ---------- */
  function dropSubs() { subs.forEach(f => { try { f(); } catch (e) { /* already gone */ } }); subs = []; }

  function leave() {
    const s = STEPS[idx];
    if (s && s.leave) s.leave(core);
    dropSubs();
  }

  function go(i) {
    clearTimeout(pause); pause = 0;
    if (idx >= 0) leave();
    idx = i; mem = {}; view = {};
    if (idx >= STEPS.length) return finish();
    const s = STEPS[idx];
    if (s.enter) s.enter(core, mem, f => { if (typeof f === 'function') subs.push(f); });
    show(s.title, s.body, s.why, [['Skip', () => go(idx + 1)], ['Exit lesson', stop]]);
    check();
  }

  function check() {
    if (!ui || pause || idx < 0 || idx >= STEPS.length) return;
    const s = STEPS[idx];
    if (s.needsPlay && !core.playing && !core.capturing) {
      view = { targets: ['#play'] };
      return setText(ui.hint, 'The beat is stopped. Press Play to carry on.');
    }
    const v = s.look(core, mem);
    if (v.done) {
      view = {};
      ui.card.classList.add('good');
      setText(ui.hint, ['Nice.', 'That\'s it.', 'Sounds good.'][idx % 3]);
      pause = setTimeout(() => { pause = 0; go(idx + 1); }, 1100);
      return;
    }
    view = v;
    setText(ui.hint, v.hint);
  }

  function finish() {
    show('You made a drop', 'Beat, bass, melody, tension, release. Everything else is variations on that.',
      'Next, hit Mutate on a sound you like and Keep to start your own pack.',
      [['Keep jamming', stop, true], ['Do it again', () => start()]]);
  }

  function begin() {
    core.clearAll();
    core.setBpm(140);
    core.setDeck('left', 'deep140');
    core.setDeck('right', 'wobble');
    core.setKit('deep140');
    if (core.beatMuted) core.toggleBeatMute();
    if (core.playing) core.togglePlay();
    go(0);
  }

  const hasContent = c => Object.keys(c.grid || {}).some(r => count(c, r)) || c.layers.some(l => l.ev.length);

  function start() {
    if (!Wub.app || !Wub.app.core) {
      if (!waiting) { waiting = () => { waiting = null; start(); }; window.addEventListener('wub:ready', waiting, { once: true }); }
      return;
    }
    teardown();
    core = Wub.app.core;
    idx = -1;
    build();
    Lesson.active = true;
    window.dispatchEvent(new CustomEvent('wub:lesson', { detail: { active: true } }));
    timer = setInterval(check, 120);
    raf = requestAnimationFrame(frame);
    if (hasContent(core)) {
      show('Start fresh?', 'The lesson begins from silence. This clears your current beat and loops.', 'Sounds in My Pack are safe.',
        [['Clear and start', begin, true], ['Keep my jam', stop]]);
    } else begin();
  }

  function teardown() {
    clearInterval(timer); cancelAnimationFrame(raf); clearTimeout(pause); pause = 0;
    dropSubs();
    if (ui) { ui.card.remove(); ui.rings.forEach(r => r.remove()); ui = null; }
    view = {}; placedFor = '';
  }

  function stop() {
    if (waiting) { window.removeEventListener('wub:ready', waiting); waiting = null; }
    if (ui && idx >= 0 && idx < STEPS.length) leave();
    teardown();
    idx = -1;
    if (Lesson.active) {
      Lesson.active = false;
      window.dispatchEvent(new CustomEvent('wub:lesson', { detail: { active: false } }));
    }
  }

  const Lesson = (Wub.Lesson = { start, stop, active: false });
})();
