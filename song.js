/* Wubwood song builder: the panel where saved grooves become a song. The playing itself happens in core.js. */
(function () {
  'use strict';
  const Wub = window.Wub, $ = s => document.querySelector(s);
  let core = null, app = null, now = { i: -1, rep: 0 }, dragging = -1;

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
  const btn = (text, label, fn, cls) => { const b = el('button', 'tiny' + (cls ? ' ' + cls : ''), text); b.setAttribute('aria-label', label); b.title = label; b.addEventListener('click', fn); return b; };

  /* Deleting takes two clicks, so a slip doesn't lose a section. */
  function sureBtn(label, fn) {
    let armed = 0;
    const b = btn('✕', label, () => {
      if (armed) { clearTimeout(armed); fn(); return; }
      b.textContent = 'Sure?'; b.classList.add('sure');
      armed = setTimeout(() => { armed = 0; b.textContent = '✕'; b.classList.remove('sure'); }, 2500);
    });
    return b;
  }

  async function openSection(s) {
    if (!(await app.askReplace(`Opening ${s.name} clears the loops and drum beat you have now. Save them as a section first if you want to keep them.`))) return;
    core.openSection(s.id);
    app.toast(s.name + ' is open. Change it, then press Update.');
  }

  function sectionCard(s) {
    const c = el('div', 'sec'), name = el('input'), row = el('div');
    c.style.setProperty('--h', s.hue); c.dataset.id = s.id;
    name.type = 'text'; name.value = s.name; name.maxLength = 18; name.spellcheck = false; name.setAttribute('aria-label', 'Section name');
    name.addEventListener('change', () => core.renameSection(s.id, name.value));
    name.addEventListener('keydown', e => { if (e.key === 'Enter') name.blur(); });
    row.append(
      btn('+ Song', `Add ${s.name} to the song`, () => core.addBlock(s.id), 'main'),
      btn('Open', `Open ${s.name} to play or change it`, () => openSection(s)),
      btn('Update', `Replace ${s.name} with the groove you have now`, () => { if (core.updateSection(s.id)) app.toast(s.name + ' updated'); }),
      sureBtn(`Delete ${s.name}`, () => core.removeSection(s.id)),
    );
    c.append(name, row);
    return c;
  }

  function blockCard(b, i, total) {
    const s = core.section(b.id), c = el('li', 'block'), top = el('div'), row = el('div');
    c.style.setProperty('--h', s.hue); c.draggable = true;
    const start = el('button', 'go-here', s.name);
    start.title = `Play the song from ${s.name}`; start.setAttribute('aria-label', start.title);
    start.addEventListener('click', () => core.playSong(i));
    top.append(start, btn('✕', `Take ${s.name} out of the song`, () => core.removeBlock(i)));
    const left = btn('‹', `Move ${s.name} earlier`, () => core.moveBlock(i, i - 1)), right = btn('›', `Move ${s.name} later`, () => core.moveBlock(i, i + 1));
    left.disabled = i === 0; right.disabled = i === total - 1;
    const less = btn('−', `Repeat ${s.name} less`, () => core.setReps(i, b.reps - 1)), more = btn('+', `Repeat ${s.name} more`, () => core.setReps(i, b.reps + 1));
    less.disabled = b.reps <= 1; more.disabled = b.reps >= 16;
    row.append(left, less, el('span', 'reps', '×' + b.reps), more, right);
    c.append(top, row, el('i'));

    c.addEventListener('dragstart', e => { dragging = i; c.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', s.name); });
    c.addEventListener('dragend', () => { dragging = -1; document.querySelectorAll('.block').forEach(x => x.classList.remove('drag', 'drop')); });
    c.addEventListener('dragover', e => { if (dragging >= 0) { e.preventDefault(); c.classList.add('drop'); } });
    c.addEventListener('dragleave', () => c.classList.remove('drop'));
    c.addEventListener('drop', e => { e.preventDefault(); const from = dragging; dragging = -1; if (from >= 0) core.moveBlock(from, i); });
    return c;
  }

  function draw() {
    const { sections, order } = core.song, len = core.songLength(), sec = Math.round(len.sec);
    const keep = [$('#secs').scrollLeft, $('#blocks').scrollLeft];
    // Cards are rebuilt, so put keyboard focus back on the same button of the same card.
    const a = document.activeElement, card = a && a.closest('.sec,.block'), place = card && [card.parentNode, [...card.parentNode.children].indexOf(card), a.getAttribute('aria-label')];
    $('#secs').replaceChildren(...sections.map(sectionCard));
    $('#blocks').replaceChildren(...order.map((b, i) => blockCard(b, i, order.length)));
    $('#secs').scrollLeft = keep[0]; $('#blocks').scrollLeft = keep[1];
    const again = place && place[0].children[place[1]] && [...place[0].children[place[1]].querySelectorAll('[aria-label]')].find(e => e.getAttribute('aria-label') === place[2]);
    if (again) again.focus({ preventScroll: true });
    $('#song-len').textContent = order.length ? `${len.bars} bars, ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}. Drag to reorder, click a name to start there.` : '';
    mark();
  }

  function mark() {
    const p = $('#song-play');
    p.textContent = core.songPlaying ? 'Stop song' : 'Play song'; p.classList.toggle('on', core.songPlaying);
    p.disabled = !core.song.order.length;
    [...$('#blocks').children].forEach((c, i) => {
      c.classList.toggle('now', i === now.i); c.style.setProperty('--p', 0);
      if (i === now.i) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current');
    });
  }

  /* Scroll the strip only, never the page. */
  function follow(c) {
    const box = $('#blocks'), a = c.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (a.left < b.left || a.right > b.right) box.scrollLeft += a.left - b.left - 20;
  }

  window.addEventListener('wub:ready', () => {
    app = Wub.app; core = app.core;
    $('#secs').dataset.empty = 'Make a groove you like, then save it here.';
    $('#blocks').dataset.empty = 'Press + Song on a section to line it up here.';
    $('#sec-save').addEventListener('click', () => {
      const id = core.saveSection(); if (!id) return;
      const box = $('#secs'); box.scrollLeft = box.scrollWidth;
      app.toast(core.section(id).name + ' saved. Click its name to rename it.');
    });
    $('#song-play').addEventListener('click', () => (core.songPlaying ? core.togglePlay() : core.playSong(0)));
    core.on('song', e => {
      if (e.i < 0 && core.songPlaying) return draw();    // renamed mid-song
      const moved = e.i !== now.i;
      now = { i: e.i, rep: e.rep || 0 };
      if (e.i < 0) return draw();
      if (moved) { mark(); follow($('#blocks').children[e.i]); }
    });
    core.on('step', e => {
      const c = now.i >= 0 && $('#blocks').children[now.i];
      if (c) c.style.setProperty('--p', (now.rep + (e.loopStep + 1) / 64) / core.song.order[now.i].reps);
    });
    draw();
  }, { once: true });
})();
