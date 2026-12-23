figure('gap', (el, api) => {
  const SRC = [...'x := add(1, 2)↵fmt.Println(x)'];
  const gb = { buf: [...SRC, null, null, null, null, null], gs: SRC.length, ge: SRC.length + 5, last: 0, total: 0, timer: null, hi: -1, k: 0, msg: 'The cursor is at the end, and the gap sits right there. Type, or click a letter to move the cursor.' };
  const geom = W => { const cw = Math.min(26, (W - 20) / 42); return { cw, L: 10, T: 30, h: Math.min(44, cw * 1.7) }; };
  const len = () => gb.buf.length - (gb.ge - gb.gs);
  const out = api.readout(el);
  const f = api.fig(el, (g, W) => {
    const c = api.pal(), { cw, L, T, h } = geom(W);
    api.text(g, 'Memory: text before the cursor · the gap · text after the cursor', L, 12, c.mute, 'left', 12.5, 600, false);
    gb.buf.forEach((ch, i) => {
      const X = L + i * cw;
      if (ch === null) {
        api.box(g, X + 1, T, cw - 2, h, api.alpha(c.mute, 0.08), null);
        g.save(); g.beginPath(); g.rect(X + 1, T, cw - 2, h); g.clip(); g.strokeStyle = api.alpha(c.mute, 0.35); g.lineWidth = 1;
        for (let d = -h; d < cw; d += 7) { g.beginPath(); g.moveTo(X + d, T + h); g.lineTo(X + d + h, T); g.stroke(); }
        g.restore();
      } else {
        api.box(g, X + 1, T, cw - 2, h, i === gb.hi ? api.alpha(c.hot, 0.16) : c.card, i === gb.hi ? c.hot : c.line);
        api.mono(g, ch, X + cw / 2, T + h / 2, ch === '↵' ? c.mute : c.ink, 'center', Math.min(15, cw * 0.62), 500, false);
      }
    });
    f.show(L + gb.gs * cw);
    g.fillStyle = c.hot; g.fillRect(L + gb.gs * cw - 1, T - 6, 2.5, h + 12);
    if (gb.ge > gb.gs) api.text(g, 'gap', L + (gb.gs + gb.ge) / 2 * cw, T + h + 12, c.mute, 'center', 12, 600, false);
    api.text(g, `${len()} bytes of text in an array of ${gb.buf.length}`, L, T + h + 34, c.mute, 'left', 12.5, 500, false);
  }, { height: 120, minWidth: 700, onTap: x => {
    const { cw, L } = geom(f.W), idx = Math.floor((x - L) / cw);
    if (idx < 0 || idx >= gb.buf.length) return;
    if (idx < gb.gs) move(idx); else if (idx >= gb.ge) move(idx - (gb.ge - gb.gs));
  } });
  f.canvas.style.cursor = 'pointer';
  const draw = () => { f.redraw(); out.innerHTML = `<div class="kv"><span>bytes moved by the last action<b>${gb.last}</b></span><span>bytes moved in total<b>${gb.total}</b></span></div><div class="ed-note">${gb.msg}</div>`; };
  const move = p => {
    if (gb.timer) return;
    gb.last = 0;
    const dist = Math.abs(p - gb.gs);
    if (gb.gs === gb.ge) {
      gb.gs = gb.ge = p;
      gb.msg = dist ? 'The gap is used up, so there is nothing to carry: the cursor just moves, <b>0 bytes</b>. The next letter will have to grow the array.' : 'The cursor is already there.';
      draw();
      return;
    }
    gb.msg = dist ? `Moving the cursor ${dist} letters: each letter in between jumps across the gap, one by one.` : 'The cursor is already there.';
    gb.timer = setInterval(() => {
      if (gb.gs > p) { gb.ge--; gb.gs--; gb.buf[gb.ge] = gb.buf[gb.gs]; gb.buf[gb.gs] = null; gb.hi = gb.ge; }
      else if (gb.gs < p) { gb.buf[gb.gs] = gb.buf[gb.ge]; gb.buf[gb.ge] = null; gb.hi = gb.gs; gb.gs++; gb.ge++; }
      else { clearInterval(gb.timer); gb.timer = null; gb.hi = -1; draw(); return; }
      gb.last++; gb.total++; draw();
    }, 60);
  };
  const type = () => {
    if (gb.timer) return;
    gb.last = 0;
    const n = len();
    if (gb.gs === gb.ge) {
      if (gb.buf.length + 6 > 42) { gb.msg = 'The figure ran out of room. Press Reset (under the figure, right).'; draw(); return; }
      gb.buf = [...gb.buf.slice(0, gb.gs), null, null, null, null, null, null, ...gb.buf.slice(gb.ge)];
      gb.ge += 6; gb.last += n; gb.total += n;
      gb.msg = `<b>The gap was full:</b> a bigger array was allocated and all ${n} bytes were copied into it. That happens rarely.`;
    } else gb.msg = 'Typing writes into the gap. <b>Nothing moves: 0 bytes.</b> Type a few more letters until the gap runs out.';
    gb.buf[gb.gs] = 'abcdefgh'[gb.k++ % 8]; gb.hi = gb.gs; gb.gs++;
    draw(); setTimeout(() => { gb.hi = -1; draw(); }, 450);
  };
  const c = api.controls(el);
  c.button({ label: 'Type a letter', onClick: type });
  c.button({ label: 'Cursor → start', onClick: () => move(0) });
  c.button({ label: 'Cursor → middle', onClick: () => move(len() >> 1) });
  c.button({ label: 'Cursor → end', onClick: () => move(len()) });
  api.onDispose(() => clearInterval(gb.timer));
  draw();
});
