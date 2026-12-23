figure('work', (el, api) => {
  const W_ = '<b class="c-w">Winc</b>', Z_ = '<b class="c-z">Zed</b>';
  const JOBS = {
    type: {
      note: `A small edit. ${W_} updates the text, re-scans the few visible lines that changed and paints: done well inside one frame. ${Z_} also finishes on the main thread: patching its syntax tree for one letter takes well under its 1 ms budget, so no background thread is needed.`,
      span: 10,
      lanes: [
        ['Winc · main thread', 'winc', [[0, 0.3, 'edit'], [0.3, 0.5, 'scan lines'], [0.8, 1.2, 'paint']]],
        ['Zed · main thread', 'zed', [[0, 0.3, 'edit'], [0.3, 0.7, 'patch tree (< 1 ms)'], [1.0, 2.0, 'layout + list of shapes']]],
        ['Zed · GPU', 'gpu', [[3.0, 1.0, 'draw']]],
        ['Zed · background', 'bg', []],
      ],
    },
    paste: {
      note: `A big paste. ${Z_} gives the parser 1 ms on the main thread; it runs out, so the frame is drawn with the <b>old tree, shifted</b> to the new text (colours may lag), while a background thread finishes the parse and the screen is repainted when it is done. ${W_} re-scans only the lines on screen, plus lines below until the state settles; it does not care that 5 000 lines arrived.`,
      span: 22,
      lanes: [
        ['Winc · main thread', 'winc', [[0, 0.6, 'insert'], [0.6, 0.7, 'scan visible'], [1.3, 1.2, 'paint']]],
        ['Zed · main thread', 'zed', [[0, 0.6, 'insert'], [0.6, 1.0, 'parse: 1 ms, out of time'], [1.6, 2.0, 'frame with old colours'], [16, 2.0, 'repaint, new colours']]],
        ['Zed · GPU', 'gpu', [[3.6, 1.0, 'draw'], [18, 1.0, 'draw']]],
        ['Zed · background', 'bg', [[1.6, 14, 'parse the rest on a frozen snapshot']]],
      ],
    },
    search: {
      note: `Search a big file. ${W_} searches on the main thread in slices: 3 ms right after the key, then 8 ms per frame, with a paint between slices, so the window never freezes and hits appear as they are found. ${Z_} takes a snapshot and splits a plain-text search across the CPU cores; results come back as anchors, so they stay right even if you typed in the meantime.`,
      span: 32,
      lanes: [
        ['Winc · main thread', 'winc', [[0, 3, 'search 3 ms'], [3, 1, 'paint'], [4, 8, 'search 8 ms'], [12, 1, 'paint'], [13, 8, 'search 8 ms'], [21, 1, 'paint'], [22, 8, 'search 8 ms'], [30, 1, 'paint']]],
        ['Zed · main thread', 'zed', [[0, 0.5, 'snapshot'], [9, 2, 'show hits'], [19, 2, 'show hits']]],
        ['Zed · core 1', 'bg', [[0.5, 8.5, 'lines 1…N/4'], [9, 10, 'next part']]],
        ['Zed · core 2', 'bg', [[0.5, 8.5, 'lines N/4…N/2'], [9, 10, 'next part']]],
      ],
    },
  };
  const narrow = el.clientWidth < 560;
  let job = JOBS.type, p = 1, stop = null;
  const out = api.readout(el);
  const f = api.fig(el, (g, W, H) => {
    const c = api.pal(), L = narrow ? 14 : Math.min(170, W * 0.24), span = W - L - (narrow ? 18 : 14), now = p * job.span, sx = v => L + v / job.span * span;
    const col = { winc: c.winc, zed: c.zed, gpu: api.alpha(c.zed, 0.6), bg: api.alpha(c.zed, 0.3) };
    const step = (job.span > 20 ? 4 : 1) * (narrow ? 2 : 1);
    for (let v = 0; v <= job.span + 1e-9; v += step) { api.text(g, `${v} ms`, sx(v), 10, c.mute, 'center', 11, 400, false); g.fillStyle = api.alpha(c.line, 0.8); g.fillRect(sx(v), 20, 1, H - 40); }
    for (let fr = 8.33; fr < job.span; fr += 8.33) { api.line(g, [sx(fr), 20], [sx(fr), H - 16], c.bad, 1.2, [4, 4]); api.text(g, 'next frame', sx(fr), H - 7, c.bad, 'center', 11, 500, false); }
    job.lanes.forEach(([label, k, bars], i) => {
      const y = narrow ? 46 + i * 80 : 32 + i * 64, ends = [-1e9, -1e9];
      api.text(g, label, narrow ? L : L - 10, narrow ? y - 8 : y + 17, label.startsWith('Winc') ? c.winc : c.zed, narrow ? 'left' : 'right', 12.5, 600, narrow);
      api.box(g, L, y + 2, span, 30, api.alpha(c.mute, 0.07), null);
      bars.forEach(([s, w, t]) => {
        if (s > now) return;
        const vis = Math.min(w, now - s), px = vis / job.span * span;
        api.box(g, sx(s), y + 4, Math.max(2, px - 2), 26, col[k], null, 3);
        if (api.measure(g, t, 11.5, 600) + 12 < w / job.span * span) {
          if (px <= 30) return;
          g.save(); g.beginPath(); g.rect(sx(s), y + 4, px, 26); g.clip();
          api.text(g, t, sx(s) + 6, y + 17, k === 'bg' ? c.ink : '#fff', 'left', 11.5, 600, false);
          g.restore();
        } else if (vis >= w) {
          const lw = api.measure(g, '↑ ' + t, 11, 500), row = ends.findIndex(e => sx(s) > e + 6);
          if (row >= 0) { api.text(g, '↑ ' + t, sx(s), y + 42 + row * 12, c.mute, 'left', 11, 500, false); ends[row] = sx(s) + lw; }
        }
      });
    });
    g.fillStyle = c.ink; g.fillRect(sx(now), 20, 2, H - 40);
  }, { height: narrow ? 372 : 300, hover: false });
  const play = () => { if (stop) stop(); out.innerHTML = job.note; p = 0; stop = api.play(2600, v => { p = v; f.redraw(); }); };
  const c = api.controls(el);
  c.seg({ label: 'Job', options: [['type', 'type a letter'], ['paste', 'paste 5 000 lines'], ['search', 'search a big file']], value: 'type', onChange: v => { job = JOBS[v]; play(); } });
  c.button({ label: '▶ Replay', onClick: play });
  out.innerHTML = job.note;
  api.onSeen(play);
  api.onDispose(() => stop && stop());
}, { '.readout': 48 });
