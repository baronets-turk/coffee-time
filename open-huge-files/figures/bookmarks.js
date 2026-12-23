figure('bookmarks', (el, api) => {
  const TEXT = ['boot ok', 'disk mounted', 'network up', 'GET /menu 200', 'GET /menu 200', 'POST /order 201', 'GET /order/7 200', 'WARN slow disk', 'GET /menu 200', 'POST /order 500', 'ERROR no coffee', 'retry in 5 s', 'coffee refilled', 'POST /order 201', 'GET /menu 200', 'bye'];
  const EVERY = 4, starts = [0];
  TEXT.forEach((s, i) => starts.push(starts[i] + s.length + 1));
  let read = 0, target = -1, stop = null;

  const cols = api.el('div', 'cols hf-cols'), left = api.el('div'), right = api.el('div');
  const file = api.el('div', 'hf-file'), kept = api.el('div', 'hf-kept'), notes = api.el('div');
  left.append(api.el('div', 'label', 'On disk: the log'), file);
  right.append(api.el('div', 'label', 'In memory: the bookmarks'), kept, notes);
  cols.append(left, right);
  el.append(cols);
  const lines = TEXT.map(s => { const r = api.el('div', 'hf-line', `<i></i><span>${s}</span><em></em>`); file.append(r); return r; });
  const marks = TEXT.map((_, i) => i).filter(i => i % EVERY === 0);
  const rows = marks.map(i => { const r = api.el('div', 'hf-mark', `line <b>${i + 1}</b> starts at byte <b>${starts[i]}</b>`); notes.append(r); return r; });

  const out = api.readout(el), c = api.controls(el);
  const draw = () => {
    const done = read === TEXT.length, base = target < 0 ? -1 : target - target % EVERY;
    lines.forEach((r, i) => {
      const hit = i === target, counted = target >= 0 && i >= base && i < target, reading = !done && i === read - 1, known = i < read && i % EVERY === 0;
      r.className = 'hf-line' + (hit ? ' hit' : counted || reading ? ' scan' : known ? ' known' : '');
      r.children[0].textContent = hit || counted || known ? i + 1 : '';
      r.children[2].textContent = hit ? 'here' : counted ? 'count' : reading ? 'reading' : '';
    });
    rows.forEach((r, k) => { r.style.visibility = marks[k] < read ? 'visible' : 'hidden'; r.classList.toggle('on', marks[k] === base); });
    kept.textContent = done ? 'Four short notes. The text itself was not kept.' : read ? 'Each line is counted and forgotten.' : 'Empty: the log has not been read yet.';
    const n = target - base;
    out.innerHTML = !read ? 'Press the button to read the log once.' : !done ? 'Reading from top to bottom, with a note at every 4th line.' : target < 0 ? 'Done. Now pick any line.'
      : `Line <b>${target + 1}</b>: take the last bookmark before it, open the file at byte <b>${starts[base]}</b>, ${n ? `and pass <b>${n}</b> line break${n > 1 ? 's' : ''}.` : 'and you are there.'}`;
    open.disabled = read > 0;
    pick.disabled = !done;
  };
  const open = c.button({ label: 'Read the log once', primary: true, onClick: () => {
    stop = api.play(2200, p => { const n = Math.max(1, Math.ceil(p * TEXT.length)); if (n !== read) { read = n; draw(); } });
  } });
  c.slider({ label: 'Go to line', min: 1, max: TEXT.length, step: 1, value: 1, format: v => String(Math.round(v)), onInput: v => { target = Math.round(v) - 1; draw(); } });
  const pick = el.querySelector('input[type=range]');
  api.onDispose(() => stop && stop());
  draw();
}, { '.readout': 24 });
