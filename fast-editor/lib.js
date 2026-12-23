(() => {
'use strict';
const SANS = '-apple-system, "Segoe UI", system-ui, sans-serif';
const MONO = 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace';
const EASE_MS = 240;
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = () => matchMedia('(min-width: 1320px)').matches;

const lib = {};

/** Rough copy speed of memory and read speed of an SSD, bytes per second. */
lib.MEM = 10e9;
lib.DISK = 3e9;
/** A byte count as B, KB, MB or GB. */
lib.bytes = b => b >= 1 << 30 ? (b / (1 << 30)).toFixed(2) + ' GB' : b >= 1 << 20 ? (b / (1 << 20)).toFixed(1) + ' MB' : b >= 1024 ? (b / 1024).toFixed(1) + ' KB' : Math.round(b) + ' B';
/** A whole number with thousands separators. */
lib.n = v => Math.round(v).toLocaleString('en-US');
/** A duration in seconds as ns, µs, ms or s. */
lib.t = s => s <= 0 ? '0' : s < 1e-6 ? Math.max(1, Math.round(s * 1e9)) + ' ns' : s < 1e-3 ? (s * 1e6).toFixed(s < 1e-5 ? 1 : 0) + ' µs' : s < 1 ? (s * 1e3).toFixed(s < 1e-2 ? 1 : 0) + ' ms' : s.toFixed(1) + ' s';
/** CSS class for a time against the 8.3 ms frame: under 1 ms, inside the frame, over it. */
lib.tcls = s => s < 1e-3 ? 't-ok' : s < 8.3e-3 ? 't-amb' : 't-bad';
/** Escapes &, < and > for HTML. */
lib.esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
/** Creates an element with a class and inner HTML. */
lib.el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

const probe = lib.el('i');
probe.style.display = 'none';
document.body.append(probe);
const colors = new Map();
/** A CSS variable of the page as an rgb() colour for the canvas. */
lib.css = name => {
  if (!colors.has(name)) { probe.style.color = `var(${name})`; colors.set(name, getComputedStyle(probe).color); }
  return colors.get(name);
};
/** The page's colours by short name. */
lib.pal = () => ({ ink: lib.css('--ink'), mute: lib.css('--mute'), line: lib.css('--line'), bg: lib.css('--bg'), card: lib.css('--card'), acc: lib.css('--accent'), hot: lib.css('--hot'), ok: lib.css('--ok'), bad: lib.css('--bad'), winc: lib.css('--winc'), zed: lib.css('--zed'), amb: lib.css('--amber') });
/** The same colour with opacity `a`. */
lib.alpha = (color, a) => color.startsWith('rgba') ? color.replace(/[\d.]+\)$/, a + ')') : color.replace('rgb(', 'rgba(').replace(')', `, ${a})`);
/** A colour between `c1` and `c2`, `k` from 0 to 1. */
lib.mix = (c1, c2, k) => {
  const a = c1.match(/[\d.]+/g).map(Number), b = c2.match(/[\d.]+/g).map(Number), m = i => Math.round(a[i] + (b[i] - a[i]) * k);
  return `rgb(${m(0)}, ${m(1)}, ${m(2)})`;
};

/** A line between two points. */
lib.line = (g, a, b, color, w = 2, dash) => { g.strokeStyle = color; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.setLineDash([]); };
/** A line with an arrow head at `b`. */
lib.arrow = (g, a, b, color, w = 2, dash) => {
  lib.line(g, a, b, color, w, dash);
  const an = Math.atan2(b[1] - a[1], b[0] - a[0]), s = 7 + w * 1.2;
  g.fillStyle = color; g.beginPath(); g.moveTo(b[0], b[1]);
  g.lineTo(b[0] - s * Math.cos(an - 0.42), b[1] - s * Math.sin(an - 0.42));
  g.lineTo(b[0] - s * Math.cos(an + 0.42), b[1] - s * Math.sin(an + 0.42));
  g.closePath(); g.fill();
};
/** A circle with optional stroke and fill. */
lib.circle = (g, c, r, stroke, fill, w = 2) => { g.beginPath(); g.arc(c[0], c[1], r, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); } };
/** A filled and outlined box with an optional corner radius. */
lib.box = (g, x, y, w, h, fill, stroke, r = 0, lw = 1) => {
  g.beginPath(); if (r) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
};
const write = font => (g, s, x, y, color, align = 'left', size = 13, weight = 500, halo = true) => {
  g.font = `${weight} ${size}px ${font}`;
  g.textAlign = align; g.textBaseline = 'middle';
  if (halo) { g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = lib.css('--bg'); g.strokeText(s, x, y); }
  g.fillStyle = color; g.fillText(s, x, y);
};
/** Text on the canvas, centred vertically on `y`; `halo` clears the background around the letters. */
lib.text = write(SANS);
/** The same in the monospace font. */
lib.mono = write(MONO);
/** Width of a text in pixels. */
lib.measure = (g, s, size = 13, weight = 500, mono = false) => { g.font = `${weight} ${size}px ${mono ? MONO : SANS}`; return g.measureText(s).width; };
/** Whether the pointer `p` is inside a rectangle. */
lib.inRect = (p, x, y, w, h) => p.in && p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
/** Runs `step(p)` with p going from 0 to 1 over `ms` milliseconds; returns a stop function. */
lib.play = (ms, step, done) => {
  let raf = 0; const t0 = performance.now();
  const tick = () => { const p = Math.min(1, (performance.now() - t0) / ms); step(p); if (p < 1) raf = requestAnimationFrame(tick); else if (done) done(); };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
};
/** A text box under a figure; it goes below the canvas even when created first. */
lib.readout = parent => { const r = lib.el('div', 'readout'); parent.append(r); return r; };
/** A row of controls under a figure: `slider`, `seg` (one of several) and `button`. */
lib.controls = parent => {
  const row = lib.el('div', 'ctl');
  parent.append(row);
  return {
    slider({ label, min = 0, max = 1, step = 0.01, value = 0, format = v => (+v).toFixed(2), onInput }) {
      const l = lib.el('label', 'ctl-s'), top = lib.el('span', 'ctl-top', `<span>${label}</span>`), out = lib.el('b', '', format(value)), inp = lib.el('input');
      top.append(out);
      Object.assign(inp, { type: 'range', min, max, step, value });
      const fill = () => inp.style.setProperty('--p', `${max > min ? (parseFloat(inp.value) - min) / (max - min) * 100 : 0}%`);
      fill();
      inp.addEventListener('input', () => { fill(); out.innerHTML = format(parseFloat(inp.value)); if (onInput) onInput(parseFloat(inp.value)); });
      l.append(top, inp); row.append(l);
      return { get value() { return parseFloat(inp.value); }, set(v, mx) { if (mx !== undefined) { inp.max = mx; max = mx; } inp.value = v; fill(); out.innerHTML = format(+v); } };
    },
    seg({ label, options, value, onChange }) {
      const l = lib.el('div', 'ctl-seg'), g = lib.el('div', 'seg');
      if (label) l.append(lib.el('span', '', label));
      const btns = options.map(([v, text]) => { const b = lib.el('button', '', text); b.type = 'button'; b.onclick = () => { set(v); if (onChange) onChange(v); }; g.append(b); return [v, b]; });
      const set = v => btns.forEach(([x, b]) => b.classList.toggle('on', x === v));
      set(value);
      l.append(g); row.append(l);
      return { set };
    },
    button({ label, primary, onClick }) {
      const b = lib.el('button', 'btn' + (primary ? ' pri' : ''), label);
      b.type = 'button'; b.onclick = onClick; row.append(b);
      return b;
    },
  };
};

const canvasFigure = own => (parent, draw, o = {}) => {
  const box = lib.el('div', 'fig'), c = lib.el('canvas'), g = c.getContext('2d'), anims = new Map();
  box.style.height = (o.height || 320) + 'px';
  box.append(c);
  const ro0 = parent.querySelector(':scope > .readout');
  if (ro0) parent.insertBefore(box, ro0); else parent.append(box);
  const swipe = lib.el('div', 'fig-swipe', '← swipe the figure sideways →');
  if (o.minWidth) { box.classList.add('fig-wide'); c.style.minWidth = o.minWidth + 'px'; box.after(swipe); }
  let raf = 0, shown = -1;
  const f = {
    canvas: c, box, W: 0, H: 0, at: { x: -1, y: -1, in: false },
    show(x) {
      const w = box.clientWidth, left = Math.max(0, Math.min(f.W - w, x - w / 2));
      if (f.W <= w || Math.abs(left - shown) < 1) return;
      shown = left;
      if (x < box.scrollLeft + 40 || x > box.scrollLeft + w - 40) box.scrollTo({ left, behavior: reduceMotion() ? 'auto' : 'smooth' });
    },
    redraw() { if (f.W > 0) { g.clearRect(0, 0, f.W, f.H); draw(g, f.W, f.H, f); } },
    anim(key, target) {
      const now = performance.now(), a = anims.get(key);
      if (!a || reduceMotion()) { anims.set(key, { from: target, to: target, t: now, v: target }); return target; }
      if (a.to !== target) { a.from = a.v; a.to = target; a.t = now; }
      const k = Math.min(1, (now - a.t) / EASE_MS);
      a.v = a.from + (a.to - a.from) * (1 - Math.pow(1 - k, 3));
      if (k < 1 && !raf) raf = requestAnimationFrame(() => { raf = 0; f.redraw(); });
      return a.v;
    },
  };
  const ro = new ResizeObserver(() => {
    const r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 3);
    f.W = r.width; f.H = r.height;
    swipe.hidden = r.width <= box.clientWidth + 1;
    c.width = Math.max(1, Math.round(r.width * d)); c.height = Math.max(1, Math.round(r.height * d));
    g.setTransform(d, 0, 0, d, 0, 0);
    f.redraw();
  });
  ro.observe(c);
  own(() => { ro.disconnect(); cancelAnimationFrame(raf); });
  if (o.hover !== false) {
    const move = e => { const r = c.getBoundingClientRect(); f.at = { x: e.clientX - r.left, y: e.clientY - r.top, in: true }; };
    c.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { move(e); f.redraw(); } });
    c.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { f.at = { x: -1, y: -1, in: false }; f.redraw(); } });
    const tap = e => { move(e); if (o.onTap) o.onTap(f.at.x, f.at.y); f.redraw(); };
    let finger = false;
    c.addEventListener('pointerdown', e => { finger = e.pointerType !== 'mouse'; if (!finger) tap(e); });
    c.addEventListener('click', e => { if (finger) tap(e); });
  }
  return f;
};

const sideText = (el, fig, texts, hint) => {
  const box = lib.el('div', 'readout side-text'), idle = `<span class="mute">${hint}</span>`;
  el.append(box);
  let lastW = -1, cur = '';
  return {
    fit() {
      if (el.clientWidth === lastW) return;
      lastW = el.clientWidth;
      box.style.minHeight = box.style.top = '';
      if (wide()) { box.style.top = (fig.offsetTop + fig.offsetHeight + 12) + 'px'; }
      else {
        let max = 0;
        for (const t of [idle, ...texts]) { box.innerHTML = t; max = Math.max(max, box.offsetHeight); }
        box.style.minHeight = max + 'px';
      }
      box.innerHTML = cur || idle;
    },
    show(html) { if (html !== cur) { cur = html; box.innerHTML = html || idle; } },
  };
};

const steady = (el, own, rooms) => {
  const parts = new Map(), seen = new Set();
  for (const b of el.querySelectorAll('.readout:not(.side-text), .ed-note')) parts.set(b, 0);
  for (const [sel, room] of Object.entries(rooms)) { const b = el.querySelector(sel); if (b) parts.set(b, room); }
  const ro = new ResizeObserver(() => parts.forEach((room, b) => {
    const h = b.offsetHeight;
    if (!h) return;
    if (!seen.has(b)) { seen.add(b); b.style.minHeight = (h + room) + 'px'; return; }
    if (h > (parseFloat(b.style.minHeight) || 0)) b.style.minHeight = h + 'px';
  }));
  parts.forEach((r, b) => ro.observe(b));
  own(() => ro.disconnect());
};

/**
 * Fills `<figure data-fig="name">` in the page. `setup(el, api)` builds the figure inside `el`; `api` has every
 * helper above plus:
 *   api.fig(el, draw(g, W, H, f), { height, hover, onTap, minWidth }): a canvas that redraws itself on resize; `f.redraw()`,
 *     `f.at` (the pointer), `f.anim(key, target)` (an eased value). On a phone W is about 360: draw another layout
 *     for it, or give `minWidth` to swipe the figure sideways, with `f.show(x)` to bring the important place into view;
 *   api.sideText(el, box, texts, hint): text that changes on hover, beside the figure, so nothing jumps;
 *   api.loop(fn(dt)): calls `fn` every frame while the figure is on screen;
 *   api.onSeen(fn): calls `fn` when the figure scrolls into view;
 *   api.onDispose(fn): runs when the reader presses Reset.
 * Text boxes never shrink, so clicks don't move the page; `rooms` reserves extra pixels up front, by CSS selector.
 */
window.figure = (name, setup, rooms = {}) => {
  const root = document.querySelector(`figure[data-fig="${name}"]`);
  if (!root) return;
  const el = lib.el('div', 'w-body'), reset = lib.el('button', 'w-reset', '↺ Reset'), cap = root.querySelector('figcaption');
  root.prepend(el);
  reset.type = 'button';
  cap.append(reset);
  let undo = [];
  const own = fn => undo.push(fn);
  const start = () => {
    const api = Object.assign(Object.create(lib), {
      fig: canvasFigure(own),
      sideText,
      onDispose: own,
      onSeen(fn) {
        const io = new IntersectionObserver(es => { if (es[0].isIntersecting) fn(); }, { threshold: 0.35 });
        io.observe(el); own(() => io.disconnect());
      },
      loop(fn) {
        let raf = 0, last = 0;
        const tick = now => { const dt = Math.min(0.1, (now - last) / 1000); last = now; fn(dt); raf = requestAnimationFrame(tick); };
        const io = new IntersectionObserver(es => { cancelAnimationFrame(raf); if (es[0].isIntersecting) { last = performance.now(); raf = requestAnimationFrame(tick); } });
        io.observe(el); own(() => { io.disconnect(); cancelAnimationFrame(raf); });
      },
    });
    setup(el, api);
    steady(el, own, rooms);
  };
  reset.onclick = () => {
    el.style.minHeight = el.offsetHeight + 'px';
    undo.forEach(fn => fn()); undo = [];
    el.innerHTML = '';
    start();
    requestAnimationFrame(() => { el.style.minHeight = ''; });
  };
  start();
};

const toc = document.getElementById('toc'), heads = [...document.querySelectorAll('article h2')];
const links = heads.map(h => { const a = lib.el('a', '', h.innerHTML); a.href = '#' + h.id; const li = lib.el('li'); li.append(a); toc.append(li); return a; });
const mark = () => {
  let on = -1;
  heads.forEach((h, i) => { if (h.getBoundingClientRect().top < innerHeight * 0.3) on = i; });
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) on = heads.length - 1;
  links.forEach((a, i) => a.classList.toggle('on', i === on));
};
addEventListener('scroll', mark, { passive: true });
mark();
document.getElementById('menu').onclick = () => document.body.classList.toggle('nav-open');
document.addEventListener('click', e => { if (!e.target.closest('#menu') && !(e.target.closest('nav') && !e.target.closest('a'))) document.body.classList.remove('nav-open'); });
})();
