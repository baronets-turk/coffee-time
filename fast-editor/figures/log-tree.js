{
const CH = 32, CAP = 40, KIDS = 4;
const PATHS = ['/cart 200', '/home 200', '/login 200', '/pay 200', '/help 404'];
const LOG = [...Array(16)].map((_, i) => `09:00:${String(i + 1).padStart(2, '0')} ${i === 10 ? 'ERROR no stock' : 'GET ' + PATHS[i % 5]}\n`).join('');
const WORD = 'ERROR', MARK = LOG.indexOf(WORD);
const cut = s => { const out = []; for (let i = 0; i < s.length; i += CH) out.push(s.slice(i, i + CH)); return out; };
const breaks = s => s.split('\n').length - 1;
const sum = a => a.reduce((x, y) => x + y, 0);

const chunkBox = (api, g, c, s, x, y, w, h, o = {}) => {
  api.box(g, x, y, w, h, o.fill || c.card, o.stroke || c.line, 4, o.lw || 1);
  const cw = 5.5, per = Math.floor((w - 8) / cw);
  if (per < 6) return;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  [...s].forEach((ch, i) => {
    const X = x + 5 + (i % per) * cw, Y = y + 10 + Math.floor(i / per) * 11;
    if (o.from != null && i >= o.from && i < o.from + WORD.length) { g.fillStyle = api.alpha(c.hot, 0.25); g.fillRect(X, Y - 6, cw, 12); }
    api.mono(g, ch === '\n' ? '↵' : ch, X, Y, ch === '\n' ? c.hot : c.mute, 'left', 9, 500, false);
  });
  g.restore();
};

figure('build', (el, api) => {
  const chunks = cut(LOG), BLOCKS = 3;
  const SAY = [
    'Nothing is read yet, so there is no tree, and the editor does not know how many lines the file has.',
    'Block 1 is cut into chunks. Each chunk gets its line breaks counted, and the node above stores the sum.',
    'Block 2 becomes a second branch. The root adds it up, but its total is still a partial one.',
    'The last block is in. Only now is the root’s total right: finding a line needs just the counts, but filling them in took every byte.',
  ];
  let read = 0;
  const out = api.readout(el);
  const f = api.fig(el, (g, W) => {
    const c = api.pal(), slot = (W - 20) / chunks.length, narrow = slot < 45, LY = 116, LH = 74, FY = 222;
    const X = i => 10 + i * slot, mid = i => X(i) + 2 * slot;
    for (let b = 0; b < BLOCKS; b++) {
      const on = b < read, last = b === read - 1, x = X(b * KIDS), w = slot * KIDS, m = mid(b * KIDS);
      if (on) {
        const cs = chunks.slice(b * KIDS, b * KIDS + KIDS), nw = Math.min(150, w - 8);
        api.line(g, [W / 2, 38], [m, 62], api.alpha(c.mute, 0.6), 1);
        cs.forEach((s, j) => api.line(g, [m, 88], [X(b * KIDS + j) + slot / 2, LY], api.alpha(c.mute, 0.6), 1));
        api.box(g, m - nw / 2, 62, nw, 26, c.card, last ? c.zed : c.line, 5, last ? 2 : 1);
        api.mono(g, `${sum(cs.map(breaks))} lines`, m, 75, c.ink, 'center', 12, 600, false);
        cs.forEach((s, j) => {
          const x0 = X(b * KIDS + j) + 2;
          chunkBox(api, g, c, s, x0, LY, slot - 4, LH, { stroke: last ? c.zed : c.line });
          api.mono(g, narrow ? `${breaks(s)}↵` : `${breaks(s)} × ↵`, x0 + slot / 2 - 2, LY + LH - 11, c.ink, 'center', 11.5, 600, false);
        });
      }
      api.box(g, x + 1, FY, w - 2, 26, on ? api.alpha(c.zed, 0.18) : c.bg, on ? c.zed : c.line, 3);
      api.text(g, narrow ? `block ${b + 1}` : `block ${b + 1} · ${on ? 'read' : 'still on disk'}`, x + w / 2, FY + 13, on ? c.ink : c.mute, 'center', 12, 500, false);
    }
    if (read) {
      const n = sum(chunks.slice(0, read * KIDS).map(breaks)), rw = Math.min(260, W - 20);
      api.box(g, W / 2 - rw / 2, 12, rw, 26, c.card, read === BLOCKS ? c.ok : c.mute, 5, 1.5);
      api.mono(g, read === BLOCKS ? `root: ${n} lines` : `root: ${n} lines so far`, W / 2, 25, c.ink, 'center', 12.5, 600, false);
    }
    api.text(g, 'The file on disk', 10, FY + 42, c.mute, 'left', 12, 600, false);
    if (read) f.show(mid((read - 1) * KIDS));
  }, { height: 276, hover: false, minWidth: 680 });
  const next = api.controls(el).button({ label: 'Read the next block', primary: true, onClick: () => { read++; draw(); } });
  const draw = () => { next.disabled = read === BLOCKS; out.innerHTML = SAY[read]; f.redraw(); };
  draw();
}, { '.readout': 26 });

figure('leaf', (el, api) => {
  const chunks = cut(LOG).map(s => ({ s })), sizes = [4, 4, chunks.length - 8];
  const pieces = [{ n: 1, s: 0, e: LOG.length }];
  let nextPiece = 2, step = 0, timer = 0, was = 0, fresh = new Set();
  const used = { top: false, near: false };
  const pos = () => chunks.map(c => c.s).join('').indexOf(WORD);
  const letters = node => sum(node.map(c => c.s.length));

  const insert = (at, text) => {
    let a = at, i = 0;
    while (a > chunks[i].s.length) a -= chunks[i++].s.length;
    const s = chunks[i].s.slice(0, a) + text + chunks[i].s.slice(a), half = Math.ceil(s.length / 2);
    const made = (s.length <= CAP ? [s] : [s.slice(0, half), s.slice(half)]).map(x => ({ s: x }));
    chunks.splice(i, 1, ...made);
    fresh = new Set(made);
    let k = 0, acc = 0;
    while (i >= acc + sizes[k]) acc += sizes[k++];
    sizes[k] += made.length - 1;
    let q = at, j = 0;
    while (j < pieces.length && q >= pieces[j].e - pieces[j].s) { q -= pieces[j].e - pieces[j].s; j++; }
    const p = pieces[j], add = { n: nextPiece++, s: 0, e: text.length };
    pieces.splice(j, 1, ...[{ ...p, e: p.s + q }, add, { ...p, s: p.s + q }].filter(x => x.e > x.s));
  };
  const walk = () => {
    const nodes = []; let i = 0;
    for (const n of sizes) { nodes.push(chunks.slice(i, i + n)); i += n; }
    let left = pos(), ni = 0, ci = 0; const skipN = [], skipC = [];
    while (left >= letters(nodes[ni])) { skipN.push(letters(nodes[ni])); left -= letters(nodes[ni++]); }
    const inNode = left;
    while (left >= nodes[ni][ci].s.length) { skipC.push(nodes[ni][ci].s.length); left -= nodes[ni][ci++].s.length; }
    const leaf = nodes[ni][ci];
    return { nodes, ni, skipN, inNode, leaf, leafNo: chunks.indexOf(leaf) + 1, skipC, off: left };
  };

  const rows = api.el('div', 'mk-rows');
  const row = name => { const v = api.el('div'), r = api.el('div', 'mk-row', `<b>${name}</b>`); r.append(v); rows.append(r); return v; };
  const winc = row('<span class="c-w">Winc</span> stores'), zed = row('<span class="c-z">Zed</span> stores');
  el.append(rows);
  const out = api.readout(el);
  const f = api.fig(el, (g, W) => {
    const c = api.pal(), w = walk(), slot = (W - 20) / chunks.length, narrow = slot < 45, LY = 142, LH = 74, faint = api.alpha(c.mute, 0.5);
    const X = ch => 10 + (chunks.indexOf(ch) + 0.5) * slot, nx = k => (X(w.nodes[k][0]) + X(w.nodes[k][w.nodes[k].length - 1])) / 2;
    w.nodes.forEach((node, k) => {
      const on = step >= 2 && k === w.ni;
      api.line(g, [W / 2, 38], [nx(k), 72], on ? c.hot : faint, on ? 2.5 : 1);
      node.forEach(ch => { const hit = step >= 3 && ch === w.leaf; api.line(g, [nx(k), 100], [X(ch), LY], hit ? c.hot : faint, hit ? 2.5 : 1); });
    });
    const nodeBox = (s, x, y, bw, on) => { api.box(g, x - bw / 2, y, bw, 28, c.card, on ? c.hot : c.line, 5, on ? 2.5 : 1); api.mono(g, s, x, y + 14, c.ink, 'center', 12, 600, false); };
    nodeBox(`${sum(w.nodes.map(letters))} letters`, W / 2, 10, 130, step >= 1);
    w.nodes.forEach((node, k) => nodeBox(narrow ? String(letters(node)) : `${letters(node)} letters`, nx(k), 72, narrow ? 54 : 112, step >= 2 && k === w.ni));
    chunks.forEach(ch => {
      const hit = step >= 3 && ch === w.leaf;
      chunkBox(api, g, c, ch.s, X(ch) - slot / 2 + 2, LY, slot - 4, LH, { fill: fresh.has(ch) ? api.alpha(c.winc, 0.12) : c.card, stroke: hit ? c.hot : fresh.has(ch) ? c.winc : c.line, lw: hit ? 2.5 : 1, from: step >= 4 && hit ? w.off : null });
      api.mono(g, String(ch.s.length), X(ch), LY + LH + 12, c.mute, 'center', 11, 500, false);
    });
    if (step) f.show(step >= 3 ? X(w.leaf) : step === 2 ? nx(w.ni) : W / 2);
    if (step >= 4) api.text(g, `leaf ${w.leafNo}, letter ${w.off}`, Math.max(60, Math.min(W - 60, X(w.leaf))), LY + LH + 32, c.hot, 'center', 12.5, 600, false);
  }, { height: 260, hover: false, minWidth: 680 });

  const c = api.controls(el);
  const render = () => {
    const p = pos(), w = walk(), before = []; let found = false;
    winc.innerHTML = `<b>position ${p}</b>${p !== MARK ? ` <span class="t-amb">rewritten, was ${was}</span>` : ''}`;
    const chips = pieces.map(q => {
      const len = q.e - q.s;
      if (q.n === 1 && MARK >= q.s && MARK < q.e) { before.push(MARK - q.s); found = true; } else if (!found) before.push(len);
      return `<span class="an-f k${q.n}">#${q.n}: ${len} letters</span>`;
    }).join('');
    zed.innerHTML = `<b>piece #1, letter ${MARK}</b> <span class="mute">→ pieces</span> ${chips} <span class="mute">→</span> ${before.length > 1 ? before.join(' + ') + ' = ' : ''}<b>position ${p}</b>`;
    const skip = a => a.length ? `Skip ${a.join(' + ')}` : 'Nothing to skip';
    const lines = [
      `<b>1.</b> Ask the root for position <b>${p}</b>.`,
      `<b>2.</b> ${skip(w.skipN)}, go into child ${w.ni + 1}: <b>${w.inNode}</b> letters left.`,
      `<b>3.</b> ${skip(w.skipC)}, open leaf ${w.leafNo}: <b>${w.off}</b> left.`,
      `<b>4.</b> Letter <b>${w.off}</b> of that leaf starts the word ERROR.`,
    ];
    if (!step) lines[0] = 'Both marks say the same place. Press “Follow the mark” to find its leaf.';
    out.innerHTML = lines.map((s, i) => `<div style="visibility:${i < Math.max(1, step) ? 'visible' : 'hidden'}">${s}</div>`).join('');
    top.disabled = used.top; near.disabled = used.near;
    f.redraw();
  };
  const follow = () => {
    clearInterval(timer); step = 1; render();
    timer = setInterval(() => { step++; render(); if (step >= 4) clearInterval(timer); }, 700);
  };
  const edit = (at, text) => { was = pos(); insert(at, text); follow(); };
  c.button({ label: 'Follow the mark', primary: true, onClick: follow });
  const top = c.button({ label: 'Type 4 letters at the top', onClick: () => { used.top = true; edit(0, 'log '); } });
  const near = c.button({ label: 'Add a line just above ERROR', onClick: () => { used.near = true; edit(pos() - 9, '09:00:10 GET /cart 200\n'); } });
  api.onDispose(() => clearInterval(timer));
  render();
});
}
