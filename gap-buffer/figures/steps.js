figure('steps', (el, api) => {
  const CELLS = 17, L = 6, GAP = null;
  const row = (...parts) => parts.flatMap(([kind, v]) => kind === 'gap' ? Array(v).fill(GAP) : [...v].map(ch => ({ ch, kind })));
  const ROWS = [
    { name: 'The file on disk', note: '11 letters', cells: row(['', 'fast editor']) },
    { name: '1. Open', note: 'the whole file goes in, plus a gap', cells: row(['', 'fast '], ['gap', 6], ['', 'editor']), cur: 5, from: [[0, 0, 5], [5, 11, 6]] },
    { name: '2. Type “go ”', note: 'the gap fills, nothing moves', cells: row(['', 'fast '], ['new', 'go '], ['gap', 3], ['', 'editor']), cur: 8, from: [[0, 0, 5], [11, 11, 6]] },
    { name: '3. Move the cursor', note: 'the gap stays, nothing moves', cells: row(['', 'fast go '], ['gap', 3], ['', 'editor']), cur: 0, from: [[0, 0, 8], [11, 11, 6]] },
    { name: '4. Type: first the gap comes', note: '8 letters move', cells: row(['gap', 3], ['hot', 'fast go '], ['', 'editor']), cur: 0, from: [[0, 3, 8, true], [11, 11, 6]] },
    { name: '5. Then “a ” goes in', note: 'nothing else moves', cells: row(['new', 'a '], ['gap', 1], ['', 'fast go editor']), cur: 2, from: [[3, 3, 14]] },
    { name: '6. Save', note: 'both parts, without the gap', cells: row(['', 'a fast go editor']), from: [[0, 0, 2], [3, 2, 14]] },
  ];
  const side = innerWidth >= 760, h = side ? 34 : 30, top = side ? 10 : 28, pitch = side ? 72 : 82;
  api.fig(el, (g, W) => {
    const c = api.pal(), cw = Math.min(34, (W - L * 2 - (side ? 270 : 0)) / CELLS);
    const X = i => L + i * cw, Y = k => top + k * pitch;
    ROWS.forEach((r, k) => (r.from || []).forEach(([a, b, n, hot]) => {
      const y0 = Y(k - 1) + h, y1 = Y(k);
      g.beginPath(); g.moveTo(X(a) + 1, y0); g.lineTo(X(a + n) - 1, y0); g.lineTo(X(b + n) - 1, y1); g.lineTo(X(b) + 1, y1); g.closePath();
      g.fillStyle = hot ? api.alpha(c.hot, 0.16) : api.alpha(c.mute, 0.09); g.fill();
    }));
    ROWS.forEach((r, k) => {
      const y = Y(k);
      r.cells.forEach((cell, i) => {
        const x = X(i) + 1, w = cw - 2;
        if (cell === GAP) {
          api.box(g, x, y, w, h, c.bg, null);
          api.box(g, x, y, w, h, api.alpha(c.a, 0.1), null);
          g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
          for (let d = -h; d < cw; d += 7) api.line(g, [x + d, y + h], [x + d + h, y], api.alpha(c.a, 0.45), 1);
          g.restore();
          return;
        }
        const color = { hot: c.hot, new: c.acc }[cell.kind];
        api.box(g, x, y, w, h, c.card, null);
        api.box(g, x, y, w, h, color ? api.alpha(color, 0.16) : null, color || c.line);
        api.mono(g, cell.ch === ' ' ? '·' : cell.ch, x + w / 2, y + h / 2, cell.ch === ' ' ? c.mute : c.ink, 'center', Math.min(16, cw * 0.72), 500, false);
      });
      if (r.cur !== undefined) { g.fillStyle = c.hot; g.fillRect(X(r.cur) - 1.5, y - 5, 3, h + 10); }
      if (side) {
        api.text(g, r.name, X(CELLS) + 18, y + h / 2 - 9, c.ink, 'left', 14, 600, false);
        api.text(g, r.note, X(CELLS) + 18, y + h / 2 + 10, c.mute, 'left', 13, 500, false);
        return;
      }
      api.text(g, r.name, L, y - 15, c.ink, 'left', 12.5, 600);
      api.text(g, r.note, L + api.measure(g, r.name, 12.5, 600) + 7, y - 15, c.mute, 'left', 12, 500);
    });
  }, { height: top + (ROWS.length - 1) * pitch + h + 10, hover: false });
});
