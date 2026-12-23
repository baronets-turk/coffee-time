figure('anchors', (el, api) => {
  const CAP = 10, HOME = 6, WORD = 'world', MOST = 19;
  const an = { marked: false, was: HOME, at: HOME, ins: { 1: 'Hello world' }, frags: [{ ins: 1, s: 0, e: 11, del: [] }], undo: {}, next: 2, stack: [], redo: [] };
  let leaves = ['Hello ', 'world'], fresh = [];
  const undone = id => (an.undo[id] || 0) % 2 === 1;
  const vis = f => !undone(f.ins) && f.del.every(d => undone(d));
  const text = () => an.frags.filter(vis).map(f => an.ins[f.ins].slice(f.s, f.e)).join('');
  const num = f => Object.keys(an.ins).indexOf(String(f.ins)) + 1;
  const holds = f => f.ins === 1 && f.s <= HOME && HOME < f.e;
  const split = pos => {
    let acc = 0;
    for (let i = 0; i < an.frags.length; i++) {
      const f = an.frags[i];
      if (pos === acc) return i;
      if (!vis(f)) continue;
      const len = f.e - f.s;
      if (pos < acc + len) { const k = pos - acc; an.frags.splice(i, 1, { ...f, e: f.s + k, del: f.del.slice() }, { ...f, s: f.s + k, del: f.del.slice() }); return i + 1; }
      acc += len;
    }
    return an.frags.length;
  };
  const begin = () => { const id = an.next++; an.stack.push(id); an.redo = []; return id; };
  const insert = (pos, s) => { const id = begin(); an.ins[id] = s; an.frags.splice(split(pos), 0, { ins: id, s: 0, e: s.length, del: [] }); };
  const remove = (a, b) => { const id = begin(), i = split(a), j = split(b); for (let k = i; k < j; k++) if (vis(an.frags[k])) an.frags[k].del.push(id); };
  const before = () => {
    const parts = [];
    for (const f of an.frags) {
      if (holds(f)) { if (HOME > f.s || !parts.length) parts.push(HOME - f.s); break; }
      if (vis(f)) parts.push(f.e - f.s);
    }
    return parts;
  };
  const patch = (old, now) => {
    let a = 0, z = 0;
    while (a < old.length && a < now.length && old[a] === now[a]) a++;
    while (z < old.length - a && z < now.length - a && old[old.length - 1 - z] === now[now.length - 1 - z]) z++;
    let acc = 0, added = now.slice(a, now.length - z);
    const out = [], end = old.length - z;
    fresh = [];
    leaves.forEach((s, i) => {
      const from = acc, to = acc += s.length, cutA = Math.max(0, Math.min(s.length, a - from)), cutZ = Math.max(cutA, Math.min(s.length, end - from));
      const here = added && (a < to || i === leaves.length - 1 || (a === to && a > 0));
      const t = s.slice(0, cutA) + (here ? added : '') + s.slice(cutZ);
      if (here) added = '';
      const half = Math.ceil(t.length / 2), made = t.length > CAP ? [t.slice(0, half), t.slice(half)] : t ? [t] : [];
      if (t !== s) made.forEach((_, k) => fresh.push(out.length + k));
      out.push(...made);
    });
    leaves = out;
  };

  const cols = api.el('div', 'ed-cols an-cols wide');
  const card = (cls, name, how) => { const d = api.el('div', 'an-card', `<b class="${cls}">${name}</b><span class="an-how">${how}</span>`), mark = api.el('div', 'an-mark'); d.append(mark); cols.append(d); return { d, mark }; };
  const winc = card('c-w', 'Winc', 'The mark is a position in the text, counted from 0. An edit in front of it means a new number.');
  const zed = card('c-z', 'Zed', 'The mark is a letter of a piece. The piece never changes, so the mark doesn’t either.');
  const sum = api.el('div', 'an-sum');
  zed.d.append(sum);
  el.append(cols);

  const f = api.fig(el, (g, W) => {
    const c = api.pal(), tint = [c.zed, c.winc, c.ok, c.amb, c.hot], t = text(), pos = an.at, on = an.marked, two = innerWidth > 700;
    const gap = 14, cw = Math.min(21, (W - 8 - gap * 3) / MOST), faint = api.alpha(c.mute, 0.5), RY = 62, LY = 142, PY = LY + 60;
    const from = [];
    an.frags.filter(vis).forEach(q => { for (let i = q.s; i < q.e; i++) from.push({ n: num(q), i }); });
    let x = (W - t.length * cw - gap * (leaves.length - 1)) / 2, acc = 0;
    const boxes = leaves.map(s => { const b = { s, x, w: s.length * cw, at: acc }; x += b.w + gap; acc += s.length; return b; });
    const hit = b => on && pos >= b.at && pos < b.at + b.s.length;
    if (on) for (const s of two ? [W / 4, W * 3 / 4] : [W / 2]) api.arrow(g, [s, 2], [W / 2 + Math.sign(s - W / 2) * 62, two ? RY + 10 : RY - 2], c.hot, 2);
    if (on && two) api.text(g, `position ${pos}`, W / 2, 34, c.hot, 'center', 14, 600);
    if (on && !two) api.text(g, `position ${pos}`, W / 2 + 14, 28, c.hot, 'left', 14, 600);
    boxes.forEach(b => api.line(g, [W / 2, RY + 28], [b.x + b.w / 2, LY - 20], hit(b) ? c.hot : faint, hit(b) ? 2.5 : 1));
    api.box(g, W / 2 - 56, RY, 112, 28, c.card, on ? c.hot : c.line, 5, on ? 2 : 1);
    api.mono(g, `${t.length} letters`, W / 2, RY + 14, c.ink, 'center', 12, 600, false);
    boxes.forEach((b, i) => {
      api.text(g, b.w > 100 ? `leaf ${i + 1}: ${b.s.length} letters` : `leaf ${i + 1}`, b.x + b.w / 2, LY - 10, c.mute, 'center', 11.5, 500);
      [...b.s].forEach((ch, k) => {
        const p = b.at + k, X = b.x + k * cw;
        api.mono(g, ch === ' ' ? '·' : ch, X + cw / 2, LY + 16, ch === ' ' ? c.mute : c.ink, 'center', 16, on && p >= pos && p < pos + WORD.length ? 700 : 500, false);
        api.mono(g, String(p), X + cw / 2, LY + 34, c.mute, 'center', cw < 18 ? 9 : 10, 500, false);
        if (on && p >= pos && p < pos + WORD.length) { g.fillStyle = c.hot; g.fillRect(X, LY + 41, cw, 3); }
      });
      api.box(g, b.x, LY, b.w, 44, null, hit(b) ? c.hot : fresh.includes(i) ? c.winc : c.line, 4, hit(b) ? 2 : 1);
    });
    const X = p => { const b = boxes.find(q => p < q.at + q.s.length); return b.x + (p - b.at) * cw; };
    for (let a = 0, z; a < t.length; a = z) {
      for (z = a + 1; z < t.length && from[z].n === from[a].n && from[z].i === from[z - 1].i + 1;) z++;
      const x0 = X(a), w = X(z - 1) + cw - x0, color = tint[from[a].n - 1];
      api.box(g, x0 + 1, PY, w - 2, 42, api.alpha(color, 0.15), color, 4, 1);
      api.text(g, `piece #${from[a].n}`, x0 + w / 2, PY + 13, c.ink, 'center', 12, 600, false);
      for (let p = a; p < z; p++) {
        const here = on && p === pos, m = X(p) + cw / 2;
        if (here) api.box(g, m - cw / 2 + 1, PY + 22, cw - 2, 17, c.hot, null, 3);
        api.mono(g, String(from[p].i), m, PY + 31, here ? c.bg : c.mute, 'center', cw < 18 ? 9 : 10, here ? 700 : 500, false);
      }
    }
    api.text(g, 'The text tree', 2, RY + 14, c.mute, 'left', 12, 600, false);
    if (two && W > 700) {
      api.text(g, 'Leaves: where letters are kept', 2, LY + 22, c.mute, 'left', 12, 500, false);
      api.text(g, 'Pieces: what was typed when (Zed)', 2, PY + 21, c.mute, 'left', 12, 500, false);
    }
  }, { height: 252, hover: false });

  const out = api.readout(el), c = api.controls(el), B = {};
  let say = 'The text sits in the tree at the bottom. Nothing is marked yet.';
  const render = () => {
    const t = text(), parts = before(), now = parts.reduce((a, b) => a + b, 0);
    if (now !== an.at) { an.was = an.at; an.at = now; }
    const idle = '<span class="mute">no mark yet</span>', d = an.at - an.was;
    winc.mark.innerHTML = an.marked ? `position ${an.at}${d ? ` <span class="t-amb">was ${an.was}, ${d > 0 ? '+' : '−'}${Math.abs(d)}</span>` : ''}` : idle;
    zed.mark.innerHTML = an.marked ? `piece #1, letter ${HOME}` : idle;
    sum.innerHTML = an.marked ? `letters in front of it now: ${parts.length > 1 ? parts.join(' + ') + ' = ' : ''}<b>${an.at}</b>` : '&nbsp;';
    out.innerHTML = say;
    const full = !an.marked || an.next > 5;
    B.find.disabled = an.marked;
    B.big.disabled = full || t.includes('big ');
    B.oh.disabled = full || t.startsWith('Oh, ');
    B.del.disabled = full || !t.includes('Hello ');
    B.undo.disabled = !an.stack.length;
    B.redo.disabled = !an.redo.length;
    f.redraw();
  };
  const flip = (from, to) => { const id = from.pop(); an.undo[id] = (an.undo[id] || 0) + 1; to.push(id); };
  const button = (label, act, words, primary) => c.button({ label, primary, onClick: () => {
    const old = text(), at = an.at;
    act();
    patch(old, text());
    const next = before().reduce((a, b) => a + b, 0);
    say = words + (old === text() ? '' : at === next ? ' The mark is not affected.' : ` “world” is now at position ${next}: Winc rewrote its mark. In piece #1 its “w” is still letter ${HOME}, so Zed’s mark stays.`);
    render();
  } });
  B.find = button('Mark “world”', () => { an.marked = true; }, 'Two leaves, but one piece: all the text was there when the file was opened. So both numbers of “w” are 6 for now.', true);
  B.big = button('Type “big ” before “world”', () => insert(text().indexOf(WORD), 'big '), 'A new piece.');
  B.oh = button('Type “Oh, ” at the start', () => insert(0, 'Oh, '), 'A new piece.');
  B.del = button('Delete “Hello ”', () => { const i = text().indexOf('Hello '); remove(i, i + 6); }, 'Letters 0–5 of piece #1 are hidden, and the rest keep their numbers.');
  B.undo = button('Undo', () => flip(an.stack, an.redo), 'Undone.');
  B.redo = button('Redo', () => flip(an.redo, an.stack), 'Done again.');
  render();
}, { '.readout': 48 });
