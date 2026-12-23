figure('open-file', (el, api) => {
  const FUNC = n => [`func sum${n}(prices []int) int {`, '\ttotal := 0', '\tfor _, price := range prices {', '\t\ttotal += price', '\t}', '\treturn total', '}', ''];
  const FILE = ['package shop', '', 'import "fmt"', '', '// Each function here adds up', '// the prices of one order.', '// There are many of them.', ''];
  for (let n = 1; FILE.length < 1000; n++) FILE.push(...FUNC(n));
  FILE[699] = '\t\ttotl += price';
  const TYPED = '\tfmt.Println("adding up")', LEAVES = 4, PER = 250;
  const size = a => a.reduce((n, s) => n + s.length + 1, 0);
  const WAS = size(FILE.slice(0, 699)) + 2, LEN = 4, SHIFT = TYPED.length + 1;
  let step = 0;

  const cols = api.el('div', 'ed-cols of-cols'), left = api.el('div'), right = api.el('div');
  const code = api.el('div', 'hl-view of-code'), tree = api.el('div', 'of-tree'), marks = api.el('div', 'of-marks');
  left.append(api.el('div', 'ed-lab', 'On screen: shop.go'), code);
  right.append(api.el('div', 'ed-lab', 'In memory: the text, a tree'), tree, api.el('div', 'ed-lab of-lab', 'In memory: the marks, a short list'), marks);
  cols.append(left, right);
  el.append(cols);
  const out = api.readout(el);

  const STEPS = ['1. Open the file', '2. Click at the end of line 10', '3. A checker finds a typo', '4. Type a new line', '5. Move the mark'];
  const row = (n, at, text, mark, cursor) => {
    const shown = [...text].map((ch, i) => `<span${mark != null && at + i >= mark && at + i < mark + LEN ? ' class="of-err"' : ''}>${ch === '\t' ? '    ' : api.esc(ch)}</span>`).join('');
    return `<div class="hl-line${step === 4 && n === 11 ? ' bm-known' : ''}"><span class="ln">${n}</span><span>${shown}${cursor ? '<i class="of-cur"></i>' : ''}</span><span></span></div>`;
  };
  const draw = () => {
    const typed = step >= 4, mark = step < 3 ? null : step === 4 ? WAS : WAS + (typed ? SHIFT : 0);
    const now = typed ? [...FILE.slice(0, 10), TYPED, ...FILE.slice(10)] : FILE;
    const at = n => size(now.slice(0, n - 1)), cursorLine = step < 2 ? 0 : typed ? 11 : 10;
    const part = (a, b) => { let s = ''; for (let n = a; n <= b; n++) s += row(n, at(n), now[n - 1], mark, n === cursorLine); return s; };
    code.innerHTML = step ? part(9, 13) + '<div class="hl-line of-gap"><span class="ln">⋮</span><span></span><span></span></div>' + part(698, 702)
      : [...Array(11)].map((_, i) => `<div class="hl-line"><span class="ln">&nbsp;</span><span>${i === 5 ? '<span class="mute">not open yet</span>' : ''}</span><span></span></div>`).join('');

    const leaves = [...Array(LEAVES)].map((_, i) => ({ lines: PER + (typed && !i ? 1 : 0), letters: size(FILE.slice(i * PER, (i + 1) * PER)) + (typed && !i ? SHIFT : 0) }));
    const cell = (l, fresh) => `<div class="of-node${fresh ? ' fresh' : ''}"><b>${api.n(l.lines)} lines</b>${api.n(l.letters)} letters</div>`;
    tree.innerHTML = `<div class="of-root">${cell({ lines: now.length, letters: size(now) }, step === 4)}</div><div class="of-leaves">${leaves.map((l, i) => cell(l, step === 4 && !i)).join('')}</div>`;
    tree.style.visibility = step ? 'visible' : 'hidden';

    const note = (name, pos, cls, extra) => `<div class="bm-note ${cls}">${name} → position <b>${api.n(pos)}</b> <span class="mute">${extra}</span></div>`;
    const cursor = cursorLine ? at(cursorLine) + now[cursorLine - 1].length : 0;
    const lines = step ? [] : ['<div class="bm-note of-none">&nbsp;</div>'];
    if (step === 1) lines.push('<div class="bm-note of-none">empty: nothing to point at yet</div>');
    if (step >= 2) lines.push(note('cursor', cursor, step === 2 || step === 4 ? 'on' : '', step === 4 ? 'moved' : ''));
    if (step >= 3) lines.push(note('typo', mark, step === 3 || step === 5 ? 'on' : '', step === 4 ? 'out of date' : step === 5 ? `was ${api.n(WAS)}` : ''));
    marks.innerHTML = lines.join('');

    const from = at(700), to = from + now[699].length;
    out.innerHTML = [
      'The file is on disk. Press the button to go through it step by step.',
      'The file is read once and becomes a tree. The tree holds <b>all the text</b> and knows how many lines and letters are in each part. There are no marks.',
      `The first mark appears: the cursor. It is one number, not a piece of the file. Letter number <b>${api.n(cursor)}</b> is where line 10 ends.`,
      `A second mark: “typo at position ${api.n(WAS)}”. To draw line 700, the editor asks the tree where it lies: positions <b>${api.n(from)}–${api.n(to)}</b>. Then it looks in the list: is any mark inside? The typo is, so it draws a red line there.`,
      `${SHIFT} new letters. The tree is right: it changed one leaf and the root. But the typo has moved to line 701, and its mark still says ${api.n(WAS)}. That letter is now in <b>line 700</b>, so the red line sits under the wrong word.`,
      `The new letters came before the mark, so add them: ${api.n(WAS)} + ${SHIFT} = <b>${api.n(WAS + SHIFT)}</b>. The red line is back under “totl”. The tree had no part in this; it doesn’t know the marks exist.`,
    ][step];
    next.textContent = STEPS[Math.min(step, 4)];
    next.disabled = step === 5;
  };
  const next = api.controls(el).button({ label: STEPS[0], primary: true, onClick: () => { step++; draw(); } });
  draw();
}, { '.readout': 48 });
