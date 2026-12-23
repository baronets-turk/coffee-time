figure('paint', (el, api) => {
  const ROWS = 20, COLS = 40, TXT = [];
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (let r = 0; r < ROWS; r++) { const ind = Math.floor(rnd() * 4) * 2, len = 6 + Math.floor(rnd() * 26); TXT.push([ind, Math.min(COLS - 1, ind + len), r % 7 === 3 ? 'k' : r % 5 === 1 ? 's' : 'i']); }
  const narrow = el.clientWidth < 600, middle = el.clientWidth < 880;
  let big = false, t = 1, stop = null;
  const screen = (g, c, X, Y, w, h, on) => {
    const cw = w / COLS, ch = h / ROWS;
    api.box(g, X, Y, w, h, api.alpha(c.mute, 0.12), null);
    for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) {
      if (!on(r, q)) continue;
      const [a, b, k] = TXT[r];
      g.fillStyle = c.card; g.fillRect(X + q * cw, Y + r * ch, cw + 0.5, ch + 0.5);
      if (q >= a && q <= b && (q * 7 + r) % 6) { g.fillStyle = k === 'k' ? c.zed : k === 's' ? c.ok : api.alpha(c.ink, 0.7); g.fillRect(X + q * cw + 1.5, Y + r * ch + ch * 0.3, cw - 2.5, ch * 0.42); }
    }
    api.box(g, X, Y, w, h, null, c.line);
  };
  const f = api.fig(el, (g, W) => {
    const c = api.pal(), SW = narrow ? W - 80 : Math.min(340, W * 0.42), SH = SW * 0.6, X2 = narrow ? 10 : W - SW - 10, y1 = 30, y2 = y1 + SH + (narrow ? 186 : 56);
    const bands = big ? 4 : 1, per = ROWS / bands, filled = Math.floor(t * per * COLS);
    api.text(g, 'CPU drawing (Winc)', 10, 12, c.winc, 'left', 14, 700, false);
    screen(g, c, 10, y1, SW, SH, (r, q) => (r % per) * COLS + q < filled);
    for (let b = 0; b < bands; b++) {
      const hh = per * (SH / ROWS), y0 = y1 + b * hh;
      g.setLineDash([4, 3]); api.box(g, 10.5, y0 + 0.5, SW, hh, null, c.winc); g.setLineDash([]);
      api.text(g, `core ${b + 1}`, 10 + SW + 8, y0 + 10, c.winc, 'left', 11.5, 600, false);
      if (t < 1) api.circle(g, [10 + (filled % COLS + 0.5) * SW / COLS, y0 + (Math.floor(filled / COLS) + 0.5) * SH / ROWS], 4, null, c.winc);
    }
    ['Walk the pixels row by row:', 'copy each letter’s cached bitmap,', 'fill each rectangle.', big ? 'Big window: 4 strips on 4 cores.' : 'Small window: one core is enough.', 'Writes straight into the memory', 'the screen shows: no extra copy.']
      .forEach((s, i) => api.text(g, s, narrow ? 10 : 10 + SW + 64, (narrow ? y1 + SH + 18 : y1 + 14) + i * 19, c.mute, 'left', 12.5, 400, false));
    api.text(g, 'GPU drawing (Zed)', 10, y2 - 18, c.zed, 'left', 14, 700, false);
    [['1. Build a list of shapes', '1 240 letter stamps · 85 rectangles'], ['2. Sort them into batches', 'rectangles · letters from the atlas'], ['3. Copy the list to GPU memory', 'one buffer'], ['4. A few draw calls', 'thousands of GPU cores fill pixels at once']].forEach(([a, b], i) => {
      const on = t > i * 0.18;
      api.text(g, a, 10, y2 + 6 + i * 40, on ? c.ink : api.alpha(c.mute, 0.5), 'left', 13, 600, false);
      api.text(g, b, 10, y2 + 23 + i * 40, on ? c.mute : api.alpha(c.mute, 0.4), 'left', 12, 400, false);
    });
    const ax = middle ? 10 : Math.min(X2 - 260, 290), ay = middle ? y2 + 168 : y2;
    g.fillStyle = t > 0.2 ? api.alpha(c.zed, 0.45) : api.alpha(c.mute, 0.2);
    for (let i = 0; i < 48; i++) g.fillRect(ax + (i % 16) * 14, ay + 4 + Math.floor(i / 16) * 12, 11, 9);
    api.text(g, 'glyph atlas: one GPU texture', ax, ay + 50, c.mute, 'left', 11.5, 600, false);
    const done = Math.max(0, Math.min(1, (t - 0.72) / 0.12));
    screen(g, c, X2, narrow ? ay + 66 : y2 - 8, SW, SH, (r, q) => ((r * 31 + q * 17) % 97) / 97 < done);
  }, { height: narrow ? 460 + (el.clientWidth - 80) * 1.2 : middle ? 510 : 490, hover: false });
  const play = () => { if (stop) stop(); t = 0; stop = api.play(2400, p => { t = p; f.redraw(); }); };
  const c = api.controls(el);
  c.button({ label: '▶ Draw one frame', primary: true, onClick: play });
  c.seg({ label: 'Window', options: [['small', 'small'], ['big', 'big (≥ 2 M pixels)']], value: 'small', onChange: v => { big = v === 'big'; play(); } });
  api.onSeen(play);
  api.onDispose(() => stop && stop());
});
