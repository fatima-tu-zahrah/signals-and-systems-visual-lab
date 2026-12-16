// UI helpers: topic registry, math rendering, controls, animation management.
const Topics = { list: [], add(t) { this.list.push(t); } };

const UI = (() => {
  let loops = [], drawers = [];
  function tex(s) {
    if (!window.katex) return s;
    s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => { try { return '<div class="eq">' + katex.renderToString(m, { displayMode: true, throwOnError: false }) + '</div>'; } catch (e) { return m; } });
    return s.replace(/\$([^$\n]+?)\$/g, (_, m) => { try { return katex.renderToString(m, { throwOnError: false }); } catch (e) { return m; } });
  }
  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function section(parent, html) { const d = el('div', 'sec', tex(html)); parent.appendChild(d); return d; }
  // plots: array of css classes ('' | 'tall' | 'short' | 'sq'); opts.two = side by side grid; opts.wide = no controls column
  function lab(parent, plots, opts = {}) {
    const card = el('div', 'card'); const wrap = el('div', 'lab' + (opts.wide ? ' wide' : ''));
    const pl = el('div', 'plots' + (opts.two ? ' two' : ''));
    const cv = plots.map(c => { const x = el('canvas', 'plot ' + c); pl.appendChild(x); return x; });
    wrap.appendChild(pl); let ctrl = null;
    if (!opts.wide) { ctrl = el('div', 'controls'); wrap.appendChild(ctrl); }
    if (opts.title) card.appendChild(el('h3', '', tex(opts.title)));
    card.appendChild(wrap); parent.appendChild(card);
    return { card, cv, ctrl, plots: pl };
  }
  function slider(parent, o, on) {
    const d = el('div', 'ctl'); const lab = el('label', '', `<span>${tex(o.label)}</span><b></b>`); const inp = el('input');
    inp.type = 'range'; inp.min = o.min; inp.max = o.max; inp.step = o.step ?? 0.01; inp.value = o.value;
    const b = lab.querySelector('b'); const f = o.fmt || (v => (+v).toFixed(o.dec ?? 2));
    const upd = () => { b.textContent = f(+inp.value); };
    inp.addEventListener('input', () => { upd(); on && on(+inp.value); }); upd();
    d.append(lab, inp); parent.appendChild(d);
    return { get v() { return +inp.value; }, set v(x) { inp.value = x; upd(); }, inp };
  }
  function select(parent, label, options, value, on) {
    const d = el('div', 'ctl'); d.appendChild(el('label', '', `<span>${tex(label)}</span>`)); const s = el('select');
    options.forEach(([v, t]) => { const o = el('option'); o.value = v; o.textContent = t; s.appendChild(o); }); s.value = value;
    s.addEventListener('change', () => on && on(s.value)); d.appendChild(s); parent.appendChild(d);
    return { get v() { return s.value; }, set v(x) { s.value = x; }, s };
  }
  function buttons(parent, list) { const r = el('div', 'btnrow'); const out = list.map(([t, f, sec]) => { const b = el('button', 'btn' + (sec ? ' sec' : ''), t); b.onclick = f; r.appendChild(b); return b; }); parent.appendChild(r); return out; }
  function check(parent, label, val, on) { const l = el('label', 'chk'); const i = el('input'); i.type = 'checkbox'; i.checked = val; i.onchange = () => on && on(i.checked); l.append(i, el('span', '', tex(label))); parent.appendChild(l); return { get v() { return i.checked; }, set v(x) { i.checked = x; } }; }
  function readout(parent) { const d = el('div', 'readout'); parent.appendChild(d); return { set(h) { d.innerHTML = tex(h); }, d }; }
  function legend(parent, items) { const d = el('div', 'legend'); items.forEach(([c, t]) => { const s = el('span', '', tex(t)); s.style.setProperty('--lc', c); d.appendChild(s); }); parent.appendChild(d); return d; }
  function note(parent, html, cls = 'note') { const d = el('div', cls, tex(html)); parent.appendChild(d); return d; }
  function quiz(parent, qs) {
    const d = el('div', 'card quiz'); d.appendChild(el('h3', '', '🧠 Check your understanding'));
    qs.forEach(q => {
      d.appendChild(el('div', 'q', tex(q.q))); const o = el('div', 'opts'); const why = el('div', 'why', tex(q.why || ''));
      q.opts.forEach((t, i) => { const b = el('button', '', tex(t)); b.onclick = () => { b.classList.add(i === q.a ? 'right' : 'wrong'); if (i === q.a) why.classList.add('show'); }; o.appendChild(b); });
      d.append(o, why);
    });
    parent.appendChild(d);
  }
  // register a redraw function (called on resize); returns it
  function draw(f) { drawers.push(f); f(); return f; }
  // animation loop helper; f(dt) returns false to stop
  function anim(f) { const L = { on: true }; let last = performance.now(); const step = now => { if (!L.on) return; const dt = Math.min(.05, (now - last) / 1000); last = now; if (f(dt) === false) { L.on = false; return; } requestAnimationFrame(step); }; requestAnimationFrame(step); loops.push(L); return L; }
  function reset() { loops.forEach(l => (l.on = false)); loops = []; drawers = []; }
  function redrawAll() { drawers.forEach(f => f()); }
  // make a canvas draggable for points; getPts returns [{x,y}], onMove(i,x,y)
  function drag(canvas, plot, getPts, onMove, onDown) {
    let idx = -1;
    const pos = e => { const r = canvas.getBoundingClientRect(); const p = e.touches ? e.touches[0] : e; return [p.clientX - r.left, p.clientY - r.top]; };
    const down = e => { const [px, py] = pos(e); let best = 14; idx = -1; getPts().forEach((p, i) => { const d = Math.hypot(plot.X(p.x) - px, plot.Y(p.y) - py); if (d < best) { best = d; idx = i; } }); if (idx < 0 && onDown) onDown(plot.invX(px), plot.invY(py)); if (idx >= 0) e.preventDefault(); };
    const move = e => { if (idx < 0) return; e.preventDefault(); const [px, py] = pos(e); onMove(idx, plot.invX(px), plot.invY(py)); };
    const up = () => { idx = -1; };
    canvas.addEventListener('mousedown', down); canvas.addEventListener('touchstart', down, { passive: false });
    window.addEventListener('mousemove', move); canvas.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('mouseup', up); window.addEventListener('touchend', up);
    canvas.style.cursor = 'crosshair';
  }
  return { tex, el, section, lab, slider, select, buttons, check, readout, legend, note, quiz, draw, anim, reset, redrawAll, drag };
})();
window.addEventListener('resize', () => UI.redrawAll());
