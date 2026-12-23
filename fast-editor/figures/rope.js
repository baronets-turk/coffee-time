figure('rope', (el, api) => {
  const SRC = 'package main\nimport "fmt"\ntype Order struct {\n\tID    int\n\tPrice float64\n\tQty   int\n}\nfunc total(o Order) float64 {\n\treturn o.Price * float64(o.Qty)\n}\nfunc main() {\n\to := Order{ID: 1, Price: 9.5, Qty: 3}\n\tt := total(o)\n\tif t > 20 {\n\t\tfmt.Println("big order", t)\n\t}\n\tfor i := 0; i < 3; i++ {\n\t\tfmt.Println(i)\n\t}\n\tfmt.Println("done")\n\t_ = o\n\t_ = t\n}\n// end of file'.split('\n');
  const LEAF = 4, KIDS = 4;
  const total = (a, k) => a.reduce((s, x) => s + x[k], 0);
  let nid = 0;
  const leaf = (lines, gen) => ({ id: ++nid, leaf: true, lines, gen, nl: lines.length, bytes: lines.reduce((a, l) => a + l.length + 1, 0) });
  const node = (kids, gen) => ({ id: ++nid, leaf: false, kids, gen, nl: total(kids, 'nl'), bytes: total(kids, 'bytes') });
  const build = lines => {
    let lvl = [];
    for (let i = 0; i < lines.length; i += 3) lvl.push(leaf(lines.slice(i, i + 3), 0));
    while (lvl.length > 1) { const up = []; for (let i = 0; i < lvl.length; i += KIDS) up.push(node(lvl.slice(i, i + KIDS), 0)); lvl = up; }
    return lvl[0];
  };
  const insert = (n, at, text, gen) => {
    if (n.leaf) {
      const ls = n.lines.slice(); ls.splice(at, 0, text);
      if (ls.length <= LEAF) return [leaf(ls, gen)];
      const h = Math.ceil(ls.length / 2); return [leaf(ls.slice(0, h), gen), leaf(ls.slice(h), gen)];
    }
    let i = 0; while (i < n.kids.length - 1 && at > n.kids[i].nl) { at -= n.kids[i].nl; i++; }
    const kids = n.kids.slice(); kids.splice(i, 1, ...insert(n.kids[i], at, text, gen));
    if (kids.length <= KIDS) return [node(kids, gen)];
    const h = Math.ceil(kids.length / 2); return [node(kids.slice(0, h), gen), node(kids.slice(h), gen)];
  };
  const find = (root, line) => {
    const path = [], notes = []; let n = root, l = line;
    while (true) {
      path.push(n);
      if (n.leaf) { notes.push(`Leaf: it is line ${l + 1} of this chunk → <code>${api.esc(n.lines[l].trim())}</code>`); break; }
      let i = 0; const skipped = [];
      while (i < n.kids.length - 1 && l >= n.kids[i].nl) { skipped.push(n.kids[i].nl); l -= n.kids[i].nl; i++; }
      notes.push(skipped.length ? `Skip ${skipped.length} child${skipped.length > 1 ? 'ren' : ''} without opening ${skipped.length > 1 ? 'them' : 'it'} (${skipped.join(' + ')} lines) → child ${i + 1}, where it is line ${l + 1}` : `Line ${l + 1} is inside the first child → go down`);
      n = n.kids[i];
    }
    return { path, notes };
  };
  const count = (n, fn) => { let c = fn(n) ? 1 : 0; if (!n.leaf) for (const k of n.kids) c += count(k, fn); return c; };

  const R = { root: build(SRC), prev: null, gen: 0, path: [], timer: null, k: 0 };
  const out = api.readout(el);
  out.innerHTML = '<span class="mute">Pick a line and press “Find this line”.</span>';
  const f = api.fig(el, (g, W, H) => {
    const c = api.pal(), leaves = [], all = [];
    (function walk(n, d) { n._d = d; all.push(n); if (n.leaf) leaves.push(n); else n.kids.forEach(k => walk(k, d + 1)); })(R.root, 0);
    const maxD = leaves[0]._d, slot = (W - 20) / leaves.length, leafY = H - 80;
    const ys = []; for (let d = 0; d <= maxD; d++) ys[d] = d === maxD ? leafY : 14 + d * ((leafY - 84) / Math.max(1, maxD - 1));
    leaves.forEach((n, i) => { n._x = 10 + (i + 0.5) * slot; });
    for (let d = maxD - 1; d >= 0; d--) all.filter(n => n._d === d).forEach(n => { n._x = (n.kids[0]._x + n.kids[n.kids.length - 1]._x) / 2; });
    all.forEach(n => { n._y = ys[n._d]; });
    const ids = new Set(all.map(n => n.id)), onPath = new Set(R.path.map(n => n.id));
    const IW = Math.min(150, W / 4), IH = 36, LW = Math.min(slot - 6, 160), LH = 56;
    for (const n of all) if (!n.leaf) for (const k of n.kids) api.line(g, [n._x, n._y + IH], [k._x, k._y], onPath.has(n.id) && onPath.has(k.id) ? c.hot : api.alpha(c.mute, 0.45), onPath.has(k.id) ? 2.5 : 1);
    if (R.prev && R.prev !== R.root) {
      const px = 10 + Math.min(95, IW * 0.65), py = ys[0], pw = Math.min(190, IW * 1.3);
      for (const k of R.prev.kids || []) if (ids.has(k.id)) api.line(g, [px, py + IH], [k._x, k._y], c.mute, 1, [5, 4]);
      g.setLineDash([5, 4]); api.box(g, px - pw / 2, py, pw, IH, c.bg, c.mute, 5); g.setLineDash([]);
      api.text(g, 'previous version’s root', px, py + 12, c.mute, 'center', 11, 600, false);
      api.mono(g, `${R.prev.nl} lines · still valid`, px, py + 26, c.mute, 'center', 10.5, 400, false);
    }
    for (const n of all) {
      const fresh = R.gen > 0 && n.gen === R.gen, path = onPath.has(n.id), w = n.leaf ? LW : IW, h = n.leaf ? LH : IH;
      api.box(g, n._x - w / 2, n._y, w, h, fresh ? api.alpha(c.winc, 0.18) : c.card, path ? c.hot : fresh ? c.winc : api.alpha(c.mute, 0.6), 5, path ? 2.5 : 1);
      if (!n.leaf) { api.mono(g, `${n.nl} lines · ${n.bytes} B`, n._x, n._y + IH / 2, c.ink, 'center', 11.5, 600, false); continue; }
      api.text(g, `${n.nl} lines · ${n.bytes} B`, n._x, n._y + 12, c.ink, 'center', 11, 600, false);
      for (let j = 0; j < Math.min(2, n.lines.length); j++) {
        let s = n.lines[j].replace(/\t/g, '  ').trim();
        while (s.length > 1 && api.measure(g, s, 10, 400, true) > w - 10) s = s.slice(0, -2) + '…';
        api.mono(g, s || '·', n._x, n._y + 29 + j * 13, c.mute, 'center', 10, 400, false);
      }
    }
    if (R.path.length) f.show(R.path[R.path.length - 1]._x);
    const made = R.gen > 0 ? count(R.root, n => n.gen === R.gen) : 0;
    api.text(g, R.gen > 0 ? `the last insert created ${made} of ${all.length} nodes; the other ${all.length - made} are shared with the previous version` : `${all.length} nodes · ${leaves.length} chunks`, W - 8, H - 10, c.mute, 'right', 12, 500, false);
  }, { height: 320, hover: false, minWidth: 680 });
  const c = api.controls(el);
  const sl = c.slider({ label: 'Line', min: 1, max: R.root.nl, step: 1, value: 17, format: v => String(Math.round(v)), onInput: () => { R.path = []; f.redraw(); } });
  c.button({ label: 'Find this line', onClick: () => {
    clearInterval(R.timer);
    const line = Math.round(sl.value) - 1, { path, notes } = find(R.root, line);
    let i = 0; R.path = [];
    out.innerHTML = `<b>Find line ${line + 1}:</b>`;
    R.timer = setInterval(() => {
      R.path = path.slice(0, i + 1); f.redraw();
      out.innerHTML += `<br>${i + 1}. ${notes[i]}`;
      if (++i >= path.length) { clearInterval(R.timer); out.innerHTML += `<br><span class="mute">${path.length} nodes opened out of ${count(R.root, () => true)}. A 1 GB file in 128-byte chunks needs about 8 levels.</span>`; }
    }, 450);
  } });
  c.button({ label: 'Insert a line here', onClick: () => {
    clearInterval(R.timer);
    if (R.root.nl >= 40) { out.textContent = 'The tree is full. Press Reset under the figure.'; return; }
    const at = Math.round(sl.value) - 1;
    R.prev = R.root; R.gen++;
    const r = insert(R.root, at, `// new line ${++R.k}`, R.gen);
    R.root = r.length > 1 ? node(r, R.gen) : r[0];
    R.path = find(R.root, at).path;
    sl.set(sl.value, R.root.nl); f.redraw();
    out.innerHTML = `<b>Inserted a line before line ${at + 1}.</b> Only the chunk that got the line and the nodes above it are new (orange): <b>${count(R.root, n => n.gen === R.gen)}</b> nodes. ${r.length > 1 ? 'The root split, so the tree grew one level. ' : ''}Every other node is shared. The dashed box is the old root: it still sees the old text, a free snapshot for a background thread.`;
  } });
  api.onDispose(() => clearInterval(R.timer));
}, { '.readout': innerWidth < 600 ? 190 : 93 });
