figure('bookmark-small', (el, api) => {
  const TEXT = ['server started', 'GET /home 200', 'GET /cart 200', 'user 41 logged in', 'GET /pay 200', 'GET /pay 500', 'ERROR card declined', 'retry in 5 s', 'GET /pay 200', 'GET /home 200', 'ERROR no stock', 'GET /help 404', 'user 41 logged out', 'GET /home 200', 'saving state', 'server stopped'];
  const EVERY = 4, starts = [0];
  TEXT.forEach((s, i) => starts.push(starts[i] + s.length + 1));
  const total = starts[TEXT.length], marks = TEXT.map((_, i) => i).filter(i => i % EVERY === 0);
  let read = 0, target = -1, stop = null;

  const cols = api.el('div', 'ed-cols bm-cols'), left = api.el('div'), right = api.el('div');
  const file = api.el('div', 'hl-view'), notes = api.el('div', 'bm-notes'), kept = api.el('div', 'bm-kept');
  left.append(api.el('div', 'ed-lab', 'On disk: the file'), file);
  right.append(api.el('div', 'ed-lab', 'In memory: the bookmarks'), kept, notes);
  cols.append(left, right);
  el.append(cols);
  const lines = TEXT.map(s => { const r = api.el('div', 'hl-line', `<span class="ln"></span><span>${s}</span><span class="st"></span>`); file.append(r); return r; });
  const rows = marks.map(i => { const r = api.el('div', 'bm-note', `line <b>${i + 1}</b> starts at byte <b>${starts[i]}</b>`); notes.append(r); return r; });

  const out = api.readout(el), c = api.controls(el);
  const draw = () => {
    const done = read === TEXT.length, base = target < 0 ? -1 : target - target % EVERY;
    lines.forEach((r, i) => {
      const reading = !done && read > 0 && i === read - 1, hit = i === target, counted = target >= 0 && i >= base && i < target, known = i < read && i % EVERY === 0;
      r.className = 'hl-line' + (hit ? ' bm-hit' : counted || reading ? ' scan' : known ? ' bm-known' : '');
      r.children[0].textContent = known || hit || counted ? i + 1 : '';
      r.children[2].textContent = hit ? `line ${i + 1}, found` : i === base ? 'start reading here' : counted ? 'count' : reading ? 'reading' : known ? 'bookmark' : '';
    });
    rows.forEach((r, k) => { r.style.visibility = marks[k] < read ? 'visible' : 'hidden'; r.classList.toggle('on', marks[k] === base); });
    kept.innerHTML = done ? `${marks.length} bookmarks × 24 bytes. The ${total} bytes of text are not kept.` : read ? 'Each line is read, counted and forgotten.' : 'Nothing yet.';
    if (!done) out.innerHTML = read ? 'Reading from top to bottom. At every 4th line Winc writes down where it starts.' : 'Winc has not read the file yet, so it does not know where any line starts.';
    else if (target < 0) out.innerHTML = 'The file has been read once. Now pick a line to go to.';
    else {
      const n = target - base, from = `line ${base + 1} starts at byte ${starts[base]}`;
      out.innerHTML = n ? `To show line <b>${target + 1}</b>, take the last bookmark before it: “${from}”. Open the file at byte ${starts[base]}, pass <b>${n}</b> line break${n > 1 ? 's' : ''}, and there it is.`
        : `To show line <b>${target + 1}</b>, take its own bookmark: “${from}”. Open the file at byte ${starts[base]}, and there it is. Nothing to count.`;
    }
    open.disabled = read > 0;
    pick.disabled = !done;
  };
  const open = c.button({ label: 'Read the file once', primary: true, onClick: () => {
    stop = api.play(2400, p => { const n = Math.max(1, Math.ceil(p * TEXT.length)); if (n !== read) { read = n; draw(); } });
  } });
  c.slider({ label: 'Go to line', min: 1, max: TEXT.length, step: 1, value: 1, format: v => String(Math.round(v)), onInput: v => { target = Math.round(v) - 1; draw(); } });
  const pick = el.querySelector('input[type=range]');
  api.onDispose(() => stop && stop());
  draw();
}, { '.readout': 24 });
