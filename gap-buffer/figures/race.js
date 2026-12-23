figure('race', (el, api) => {
  const CELLS = 24, FREE = 5, MOST = 18, TYPED = 'abcdefgh';
  const s = { text: [...'fast editor'], cur: 5, gap: FREE, arr: [0, 0], gb: [0, 0], arrHot: [], gapHot: [], k: 0 };
  let say = 'The same text, stored in two ways. The red line is the cursor. Type a letter and see what has to move.';

  const f = api.fig(el, (g, W) => {
    const c = api.pal(), cw = Math.min(34, (W - 12) / CELLS), h = Math.min(38, cw * 1.6), L = 6;
    const row = (y, title, cells, hot, cursor) => {
      api.text(g, title, L, y - 18, c.mute, 'left', 12.5, 600, false);
      for (let i = 0; i < CELLS; i++) {
        const x = L + i * cw, ch = cells[i];
        if (ch === undefined) { api.box(g, x + 1, y, cw - 2, h, null, api.alpha(c.line, 0.6)); continue; }
        if (ch === null) {
          api.box(g, x + 1, y, cw - 2, h, api.alpha(c.a, 0.1), null);
          g.save(); g.beginPath(); g.rect(x + 1, y, cw - 2, h); g.clip();
          for (let d = -h; d < cw; d += 7) api.line(g, [x + d, y + h], [x + d + h, y], api.alpha(c.a, 0.45), 1);
          g.restore();
          continue;
        }
        const on = hot.includes(i);
        api.box(g, x + 1, y, cw - 2, h, on ? api.alpha(c.hot, 0.16) : c.card, on ? c.hot : c.line);
        api.mono(g, ch === ' ' ? '·' : ch, x + cw / 2, y + h / 2, ch === ' ' ? c.mute : c.ink, 'center', Math.min(16, cw * 0.72), 500, false);
      }
      g.fillStyle = c.hot; g.fillRect(L + cursor * cw - 1.5, y - 6, 3, h + 12);
    };
    row(32, 'A plain array: free cells only at the end', s.text, s.arrHot, s.cur);
    row(124, 'A gap buffer: free cells at the cursor', [...s.text.slice(0, s.cur), ...Array(s.gap).fill(null), ...s.text.slice(s.cur)], s.gapHot, s.cur);
    if (s.gap) api.text(g, 'the gap', L + (s.cur + s.gap / 2) * cw, 124 + h + 14, c.a, 'center', 12, 600, false);
  }, { height: 190, onTap: (x, y) => {
    const cw = Math.min(34, (f.W - 12) / CELLS), i = Math.floor((x - 6) / cw), at = y > 95 && i >= s.cur ? Math.max(s.cur, i - s.gap) : i;
    if (at >= 0 && at <= s.text.length) go(at);
  } });
  f.canvas.style.cursor = 'pointer';

  const out = api.readout(el), range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i);
  const letters = n => `${n} letter${n === 1 ? '' : 's'}`;
  const draw = () => {
    f.redraw();
    out.innerHTML = `<div class="kv"><span>plain array, moved now<b class="${s.arr[0] ? 'bad' : 'ok'}">${s.arr[0]}</b></span><span>in total<b>${s.arr[1]}</b></span><span>gap buffer, moved now<b class="${s.gb[0] ? 'bad' : 'ok'}">${s.gb[0]}</b></span><span>in total<b>${s.gb[1]}</b></span></div><div class="note">${say}</div>`;
    B.type.disabled = s.text.length >= MOST;
    B.back.disabled = !s.cur;
  };
  const count = (a, b) => { s.arr = [a, s.arr[1] + a]; s.gb = [b, s.gb[1] + b]; };
  const type = () => {
    const right = s.text.length - s.cur, full = !s.gap, all = s.text.length;
    if (full) s.gap = FREE;
    s.text.splice(s.cur, 0, TYPED[s.k++ % TYPED.length]);
    s.cur++; s.gap--;
    count(right, full ? all : 0);
    s.arrHot = range(s.cur, s.text.length);
    s.gapHot = full ? [...range(0, s.cur - 1), ...range(s.cur + s.gap, s.text.length + s.gap)] : [];
    say = full ? `The gap was full, so the gap buffer took a bigger array and copied all ${letters(all)} into it. In a real editor this is rare: each time the array grows by a lot.`
      : right ? `The array had to shift ${letters(right)} to make room. The gap buffer wrote into its first free cell, and nothing moved.` : 'At the very end both are equally good: the array has free cells there too.';
    draw();
  };
  const back = () => {
    const right = s.text.length - s.cur;
    s.text.splice(--s.cur, 1); s.gap++;
    count(right, 0);
    s.arrHot = range(s.cur, s.text.length); s.gapHot = [];
    say = `The array has to close the hole: ${letters(right)} shifted. In the gap buffer the deleted letter simply became part of the gap.`;
    draw();
  };
  const go = to => {
    const d = Math.abs(to - s.cur), from = s.cur;
    s.cur = to;
    count(0, s.gap ? d : 0);
    s.arrHot = [];
    s.gapHot = !s.gap ? [] : to < from ? range(to + s.gap, from + s.gap) : range(from, to);
    say = !d ? 'The cursor is already there.' : s.gap ? `This is the price. The gap follows the cursor, so the ${letters(d)} in between had to move to its other side. In the array only the cursor moved.` : 'The gap is empty right now, so there was nothing to carry.';
    draw();
  };
  const c = api.controls(el), B = {};
  B.type = c.button({ label: 'Type a letter', primary: true, onClick: type });
  B.back = c.button({ label: 'Backspace', onClick: back });
  c.button({ label: 'Cursor → start', onClick: () => go(0) });
  c.button({ label: 'Cursor → end', onClick: () => go(s.text.length) });
  draw();
}, { '.note': innerWidth < 600 ? 48 : 0 });
