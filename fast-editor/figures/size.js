figure('size', (el, api) => {
  const K = 1024, M = K * K, G = M * K, T = G * K;
  const SIZES = { a: ['1 MB', M], b: ['100 MB', 100 * M], c: ['1 GB', G], d: ['1 TB', T] };
  const size = b => b >= T ? `${+(b / T).toFixed(1)} TB` : b >= G ? `${+(b / G).toFixed(1)} GB` : b >= M ? `${+(b / M).toFixed(1)} MB` : `${Math.round(b / K)} KB`;
  const time = s => s >= 60 ? `${Math.round(s / 60)} min` : s >= 1 ? `${s.toFixed(1)} s` : s >= 0.01 ? `${Math.round(s * 1e3)} ms` : `${(s * 1e3).toFixed(1)} ms`;
  const levels = (n, leaf, kids) => { const r = [Math.ceil(n / leaf)]; while (r[0] > 1) r.unshift(Math.ceil(r[0] / kids)); return r; };
  const stacked = el.clientWidth < 620, RH = 25, TOP = 34;
  let key = 'c';
  const calc = () => {
    const n = SIZES[key][1], gap = Math.max(5760, n / M);
    return { n, big: n > 16 * M, refused: n > 6 * G, gap, marks: Math.ceil(n / gap), zed: levels(n, 128, 12), winc: levels(n, 984, 24) };
  };
  const pyramid = (g, c, rows, w, col, ghost) => {
    const cx = 10 + w / 2, max = Math.log(T / 128), bars = rows.map((n, i) => ({ n, bw: 30 + (w - 34) * Math.log(n) / max, y: TOP + i * RH, last: i === rows.length - 1 }));
    if (ghost) g.setLineDash([4, 3]);
    bars.forEach(b => api.box(g, cx - b.bw / 2, b.y, b.bw, RH - 6, api.alpha(col, b.last ? 0.24 : 0.1), col, 4));
    g.setLineDash([]);
    const pts = bars.map(b => [cx - b.bw * 0.36, b.y + (RH - 6) / 2]);
    pts.slice(1).forEach((p, i) => api.line(g, pts[i], p, c.hot, 1.8));
    pts.forEach(p => api.circle(g, p, 3, null, c.hot));
    bars.forEach((b, i) => {
      const s = i === 0 ? 'root' : api.n(b.n) + (b.last ? ' chunks' : ''), y = b.y + (RH - 6) / 2;
      if (api.measure(g, s, 11.5, 600, true) < b.bw * 0.66) api.mono(g, s, cx + b.bw * 0.04, y, c.ink, 'center', 11.5, 600, false);
      else api.mono(g, s, cx + b.bw / 2 + 6, y, c.ink, 'left', 11.5, 600, false);
    });
  };
  const f = api.fig(el, (g, W) => {
    const c = api.pal(), d = calc(), pw = stacked ? W - 20 : (W - 50) / 2;
    const title = (s, col) => api.text(g, s, 10, 14, col, 'left', 13, 600, false);
    title(d.refused ? 'Zed: it refuses this file; the tree would be' : `Zed: ${d.zed.length} levels, all in memory`, c.zed);
    pyramid(g, c, d.zed, pw, c.zed, d.refused);
    g.save();
    g.translate(stacked ? 0 : pw + 30, stacked ? 330 : 0);
    if (!d.big) {
      title(`Winc: ${d.winc.length} levels, all in memory`, c.winc);
      pyramid(g, c, d.winc, pw, c.winc, false);
    } else {
      title('Winc: no tree over 16 MB, only bookmarks', c.winc);
      const n = 9, bw = (pw - (n - 1) * 5) / n;
      api.text(g, `in memory: ${api.n(d.marks)} bookmarks, 24 bytes each`, 10, 48, c.ink, 'left', 12.5, 500, false);
      for (let i = 0; i < n; i++) {
        const x = 10 + i * (bw + 5), on = i === 5;
        api.box(g, x, 62, bw, 26, on ? api.alpha(c.hot, 0.14) : api.alpha(c.winc, 0.16), on ? c.hot : c.winc, 3, on ? 2 : 1);
        api.line(g, [x + bw / 2, 88], [10 + pw * (i + 0.5) / n, 160], on ? c.hot : api.alpha(c.mute, 0.5), on ? 1.8 : 1);
      }
      api.box(g, 10, 160, pw, 36, api.alpha(c.mute, 0.08), c.line, 3);
      g.fillStyle = api.alpha(c.hot, 0.4); g.fillRect(10 + pw * 5.5 / n, 160, Math.max(4, bw * 0.4), 36);
      api.text(g, `on disk: the file, ${SIZES[key][0]}`, 20, 178, c.ink, 'left', 12.5, 500, false);
      api.text(g, `a bookmark every ${size(d.gap)}`, 10, 214, c.mute, 'left', 12.5, 500, false);
      api.text(g, 'read from the bookmark to the line you want', 10, 234, c.hot, 'left', 12.5, 500, false);
    }
    g.restore();
  }, { height: stacked ? 580 : 312, hover: false });
  const wrap = api.el('div', 'size-table'), tbl = api.el('table', 'ed-tbl'); wrap.append(tbl); el.append(wrap);
  const draw = () => {
    const d = calc(), all = `all ${size(d.n)}`, whole = 'the file + its tree';
    const zed = d.refused ? ['refuses over 6 GB', `would need about ${size(d.n * 3.5)}`] : [all, d.big ? `about ${size(d.n * 3.5)}` : whole];
    const winc = d.big ? [`${size(d.marks * 24)} of bookmarks`, `${Math.ceil(Math.log2(d.marks))} comparisons + up to ${size(Math.max(16 * K, d.gap))} from disk`] : [whole, `${d.winc.length} levels`];
    tbl.innerHTML = '<tr><th></th><th>Read while opening</th><th>Stays in memory</th><th>To reach one line</th></tr>'
      + `<tr><td><b class="c-z">Zed</b></td><td>${zed[0]}</td><td>${zed[1]}</td><td>${d.zed.length} levels</td></tr>`
      + `<tr><td><b class="c-w">Winc</b></td><td>${all}</td><td>${winc[0]}</td><td>${winc[1]}</td></tr>`
      + `<tr><td colspan="4" class="mute">Reading ${size(d.n)} from an SSD at 3 GB/s takes <b>${time(d.n / api.DISK)}</b>, whatever the editor does with it.</td></tr>`;
    f.redraw();
  };
  api.controls(el).seg({ label: 'File size', options: Object.entries(SIZES).map(([k, v]) => [k, v[0]]), value: key, onChange: v => { key = v; draw(); } });
  draw();
});
