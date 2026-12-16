// LTI SYSTEMS: impulse response, DT & CT convolution, difference equations, correlation
(() => {
  const { linspace, range, u, rect, tri, PI, TAU } = DSP;
  const G = 'LTI Systems & Convolution';
  const palette = [COLORS.c1, COLORS.c2, COLORS.c3, COLORS.c4, COLORS.c5, COLORS.c6, '#7bdff2', '#ff99c8'];

  // ─────────────────────────────────────────────
  Topics.add({ id: 'impulse-response', group: G, title: 'Impulse response & superposition', blurb: 'Why one signal $h[n]$ tells you everything about an LTI system.',
    render(m) {
      UI.section(m, String.raw`<p>Any DT signal is a sum of scaled, shifted impulses: $x[n]=\sum_k x[k]\,\delta[n-k]$. Call the response to $\delta[n]$ the <b>impulse response</b> $h[n]$. Then:</p>
<ul><li>Time-invariance: $\delta[n-k]\;\to\;h[n-k]$</li><li>Linearity (scaling): $x[k]\delta[n-k]\;\to\;x[k]h[n-k]$</li><li>Linearity (adding): $\displaystyle y[n]=\sum_k x[k]\,h[n-k]$ — the <b>convolution sum</b>.</li></ul>
<p>Step through the input samples below. Each coloured echo is one input sample's own scaled copy of $h[n]$; their sum is the output.</p>`);
      const L = UI.lab(m, ['', 'tall', '']);
      const x = { 0: 1, 1: 2, 2: -1, 3: 1.5 }, xs = [0, 1, 2, 3];
      const hs = { exp: [1, .6, .36, .22, .13, .08], fir: [1, 1, 1], echo: [1, 0, 0, .6, 0, 0, .3], diff: [1, -1] };
      const hsel = UI.select(L.ctrl, 'Impulse response $h[n]$', [['exp', 'Decaying (0.6ⁿ)'], ['fir', 'Moving sum (3 taps)'], ['echo', 'Echo'], ['diff', 'Differencer δ[n]−δ[n−1]']], 'exp', () => d());
      const K = UI.slider(L.ctrl, { label: 'Input samples included', min: 1, max: 4, step: 1, value: 1, fmt: v => v + ' of 4' }, () => d());
      UI.buttons(L.ctrl, [['▶ Step through', () => { K.v = 1; d(); let c = 0; UI.anim(dt => { c += dt; if (c > 1.1) { c = 0; K.v = K.v + 1; d(); } return K.v < 4; }); }]]);
      const p1 = new Plot(L.cv[0], { x: [-1.5, 12.5], y: [-1.5, 2.5], title: 'Input x[n] — each sample coloured', xlabel: 'n' });
      const p2 = new Plot(L.cv[1], { x: [-1.5, 12.5], y: [-2, 3], title: 'Individual responses x[k]·h[n−k]', xlabel: 'n' });
      const p3 = new Plot(L.cv[2], { x: [-1.5, 12.5], y: [-2, 4], title: 'Output y[n] = sum of the echoes so far', xlabel: 'n' });
      const d = UI.draw(() => {
        const h = hs[hsel.v], k = K.v;
        p1.begin(); xs.forEach((n, i) => p1.stem([n], [x[n]], i < k ? palette[i] : COLORS.axis, { alpha: i < k ? 1 : .4 })); p1.end();
        p2.begin(); const y = new Array(13).fill(0);
        xs.slice(0, k).forEach((n, i) => { const ns = h.map((_, j) => n + j + i * 0.08 - 0.12), vs = h.map(v => v * x[n]); p2.stem(ns, vs, palette[i], { r: 2.6 }); h.forEach((v, j) => { if (n + j < 13) y[n + j] += v * x[n]; }); });
        p2.end();
        const ns = range(0, 12); p3.begin().stem(ns, ns.map(n => y[n]), COLORS.white).end();
      });
      UI.note(m, 'For continuous time the same argument, with integrals instead of sums, gives the <b>convolution integral</b> $y(t)=\\int_{-\\infty}^{\\infty}x(\\tau)h(t-\\tau)\\,d\\tau$. Also: an LTI system is <b>causal</b> iff $h[n]=0$ for $n<0$, and <b>BIBO stable</b> iff $\\sum|h[n]|<\\infty$.', 'key');
    } });

  // ─────────────────────────────────────────────
  Topics.add({ id: 'conv-dt', group: G, title: 'Discrete convolution — flip & slide', blurb: 'Animated convolution sum: flip $h$, slide it, multiply, add.',
    render(m) {
      UI.section(m, String.raw`$$y[n]=\sum_{k=-\infty}^{\infty}x[k]\,h[n-k]$$<p>Recipe for each output index $n$: (1) <b>flip</b> $h[k]$ to get $h[-k]$; (2) <b>shift</b> it by $n$ to get $h[n-k]$; (3) <b>multiply</b> point-by-point with $x[k]$; (4) <b>add</b> up the products — that's $y[n]$. Length of the result = $L_x+L_h-1$.</p>`);
      const L = UI.lab(m, ['', '', '']);
      const seqs = { pulse: [0, [1, 1, 1, 1]], exp: [0, [1, .8, .64, .51, .41, .33, .26]], ramp: [0, [1, 2, 3, 4]], tri: [-2, [1, 2, 3, 2, 1]], alt: [0, [1, -1, 1, -1]], two: [0, [2, 0, -1]] };
      const opt = [['pulse', 'Pulse [1 1 1 1]'], ['exp', 'Decaying 0.8ⁿ'], ['ramp', 'Ramp [1 2 3 4]'], ['tri', 'Triangle (centered)'], ['alt', 'Alternating'], ['two', '[2 0 −1]']];
      const xs = UI.select(L.ctrl, '$x[k]$', opt, 'pulse', () => reset());
      const hs = UI.select(L.ctrl, '$h[k]$', opt, 'exp', () => reset());
      const nS = UI.slider(L.ctrl, { label: 'Output index $n$', min: -8, max: 16, step: 1, value: -3, dec: 0 }, () => d());
      let run = false;
      UI.buttons(L.ctrl, [['⏯ Play', () => (run = !run)], ['⟲ Reset', () => reset(), 1]]);
      const ro = UI.readout(L.ctrl);
      const reset = () => { nS.v = -3; run = false; d(); };
      const p1 = new Plot(L.cv[0], { x: [-8.5, 16.5], y: [-2, 4.5], title: 'x[k] (cyan) and flipped-shifted h[n−k] (pink)', xlabel: 'k' });
      const p2 = new Plot(L.cv[1], { x: [-8.5, 16.5], y: [-4, 8], title: 'Product x[k]·h[n−k]', xlabel: 'k' });
      const p3 = new Plot(L.cv[2], { x: [-8.5, 16.5], y: [-4, 12], title: 'Output y[n] (built up so far)', xlabel: 'n' });
      const d = UI.draw(() => {
        const [x0, xv] = seqs[xs.v], [h0, hv] = seqs[hs.v], n = nS.v;
        const X = k => (k - x0 >= 0 && k - x0 < xv.length ? xv[k - x0] : 0), H = k => (k - h0 >= 0 && k - h0 < hv.length ? hv[k - h0] : 0);
        const ks = range(-8, 16), Y = nn => ks.reduce((s, k) => s + X(k) * H(nn - k), 0);
        const yy = ks.map(Y); let mx = 1; yy.forEach(v => (mx = Math.max(mx, Math.abs(v)))); p3.set({ y: [-mx * .4 - .5, mx * 1.2] });
        let mp = 1; ks.forEach(k => (mp = Math.max(mp, Math.abs(X(k) * H(n - k))))); p2.set({ y: [-Math.max(2, mp) * .5, Math.max(2, mp) * 1.2] });
        p1.begin().stem(ks, ks.map(X), COLORS.c1).stem(ks.map(k => k + .15), ks.map(k => H(n - k)), COLORS.c2, { hollow: true }).vline(n, COLORS.c3).text(n, 4, ' n=' + n, COLORS.c3).end();
        const prod = ks.map(k => X(k) * H(n - k)); p2.begin().stem(ks, prod, COLORS.c4).end();
        p3.begin().stem(ks.filter(k => k <= n), ks.filter(k => k <= n).map(Y), COLORS.c3).stem(ks.filter(k => k > n), ks.filter(k => k > n).map(Y), COLORS.axis, { alpha: .25 }).dot(n, Y(n), COLORS.c2, 5).end();
        const terms = ks.filter(k => X(k) * H(n - k) !== 0).map(k => `${(+X(k).toFixed(2))}·${(+H(n - k).toFixed(2))}`);
        ro.set(`$y[${n}]$ = ${terms.length ? terms.join(' + ') : '0'} = <b>${Y(n).toFixed(3)}</b><br>Length: ${xv.length} + ${hv.length} − 1 = <b>${xv.length + hv.length - 1}</b>`);
      });
      let acc = 0; UI.anim(dt => { if (run) { acc += dt; if (acc > .7) { acc = 0; nS.v = nS.v >= 16 ? -8 : nS.v + 1; d(); } } });
      UI.quiz(m, [{ q: 'Convolve $[1, 2]$ with $[1, 1, 1]$ (both start at $n=0$).', opts: ['$[1,3,3,2]$', '$[1,2,1,2]$', '$[2,3,3,1]$', '$[1,3,2]$'], a: 0, why: '$y[0]=1$, $y[1]=1+2=3$, $y[2]=1+2=3$, $y[3]=2$.' }]);
    } });

  // ─────────────────────────────────────────────
  Topics.add({ id: 'conv-ct', group: G, title: 'Continuous convolution — animated', blurb: 'Watch the overlap area of $x(\\tau)$ and $h(t-\\tau)$ trace out $y(t)$.',
    render(m) {
      UI.section(m, String.raw`$$y(t)=(x*h)(t)=\int_{-\infty}^{\infty}x(\tau)\,h(t-\tau)\,d\tau$$<p>For each time $t$: flip $h$, slide it to $t$, multiply by $x$ and measure the <b>shaded area</b>. That area <i>is</i> $y(t)$. Hit play and watch the output curve get drawn by the area.</p>`);
      const L = UI.lab(m, ['tall', '']);
      const sig = { rect: ['rect: u(t)−u(t−1)', t => (t >= 0 && t < 1 ? 1 : 0)], rect2: ['wide rect: u(t)−u(t−2)', t => (t >= 0 && t < 2 ? 1 : 0)], exp: ['e^{−t}u(t)', t => (t >= 0 ? Math.exp(-t) : 0)], exp2: ['e^{−2t}u(t)', t => (t >= 0 ? Math.exp(-2 * t) : 0)], tri: ['triangle', t => tri(t - 1)], ramp: ['t·(u(t)−u(t−1))', t => (t >= 0 && t < 1 ? t : 0)], step: ['u(t)', t => u(t)], sine: ['sin(πt)(u(t)−u(t−2))', t => (t >= 0 && t < 2 ? Math.sin(PI * t) : 0)] };
      const opt = Object.entries(sig).map(([k, v]) => [k, v[0]]);
      const xs = UI.select(L.ctrl, '$x(t)$', opt, 'rect', () => pre());
      const hs = UI.select(L.ctrl, '$h(t)$', opt, 'exp', () => pre());
      const tS = UI.slider(L.ctrl, { label: 'Time $t$', min: -2, max: 6, step: 0.01, value: 0.5 }, () => d());
      let run = true; UI.buttons(L.ctrl, [['⏯ Play / Pause', () => (run = !run)]]);
      const ro = UI.readout(L.ctrl);
      UI.legend(L.ctrl, [[COLORS.c1, '$x(\\tau)$'], [COLORS.c2, '$h(t-\\tau)$'], [COLORS.c4, 'overlap product']]);
      const p1 = new Plot(L.cv[0], { x: [-3, 6], y: [-0.3, 2.2], title: 'Integrand in τ', xlabel: 'τ' });
      const p2 = new Plot(L.cv[1], { x: [-3, 6], y: [-0.3, 2.2], title: 'y(t) = area of overlap', xlabel: 't' });
      const tau = linspace(-6, 10, 1601), dta = tau[1] - tau[0]; let Ycurve = [], tgrid = linspace(-3, 6, 451);
      const pre = () => { const X = sig[xs.v][1], H = sig[hs.v][1]; const xv = tau.map(X); Ycurve = tgrid.map(t => { let s = 0; for (let i = 0; i < tau.length; i++) if (xv[i]) s += xv[i] * H(t - tau[i]); return s * dta; }); let mx = 0.5; Ycurve.forEach(v => (mx = Math.max(mx, Math.abs(v)))); p2.set({ y: [-0.15 * mx, mx * 1.25] }); d(); };
      const d = () => {
        const X = sig[xs.v][1], H = sig[hs.v][1], t = tS.v;
        const pr = tau.map(tt => X(tt) * H(t - tt)); let area = 0; pr.forEach(v => (area += v * dta));
        p1.begin().fill(tau, pr, COLORS.c4, .45).line(tau, pr, COLORS.c4, 1.2).fn(X, COLORS.c1, 2.2, { n: 1800 }).fn(tt => H(t - tt), COLORS.c2, 2.2, { n: 1800 }).vline(t, COLORS.c3).end();
        const k = tgrid.findIndex(v => v > t); const upto = k < 0 ? tgrid.length : k;
        p2.begin().line(tgrid, Ycurve, COLORS.axis, 1, { alpha: .35, dash: [4, 4] }).line(tgrid.slice(0, upto), Ycurve.slice(0, upto), COLORS.c3, 2.6).dot(t, area, COLORS.c2, 5).vline(t, COLORS.c3).end();
        ro.set(`$t$ = <b>${t.toFixed(2)}</b><br>Overlap area $y(t)$ = <b>${area.toFixed(4)}</b>`);
      };
      UI.draw(pre);
      UI.anim(dt => { if (run) { tS.v = tS.v + dt * 0.9 > 6 ? -2 : tS.v + dt * 0.9; d(); } });
      UI.note(m, 'Things to notice: rect ∗ rect = triangle (or trapezoid if widths differ). Anything ∗ $u(t)$ = running integral. The output is always <b>smoother</b> and <b>longer</b> than either input: support of $y$ = sum of supports.', 'key');
      UI.section(m, String.raw`<h3>Properties of convolution</h3><ul><li>Commutative: $x*h=h*x$ — swap the dropdowns, same output.</li><li>Associative: $(x*h_1)*h_2=x*(h_1*h_2)$ — cascaded systems combine.</li><li>Distributive: $x*(h_1+h_2)=x*h_1+x*h_2$ — parallel systems add.</li><li>Identity: $x*\delta=x$; shifting: $x*\delta(t-t_0)=x(t-t_0)$.</li></ul>`);
      UI.quiz(m, [{ q: 'What is $u(t)*u(t)$?', opts: ['$u(t)$', '$\\delta(t)$', '$t\\,u(t)$', '$t^2 u(t)$'], a: 2, why: 'Convolving with $u(t)$ integrates: $\\int_0^t 1\\,d\\tau = t$ for $t>0$.' }]);
    } });

  // ─────────────────────────────────────────────
  Topics.add({ id: 'diffeq', group: G, title: 'Difference equations & recursive systems', blurb: 'Feedback in DT: how $y[n]=a\\,y[n-1]+x[n]$ rings, decays or explodes.',
    render(m) {
      UI.section(m, String.raw`<p>Most practical LTI systems are described by <b>linear constant-coefficient difference equations</b> (DT) or <b>differential equations</b> (CT):</p>
$$y[n]-a_1y[n-1]-a_2y[n-2]=x[n]\qquad\Longleftrightarrow\qquad a_2\ddot y + a_1\dot y + a_0 y = x(t)$$
<p>Because the output feeds back, the impulse response lasts forever — an <b>IIR</b> (infinite impulse response) system. Its behaviour is set by the roots of the characteristic equation (the <b>poles</b>): inside the unit circle ⇒ stable.</p>`);
      const L = UI.lab(m, ['', '', 'short']);
      const ord = UI.select(L.ctrl, 'Order', [['1', '1st: y[n] = a·y[n−1] + x[n]'], ['2', '2nd: poles at r·e^{±jθ}']], '1', () => d());
      const a = UI.slider(L.ctrl, { label: '$a$ (1st order)', min: -1.1, max: 1.1, value: 0.8 }, () => d());
      const r = UI.slider(L.ctrl, { label: 'radius $r$ (2nd order)', min: 0.3, max: 1.05, value: 0.9 }, () => d());
      const th = UI.slider(L.ctrl, { label: 'angle $\\theta$ (2nd order)', min: 0, max: PI, value: 0.6 }, () => d());
      const inp = UI.select(L.ctrl, 'Input', [['imp', 'Impulse δ[n]'], ['step', 'Step u[n]'], ['pulse', 'Pulse (5 samples)']], 'imp', () => d());
      const ro = UI.readout(L.ctrl);
      const p1 = new Plot(L.cv[0], { x: [-2.5, 40.5], y: [-1.2, 1.2], title: 'Input x[n]', xlabel: 'n' });
      const p2 = new Plot(L.cv[1], { x: [-2.5, 40.5], y: [-3, 3], title: 'Output y[n]', xlabel: 'n' });
      const pz = new Plot(L.cv[2], { x: [-1.6, 1.6], y: [-1.2, 1.2], equal: true, title: 'Pole(s) in z-plane', xlabel: 'Re z' });
      const d = UI.draw(() => {
        const ns = range(0, 40); const x = ns.map(n => (inp.v === 'imp' ? (n === 0 ? 1 : 0) : inp.v === 'step' ? 1 : n < 5 ? 1 : 0));
        let A, poles;
        if (ord.v === '1') { A = [1, -a.v]; poles = [[a.v, 0]]; } else { A = [1, -2 * r.v * Math.cos(th.v), r.v * r.v]; poles = [[r.v * Math.cos(th.v), r.v * Math.sin(th.v)], [r.v * Math.cos(th.v), -r.v * Math.sin(th.v)]]; }
        const y = DSP.lfilter([1], A, x); let mx = 1.2; y.forEach(v => (mx = Math.max(mx, Math.abs(v)))); mx = Math.min(mx, 60);
        p1.begin().stem(ns, x, COLORS.c1).end(); p2.set({ y: [-mx * 1.1, mx * 1.1] }).begin().stem(ns, y.map(v => Math.max(-1e3, Math.min(1e3, v))), COLORS.c3).end();
        const rad = Math.max(...poles.map(p => Math.hypot(p[0], p[1])));
        pz.begin().circle(0, 0, 1, COLORS.c4, [4, 3]); poles.forEach(p => pz.cross(p[0], p[1], COLORS.c2)); pz.end();
        ro.set(`Difference eq.: $y[n]${A.slice(1).map((c, i) => (c > 0 ? '+' : '-') + Math.abs(c).toFixed(2) + `y[n-${i + 1}]`).join('')}=x[n]$<br>Largest pole radius: <b>${rad.toFixed(3)}</b><br>${rad < 1 ? '<span class="badge yes">stable</span>' : rad === 1 ? '<span class="badge no">marginal</span>' : '<span class="badge no">unstable</span>'}${ord.v === '1' && a.v < 0 ? '<br>Negative $a$ ⇒ alternating sign' : ''}${ord.v === '2' ? `<br>Oscillates with period ≈ <b>${(2 * PI / Math.max(th.v, 1e-3)).toFixed(1)}</b> samples` : ''}`);
      });
      UI.note(m, 'Compare with a <b>FIR</b> system like $y[n]=\\tfrac13(x[n]+x[n-1]+x[n-2])$: no feedback, finite impulse response, always stable. See Topic 26.');
    } });

  // ─────────────────────────────────────────────
  Topics.add({ id: 'correlation', group: G, title: 'Correlation & radar delay estimation', blurb: 'Cross-correlation finds a buried echo — the idea behind radar, sonar and GPS.',
    render(m) {
      UI.section(m, String.raw`<p><b>Cross-correlation</b> measures how similar $x$ is to a shifted copy of $y$:</p>
$$r_{xy}[\ell]=\sum_n x[n]\,y[n+\ell]$$<p>It's convolution <i>without the flip</i>: $r_{xy}[\ell]=x[-\ell]*y[\ell]$. A radar sends a pulse $x$, receives a weak, delayed, noisy echo $y$, and finds the delay at the <b>peak</b> of $r_{xy}$ — even when the echo is invisible to the eye.</p>`);
      const L = UI.lab(m, ['', '', '']);
      const ty = UI.select(L.ctrl, 'Transmitted pulse', [['chirp', 'Chirp (radar)'], ['barker', 'Barker-13 code'], ['rect', 'Plain rectangle']], 'chirp', () => d());
      const D = UI.slider(L.ctrl, { label: 'True delay (samples)', min: 20, max: 220, step: 1, value: 130, dec: 0 }, () => d());
      const nz = UI.slider(L.ctrl, { label: 'Noise std σ', min: 0, max: 2, value: 0.8 }, () => d());
      const att = UI.slider(L.ctrl, { label: 'Echo amplitude', min: 0.1, max: 1, value: 0.4 }, () => d());
      UI.buttons(L.ctrl, [['🎲 New noise', () => { seed++; d(); }, 1]]);
      const ro = UI.readout(L.ctrl);
      let seed = 3; const Nn = 300;
      const p1 = new Plot(L.cv[0], { x: [0, Nn], y: [-1.5, 1.5], title: 'Transmitted x[n]', xlabel: 'n' });
      const p2 = new Plot(L.cv[1], { x: [0, Nn], y: [-4, 4], title: 'Received y[n] = a·x[n−D] + noise', xlabel: 'n' });
      const p3 = new Plot(L.cv[2], { x: [0, Nn], y: [-0.3, 1.1], title: 'Normalized cross-correlation r_xy[ℓ]', xlabel: 'lag ℓ' });
      const d = UI.draw(() => {
        const g = DSP.gaussGen(seed); const bark = [1, 1, 1, 1, 1, -1, -1, 1, 1, -1, 1, -1, 1];
        const pulse = n => { if (ty.v === 'chirp') return n < 60 ? Math.sin(TAU * (0.02 * n + 0.0025 * n * n)) : 0; if (ty.v === 'barker') return n < 65 ? bark[Math.floor(n / 5)] : 0; return n < 40 ? 1 : 0; };
        const x = range(0, Nn - 1).map(pulse), y = range(0, Nn - 1).map(n => att.v * pulse(n - D.v) * (n >= D.v ? 1 : 0) + nz.v * g());
        const r = range(0, Nn - 1).map(l => { let s = 0; for (let n = 0; n + l < Nn; n++) s += x[n] * y[n + l]; return s; });
        let mx = 1e-9, at = 0; r.forEach((v, i) => { if (Math.abs(v) > mx) { mx = Math.abs(v); at = i; } });
        const ns = range(0, Nn - 1);
        p1.begin().line(ns, x, COLORS.c1, 1.5).end();
        p2.begin().line(ns, y, COLORS.c5, 1.2).vline(D.v, COLORS.c3).end();
        p3.begin().line(ns, r.map(v => v / mx), COLORS.c4, 1.8).vline(at, COLORS.c2, [], 1.5).text(at, 1, ' peak ℓ=' + at, COLORS.c2).end();
        ro.set(`True delay: <b>${D.v}</b><br>Estimated (peak): <b>${at}</b><br>${at === D.v ? '<span class="badge yes">exact</span>' : Math.abs(at - D.v) < 3 ? '<span class="badge yes">close</span>' : '<span class="badge no">missed</span>'}`);
      });
      UI.note(m, 'Chirps and Barker codes have a sharp, narrow <b>autocorrelation</b> peak, so they give precise delay estimates even in heavy noise. A plain rectangle gives a broad triangular peak — less precise. Autocorrelation $r_{xx}$ is always maximal at lag 0, and its Fourier transform is the <b>power spectral density</b>.', 'key');
    } });
})();
