// Router, sidebar and home page.
(function () {
  const store = { get() { try { return JSON.parse(localStorage.getItem('ss-visited') || '[]'); } catch (e) { return []; } }, add(id) { try { const v = new Set(this.get()); v.add(id); localStorage.setItem('ss-visited', JSON.stringify([...v])); } catch (e) {} } };
  const T = Topics.list;
  function sidebar(active) {
    const sb = document.getElementById('sidebar'); const vis = new Set(store.get()); let g = null, html = `<a href="#home" class="${active === 'home' ? 'active' : ''}"><span class="num">⌂</span>Home &amp; roadmap</a>`;
    T.forEach((t, i) => { if (t.group !== g) { g = t.group; html += `<h4>${g}</h4>`; } html += `<a href="#${t.id}" class="${t.id === active ? 'active ' : ''}${vis.has(t.id) ? 'visited' : ''}"><span class="num">${i + 1}</span>${t.title}</a>`; });
    sb.innerHTML = html;
    document.getElementById('progressBar').style.width = (100 * T.filter(t => vis.has(t.id)).length / T.length) + '%';
  }
  function home(main) {
    UI.section(main, String.raw`<div class="hero"><h1>Signals &amp; Systems, visually.</h1>
<p class="lead">Every core idea of an undergraduate Signals &amp; Systems course — from the unit step to the z-transform — as interactive graphs you can drag, slide and animate. Move a slider, watch the math happen.</p>
<p>Each topic has a short explanation, the key equations, a hands-on lab and a quick self-check. Work top to bottom, or jump to whatever your exam is on.</p>
<p class="author">Created by <b>Fatima tu Zahrah</b> — Satellite Communication Systems Intern, <b>SUPARCO</b> Lahore · <a href="https://github.com/fatima-tu-zahrah" target="_blank" rel="noopener">GitHub</a></p></div>`);
    const groups = [...new Set(T.map(t => t.group))];
    groups.forEach(g => {
      UI.section(main, `<h2>${g}</h2>`); const grid = UI.el('div', 'grid-cards');
      T.forEach((t, i) => { if (t.group !== g) return; const a = UI.el('a', '', `<span class="g">Topic ${i + 1}</span><br><b>${t.title}</b><small>${UI.tex(t.blurb || '')}</small>`); a.href = '#' + t.id; grid.appendChild(a); });
      main.appendChild(grid);
    });
    UI.section(main, String.raw`<h2>How to use this lab</h2><div class="card"><ul>
<li><b>Sliders &amp; dropdowns</b> on the right of each plot change parameters live.</li>
<li><b>Animations</b> (convolution, phasors, correlation) have Play / Pause buttons.</li>
<li>In the <b>s-plane</b> and <b>z-plane</b> labs you can <b>drag poles (×) and zeros (○)</b> with mouse or finger.</li>
<li>Topics you've opened get a ✓ in the sidebar; the bar at the top tracks your progress.</li></ul></div>`);
  }
  function route() {
    UI.reset(); const id = (location.hash || '#home').slice(1); const main = document.getElementById('main'); main.innerHTML = '';
    document.getElementById('sidebar').classList.remove('open');
    const i = T.findIndex(t => t.id === id);
    if (i < 0) { home(main); sidebar('home'); window.scrollTo(0, 0); return; }
    const t = T[i]; store.add(t.id); sidebar(t.id);
    UI.section(main, `<span class="badge yes">${t.group}</span><h1>${i + 1}. ${t.title}</h1><p class="lead">${t.blurb || ''}</p>`);
    try { t.render(main); } catch (e) { console.error(e); UI.note(main, 'Something went wrong drawing this topic: ' + e.message); }
    const pg = UI.el('div', 'pager');
    if (i > 0) pg.appendChild(Object.assign(UI.el('a', 'prev', `<small>← Previous</small>${T[i - 1].title}`), { href: '#' + T[i - 1].id }));
    if (i < T.length - 1) pg.appendChild(Object.assign(UI.el('a', 'next', `<small>Next →</small>${T[i + 1].title}`), { href: '#' + T[i + 1].id }));
    main.appendChild(pg);
    main.appendChild(UI.el('div', 'footer', 'Signals &amp; Systems Visual Lab · by Fatima tu Zahrah, Satellite Communication Systems Intern, SUPARCO Lahore'));
    window.scrollTo(0, 0); document.title = t.title + ' — Signals & Systems Visual Lab';
  }
  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('menuBtn').onclick = () => document.getElementById('sidebar').classList.toggle('open');
    window.addEventListener('hashchange', route); route();
  });
})();
