figure('arc', (el, api) => {
  const ERROR = `<div class="rc-err">std::thread::spawn(move || {
    snapshot.text.push_str("x");
});

error[E0596]: cannot borrow data in an \`Arc\` as mutable
  --&gt; e1.rs:11:9
   |
11 |         snapshot.text.push_str("x");
   |         ^^^^^^^^^^^^^ cannot borrow as mutable
   |
   = help: trait \`DerefMut\` is required to modify through a dereference,
     but it is not implemented for \`Arc&lt;Node&gt;\`</div><p class="mute" style="font-size:13px;margin:4px 0 0">Real output of rustc 1.100 on a 14-line example.</p>`;
  const rc = { nodes: { 1: { text: 'fn main', rc: 1 } }, main: 1, snap: null, next: 2, k: 0, fresh: null, err: false, log: 'Type a letter first, then take a snapshot and type again.' };
  const view = api.el('div'), B = {};
  el.append(view);
  const log = api.readout(el);
  const render = () => {
    const ids = Object.keys(rc.nodes).map(Number);
    view.innerHTML = ids.map(id => {
      const n = rc.nodes[id], who = [id === rc.main ? 'main thread: <code>tree</code>' : '', id === rc.snap ? 'background task: <code>snapshot</code>' : ''].filter(Boolean).join('<br>');
      return `<div class="rc-node ${id === rc.fresh ? 'fresh' : ''}"><div class="t">“${n.text}”</div><div class="m">node #${id} · <b>reference count ${n.rc}</b></div><div class="m">${who}</div></div>`;
    }).join('') + `<p class="mute" style="font-size:13.5px;margin:6px 0 0">${ids.length} node${ids.length > 1 ? 's' : ''} in memory</p>`;
    log.innerHTML = rc.log + (rc.err ? ERROR : '');
    B.snap.disabled = rc.snap !== null; B.drop.disabled = rc.snap === null; B.bad.disabled = rc.snap === null;
  };
  const c = api.controls(el);
  const button = (label, act) => c.button({ label, onClick: () => { rc.err = false; act(); render(); } });
  button('Type a letter (make_mut)', () => {
    const ch = 'xyzab'[rc.k++ % 5], n = rc.nodes[rc.main];
    if (n.rc === 1) {
      n.text += ch; rc.fresh = null;
      rc.log = '<code>Arc::make_mut</code>: the count is 1, nobody else is looking, so it returns <code>&amp;mut</code> to the <b>same node</b>. Edited in place, 0 bytes copied.';
      return;
    }
    n.rc--;
    rc.main = rc.fresh = rc.next++;
    rc.nodes[rc.main] = { text: n.text + ch, rc: 1 };
    rc.log = '<code>Arc::make_mut</code>: the count is 2, the snapshot still needs this node, so it <b>clones the node first</b> and edits the copy. The background task still sees the old text. In the real tree only the nodes on the path from the root to the leaf are copied this way.';
  });
  B.snap = button('Take a snapshot for a background task', () => {
    rc.snap = rc.main; rc.nodes[rc.main].rc++; rc.fresh = null;
    rc.log = '<code>let snapshot = tree.clone();</code> → the same node, count 2. <b>Nothing was copied.</b> Now type a letter.';
  });
  B.drop = button('Background task finishes', () => {
    const n = rc.nodes[rc.snap]; n.rc--;
    if (n.rc === 0) { delete rc.nodes[rc.snap]; rc.log = 'The task returns and its <code>snapshot</code> goes out of scope → count 0 → <b>the old node is freed right here</b>, at this line. No garbage collector involved.'; }
    else rc.log = 'The task returns; the count drops back to 1. The node stays: the main thread still uses it, and the next edit is in place again.';
    rc.snap = rc.fresh = null;
  });
  B.bad = button('Edit from the background task', () => {
    rc.err = true;
    rc.log = 'The background task tries to change the text it was given. This does not compile: an <code>Arc</code> hands out only shared <code>&amp;</code> references. That is exactly why no lock is needed.';
  });
  render();
}, { '.readout': 24, ':scope > div:first-child': 21 });
