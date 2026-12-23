figure('bookmarks', (el, api) => {
  const ROWS = 5, PHASES = ROWS + 2;
  let S = null, prog = 1, stop = null;
  const sizeAt = v => Math.round(Math.pow(10, 8 + v / 100 * 2.6));
  const calc = () => {
    const sz = sizeAt(S.size.value), avg = Math.round(S.len.value), lines = Math.max(1, Math.floor(sz / avg));
    let stride = Math.max(64, Math.ceil(4096 / avg));
    if (stride * avg > 65536) stride = Math.max(1, Math.floor(65536 / avg));
    let cps = Math.ceil(lines / stride);
    if (cps > 1 << 20 && sz > 4 * (1 << 30)) { cps = 1 << 20; stride = Math.ceil(lines / cps); }
    const target = Math.floor(S.line.value / 1000 * (lines - 1)), mark = Math.floor(target / stride), steps = [];
    let lo = 0, hi = cps;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; steps.push({ lo, hi, mid }); if (mid <= mark) lo = mid; else hi = mid; }
    const reads = Math.max(1, Math.ceil(((target % stride) * avg + 50 * avg) / 16384));
    return { sz, avg, lines, stride, cps, target, mark, steps, reads };
  };
  const out = api.readout(el);
  const f = api.fig(el, (g, W) => {
    if (!S) return;
    const c = api.pal(), d = calc(), L = 10, span = W - 20, shown = 1 + Math.floor(prog * (PHASES - 0.001)), tx = L + d.target / Math.max(1, d.lines - 1) * span;
    const title = (s, y) => api.text(g, s, L, y, c.ink, 'left', 14, 700, false), note = (s, y, color = c.mute, weight = 400) => api.text(g, s, L, y, color, 'left', 12.5, weight, false);
    title(`1. Find the last bookmark before line ${api.n(d.target + 1)}`, 10);
    note(`In memory: ${api.n(d.cps)} bookmarks, drawn as one bar.`, 30);
    d.steps.slice(0, ROWS).forEach((s, i) => {
      if (shown <= i) return;
      const y = 46 + i * 36, X = k => L + k / d.cps * span, right = s.mid <= d.mark;
      note(`${i ? 'New middle' : 'The middle'}: line ${api.n(s.mid * d.stride + 1)}, ${right ? 'before ours. Keep the right half' : 'past ours. Keep the left half'}`, y + 8, c.ink);
      api.box(g, L, y + 18, span, 10, api.alpha(c.mute, 0.1));
      api.box(g, X(s.lo), y + 18, Math.max(2, X(s.hi) - X(s.lo)), 10, api.alpha(c.winc, 0.2));
      api.box(g, X(right ? s.mid : s.lo), y + 18, Math.max(2, X(right ? s.hi : s.mid) - X(right ? s.mid : s.lo)), 10, api.alpha(c.winc, 0.6));
      g.fillStyle = c.ink; g.fillRect(X(s.mid) - 1, y + 15, 2, 16);
    });
    if (shown > ROWS) {
      note(`${d.steps.length - ROWS} more halvings, and one bookmark is left:`, 238, c.ink);
      note(`line ${api.n(d.mark * d.stride + 1)} starts at byte ${api.n(d.mark * d.stride * d.avg)}`, 257, c.winc, 700);
    }
    title('2. Read the file from that byte', 296);
    note(`On disk: the file, ${api.bytes(d.sz)}.`, 316);
    api.box(g, L, 330, span, 26, api.alpha(c.mute, 0.1), c.line);
    if (shown > ROWS + 1) {
      const n = d.target % d.stride;
      g.fillStyle = c.hot; g.fillRect(tx - 2, 326, 4, 34);
      note(`Read ${d.reads * 16} KB here, ${n ? `pass ${n} line break${n > 1 ? 's' : ''}` : 'nothing to count'}: line ${api.n(d.target + 1)}`, 376, c.hot, 600);
    }
    out.innerHTML = `<b>${api.n(d.lines)}</b> lines, a bookmark every <b>${d.stride}</b> lines.`
      + `<div class="kv"><span>Winc’s bookmarks<b>${api.bytes(d.cps * 24)}</b></span><span>a bookmark for every line<b>${api.bytes(d.lines * 24)}</b></span><span>the whole file in memory<b class="c-z">${api.bytes(d.sz)}+</b></span></div>`;
  }, { height: 390, hover: false });
  const anim = () => { if (stop) stop(); prog = 0; stop = api.play(4500, p => { prog = p; f.redraw(); }); };
  const still = () => { if (stop) stop(); prog = 1; S.line.set(S.line.value); f.redraw(); };
  const c = api.controls(el);
  c.button({ label: 'Play the jump', primary: true, onClick: anim });
  S = {
    line: c.slider({ label: 'Go to line', min: 0, max: 1000, step: 1, value: 733, format: () => S ? api.n(calc().target + 1) : '', onInput: still }),
    size: c.slider({ label: 'File size', min: 0, max: 100, step: 1, value: 40, format: v => api.bytes(sizeAt(v)), onInput: still }),
    len: c.slider({ label: 'Average line length', min: 20, max: 400, step: 1, value: 91, format: v => Math.round(v) + ' bytes', onInput: still }),
  };
  still();
  api.onDispose(() => stop && stop());
});
