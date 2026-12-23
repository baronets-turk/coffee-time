figure('race', (el, api) => {
  const CELLS = 24, FREE = 5, MOST = 18, TYPED = 'abcdefgh', L = 6, ROW = [32, 124], SLIDE = 500;
  let ids = 0, k = 0, later = null, stop = () => {};
  const letter = ch => ({ ch, id: ids++ });
  const s = { text: [...'fast editor'].map(letter), cur: 5, at: 5, gap: FREE, moved: [0, 0], total: [0, 0], hot: [new Set(), new Set()] };
  let say = 'The whole file is in the array, twice. The red line is the cursor. Type a letter.';

  const goal = () => {
    const m = new Map([['c0', s.cur], ['c1', s.cur <= s.at ? s.cur : s.cur + s.gap]]);
    s.text.forEach((t, i) => { m.set('a' + t.id, i); m.set('g' + t.id, i < s.at ? i : i + s.gap); });
    return m;
  };
  let pos = goal();
  const cell = W => Math.min(34, (W - 12) / CELLS);

  const f = api.fig(el, (g, W) => {
    const c = api.pal(), cw = cell(W), h = Math.min(38, cw * 1.6);
    const row = (r, title, key) => {
      const y = ROW[r];
      api.text(g, title, L, y - 18, c.mute, 'left', 12.5, 600, false);
      for (let i = 0; i < CELLS; i++) api.box(g, L + i * cw + 1, y, cw - 2, h, null, api.alpha(c.line, 0.6));
      if (r && s.gap) {
        const x = L + s.at * cw + 1, w = s.gap * cw - 2;
        api.box(g, x, y, w, h, api.alpha(c.a, 0.1), null);
        g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
        for (let d = -h; d < w; d += 7) api.line(g, [x + d, y + h], [x + d + h, y], api.alpha(c.a, 0.45), 1);
        g.restore();
        api.text(g, s.at === s.cur ? 'the gap' : 'the gap waits here', Math.max(L + 56, x + w / 2), y + h + 14, c.a, 'center', 12, 600, false);
      }
      for (const t of s.text) {
        const x = L + pos.get(key + t.id) * cw, on = s.hot[r].has(t.id);
        api.box(g, x + 1, y, cw - 2, h, c.card, null);
        api.box(g, x + 1, y, cw - 2, h, on ? api.alpha(c.hot, 0.16) : null, on ? c.hot : c.line);
        api.mono(g, t.ch === ' ' ? '·' : t.ch, x + cw / 2, y + h / 2, t.ch === ' ' ? c.mute : c.ink, 'center', Math.min(16, cw * 0.72), 500, false);
      }
      g.fillStyle = c.hot; g.fillRect(L + pos.get('c' + r) * cw - 1.5, y - 6, 3, h + 12);
    };
    row(0, 'A plain array: free cells only at the end', 'a');
    row(1, 'A gap buffer: free cells in the gap', 'g');
  }, { height: 190, onTap: (x, y) => {
    flush();
    const i = Math.floor((x - L) / cell(f.W)), to = y < 95 || i <= s.at ? i : i < s.at + s.gap ? s.at : i - s.gap;
    if (to >= 0 && to <= s.text.length) go(to);
  } });
  f.canvas.style.cursor = 'pointer';

  const out = api.readout(el), letters = n => `${n} letter${n === 1 ? '' : 's'}`;
  const show = () => {
    const from = pos, to = goal();
    stop();
    const step = p => { const e = 1 - Math.pow(1 - p, 3); pos = new Map([...to].map(([key, v]) => { const a = from.get(key) ?? v; return [key, a + (v - a) * e]; })); f.redraw(); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) step(1); else { step(0); stop = api.play(SLIDE, step); }
    out.innerHTML = `<div class="kv">${['array', 'gap buffer'].map((n, r) => `<span>${n}, moved now<b class="${s.moved[r] ? 'bad' : 'ok'}">${s.moved[r]}</b></span><span>in total<b>${s.total[r]}</b></span>`).join('')}</div><div class="note">${say}</div>`;
    B.type.disabled = s.text.length >= MOST;
    B.back.disabled = !s.cur;
  };
  const count = (a, b, counted = 0) => { s.moved = [a, b]; s.total = [s.total[0] + a, s.total[1] + b - counted]; };
  const idsOf = (a, b) => new Set(s.text.slice(a, b).map(t => t.id));
  const flush = () => { if (!later) return; clearTimeout(later.timer); const run = later.run; later = null; run(); };
  api.onDispose(() => { stop(); if (later) clearTimeout(later.timer); });

  const edit = change => {
    flush();
    const d = s.gap ? Math.abs(s.cur - s.at) : 0;
    if (!d) { s.at = s.cur; change(0, new Set()); return; }
    const hot = idsOf(Math.min(s.cur, s.at), Math.max(s.cur, s.at));
    s.at = s.cur; s.hot = [new Set(), hot];
    count(0, d);
    say = `<b>First</b> the gap comes to the cursor: ${letters(d)} move.`;
    show();
    later = { run: () => change(d, hot), timer: setTimeout(flush, SLIDE + 500) };
  };
  const type = () => edit((d, hot) => {
    const right = s.text.length - s.cur, full = !s.gap, all = s.text.length;
    if (full) s.gap = FREE;
    s.hot = [idsOf(s.cur, all), full ? idsOf(0, all) : hot];
    s.text.splice(s.cur, 0, letter(TYPED[k++ % TYPED.length]));
    s.cur++; s.at++; s.gap--;
    pos.set('a' + s.text[s.cur - 1].id, s.cur - 1); pos.set('g' + s.text[s.cur - 1].id, s.cur - 1);
    count(right, full ? all : d, d);
    say = full ? `The gap was full. The gap buffer took a bigger array and copied all ${letters(all)}. This is rare.`
      : d ? `First the gap came: ${letters(d)} moved. <b>Then</b> the new letter went into it. The next letter here is free.`
        : right ? `Array: ${letters(right)} moved to make room. Gap buffer: the letter went into the gap, nothing moved.` : 'At the very end both are free: the array has empty cells there too.';
    show();
  });
  const back = () => edit((d, hot) => {
    if (!s.cur) return;
    const right = s.text.length - s.cur;
    s.hot = [idsOf(s.cur, s.text.length), hot];
    s.text.splice(--s.cur, 1); s.at--; s.gap++;
    count(right, d, d);
    say = `Array: ${right ? `${letters(right)} moved to close the hole` : 'nothing moved, it was the last letter'}. Gap buffer: the gap grew by one cell${d ? ', after it came to the cursor' : ', nothing moved'}.`;
    show();
  });
  const go = to => {
    flush();
    s.cur = to; s.hot = [new Set(), new Set()];
    count(0, 0);
    say = to === s.at ? 'The cursor is at the gap. Typing here is free.' : `Only the cursor moved. The gap waits in the old place.${s.text.length < MOST ? ' Now type a letter.' : ''}`;
    show();
  };
  const c = api.controls(el), B = {};
  B.type = c.button({ label: 'Type a letter', primary: true, onClick: type });
  B.back = c.button({ label: 'Backspace', onClick: back });
  c.button({ label: 'Cursor → start', onClick: () => go(0) });
  c.button({ label: 'Cursor → end', onClick: () => { flush(); go(s.text.length); } });
  show();
}, { '.note': innerWidth < 600 ? 48 : 24 });
