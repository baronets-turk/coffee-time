{
const SRC = 'package main\n\nimport "fmt"\n\nfunc add(a, b int) int {\n\treturn a + b\n}\n\nfunc main() {\n\tx := add(1, 2)\n\tif x > 2 {\n\t\tfmt.Println("big", x)\n\t}\n}\n';
const KW = new Set(['package', 'import', 'func', 'return', 'if', 'else', 'for', 'var', 'const']);
const TWO = [':=', '==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-='];
const PREC = { '||': 1, '&&': 2, '==': 3, '!=': 3, '<': 3, '<=': 3, '>': 3, '>=': 3, '+': 4, '-': 4, '*': 5, '/': 5, '%': 5 };

const lex = src => {
  const toks = []; let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '\n') { toks.push({ t: 'nl', s: i, e: i + 1 }); i++; continue; }
    if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
    if (src.startsWith('//', i)) { let j = src.indexOf('\n', i); if (j < 0) j = src.length; toks.push({ t: 'comment', s: i, e: j }); i = j; continue; }
    if (src.startsWith('/*', i)) { let j = src.indexOf('*/', i + 2); j = j < 0 ? src.length : j + 2; toks.push({ t: 'comment', s: i, e: j }); i = j; continue; }
    if (c === '"') { let j = i + 1; while (j < src.length && src[j] !== '"' && src[j] !== '\n') { if (src[j] === '\\') j++; j++; } if (src[j] === '"') j++; toks.push({ t: 'str', s: i, e: j }); i = j; continue; }
    if (/[0-9]/.test(c)) { let j = i; while (j < src.length && /[0-9.]/.test(src[j])) j++; toks.push({ t: 'num', s: i, e: j }); i = j; continue; }
    if (/[A-Za-z_]/.test(c)) { let j = i; while (j < src.length && /\w/.test(src[j])) j++; const v = src.slice(i, j); toks.push({ t: KW.has(v) ? 'kw' : 'id', v, s: i, e: j }); i = j; continue; }
    const two = src.slice(i, i + 2), v = TWO.includes(two) ? two : c;
    toks.push({ t: 'op', v, s: i, e: i + v.length }); i += v.length;
  }
  return toks;
};

const parse = src => {
  const all = lex(src), T = all.filter(t => t.t !== 'comment');
  let p = 0, lastE = 0;
  const peek = (k = 0) => T[p + k];
  const is = (v, k = 0) => { const t = T[p + k]; return !!t && t.v === v && (t.t === 'op' || t.t === 'kw'); };
  const next = () => { const t = T[p++]; if (t) lastE = t.e; return t; };
  const here = () => peek() ? peek().s : src.length;
  const skipNL = () => { while (peek() && peek().t === 'nl') p++; };
  const node = (type, s, kids) => ({ type, s, e: Math.max(lastE, s), kids });
  const span = (type, kids) => ({ type, s: kids[0].s, e: kids[kids.length - 1].e, kids });
  const leaf = (type, t) => ({ type, s: t.s, e: t.e, kids: [], text: src.slice(t.s, t.e) });
  const err = t => { next(); return { ...leaf('ERROR', t), err: true }; };
  const missing = (what, at) => ({ type: `MISSING ${what}`, s: at, e: at, kids: [], err: true });
  const stopper = () => !peek() || peek().t === 'nl' || ['}', ')', '{', ',', ';'].some(v => is(v));
  function expr(min) {
    let left = unary();
    while (true) { const t = peek(); if (!t || t.t !== 'op' || !PREC[t.v] || PREC[t.v] < min) return left; next(); left = span('binary_expression', [left, expr(PREC[t.v] + 1)]); }
  }
  function unary() { const t = peek(); if (t && t.t === 'op' && ['-', '!', '&', '*'].includes(t.v)) { next(); const o = unary(); return { type: 'unary_expression', s: t.s, e: o.e, kids: [o] }; } return postfix(primary()); }
  function primary() {
    const t = peek();
    if (stopper()) return missing('expression', here());
    if (t.t === 'num') { next(); return leaf(src.slice(t.s, t.e).includes('.') ? 'float_literal' : 'int_literal', t); }
    if (t.t === 'str') { next(); return leaf('interpreted_string_literal', t); }
    if (t.t === 'id') { next(); return leaf('identifier', t); }
    if (is('(')) { next(); const e = expr(0); if (is(')')) next(); return node('parenthesized_expression', t.s, [e]); }
    return err(t);
  }
  function postfix(x) {
    while (true) {
      if (is('.') && peek(1) && peek(1).t === 'id') { next(); x = span('selector_expression', [x, leaf('field_identifier', next())]); continue; }
      if (!is('(')) return x;
      const s = next().s, args = [];
      while (peek() && !is(')') && peek().t !== 'nl' && !is('}')) { const b = p; if (is(',')) { next(); continue; } args.push(expr(0)); if (p === b) args.push(err(peek())); }
      if (is(')')) next();
      x = span('call_expression', [x, node('argument_list', s, args)]);
    }
  }
  function simple() {
    const t = peek();
    if (t.t === 'id' && [':=', '=', '+=', '-=', ','].some(v => is(v, 1))) {
      const lhs = [leaf('identifier', next())];
      while (is(',')) { next(); if (peek() && peek().t === 'id') lhs.push(leaf('identifier', next())); }
      const op = next(), rhs = [expr(0)]; while (is(',')) { next(); rhs.push(expr(0)); }
      return node(op && op.v === ':=' ? 'short_var_declaration' : 'assignment_statement', t.s, [span('expression_list', lhs), span('expression_list', rhs)]);
    }
    if (t.t === 'id' && (is('++', 1) || is('--', 1))) { const id = leaf('identifier', next()), op = next(); return node(op.v === '++' ? 'inc_statement' : 'dec_statement', t.s, [id]); }
    return span('expression_statement', [expr(0)]);
  }
  function block() {
    const s = next().s, k = [];
    while (true) {
      skipNL(); const t = peek();
      if (!t) { k.push(missing('}', src.length)); break; }
      if (is('}')) { next(); break; }
      if (is('func')) { k.push(missing('}', t.s)); break; }
      const b = p; k.push(stmt()); if (p === b) k.push(err(peek()));
    }
    return node('block', s, k);
  }
  function stmt() {
    const t = peek(); let r;
    if (is('return')) { next(); r = node('return_statement', t.s, stopper() ? [] : [expr(0)]); }
    else if (is('if')) {
      next(); const k = [expr(0)]; k.push(is('{') ? block() : missing('block', here()));
      if (is('else')) { next(); if (is('{')) k.push(block()); else if (is('if')) k.push(stmt()); }
      r = node('if_statement', t.s, k);
    } else if (is('for')) {
      next(); const k = [], hk = [];
      while (peek() && !is('{') && peek().t !== 'nl' && !is('}')) { if (is(';')) { next(); continue; } const b = p; hk.push(simple()); if (p === b) hk.push(err(peek())); }
      if (hk.length) k.push(span(hk.length > 1 ? 'for_clause' : 'condition', hk));
      if (is('{')) k.push(block());
      r = node('for_statement', t.s, k);
    } else r = simple();
    const extra = []; while (peek() && peek().t !== 'nl' && !is('}')) extra.push(err(peek()));
    return extra.length ? { type: r.type, s: r.s, e: extra[extra.length - 1].e, kids: [...r.kids, ...extra] } : r;
  }
  function params() {
    const s = next().s, groups = [[]];
    while (peek() && !is(')') && peek().t !== 'nl' && !is('{')) { const t = next(); if (t.t === 'op' && t.v === ',') groups.push([]); else if (t.t === 'id') groups[groups.length - 1].push(t); }
    if (is(')')) next();
    const k = []; let pend = [];
    for (const g of groups) {
      if (g.length >= 2) { k.push(span('parameter_declaration', [...[...pend, ...g.slice(0, -1)].map(t => leaf('identifier', t)), leaf('type_identifier', g[g.length - 1])])); pend = []; }
      else if (g.length === 1) pend.push(g[0]);
    }
    if (pend.length) k.push(span('parameter_declaration', pend.map(t => leaf('identifier', t))));
    return node('parameter_list', s, k);
  }
  function top() {
    const t = peek(), k = [];
    if (is('package')) { next(); if (peek() && peek().t === 'id') k.push(leaf('package_identifier', next())); return node('package_clause', t.s, k); }
    if (is('import')) { next(); if (peek() && peek().t === 'str') k.push(span('import_spec', [leaf('interpreted_string_literal', next())])); return node('import_declaration', t.s, k); }
    if (!is('func')) return err(t);
    next();
    if (peek() && peek().t === 'id') k.push(leaf('identifier', next()));
    if (is('(')) k.push(params());
    if (peek() && peek().t === 'id') k.push(leaf('type_identifier', next()));
    k.push(is('{') ? block() : missing('body', here()));
    return node('function_declaration', t.s, k);
  }
  const kids = [];
  while (true) { skipNL(); if (!peek()) break; const b = p; kids.push(top()); if (p === b) kids.push(err(peek())); }
  const root = { type: 'source_file', s: 0, e: src.length, kids };
  for (const c of all.filter(t => t.t === 'comment')) {
    let host = root;
    (function find(n) { for (const k of n.kids) if (k.s <= c.s && c.s < k.e) { if (k.type === 'block') host = k; find(k); } })(root);
    host.kids.push(leaf('comment', c));
    host.kids.sort((a, b) => a.s - b.s);
  }
  return root;
};

figure('syntax', (el, api) => {
  const ts = { src: SRC, root: null, rows: [], hover: null };
  const cols = api.el('div', 'ed-cols wide'), left = api.el('div'), right = api.el('div');
  const ta = api.el('textarea', 'ed-ta'); ta.rows = 15; ta.spellcheck = false; ta.wrap = 'off';
  const codeV = api.el('div', 'code-view'); codeV.style.height = '270px';
  const tree = api.el('div', 'ts-tree');
  left.append(api.el('div', 'ed-lab', 'The code (editable)'), ta, api.el('div', 'ed-lab', '<br>Hover or tap a tree row: its text lights up here'), codeV);
  right.append(api.el('div', 'ed-lab', 'The syntax tree'), tree);
  cols.append(left, right);
  el.append(cols);
  const out = api.readout(el);
  const id = (n, d = 0) => `${n.type}@${n.s - d}-${n.e - d}`;
  const keys = root => { const m = new Set(); (function w(n) { m.add(id(n)); n.kids.forEach(w); })(root); return m; };
  const code = () => {
    const src = ts.src, cls = new Array(src.length).fill(''), toks = lex(src), h = ts.hover;
    toks.forEach((t, i) => { const c = t.t === 'id' ? (toks[i + 1] && toks[i + 1].v === '(' ? 'f' : '') : { kw: 'k', str: 's', comment: 'c', num: 'nmb' }[t.t] || ''; for (let j = t.s; j < t.e; j++) cls[j] = c; });
    let html = '', run = '', rc = null;
    const flush = () => { if (run) html += rc ? `<span class="${rc}">${api.esc(run)}</span>` : api.esc(run); run = ''; };
    for (let i = 0; i < src.length; i++) { const c = [cls[i], h && i >= h.s && i < h.e ? 'hlr' : ''].filter(Boolean).join(' '); if (c !== rc) { flush(); rc = c; } run += src[i]; }
    flush(); codeV.innerHTML = html;
  };
  const render = () => {
    const lineOf = o => ts.src.slice(0, o).split('\n').length;
    tree.innerHTML = ts.rows.map((r, i) => {
      const t = r.n.text != null ? ` <span class="tx">${api.esc(r.n.text.length > 20 ? r.n.text.slice(0, 18) + '…' : r.n.text).replace(/\n/g, '↵')}</span>` : '';
      return `<div class="ts-row ${r.reused ? '' : 're'} ${r.n.err ? 'err' : ''}" data-i="${i}">${'  '.repeat(r.d)}<span class="ty">${r.n.type}</span>${t} <span class="tx">L${lineOf(r.n.s)}</span>${r.reused ? '' : ' <span class="rb">rebuilt</span>'}</div>`;
    }).join('');
    tree.querySelectorAll('.ts-row').forEach(row => {
      row.onmouseenter = () => { ts.hover = ts.rows[+row.dataset.i].n; code(); };
      row.onmouseleave = () => { ts.hover = null; code(); };
    });
    const re = tree.querySelectorAll('.ts-row.re'), last = re[re.length - 1];
    tree.scrollTop = last ? Math.max(0, last.offsetTop - 260) : 0;
    code();
  };
  const apply = src => {
    const old = ts.src, oldKeys = ts.root && old !== src ? keys(ts.root) : null, root = parse(src);
    let a = 0; while (a < old.length && a < src.length && old[a] === src[a]) a++;
    let b = 0; while (b < old.length - a && b < src.length - a && old[old.length - 1 - b] === src[src.length - 1 - b]) b++;
    const newEnd = src.length - b, delta = src.length - old.length, rows = [];
    (function w(n, d) {
      rows.push({ n, d, reused: !oldKeys || (n.e <= a && oldKeys.has(id(n))) || (n.s >= newEnd && oldKeys.has(id(n, delta))) });
      n.kids.forEach(k => w(k, d + 1));
    })(root, 0);
    Object.assign(ts, { src, root, rows, hover: null });
    const rebuilt = rows.filter(r => !r.reused).length;
    out.innerHTML = `<div class="kv"><span>nodes rebuilt by the last edit<b class="t-amb">${rebuilt}</b></span><span>nodes reused as they were<b class="t-ok">${rows.length - rebuilt}</b></span></div>`;
    render();
  };
  ta.oninput = () => apply(ta.value);
  const c = api.controls(el);
  const change = (label, fn) => c.button({ label, onClick: () => { ta.value = fn(ta.value); apply(ta.value); } });
  change('Change 2 → 20', s => s.replace('add(1, 2)', 'add(1, 20)'));
  change('Add a function', s => s.replace(/\n*$/, '\n\nfunc sub(a, b int) int {\n\treturn a - b\n}\n'));
  change('Delete a }', s => s.replace('}', ''));
  change('Open /* at line 9', s => { const l = s.split('\n'); if (l.length > 8 && !l[8].startsWith('/*')) l[8] = '/* ' + l[8]; return l.join('\n'); });
  ta.value = SRC; apply(SRC);
});
}
