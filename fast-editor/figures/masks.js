figure('masks', (el, api) => {
  let mask = 'nl', sl = null;
  const ta = api.el('textarea', 'ed-ta'); ta.rows = 3; ta.spellcheck = false; ta.value = 'if x {\n\treturn "ок"\n}\nx++\n';
  const out = api.readout(el);
  const encode = s => [...new TextEncoder().encode(s)], bytes = () => encode(ta.value).slice(0, 32);
  const f = api.fig(el, (g, W) => {
    if (!sl) return;
    const c = api.pal(), B = bytes(), n = B.length, k = Math.min(Math.round(sl.value), n);
    const cw = Math.min(40, (W - 20) / 32), L = 10, T1 = 28, T2 = 108, h = 38;
    const dec = new TextDecoder(), inside = i => (B[i] & 0xC0) === 0x80;
    const labels = B.map((b, i) => {
      if (b === 10) return '↵';
      if (b === 9) return '⇥';
      if (b < 0x80) return String.fromCharCode(b);
      if (inside(i)) return '·';
      let j = i + 1; while (j < n && inside(j)) j++;
      return dec.decode(new Uint8Array(B.slice(i, j)));
    });
    const bit = i => mask === 'nl' ? B[i] === 10 : mask === 'tab' ? B[i] === 9 : !inside(i);
    api.text(g, 'The chunk: one box per byte', L, 12, c.mute, 'left', 12.5, 600, false);
    api.text(g, `The ${mask === 'nl' ? 'line-break' : mask === 'tab' ? 'tab' : 'letter-start'} mask: one bit per byte, stored as one number`, L, T2 - 12, c.mute, 'left', 12.5, 600, false);
    let ones = 0, total = 0;
    for (let i = 0; i < 32; i++) {
      const X = L + i * cw, has = i < n, below = i < k, on = has && bit(i);
      api.box(g, X + 1, T1, cw - 2, h, !has ? null : below ? api.alpha(c.zed, 0.1) : c.card, has ? c.line : api.alpha(c.line, 0.5));
      if (has) {
        api.mono(g, labels[i], X + cw / 2, T1 + h / 2 - 4, B[i] === 10 || B[i] === 9 ? c.mute : inside(i) ? api.alpha(c.mute, 0.5) : c.ink, 'center', Math.min(15, cw * 0.45), 500, false);
        api.mono(g, B[i].toString(16).padStart(2, '0'), X + cw / 2, T1 + h - 7, c.mute, 'center', 8.5, 400, false);
      }
      if (on) { total++; if (below) ones++; }
      api.box(g, X + 1, T2, cw - 2, h, on ? (below ? c.zed : api.alpha(c.ink, 0.55)) : below && has ? api.alpha(c.zed, 0.1) : c.card, has ? c.line : api.alpha(c.line, 0.5));
      api.mono(g, on ? '1' : '0', X + cw / 2, T2 + h / 2, on ? c.bg : api.alpha(c.mute, has ? 0.7 : 0.3), 'center', Math.min(16, cw * 0.45), 600, false);
    }
    const kx = L + k * cw;
    f.show(kx + 80);
    g.fillStyle = c.hot; g.fillRect(kx - 1.5, T1 - 6, 3, T2 + h - T1 + 12);
    api.text(g, `bits below byte ${k}: popcount = ${ones}`, Math.min(kx + 8, W - 230), T2 + h + 18, c.hot, 'left', 13, 600, false);
    out.innerHTML = (mask === 'nl' ? `Byte ${k} is on <b>line ${ones + 1}</b> of this chunk: ${ones} line break${ones === 1 ? ' comes' : 's come'} before it. The chunk ends ${total} line${total === 1 ? '' : 's'}.`
      : mask === 'tab' ? `<b>${ones}</b> tab${ones === 1 ? '' : 's'} before byte ${k}. A tab is several columns wide, so the screen column needs this count.`
      : `Byte ${k} belongs to <b>letter ${ones + (k < n && inside(k) ? 0 : 1)}</b>. Cyrillic letters take 2 bytes in UTF-8 (the grey “·” boxes are their second halves), so “byte 17” and “letter 17” differ; counting the starts converts one into the other.`)
      + `<div class="kv"><span>a loop comparing each byte<b class="t-bad">${k} steps</b></span><span>popcount, any position in a 128-byte chunk<b class="t-ok">2 instructions</b></span></div>`;
  }, { height: 172, hover: false, minWidth: 680 });
  const c = api.controls(el);
  sl = c.slider({ label: 'Byte position', min: 0, max: bytes().length, step: 1, value: 17, format: v => String(Math.round(v)), onInput: () => f.redraw() });
  c.seg({ label: 'Mask', options: [['nl', 'line breaks'], ['tab', 'tabs'], ['ch', 'letter starts']], value: 'nl', onChange: v => { mask = v; f.redraw(); } });
  const box = api.el('div'); box.append(api.el('div', 'ed-lab', '<br>The chunk (editable)'), ta); el.append(box);
  ta.oninput = () => { while (encode(ta.value).length > 32) ta.value = ta.value.slice(0, -1); sl.set(Math.min(sl.value, bytes().length), bytes().length); f.redraw(); };
}, { '.readout': 46 });
