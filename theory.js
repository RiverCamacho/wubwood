/* Wubwood lesson mode: short music theory lessons you can hear and try. Off means gone, with nothing left running. */
(function () {
  'use strict';
  const Wub = window.Wub, STORE = 'wubwood.theory';
  const $ = s => document.querySelector(s);
  const NOTE = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const mod = (n, m) => ((n % m) + m) % m;
  const VOICE = { k: 'tone', p: { wave: 'triangle', cut: 3200, a: 0.012, r: 0.35, ld: 0, lvl: 0.34, rv: 0.35, dl: 0.05 } };

  let core = null, on = false, at = 0, done = new Set(), mem = {}, subs = [], timer = 0, lit = [];

  /* ---------- playing examples: each note is [semitones above home, start beat, length in beats] ---------- */
  function demo(notes) {
    const t = core.ctx.currentTime + 0.05, beat = 0.42;
    for (const [semi, b, len] of notes) core.engine.play(VOICE, { semi, vel: 0.85, time: t + b * beat, dur: len * beat, src: 'lesson' });
  }
  const together = (...semis) => semis.map(s => [s, 0, 4]);
  const third = () => (Wub.SCALES[core.scale].includes(4) ? 4 : 3);
  const chord = () => [0, third(), 7].map(s => mod(core.key + s, 12));
  const name = pc => NOTE[mod(pc, 12)];
  const keysOf = pcs => pcs.map(pc => `.pk[data-note="${60 + pc}"]`);
  const pressed = fn => core.on('note', e => { if (e.on) fn(mod(e.midi, 12)); });

  /* body: two short sentences. try(): what to do. ok(): has it been done? */
  const LESSONS = [
    {
      name: 'Beat', title: 'Count to four',
      body: 'Most music counts in fours. One bar is four beats, and each beat is four boxes on the drum grid.',
      demos: [['Hear four beats', () => { for (let i = 0; i < 4; i++) core.engine.click(core.ctx.currentTime + 0.05 + i * 60 / core.bpm, i === 0); }]],
      try: () => 'Put a kick on every beat: boxes 1, 5, 9 and 13.',
      targets: () => [0, 4, 8, 12].map(s => `.cell[data-row="0"][data-step="${s}"]`),
      ok: () => [0, 4, 8, 12].every(s => core.grid[0][s] > 0),
    },
    {
      name: 'Home', title: 'The home note',
      body: 'A key is a home note plus the notes that fit around it. A tune feels finished when it lands back home.',
      demos: [
        ['Hear it left hanging', () => demo([[0, 0, 1], [third(), 1, 1], [7, 2, 1], [2, 3, 3]])],
        ['Hear it come home', () => demo([[0, 0, 1], [third(), 1, 1], [7, 2, 1], [0, 3, 3]])],
      ],
      try: () => `Play ${name(core.key)} on the piano keys. Home always has the big orange dot.`,
      targets: () => keysOf([core.key]),
      enter: () => [pressed(pc => { if (pc === core.key) mem.hit = true; })],
      ok: () => mem.hit,
    },
    {
      name: 'Mood', title: 'Happy or moody',
      body: 'One note sets the mood. Lower the third note of a major scale by one key and it turns minor.',
      demos: [['Hear major', () => demo([[0, 0, 1], [4, 1, 1], [7, 2, 1], ...together(0, 4, 7).map(n => [n[0], 3, 3])])], ['Hear minor', () => demo([[0, 0, 1], [3, 1, 1], [7, 2, 1], ...together(0, 3, 7).map(n => [n[0], 3, 3])])]],
      try: () => 'Press Play, then use the Mood menu to hear your beat in both Major and Minor.',
      targets: () => ['#scale'],
      ok: () => { mem[core.scale] = true; return mem.Major && mem.Minor; },
    },
    {
      name: 'Intervals', title: 'The space between two notes',
      body: 'An interval is how far apart two notes are. Smooth ones draw a simple shape beside the eye, and tense ones draw a tangle.',
      demos: [['Octave', () => demo(together(0, 12))], ['Fifth', () => demo(together(0, 7))], ['Tritone', () => demo(together(0, 6))]],
      try: () => 'Listen to all three and watch the shape change.',
      targets: () => [],
      ok: () => mem.heard && mem.heard.size === 3,
    },
    {
      name: 'Chords', title: 'Stack three notes',
      body: 'A chord is three or more notes at once. The basic kind is home, the third and the fifth.',
      demos: [['Hear it built', () => demo([[0, 0, 6], [third(), 1.5, 4.5], [7, 3, 3]])], ['Hear it together', () => demo(together(0, third(), 7))]],
      try: () => `Play ${chord().map(name).join(', ').replace(/, ([^,]*)$/, ' and $1')} on the piano keys, in any order.`,
      targets: () => keysOf(chord()),
      enter() { mem.pcs = new Set(); return [pressed(pc => mem.pcs.add(pc))]; },
      ok: () => chord().every(pc => mem.pcs.has(pc)),
    },
    {
      name: 'Keys', title: 'Moving around the circle',
      body: 'Each step around the circle is a fifth. Neighbouring keys share all but one note, so moving between them sounds natural.',
      demos: [['Open the circle', () => Wub.Circle.open()]],
      try: () => 'With a beat playing, pick a key outlined in orange.',
      targets: () => ['#circle'],
      enter() {
        let was = core.key;
        return [core.on('change', e => { if (e.what === 'key' && core.key !== was) { if ([5, 7].includes(mod(core.key - was, 12))) mem.hit = true; was = core.key; } })];
      },
      ok: () => mem.hit,
    },
    {
      name: 'Song', title: 'Quiet makes loud feel louder',
      body: 'Songs work by contrast. Start with a few layers, build up, drop, then take things away again.',
      demos: [],
      try: () => 'Save a full groove, mute some layers, save it again, then add both to the song.',
      targets: () => ['#sec-save'],
      ok: () => new Set(core.song.order.map(b => b.id)).size >= 2,
    },
  ];

  /* ---------- drawing ---------- */
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
  const setText = (e, t) => { if (e.textContent !== t) e.textContent = t; };

  function light(sels) {
    const want = sels.map($).filter(Boolean);
    for (const e of lit) if (!want.includes(e)) e.classList.remove('tl-target');
    for (const e of want) e.classList.add('tl-target');
    lit = want;
  }

  function drawNav() {
    [...$('#tl-nav').children].forEach((li, i) => {
      const b = li.firstChild;
      b.classList.toggle('done', done.has(i));
      if (i === at) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.setAttribute('aria-label', LESSONS[i].name + (done.has(i) ? ', done' : ''));
    });
  }

  function drop() { subs.forEach(f => f()); subs = []; light([]); }

  function show(i) {
    drop();
    at = i; mem = {};
    const L = LESSONS[at];
    subs = L.enter ? L.enter() : [];
    setText($('#tl-title'), L.title); setText($('#tl-body'), L.body);
    $('#tl-demos').replaceChildren(...L.demos.map(([label, play], n) => {
      const b = el('button', 'btn small', label);
      b.addEventListener('click', () => { play(); (mem.heard = mem.heard || new Set()).add(n); });
      return b;
    }));
    $('#tl-next').hidden = at === LESSONS.length - 1;
    save(); drawNav(); check();
  }

  function check() {
    const L = LESSONS[at];
    if (!done.has(at) && L.ok()) { done.add(at); save(); drawNav(); }
    const ok = done.has(at);
    $('#theory').classList.toggle('good', ok);
    setText($('#tl-try'), ok ? (done.size === LESSONS.length ? 'Done. That’s every lesson.' : 'Done. Nice one.') : 'Try it: ' + L.try());
    light(ok || (Wub.Lesson && Wub.Lesson.active) ? [] : L.targets());
  }

  /* ---------- the switch ---------- */
  function save() { try { localStorage.setItem(STORE, JSON.stringify({ on, at, done: [...done] })); } catch (e) { /* storage blocked */ } }

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE)) || {}, okay = n => Number.isInteger(n) && n >= 0 && n < LESSONS.length;
      on = s.on === true; at = okay(s.at) ? s.at : 0; done = new Set(Array.isArray(s.done) ? s.done.filter(okay) : []);
    } catch (e) { /* start from the first lesson */ }
  }

  function setOn(v) {
    on = v; $('#theory-on').checked = on; $('#theory').hidden = !on;
    clearInterval(timer);
    if (on) { show(at); timer = setInterval(check, 250); } else { drop(); save(); }
  }

  window.addEventListener('wub:ready', () => {
    core = Wub.app.core;
    load();
    $('#tl-nav').append(...LESSONS.map((L, i) => { const li = el('li'), b = el('button', '', L.name); b.addEventListener('click', () => show(i)); li.append(b); return li; }));
    $('#tl-next').addEventListener('click', () => show(at + 1));
    $('#theory-on').addEventListener('change', e => { setOn(e.target.checked); e.target.blur(); });
    setOn(on);
  }, { once: true });
})();
