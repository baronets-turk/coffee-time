figure('chain', (el, api) => {
  const S = [
    { name: '1 · Store', note: 'put the letter in', w: 'a tree of small chunks; files over 16 MB stay on disk and only the edits live in memory.', z: 'a tree of 128-byte chunks, plus a record of who inserted what, so several people can edit at once.', q: 'Where does the text live, and how do you insert without shifting a gigabyte?' },
    { name: '2 · Find', note: 'lines on screen', w: 'line counts in the tree; for files over 16 MB, a list of where every 64th line or so starts.', z: 'line counts in the tree, and a bitmask inside each chunk.', q: 'You scrolled to line 812 345. At which byte does it start?' },
    { name: '3 · Colour', note: 'keywords, strings', w: 'a fast scanner that goes only as far as the screen, with one remembered state per line.', z: 'a full syntax tree of the file, patched after each edit, partly on background threads.', q: 'Is this word a keyword, a string, or inside a comment that opened 300 lines above?' },
    { name: '4 · Shape', note: 'letters → bitmaps', w: 'plain letters skip shaping on a fixed grid; bitmaps are cached in RAM.', z: 'macOS shapes each line once; bitmaps are packed into one GPU texture.', q: 'A font stores curves. Which tiny bitmap goes where?' },
    { name: '5 · Paint', note: 'fill the pixels', w: 'the CPU, in up to 4 strips in parallel, straight into the memory the screen shows.', z: 'the GPU, from a list of rectangles and letter stamps sent in a few big batches.', q: 'A big screen has 5 million pixels. Who fills them?' },
  ];
  const texts = S.map(s => `<b class="h">${s.name}</b> · ${s.q}<br><b class="c-w">Winc:</b> ${s.w}<br><b class="c-z">Zed:</b> ${s.z}`);
  let side = null;
  const f = api.fig(el, (g, W, H, f) => {
    if (side) side.fit();
    const c = api.pal(), narrow = W < 560, n = S.length, gap = narrow ? 14 : 26;
    const bw = narrow ? W - 20 : (W - 20 - gap * (n - 1)) / n, bh = narrow ? 40 : 62;
    let hot = -1;
    S.forEach((s, i) => {
      const [x, y] = narrow ? [10, 6 + i * (bh + gap)] : [10 + i * (bw + gap), 20];
      if (api.inRect(f.at, x, y, bw, bh)) hot = i;
      const k = f.anim('s' + i, hot === i ? 1 : 0), tx = narrow ? x + 12 : x + bw / 2;
      api.box(g, x, y, bw, bh, c.card, api.mix(c.line, c.hot, k), 6, 1.3);
      api.text(g, s.name, tx, y + (narrow ? bh / 2 : 22), k > 0.5 ? c.hot : c.ink, narrow ? 'left' : 'center', 13.5, 600);
      api.text(g, s.note, narrow ? x + bw - 12 : tx, y + (narrow ? bh / 2 : 44), c.mute, narrow ? 'right' : 'center', 11.5, 400);
      if (i === n - 1) return;
      if (narrow) api.arrow(g, [x + 30, y + bh + 1], [x + 30, y + bh + gap - 2], c.mute, 1.2);
      else api.arrow(g, [x + bw + 3, y + bh / 2], [x + bw + gap - 3, y + bh / 2], c.mute, 1.2);
    });
    if (side) side.show(hot >= 0 ? texts[hot] : '');
  }, { height: el.clientWidth < 560 ? S.length * 54 + 4 : 104 });
  side = api.sideText(el, f.box, texts, 'Point at a step to see what it does in each editor.');
  side.fit();
});
