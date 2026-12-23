figure('cost', (el, api) => {
  const SPEED = 10e9, FRAME = 1 / 120, LO = -8, HI = 0;
  let size = 6, far = 50;
  const bytes = () => Math.pow(10, size), narrow = el.clientWidth < 560;
  const f = api.fig(el, (g, W) => {
    const c = api.pal(), L = 10, R = W - 10, n = bytes(), X = t => L + (Math.max(LO, Math.min(HI, Math.log10(Math.max(t, 1e-12)))) - LO) / (HI - LO) * (R - L);
    const rows = [
      ['A key in a plain array, cursor in the middle', n / 2 / SPEED],
      ['A key in a gap buffer', 0],
      [`A jump over ${far}% of the file, then a key`, n * far / 100 / SPEED],
    ];
    for (const [t, s] of [[1e-8, '10 ns'], [1e-6, '1 µs'], [1e-4, '0.1 ms'], [1e-2, '10 ms'], [1, '1 s']]) {
      g.fillStyle = c.line; g.fillRect(X(t), 24, 1, 178);
      api.text(g, s, X(t), 212, c.mute, t === 1e-8 ? 'left' : t === 1 ? 'right' : 'center', 11, 400, false);
    }
    rows.forEach(([name, t], i) => {
      const y = 44 + i * 58, bad = t > FRAME;
      api.text(g, name, L, y - 10, c.ink, 'left', narrow ? 12 : 13, 600);
      api.box(g, L, y, Math.max(3, X(t) - L), 22, api.alpha(bad ? c.bad : c.ok, 0.75), null, 3);
      const s = t ? api.t(t) : 'nothing moves', w = api.measure(g, s, 13, 600), x = X(t) + 8;
      api.text(g, s, x + w > R ? X(t) - 8 : x, y + 11, x + w > R ? '#fff' : bad ? c.bad : c.ok, x + w > R ? 'right' : 'left', 13, 600, false);
    });
    api.line(g, [X(FRAME), 20], [X(FRAME), 202], c.hot, 1.5, [5, 4]);
    api.text(g, 'one screen refresh', X(FRAME) - 5, 12, c.hot, 'center', 11.5, 600, false);
  }, { height: 222, hover: false });
  const out = api.readout(el), c = api.controls(el);
  const draw = () => {
    f.redraw();
    const t = bytes() * far / 100 / SPEED;
    out.innerHTML = t <= FRAME ? 'Even the jump fits into one screen refresh, so nobody will ever notice it.' : `The jump takes ${api.t(t)}, longer than one screen refresh. That is a visible hitch, but only once per jump, not on every key.`;
  };
  c.slider({ label: 'File size', min: 3, max: 9, step: 0.1, value: size, format: v => { const b = Math.pow(10, v); return b >= 1e9 ? '1 GB' : b >= 1e6 ? `${+(b / 1e6).toPrecision(2)} MB` : `${+(b / 1e3).toPrecision(2)} KB`; }, onInput: v => { size = v; draw(); } });
  c.slider({ label: 'Jump over', min: 1, max: 100, step: 1, value: far, format: v => Math.round(v) + '% of the file', onInput: v => { far = Math.round(v); draw(); } });
  draw();
}, { '.readout': 24 });
