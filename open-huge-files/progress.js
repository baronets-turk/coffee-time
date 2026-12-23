/**
 * "About 12 min left" and a thin progress line under the title. Needs no setup: it reads the direct children of <article>.
 * It follows a place in the text, which moves with time at the reader's own speed and never leaves the screen.
 * The speed is measured over whole screens: words scrolled past, divided by the seconds spent reading them.
 * Hidden tab, another window, a pause too long for what is on screen: the clock stands still.
 * Progress is saved by the text of each paragraph, so it survives a reload and edits to the article.
 * A jump changes nothing until the reader has stayed at the new spot for a while; skipped text is not counted as left.
 */
(() => {
'use strict';
const START_WPM = 130, FASTEST = 600 / 60, SLOWEST = 20 / 60;
const START_WORDS = 200, SAMPLE_WORDS = 80, SAMPLES = 25;
const FIGURE_WORDS = 40, PLAY_START = 30, PLAY_MAX = 180, PLAYS = 12;
const SETTLE_MS = 1000, FORCE_MS = 15000, PLAY_MS = 10000, STAY_S = 20, SKIP_WORDS = 80;
const SPEED = 'coffee-read:speed', PAGE = 'coffee-read:page:' + location.pathname;

const article = document.querySelector('article'), brand = document.querySelector('.brand');
if (!article || !brand) return;

const load = key => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
const store = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
const hash = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); };

const blocks = [];
let total = 0;
for (const el of article.children) {
  const fig = el.matches('figure');
  const text = ((fig ? el.querySelector('figcaption > span') : el)?.textContent || '').trim();
  const words = (text ? text.split(/\s+/).length : 0) + (fig ? FIGURE_WORDS : 0);
  if (!words) continue;
  blocks.push({ el, fig, words, from: total, to: total + words, id: hash((fig ? el.dataset.fig : '') + text), play: 0 });
  total += words;
}
if (!total) return;

const speed = load(SPEED), page = load(PAGE);
const samples = speed.samples || [], plays = speed.plays || [];
const ids = new Set(blocks.map(b => b.id)), known = list => new Set((list || []).filter(id => ids.has(id)));
const read = known(page.read), counted = known(page.counted);
const saved = blocks.find(b => b.id === page.at), last = blocks.filter(b => read.has(b.id)).pop();
let place = saved ? saved.from + saved.words * (page.part || 0) : last ? last.to : 0;

const pace = () => {
  let time = START_WORDS * 60 / START_WPM, words = START_WORDS;
  if (samples.length) {
    const sorted = samples.map(([w, t]) => t / w).sort((a, b) => a - b), mid = sorted[sorted.length >> 1];
    for (const [w, t] of samples) { time += w * Math.min(mid * 2.5, Math.max(mid / 2.5, t / w)); words += w; }
  }
  return time / words;
};
const playTime = () => plays.reduce((a, b) => a + b, PLAY_START * 3) / (plays.length + 3);

const wordsAt = y => {
  let at = 0;
  for (const b of blocks) {
    const r = b.el.getBoundingClientRect();
    if (r.top >= y) return at;
    if (r.bottom > y) return b.from + b.words * (y - r.top) / r.height;
    at = b.to;
  }
  return at;
};
const view = () => ({ top: wordsAt(0), mid: wordsAt(innerHeight / 2), bottom: wordsAt(innerHeight) });
const unread = (from, to) => blocks.reduce((sum, b) => read.has(b.id) ? sum : sum + Math.max(0, Math.min(to, b.to) - Math.max(from, b.from)), 0);
const blockAt = w => blocks.find(b => w < b.to) || blocks[blocks.length - 1];

const box = document.createElement('div'), line = document.createElement('i'), label = document.createElement('span'), top = document.createElement('i');
box.className = 'left'; line.className = 'left-line'; top.className = 'left-line left-top';
box.append(line, label);
brand.after(box);
document.body.append(top);

let shown = null;
const show = () => {
  const words = unread(place, total), figures = blocks.filter(b => b.fig && b.to > place && !read.has(b.id)).length;
  const minutes = (words * pace() + figures * playTime()) / 60;
  for (const l of [line, top]) l.style.setProperty('--done', 1 - words / total);
  if (words < 1) { shown = null; label.textContent = 'Finished'; return; }
  const step = minutes > 20 ? 5 : 1;
  if (shown === null || Math.abs(minutes - shown) > step * 0.75) shown = Math.round(minutes / step) * step;
  label.textContent = shown < 1 ? 'Less than a minute left' : `About ${shown} min left`;
};

let following = true, rereading = false, stay = 0;
let stretch = { words: 0, time: 0 }, since = 0, bucket = 0, broken = false, lastMid = 0;
let clock = performance.now(), input = clock, scrolled = 0, settled = clock, played = -Infinity, playing = null, gone = false;

const fresh = () => { stretch = { words: 0, time: 0 }; };
const moveTo = (to, passed) => {
  rereading = read.has(blockAt(to).id);
  if (passed) for (const b of blocks) if (b.to > place && b.to <= to + 0.01) read.add(b.id);
  place = to;
};

const settle = now => {
  const v = view(), words = v.mid - lastMid, again = rereading;
  if (following) {
    const skipped = place < v.top ? unread(place, v.top) : 0;
    if (place > v.bottom || (skipped > SKIP_WORDS && skipped > since * FASTEST)) {
      following = false; stay = 0; fresh();
    } else {
      if (place < v.top) moveTo(v.top, true);
      for (const b of blocks) {
        if (!b.fig || b.to > v.top || !read.has(b.id) || counted.has(b.id)) continue;
        counted.add(b.id);
        plays.push(Math.min(b.play, PLAY_MAX));
        if (plays.length > PLAYS) plays.shift();
      }
      if (again || broken) fresh();
      else { stretch.words += words; stretch.time += bucket; }
      if (stretch.words >= SAMPLE_WORDS) {
        const wps = stretch.words / Math.max(stretch.time, 0.001);
        if (wps <= FASTEST && wps >= SLOWEST) samples.push([Math.round(stretch.words), Math.round(stretch.time)]);
        if (samples.length > SAMPLES) samples.shift();
        fresh();
      }
    }
  } else if (place >= v.top - SKIP_WORDS && place <= v.bottom) {
    following = true; fresh();
    if (place < v.top) moveTo(v.top, true);
  } else if (Math.abs(words) > v.bottom - v.top) stay = 0;
  lastMid = v.mid; since = bucket = 0; broken = false; scrolled = 0; settled = now;
};

const save = () => {
  const b = blockAt(place);
  store(SPEED, { samples, plays });
  store(PAGE, { read: [...read], counted: [...counted], at: b.id, part: Math.min(1, (place - b.from) / b.words) });
};

const tick = () => {
  const now = performance.now(), v = view();
  let dt = (now - clock) / 1000;
  clock = now;
  if (document.hidden || gone) dt = 0;
  else if (dt > 5 || (now - input) / 1000 > Math.min(360, 30 + 2 * pace() * (v.bottom - v.top))) { dt = 0; broken = true; }
  if (scrolled && (now - scrolled > SETTLE_MS || now - settled > FORCE_MS)) settle(now);
  if (!dt) return;
  since += dt;
  const figure = now - played < PLAY_MS ? playing : null;
  if (figure) figure.play += dt; else bucket += dt;
  if (!following) {
    stay += dt;
    if (stay >= STAY_S) { following = true; moveTo(v.top, false); fresh(); }
  } else if (!figure && !scrolled) moveTo(Math.max(place, Math.min(v.bottom, place + dt / pace())), true);
  show();
};

const here = () => { input = performance.now(); gone = false; };
const play = e => {
  here();
  const root = e.target.closest?.('article > figure');
  if (!root) return;
  playing = blocks.find(b => b.el === root) || null;
  played = input;
};
for (const type of ['pointerdown', 'input', 'keydown']) addEventListener(type, play, { passive: true, capture: true });
addEventListener('pointermove', e => { if (performance.now() - played < PLAY_MS && playing?.el.contains(e.target)) play(e); else here(); }, { passive: true });
addEventListener('scroll', () => { here(); scrolled = input; }, { passive: true });
addEventListener('resize', () => { scrolled = performance.now(); });
addEventListener('focus', here);
addEventListener('blur', () => { gone = true; });
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else here(); });

const start = () => {
  const v = view();
  lastMid = v.mid; clock = settled = performance.now(); scrolled = 0;
  following = place >= v.top - SKIP_WORDS && place <= v.bottom;
  if (following) moveTo(Math.max(place, v.top), false);
  here();
  setInterval(tick, 1000);
  setInterval(save, 5000);
};
show();
if (document.readyState === 'complete') setTimeout(start, 300);
else addEventListener('load', () => setTimeout(start, 300));
})();
