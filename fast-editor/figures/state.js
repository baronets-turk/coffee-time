figure('state', (el, api) => {
  const SRC = 'package main\n\nimport "fmt"\n\nconst query = "SELECT id FROM orders"\n\nfunc main() {\n\ttotal := 0\n\tfor i := 0; i < 10; i++ {\n\t\ttotal += i * 2\n\t}\n\tfmt.Println("total:", total)\n\tmsg := fmt.Sprintf("done in %d steps", 10)\n\tfmt.Println(msg)\n\t// the end\n}\n';
  const KW = new Set(['package', 'import', 'const', 'func', 'for', 'return', 'if', 'var', 'type', 'range']);
  const span = (cls, s) => `<span class="${cls}">${api.esc(s)}</span>`;
  const lexLine = (line, st) => {
    let out = '', i = 0;
    while (i < line.length) {
      if (st === 'block') { const e = line.indexOf('*/', i), end = e < 0 ? line.length : e + 2; out += span('c', line.slice(i, end)); i = end; if (e >= 0) st = 'code'; continue; }
      const rest = line.slice(i);
      if (rest.startsWith('//')) { out += span('c', rest); break; }
      if (rest.startsWith('/*')) { st = 'block'; out += span('c', '/*'); i += 2; continue; }
      if (rest[0] === '"') { let j = 1; while (j < rest.length && rest[j] !== '"') { if (rest[j] === '\\') j++; j++; } out += span('s', rest.slice(0, j + 1)); i += j + 1; continue; }
      const m = rest.match(/^[A-Za-z_]\w*/);
      if (m) { const w = m[0]; out += KW.has(w) ? span('k', w) : rest[w.length] === '(' ? span('f', w) : w; i += w.length; continue; }
      const n = rest.match(/^\d+/);
      if (n) { out += span('nmb', n[0]); i += n[0].length; continue; }
      out += api.esc(rest[0]); i++;
    }
    return [out, st];
  };

  const hl = { mode: 'state', info: null, lines: SRC.split('\n'), states: ['code'], html: [] };
  for (const l of hl.lines) { const [h, s] = lexLine(l, hl.states[hl.states.length - 1]); hl.html.push(h); hl.states.push(s); }
  const update = newText => {
    const lines = newText.split('\n'), old = hl.lines, delta = lines.length - old.length;
    let first = 0; while (first < old.length && first < lines.length && old[first] === lines[first]) first++;
    const states = hl.states.slice(0, first + 1), html = hl.html.slice(0, first), scanned = new Set(); let stop = -1;
    for (let i = first; i < lines.length; i++) {
      const [h, s] = lexLine(lines[i], states[i]);
      html.push(h); states.push(s); scanned.add(i);
      const oldIdx = i + 1 - delta, unchanged = i >= first + Math.max(0, delta) && lines[i] === old[i - delta];
      if (i > first && unchanged && oldIdx < hl.states.length && hl.states[oldIdx] === s) { stop = i; break; }
    }
    if (stop >= 0) for (let j = stop + 1; j < lines.length; j++) { html.push(hl.html[j - delta]); states.push(hl.states[j - delta + 1]); }
    let last = first; while (last < lines.length - 1 && lines[last + 1] !== old[last + 1 - delta]) last++;
    Object.assign(hl, { lines, states, html, info: { scanned, stop, first, last } });
  };

  const cols = api.el('div', 'ed-cols wide'), left = api.el('div'), right = api.el('div');
  cols.style.gridTemplateColumns = 'minmax(0,5fr) minmax(0,6fr)';
  const ta = api.el('textarea', 'ed-ta'); ta.rows = 17; ta.spellcheck = false; ta.wrap = 'off'; ta.value = SRC;
  const view = api.el('div', 'hl-view');
  left.append(api.el('div', 'ed-lab', 'Edit the code'), ta);
  right.append(api.el('div', 'ed-lab', 'What the editor colours'), view);
  cols.append(left, right);
  el.append(cols);
  const out = api.readout(el);
  const render = () => {
    const info = hl.info; let count = 0;
    view.innerHTML = hl.lines.map((l, i) => {
      let cls = '', lbl = '', html = hl.html[i];
      if (hl.mode === 'nostate') {
        html = lexLine(l, 'code')[0];
        if (info && i >= info.first && i <= info.last) { count++; cls = 'scan'; lbl = 're-scanned'; }
        if (hl.states[i] !== 'code') { cls = 'wrong'; lbl = 'wrong: inside a comment'; }
      } else if (info) {
        if (info.stop === i) { cls = 'stop'; lbl = 'state matches: stop'; }
        else if (info.scanned.has(i)) { cls = 'scan'; lbl = 're-scanned'; }
        count = info.scanned.size;
      }
      return `<div class="hl-line ${cls}"><span class="ln">${i + 1}</span><span>${html || ' '}</span><span class="st">${lbl}</span></div>`;
    }).join('');
    out.innerHTML = `<div class="kv"><span>lines re-scanned after the last edit<b>${count}</b></span></div>`;
  };
  ta.oninput = () => { update(ta.value); render(); };
  const c = api.controls(el);
  const change = (label, n, fn) => c.button({ label, onClick: () => { const l = ta.value.split('\n'); if (l[n] === undefined) return; l[n] = fn(l[n]); ta.value = l.join('\n'); update(ta.value); render(); } });
  c.seg({ label: 'Mode', options: [['state', 'with a state per line (Winc)'], ['nostate', 'each line alone']], value: 'state', onChange: v => { hl.mode = v; render(); } });
  change('Open /* on line 4', 3, s => s.startsWith('/*') ? s : '/* TODO: ' + s);
  change('Close it on line 9', 8, s => s.includes('*/') ? s : s + ' */');
  change('Type a letter on line 10', 9, s => s + 'x');
  render();
});
