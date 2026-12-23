figure('ways', (el, api) => {
  const LINE = 77777777 / 125147914;
  const WAYS = [
    ['a', 'A viewer: less', 'keeps one screen'],
    ['ok', 'An editor with bookmarks: Winc', 'keeps a list of places'],
    ['bad', 'An ordinary editor', 'keeps the whole text'],
  ];
  const DO = {
    open: {
      parts: [[0, 0.004], [0, 1], [0, 1]], memory: ['1.3 MB', 'about 150 MB', '10 GB or more'],
      say: '<b>Open.</b> less reads one screen and stops: 0.01 seconds. The other two read all 10 GB, but Winc forgets the text right away and keeps only bookmarks. The ordinary editor keeps everything, if it opens the file at all.',
    },
    end: {
      parts: [[0.996, 1], [0.996, 1], null], memory: ['1.3 MB', 'about 150 MB', '10 GB or more'],
      say: '<b>Go to the end.</b> Everyone is instant here. The size of the file is known, so less reads its last few kilobytes without looking at the rest.',
    },
    line: {
      parts: [[0, LINE], [LINE - 0.002, LINE + 0.002], null], memory: ['1.3 MB', 'about 150 MB', '10 GB or more'],
      say: '<b>Go to line 77,777,777.</b> Now less pays for its laziness: it has to count line breaks from the very top, 19 seconds. Winc finds the nearest bookmark and reads a few kilobytes.',
    },
  };
  let now = null, p = 1, stop = null;
  const f = api.fig(el, (g, W) => {
    const c = api.pal(), L = 8, R = W - 8, w = R - L, wide = W > 560;
    WAYS.forEach(([key, name, keeps], i) => {
      const y = 12 + i * 78, color = key === 'a' ? c.a : key === 'ok' ? c.ok : c.bad, part = now && DO[now].parts[i];
      api.text(g, name, L, y, c.ink, 'left', 13.5, 600);
      if (wide) api.text(g, now ? `in memory: ${DO[now].memory[i]}` : keeps, R, y, now ? color : c.mute, 'right', 13, now ? 600 : 400);
      api.box(g, L, y + 14, w, 24, api.alpha(c.mute, 0.1), c.line, 4);
      if (part) {
        const [a, b] = part, shown = Math.max(4, (b - a) * w * p);
        api.box(g, Math.min(L + a * w, R - 4), y + 14, shown, 24, api.alpha(color, 0.7), null, 3);
      } else if (now) api.text(g, 'nothing to read, it is all in memory', L + 10, y + 26, c.mute, 'left', 12, 500, false);
      if (!wide) api.text(g, now ? `in memory: ${DO[now].memory[i]}` : keeps, L, y + 50, now ? color : c.mute, 'left', 12, now ? 600 : 400);
      if (now === 'line') { g.fillStyle = c.hot; g.fillRect(L + LINE * w - 1, y + 10, 2, 32); }
    });
  }, { height: 232, hover: false });
  const out = api.readout(el), c = api.controls(el);
  const go = name => { if (stop) stop(); now = name; p = 0; out.innerHTML = DO[name].say; stop = api.play(name === 'end' ? 200 : 1300, v => { p = v; f.redraw(); }); };
  out.innerHTML = 'Each bar is the same log of 10 GB on disk, 125 million lines. The coloured part is what the program has to read.';
  c.button({ label: 'Open', primary: true, onClick: () => go('open') });
  c.button({ label: 'Go to the end', onClick: () => go('end') });
  c.button({ label: 'Go to line 77,777,777', onClick: () => go('line') });
  api.onDispose(() => stop && stop());
}, { '.readout': innerWidth < 600 ? 72 : 48 });
