figure('glyphs', (el, api) => {
  const GO = 'package main\n\nimport (\n\t"context"\n\t"net/http"\n\t"time"\n)\n\n// Server handles orders for the shop.\ntype Server struct {\n\tdb    *sql.DB\n\tcache map[string]Order\n}\n\nfunc (s *Server) GetOrder(w http.ResponseWriter, r *http.Request) {\n\tctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)\n\tdefer cancel()\n\tid := r.PathValue("id")\n\tif o, ok := s.cache[id]; ok {\n\t\twriteJSON(w, o)\n\t\treturn\n\t}\n\to, err := s.loadOrder(ctx, id)\n\tif err != nil {\n\t\thttp.Error(w, err.Error(), http.StatusInternalServerError)\n\t\treturn\n\t}\n\ts.cache[id] = o\n\twriteJSON(w, o)\n}\n'.split('\n');
  const TARGET = 'total := o.Price * float64(o.Qty) // ∑ €';
  const gc = { gen: [new Map(), new Map()], top: 0, mode: 'scroll', hits: 0, misses: 0, typed: '', frame: 0, acc: 0, cells: [], keys: '' };
  const CODE_H = 300, stacked = el.clientWidth < 560;
  const codeW = W => stacked ? W : Math.max(260, W * 0.64);
  const out = api.readout(el);
  const f = api.fig(el, (g, W) => {
    const c = api.pal(), H = CODE_H, w = codeW(W), cw = api.measure(g, 'M', 13, 400, true), kx = stacked ? 0 : w + 14, ky = stacked ? H + 20 : 12;
    gc.cells.forEach(([r, i, ch, hit]) => { if (10 + (i + 1) * cw < w - 6) api.mono(g, ch, 10 + i * cw, 12 + r * 18, hit ? c.ink : c.bad, 'left', 13, hit ? 400 : 700, false); });
    api.box(g, 1, 1, w - 2, H - 2, null, c.line, 4);
    api.text(g, 'the whole view is redrawn every frame', 10, H - 12, c.mute, 'left', 12, 500, false);
    api.text(g, `Frame ${gc.frame}. Letters kept for the next frame:`, kx, ky, c.mute, 'left', 12.5, 600, false);
    let line = '', y = ky + 22;
    for (const ch of gc.keys || '(empty)') { if (api.measure(g, line + ch, 13, 400, true) > W - kx - 10) { api.mono(g, line, kx, y, c.ok, 'left', 13, 400, false); y += 17; line = ''; } line += ch; }
    api.mono(g, line, kx, y, c.ok, 'left', 13, 400, false);
  }, { height: stacked ? CODE_H + 100 : CODE_H, hover: false });
  const step = () => {
    const [cur, prev] = gc.gen, rows = Math.floor((CODE_H - 34) / 18), cols = Math.floor((codeW(f.W) - 16) / 7.9);
    gc.cells = [];
    for (let r = 0; r < rows; r++) {
      const line = gc.mode === 'type' && r === 6 ? '    ' + gc.typed : GO[(gc.top + r) % GO.length].replace(/\t/g, '    ');
      for (let i = 0; i < line.length && i < cols; i++) {
        const ch = line[i]; if (ch === ' ') continue;
        const hit = cur.has(ch) || prev.delete(ch);
        cur.set(ch, 1);
        if (hit) gc.hits++; else gc.misses++;
        gc.cells.push([r, i, ch, hit]);
      }
    }
    gc.gen = [new Map(), cur];
    gc.keys = [...cur.keys()].sort().join(' ');
    gc.frame++;
    out.innerHTML = `<div class="kv"><span>letters copied from the cache (cheap)<b class="t-ok">${api.n(gc.hits)}</b></span><span>letters rasterized from curves (expensive)<b class="t-bad">${api.n(gc.misses)}</b></span></div>`;
    f.redraw();
  };
  api.loop(dt => {
    gc.acc += dt;
    if (gc.acc < 0.13) return;
    gc.acc = 0;
    if (gc.mode === 'scroll') { gc.top++; step(); }
    else if (gc.typed.length < TARGET.length) { gc.typed = TARGET.slice(0, gc.typed.length + 1); step(); }
  });
  const c = api.controls(el);
  c.seg({ options: [['scroll', 'Scroll'], ['type', 'Type a line']], value: 'scroll', onChange: v => { gc.mode = v; gc.typed = ''; } });
  c.button({ label: 'Empty the cache', onClick: () => Object.assign(gc, { gen: [new Map(), new Map()], hits: 0, misses: 0, frame: 0, typed: '' }) });
}, { '.readout': innerWidth < 600 ? 76 : 21 });
