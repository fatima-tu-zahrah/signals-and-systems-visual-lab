// FOUNDATIONS: signals, elementary signals, transformations, symmetry, energy/power, periodicity, complex exponentials
(() => {
  const { linspace, range, u, rect, tri, sinc, ramp, sgn, PI, TAU } = DSP;
  const G = 'Foundations: Signals';

  // 1 ─────────────────────────────────────────────
  Topics.add({ id: 'intro', group: G, title: 'What is a signal? CT, DT & digital', blurb: 'Continuous-time, discrete-time and digital signals — see sampling and quantization side by side.',
    render(m) {
      UI.section(m, String.raw`<p>A <b>signal</b> is any quantity that varies with an independent variable — usually time. Your voice is air pressure $p(t)$, an ECG is voltage $v(t)$, a photo is brightness $I(x,y)$. A <b>system</b> is anything that takes a signal in and produces a signal out: an amplifier, a filter, a room's echo, a car's suspension.</p>
<ul><li><b>Continuous-time (CT)</b> $x(t)$ — defined for every real $t$.</li>
<li><b>Discrete-time (DT)</b> $x[n]$ — defined only at integers $n$. Usually obtained by <i>sampling</i>: $x[n]=x(nT_s)$.</li>
<li><b>Digital</b> — discrete in time <i>and</i> amplitude: each sample is rounded to one of $2^B$ levels (<i>quantization</i>).</li></ul>`);
      const L = UI.lab(m, ['', '', '']);
      const x = t => Math.sin(TAU * 0.5 * t) + 0.45 * Math.sin(TAU * 1.3 * t + 0.6);
      const Ts = UI.slider(L.ctrl, { label: 'Sampling period $T_s$ (s)', min: 0.05, max: 0.5, step: 0.01, value: 0.15 }, () => d());
      const B = UI.slider(L.ctrl, { label: 'Bits per sample $B$', min: 1, max: 6, step: 1, value: 3, fmt: v => v + ` (${2 ** v} levels)` }, () => d());
      const ro = UI.readout(L.ctrl);
      const p1 = new Plot(L.cv[0], { x: [0, 4], y: [-1.7, 1.7], title: 'Continuous-time  x(t)', xlabel: 't (s)' });
      const p2 = new Plot(L.cv[1], { x: [0, 4], y: [-1.7, 1.7], title: 'Discrete-time  x[n] = x(nTs)', xlabel: 't = nTs' });
      const p3 = new Plot(L.cv[2], { x: [0, 4], y: [-1.7, 1.7], title: 'Digital (quantized)  x_q[n]', xlabel: 't = nTs' });
      const d = UI.draw(() => {
        const ts = Ts.v, lv = 2 ** B.v, q = v => { const st = 3.0 / (lv - 1); return Math.round((v + 1.5) / st) * st - 1.5; };
        const ns = range(0, Math.floor(4 / ts)), tn = ns.map(n => n * ts);
        p1.begin().fn(x, COLORS.c1, 2.2).end();
        p2.begin().fn(x, COLORS.c1, 1, { alpha: .25 }).stem(tn, tn.map(x), COLORS.c3).end();
        p3.begin(); for (let k = 0; k < lv; k++) p3.hline(-1.5 + k * 3 / (lv - 1), 'rgba(179,136,255,.35)', [2, 4]);
        p3.fn(x, COLORS.c1, 1, { alpha: .25 }).stem(tn, tn.map(t => q(x(t))), COLORS.c5).end();
        let err = 0; tn.forEach(t => { err = Math.max(err, Math.abs(q(x(t)) - x(t))); });
        ro.set(`Samples in 4 s: <b>${ns.length}</b><br>Sampling rate $f_s$ = <b>${(1 / ts).toFixed(2)} Hz</b><br>Max quantization error: <b>${err.toFixed(3)}</b>`);
      });
      UI.note(m, 'Try it: increase $T_s$ until the dots no longer trace out the waveform (that is <b>aliasing</b>, Topic 17). Drop the bits to 1–2 and see the staircase quantization error.');
      UI.quiz(m, [{ q: 'A CD stores audio at 44.1 kHz with 16 bits. What kind of signal is that?', opts: ['Continuous-time', 'Discrete-time but continuous amplitude', 'Digital (discrete time and amplitude)'], a: 2, why: 'Sampled in time (44 100 samples/s) and quantized in amplitude (65 536 levels).' }]);
    } });

  // 2 ─────────────────────────────────────────────
  Topics.add({ id: 'elementary', group: G, title: 'Elementary signals', blurb: 'Step, impulse, ramp, exponentials, sinusoids, rect, tri, sinc, signum — in CT and DT.',
    render(m) {
      UI.section(m, String.raw`<p>Almost every signal in the course is built from a handful of building blocks. Pick one below and change its parameters; the top plot shows the continuous-time version, the bottom the discrete-time version.</p>`);
      const L = UI.lab(m, ['', '']);
      const info = {
        step: ['Unit step', String.raw`$$u(t)=\begin{cases}1 & t\ge 0\\0 & t<0\end{cases}\qquad u[n]=\begin{cases}1 & n\ge 0\\0 & n<0\end{cases}$$ Models switching something on at $t=0$.`],
        impulse: ['Unit impulse', String.raw`$$\delta(t)=\frac{d u(t)}{dt},\quad \int_{-\infty}^{\infty}\delta(t)\,dt=1\qquad \delta[n]=\begin{cases}1&n=0\\0&\text{else}\end{cases}$$ An infinitely short, unit-area pulse (drawn as an arrow).`],
        ramp: ['Unit ramp', String.raw`$$r(t)=t\,u(t)=\int_{-\infty}^{t}u(\tau)\,d\tau$$`],
        exp: ['Real exponential', String.raw`$$x(t)=A e^{a t}\qquad x[n]=A\,\alpha^{n}$$ $a<0$ (or $|\alpha|<1$) decays, $a>0$ grows. Negative $\alpha$ alternates sign.`],
        sin: ['Sinusoid', String.raw`$$x(t)=A\cos(2\pi f t+\phi)\qquad x[n]=A\cos(\Omega n+\phi)$$`],
        damped: ['Damped sinusoid', String.raw`$$x(t)=A e^{a t}\cos(2\pi f t)\,u(t)$$ The response of every underdamped system (springs, RLC circuits).`],
        rect: ['Rectangular pulse', String.raw`$$\text{rect}\!\left(\tfrac{t}{T}\right)=\begin{cases}1 & |t|<T/2\\0&\text{else}\end{cases}$$`],
        tri: ['Triangular pulse', String.raw`$$\text{tri}\!\left(\tfrac{t}{T}\right)=\max\!\left(0,\,1-\tfrac{|t|}{T}\right)$$ = a rect convolved with itself.`],
        sinc: ['Sinc', String.raw`$$\text{sinc}(t)=\frac{\sin(\pi t)}{\pi t}$$ Fourier transform of the rect pulse; zero at every non-zero integer.`],
        sgn: ['Signum', String.raw`$$\text{sgn}(t)=2u(t)-1$$`],
      };
      const sig = UI.select(L.ctrl, 'Signal', Object.entries(info).map(([k, v]) => [k, v[0]]), 'step', () => d());
      const A = UI.slider(L.ctrl, { label: 'Amplitude $A$', min: -2, max: 2, value: 1 }, () => d());
      const a = UI.slider(L.ctrl, { label: 'Exponent $a$  /  base $\\alpha$', min: -1.5, max: 1.5, value: -0.5 }, () => d());
      const f = UI.slider(L.ctrl, { label: 'Frequency $f$ (Hz) / width $T$', min: 0.1, max: 2, value: 0.5 }, () => d());
      const t0 = UI.slider(L.ctrl, { label: 'Shift $t_0$ (delay)', min: -3, max: 3, step: 0.5, value: 0 }, () => d());
      const desc = UI.el('div', 'card'); m.appendChild(desc);
      const p1 = new Plot(L.cv[0], { x: [-5, 5], y: [-2.5, 2.5], title: 'Continuous time', xlabel: 't' });
      const p2 = new Plot(L.cv[1], { x: [-10.5, 10.5], y: [-2.5, 2.5], title: 'Discrete time', xlabel: 'n' });
      const d = UI.draw(() => {
        const s = sig.v, AA = A.v, aa = a.v, ff = f.v, sh = t0.v;
        const ct = {
          step: t => AA * u(t), ramp: t => AA * ramp(t), exp: t => AA * Math.exp(aa * t), sin: t => AA * Math.cos(TAU * ff * t),
          damped: t => AA * Math.exp(aa * t) * Math.cos(TAU * ff * t) * u(t), rect: t => AA * rect(t / (2 * ff)), tri: t => AA * tri(t / (2 * ff)),
          sinc: t => AA * sinc(t * ff * 2), sgn: t => AA * sgn(t), impulse: () => 0,
        };
        const dt = {
          step: n => AA * u(n), ramp: n => AA * ramp(n) / 4, exp: n => AA * Math.pow(aa, n), sin: n => AA * Math.cos(ff * PI / 2 * n),
          damped: n => AA * Math.pow(Math.abs(aa), n) * Math.cos(ff * PI / 2 * n) * u(n), rect: n => AA * (Math.abs(n) <= Math.round(ff * 4) ? 1 : 0),
          tri: n => AA * tri(n / (ff * 5)), sinc: n => AA * sinc(n * ff / 3), sgn: n => AA * sgn(n), impulse: n => (n === 0 ? AA : 0),
        };
        p1.begin(); if (s === 'impulse') p1.impulse(sh, AA, COLORS.c1, `${AA.toFixed(1)}·δ(t${sh ? (sh > 0 ? '−' : '+') + Math.abs(sh) : ''})`); else p1.fn(t => ct[s](t - sh), COLORS.c1, 2.4, { n: 1500 }); p1.end();
        const ns = range(-10, 10); const nsh = Math.round(sh * 2);
        p2.begin().stem(ns, ns.map(n => { const v = dt[s](n - nsh); return isFinite(v) ? Math.max(-50, Math.min(50, v)) : 0; }), COLORS.c3).end();
        desc.innerHTML = UI.tex(`<h3>${info[s][0]}</h3>` + info[s][1] + (sh ? String.raw`<p>The shift slider replaces $t$ by $t-t_0$ (and $n$ by $n-n_0$ with $n_0=2t_0$): a positive $t_0$ <b>delays</b> the signal (moves it right).</p>` : ''));
      });

      UI.section(m, String.raw`<h2>The impulse as a limit — and the sifting property</h2>
<p>$\delta(t)$ isn't an ordinary function. Think of it as a rectangle of width $\varepsilon$ and height $1/\varepsilon$ (area always 1) as $\varepsilon\to0$. Multiplying any signal by it and integrating "sifts out" one value:</p>
$$\int_{-\infty}^{\infty}x(t)\,\delta(t-t_0)\,dt = x(t_0)$$`);
      const L2 = UI.lab(m, ['tall']);
      const eps = UI.slider(L2.ctrl, { label: 'Pulse width $\\varepsilon$', min: 0.05, max: 2, value: 1 }, () => d2());
      const tt = UI.slider(L2.ctrl, { label: 'Pulse location $t_0$', min: -3, max: 3, value: 1 }, () => d2());
      const ro = UI.readout(L2.ctrl);
      UI.legend(L2.ctrl, [[COLORS.c1, '$x(t)=\\cos(t)+0.3t$'], [COLORS.c3, 'pulse $\\delta_\\varepsilon(t-t_0)$'], [COLORS.c4, 'product (area = integral)']]);
      const xx = t => Math.cos(t) + 0.3 * t;
      const p3 = new Plot(L2.cv[0], { x: [-4, 4], y: [-1.5, 4.5], title: 'Narrowing pulse: area fixed at 1', xlabel: 't' });
      const d2 = UI.draw(() => {
        const e = eps.v, c = tt.v, pf = t => (Math.abs(t - c) < e / 2 ? 1 / e : 0);
        const xs = linspace(-4, 4, 1600); const prod = xs.map(t => xx(t) * pf(t));
        p3.begin().fill(xs, prod, COLORS.c4, .35).fn(xx, COLORS.c1, 2).line(xs, xs.map(pf), COLORS.c3, 2).dot(c, xx(c), COLORS.c2, 5).end();
        let I = 0; const dx = xs[1] - xs[0]; prod.forEach(v => (I += v * dx));
        ro.set(`$\\int x(t)\\delta_\\varepsilon(t-t_0)dt$ = <b>${I.toFixed(4)}</b><br>$x(t_0)$ = <b>${xx(c).toFixed(4)}</b><br>Shrink $\\varepsilon$ — they converge.`);
      });
      UI.quiz(m, [
        { q: 'What is $\\int_{-\\infty}^{\\infty} \\cos(t)\\,\\delta(t-\\pi)\\,dt$?', opts: ['0', '1', '−1', 'π'], a: 2, why: 'Sifting: it picks out $\\cos(\\pi)=-1$.' },
        { q: 'What is the derivative of $u(t)$?', opts: ['$r(t)$', '$\\delta(t)$', '0 everywhere', '$\\text{sgn}(t)$'], a: 1, why: 'The step jumps by 1 at $t=0$; its derivative is a unit-area spike there: $\\delta(t)$.' },
      ]);
    } });

  // 3 ─────────────────────────────────────────────
  Topics.add({ id: 'transform', group: G, title: 'Time shifting, scaling & reversal', blurb: 'Build $y(t)=A\\,x(at+b)$ step by step and see why the order of operations matters.',
    render(m) {
      UI.section(m, String.raw`<p>Three operations on the <i>independent variable</i> appear in nearly every exam problem:</p>
<ul><li><b>Shift</b>: $x(t-t_0)$ moves the signal right by $t_0$ (delay) — left if $t_0<0$ (advance).</li>
<li><b>Scale</b>: $x(at)$ compresses by $a$ if $|a|>1$, stretches if $|a|<1$.</li>
<li><b>Reversal</b>: $x(-t)$ flips the signal about $t=0$.</li></ul>
<p>For $y(t)=x(at+b)$ the safe recipe is: <b>shift first by $b$, then scale by $a$</b> (because $x(at+b)=x\!\left(a\left(t+\tfrac{b}{a}\right)\right)$ — the final shift is $-b/a$, not $-b$).</p>`);
      const L = UI.lab(m, ['', '', 'tall']);
      const x = t => (t >= -1 && t < 0 ? t + 1 : t >= 0 && t < 1 ? 1 : t >= 1 && t < 2 ? 0.5 : 0);
      const a = UI.slider(L.ctrl, { label: 'Scale $a$ (negative = reversal)', min: -3, max: 3, step: 0.25, value: 2 }, () => d());
      const b = UI.slider(L.ctrl, { label: 'Shift $b$', min: -4, max: 4, step: 0.5, value: 1 }, () => d());
      const A = UI.slider(L.ctrl, { label: 'Amplitude $A$', min: -2, max: 2, step: 0.25, value: 1 }, () => d());
      const ro = UI.readout(L.ctrl);
      UI.buttons(L.ctrl, [['Reverse only', () => { a.v = -1; b.v = 0; A.v = 1; d(); }, 1], ['Delay by 2', () => { a.v = 1; b.v = -2; A.v = 1; d(); }, 1], ['Compress ×2', () => { a.v = 2; b.v = 0; A.v = 1; d(); }, 1]]);
      const o = { x: [-6, 6], y: [-2.2, 2.2], xlabel: 't' };
      const p1 = new Plot(L.cv[0], { ...o, title: 'Step 0: original  x(t)' });
      const p2 = new Plot(L.cv[1], { ...o, title: 'Step 1: shift  v(t) = x(t + b)' });
      const p3 = new Plot(L.cv[2], { ...o, title: 'Step 2: scale  y(t) = A·v(at) = A·x(at + b)' });
      const d = UI.draw(() => {
        const aa = a.v || 1e-3, bb = b.v, AA = A.v;
        p1.begin().fn(x, COLORS.c1, 2.4, { n: 1500 }).end();
        p2.begin().fn(x, COLORS.c1, 1, { alpha: .25, n: 1500 }).fn(t => x(t + bb), COLORS.c3, 2.4, { n: 1500 }).end();
        p3.begin().fn(x, COLORS.c1, 1, { alpha: .25, n: 1500 }).fn(t => AA * x(aa * t + bb), COLORS.c2, 2.6, { n: 3000 }).end();
        const e1 = (-1 - bb) / aa, e2 = (2 - bb) / aa;
        ro.set(`Original support: $-1 \\le t < 2$<br>New support: <b>${Math.min(e1, e2).toFixed(2)} → ${Math.max(e1, e2).toFixed(2)}</b><br>Net shift $-b/a$ = <b>${(-bb / aa).toFixed(2)}</b>${aa < 0 ? '<br>a &lt; 0 ⇒ <b>time reversed</b>' : ''}`);
      });
      UI.note(m, 'Tip for exams: to find where a feature of $x$ ends up, solve $at+b = t_{\\text{feature}}$ for $t$. E.g. the corner at $t=1$ moves to $t=(1-b)/a$.');
      UI.section(m, String.raw`<h2>Discrete-time: decimation &amp; interpolation</h2><p>In DT, $x[2n]$ keeps every 2nd sample (<b>decimation</b> — information is lost), and $x[n/2]$ (defined for even $n$, zero otherwise) inserts zeros (<b>upsampling</b>).</p>`);
      const L2 = UI.lab(m, ['', '']);
      const M = UI.select(L2.ctrl, 'Operation', [['dec2', 'x[2n]  (decimate by 2)'], ['dec3', 'x[3n]  (decimate by 3)'], ['up2', 'x[n/2]  (upsample by 2)'], ['rev', 'x[−n]  (reverse)'], ['shift', 'x[n−3]  (delay 3)']], 'dec2', () => d2());
      const xd = n => (n >= -6 && n <= 6 ? 1 + 0.8 * Math.cos(n * 0.5) * (n >= 0 ? 1 : 0.4) : 0);
      const q1 = new Plot(L2.cv[0], { x: [-12.5, 12.5], y: [-0.5, 2], title: 'x[n]', xlabel: 'n' });
      const q2 = new Plot(L2.cv[1], { x: [-12.5, 12.5], y: [-0.5, 2], title: 'y[n]', xlabel: 'n' });
      const ns = range(-12, 12);
      const d2 = UI.draw(() => {
        const f = { dec2: n => xd(2 * n), dec3: n => xd(3 * n), up2: n => (n % 2 === 0 ? xd(n / 2) : 0), rev: n => xd(-n), shift: n => xd(n - 3) }[M.v];
        q1.begin().stem(ns, ns.map(xd), COLORS.c1).end(); q2.begin().stem(ns, ns.map(f), COLORS.c2).end();
      });
      UI.quiz(m, [{ q: 'If $x(t)$ is non-zero only on $0<t<4$, where is $x(2t-2)$ non-zero?', opts: ['$-2<t<2$', '$1<t<3$', '$2<t<6$', '$0<t<2$'], a: 1, why: 'Solve $0<2t-2<4$ ⇒ $1<t<3$.' }]);
    } });

  // 4 ─────────────────────────────────────────────
  Topics.add({ id: 'evenodd', group: G, title: 'Even & odd decomposition', blurb: 'Every signal = even part + odd part. Watch the two halves appear.',
    render(m) {
      UI.section(m, String.raw`<p>A signal is <b>even</b> if $x(-t)=x(t)$ (mirror-symmetric, like $\cos$) and <b>odd</b> if $x(-t)=-x(t)$ (point-symmetric, like $\sin$). <i>Any</i> signal splits uniquely into the two:</p>
$$x_e(t)=\frac{x(t)+x(-t)}{2},\qquad x_o(t)=\frac{x(t)-x(-t)}{2},\qquad x(t)=x_e(t)+x_o(t)$$`);
      const L = UI.lab(m, ['', '', '']);
      const sigs = { step: ['u(t)', t => u(t)], exp: ['e^{-t}u(t)', t => Math.exp(-t) * u(t)], ramp: ['custom pulse', t => (t > -1 && t < 2 ? (t + 1) / 3 : 0)], shifted: ['cos(t − φ)', null], poly: ['0.2t² + 0.5t − 0.5 (windowed)', t => (Math.abs(t) < 3 ? 0.2 * t * t + 0.5 * t - 0.5 : 0)] };
      const s = UI.select(L.ctrl, 'Signal $x(t)$', Object.entries(sigs).map(([k, v]) => [k, v[0]]), 'exp', () => d());
      const ph = UI.slider(L.ctrl, { label: 'Phase φ (for cos)', min: 0, max: PI, value: 0.8 }, () => d());
      const showRef = UI.check(L.ctrl, 'Show $x(-t)$ (dashed)', true, () => d());
      UI.legend(L.ctrl, [[COLORS.c1, 'x(t)'], [COLORS.c3, 'even part'], [COLORS.c2, 'odd part']]);
      const ro = UI.readout(L.ctrl);
      const o = { x: [-5, 5], y: [-1.6, 1.6], xlabel: 't' };
      const p1 = new Plot(L.cv[0], { ...o, title: 'x(t)' }), p2 = new Plot(L.cv[1], { ...o, title: 'Even part x_e(t)' }), p3 = new Plot(L.cv[2], { ...o, title: 'Odd part x_o(t)' });
      const d = UI.draw(() => {
        const f = s.v === 'shifted' ? (t => Math.cos(t - ph.v)) : sigs[s.v][1];
        const xe = t => (f(t) + f(-t)) / 2, xo = t => (f(t) - f(-t)) / 2;
        p1.begin(); if (showRef.v) p1.fn(t => f(-t), COLORS.c1, 1.4, { dash: [5, 4], alpha: .5, n: 1500 }); p1.fn(f, COLORS.c1, 2.4, { n: 1500 }).end();
        p2.begin().fn(xe, COLORS.c3, 2.4, { n: 1500 }).end(); p3.begin().fn(xo, COLORS.c2, 2.4, { n: 1500 }).end();
        ro.set(s.v === 'step' ? 'For $u(t)$: $x_e=\\tfrac12$, $x_o=\\tfrac12\\text{sgn}(t)$.' : s.v === 'shifted' ? '$\\cos(t-\\varphi)=\\cos\\varphi\\cos t+\\sin\\varphi\\sin t$ — even and odd parts are exactly those two terms.' : 'Check: $x_e(t)+x_o(t)$ rebuilds $x(t)$ at every $t$.');
      });
      UI.note(m, 'Useful facts: even × even = even, odd × odd = even, even × odd = odd. The integral of an odd signal over a symmetric interval is 0 — this is what makes many Fourier coefficients vanish (Topic 14).', 'key');
      UI.quiz(m, [{ q: 'What is the even part of $\\text{sgn}(t)$?', opts: ['$\\text{sgn}(t)$', '$0$', '$1$', '$|t|$'], a: 1, why: 'sgn is odd, so its even part is zero.' }]);
    } });

  // 5 ─────────────────────────────────────────────
  Topics.add({ id: 'energy', group: G, title: 'Energy & power signals', blurb: 'Watch $E_T$ and $P_T$ as the observation window grows — one converges, one doesn\'t.',
    render(m) {
      UI.section(m, String.raw`$$E_\infty=\int_{-\infty}^{\infty}|x(t)|^2dt \qquad P_\infty=\lim_{T\to\infty}\frac{1}{2T}\int_{-T}^{T}|x(t)|^2dt$$
<ul><li><b>Energy signal</b>: $0<E_\infty<\infty$ ⇒ $P_\infty=0$ (pulses, decaying exponentials).</li>
<li><b>Power signal</b>: $0<P_\infty<\infty$ ⇒ $E_\infty=\infty$ (periodic signals, the step).</li>
<li>Neither: e.g. $e^{t}$ or the ramp — both blow up.</li></ul>`);
      const L = UI.lab(m, ['', '']);
      const sigs = { dexp: ['e^{−|t|}', t => Math.exp(-Math.abs(t)), 'Energy: E = 1'], rect: ['rect(t/2)', t => rect(t / 2), 'Energy: E = 2'], sin: ['2 cos(πt)', t => 2 * Math.cos(PI * t), 'Power: P = A²/2 = 2'], step: ['u(t)', t => u(t), 'Power: P = 1/2'], ramp: ['r(t)', t => ramp(t), 'Neither (P → ∞)'] };
      const s = UI.select(L.ctrl, 'Signal', Object.entries(sigs).map(([k, v]) => [k, v[0]]), 'dexp', () => d());
      const T = UI.slider(L.ctrl, { label: 'Window half-width $T$', min: 0.5, max: 20, step: 0.1, value: 3 }, () => d());
      const play = UI.buttons(L.ctrl, [['▶ Sweep T', () => { T.v = 0.5; let a = UI.anim(dt => { T.v = Math.min(20, T.v + dt * 5); d(); return T.v < 20; }); }]]);
      const ro = UI.readout(L.ctrl);
      const p1 = new Plot(L.cv[0], { x: [-20, 20], y: [-0.2, 4.2], title: '|x(t)|² with integration window [−T, T]', xlabel: 't' });
      const p2 = new Plot(L.cv[1], { x: [0, 20], y: [0, 5], title: 'E_T (cyan) and P_T = E_T / 2T (pink) vs T', xlabel: 'T' });
      const d = UI.draw(() => {
        const f = sigs[s.v][1], sq = t => Math.min(1e3, f(t) ** 2);
        const xs = linspace(-T.v, T.v, 1200); const dx = xs[1] - xs[0];
        p1.set({ y: [-0.2, s.v === 'ramp' ? 25 : 4.4] }).begin().rectArea(-T.v, 0, T.v, 1e3, COLORS.c3, .07).fill(xs, xs.map(sq), COLORS.c4, .4).fn(sq, COLORS.c4, 2, { n: 2000 }).vline(-T.v, COLORS.c3).vline(T.v, COLORS.c3).end();
        // curves
        const Ts = linspace(0.1, 20, 200), E = [], P = []; let acc = 0, prev = 0;
        Ts.forEach(TT => { const ys = linspace(-TT, TT, 800); const h = ys[1] - ys[0]; let e = 0; ys.forEach(t => (e += f(t) ** 2 * h)); E.push(e); P.push(e / (2 * TT)); });
        let ET = 0; xs.forEach(t => (ET += f(t) ** 2 * dx));
        p2.set({ y: [0, s.v === 'ramp' ? 60 : 5] }).begin().line(Ts, E, COLORS.c1, 2.2).line(Ts, P, COLORS.c2, 2.2).vline(T.v, COLORS.c3).dot(T.v, ET, COLORS.c1).dot(T.v, ET / (2 * T.v), COLORS.c2).end();
        ro.set(`$E_T$ = <b>${ET.toFixed(3)}</b><br>$P_T$ = <b>${(ET / (2 * T.v)).toFixed(3)}</b><br>Verdict: <b>${sigs[s.v][2]}</b>`);
      });
      UI.quiz(m, [{ q: 'What is the average power of $x(t)=3\\cos(5t)$?', opts: ['3', '9', '4.5', '0'], a: 2, why: 'For $A\\cos(\\omega t)$, $P=A^2/2=9/2$.' }]);
    } });

  // 6 ─────────────────────────────────────────────
  Topics.add({ id: 'periodic', group: G, title: 'Periodicity (CT & DT)', blurb: 'When is a sum of sinusoids periodic? Why is $\\cos(n)$ not periodic?',
    render(m) {
      UI.section(m, String.raw`<p>$x(t)$ is periodic with period $T$ if $x(t+T)=x(t)$ for all $t$. A sum $\cos(2\pi f_1t)+\cos(2\pi f_2t)$ is periodic <b>only if $f_1/f_2$ is rational</b>; the fundamental frequency is then $f_0=\gcd(f_1,f_2)$ and the period $T_0=1/f_0$.</p>`);
      const L = UI.lab(m, ['tall']);
      const f1 = UI.slider(L.ctrl, { label: '$f_1$ (Hz)', min: 0.1, max: 3, step: 0.1, value: 0.6, dec: 1 }, () => d());
      const f2 = UI.slider(L.ctrl, { label: '$f_2$ (Hz)', min: 0.1, max: 3, step: 0.1, value: 1.5, dec: 1 }, () => d());
      const ro = UI.readout(L.ctrl);
      const p = new Plot(L.cv[0], { x: [0, 12], y: [-2.3, 2.3], title: 'x(t) = cos(2πf₁t) + cos(2πf₂t)  — shaded = one period', xlabel: 't (s)' });
      const gcd = (a, b) => (b ? gcd(b, a % b) : a);
      const d = UI.draw(() => {
        const a = Math.round(f1.v * 10), b = Math.round(f2.v * 10), g = gcd(a, b), f0 = g / 10, T0 = 1 / f0;
        p.begin(); for (let k = 0; k * T0 < 12; k++) if (k % 2 === 0) p.rectArea(k * T0, -3, Math.min(12, (k + 1) * T0), 3, COLORS.c3, .08);
        for (let k = 0; k * T0 <= 12; k++) p.vline(k * T0, COLORS.c3, [3, 3]);
        p.fn(t => Math.cos(TAU * f1.v * t), COLORS.c1, 1, { alpha: .35 }).fn(t => Math.cos(TAU * f2.v * t), COLORS.c5, 1, { alpha: .35 }).fn(t => Math.cos(TAU * f1.v * t) + Math.cos(TAU * f2.v * t), COLORS.c4, 2.4, { n: 2500 }).end();
        ro.set(`$f_1/f_2 = ${a}/${b} = ${a / g}/${b / g}$<br>$f_0=\\gcd = $ <b>${f0.toFixed(1)} Hz</b><br>$T_0$ = <b>${T0.toFixed(2)} s</b><br>(${a / g} cycles of $f_1$ = ${b / g} cycles of $f_2$)`);
      });
      UI.section(m, String.raw`<h2>The DT surprise</h2><p>$\cos(\Omega_0 n)$ is periodic only if $\Omega_0/2\pi = k/N$ is <b>rational</b>; the period is the smallest such $N$. So $\cos(n)$ (with $\Omega_0=1$) is <i>never</i> periodic, even though $\cos(t)$ is! Also, frequencies $\Omega_0$ and $\Omega_0+2\pi$ give <i>identical</i> sequences — DT frequency only matters on $[-\pi,\pi]$.</p>`);
      const L2 = UI.lab(m, ['']);
      const W = UI.select(L2.ctrl, '$\\Omega_0$', [['0.7854', 'π/4'], ['0.8976', '2π/7'], ['1.1781', '3π/8'], ['1', '1 rad (irrational/2π)'], ['7.0686', 'π/4 + 2π (same as π/4!)'], ['3.1416', 'π (fastest possible)']], '0.8976', () => d2());
      const ro2 = UI.readout(L2.ctrl);
      const q = new Plot(L2.cv[0], { x: [-0.5, 40.5], y: [-1.3, 1.3], title: 'x[n] = cos(Ω₀ n)', xlabel: 'n' });
      const d2 = UI.draw(() => {
        const w = +W.v, ns = range(0, 40); const per = { '0.7854': 8, '0.8976': 7, '1.1781': 16, '1': null, '7.0686': 8, '3.1416': 2 }[W.v];
        q.begin(); if (per) for (let k = 0; k * per <= 40; k++) q.vline(k * per, COLORS.c3, [3, 3]);
        q.fn(t => Math.cos(w * t), COLORS.c1, 1, { alpha: .3, n: 2000 }).stem(ns, ns.map(n => Math.cos(w * n)), COLORS.c2).end();
        ro2.set(per ? `Periodic, $N$ = <b>${per}</b>` : '<b>Not periodic</b> — $1/2\\pi$ is irrational, the samples never repeat exactly.');
      });
      UI.quiz(m, [{ q: 'Fundamental period of $\\cos(3\\pi n/5)$?', opts: ['5', '10', '3', 'Not periodic'], a: 1, why: '$\\Omega_0/2\\pi=3/10$ ⇒ $N=10$.' }]);
    } });

  // 7 ─────────────────────────────────────────────
  Topics.add({ id: 'complexexp', group: G, title: 'Complex exponentials & phasors', blurb: 'Euler\'s formula animated: rotating phasors, spirals, and the s-plane.',
    render(m) {
      UI.section(m, String.raw`<p>The single most important signal in this course is the complex exponential $e^{st}$ with $s=\sigma+j\omega$:</p>
$$e^{st}=e^{\sigma t}\big(\cos\omega t + j\sin\omega t\big)\qquad\text{(Euler)}$$
<p>In the complex plane it is a point rotating at $\omega$ rad/s while its radius grows ($\sigma>0$) or shrinks ($\sigma<0$). Its real part is a (growing/decaying) cosine. Since LTI systems simply <i>scale</i> complex exponentials (they are <b>eigenfunctions</b>), all of Fourier and Laplace analysis is built on them.</p>`);
      const L = UI.lab(m, ['sq', ''], { two: false });
      const sg = UI.slider(L.ctrl, { label: '$\\sigma$ (growth/decay)', min: -0.6, max: 0.3, value: -0.15 }, () => {});
      const om = UI.slider(L.ctrl, { label: '$\\omega$ (rad/s)', min: -6, max: 6, value: 2 }, () => {});
      const mode = UI.select(L.ctrl, 'Show', [['single', 'One phasor e^{st}'], ['euler', 'Euler: cos ωt = (e^{jωt}+e^{−jωt})/2']], 'single', () => { t = 0; });
      let t = 0, run = true;
      UI.buttons(L.ctrl, [['⏯ Play / Pause', () => (run = !run)], ['⟲ Restart', () => (t = 0), 1]]);
      UI.legend(L.ctrl, [[COLORS.c3, 'phasor'], [COLORS.c1, 'Re{·} → cos'], [COLORS.c2, 'Im{·} → sin']]);
      const pc = new Plot(L.cv[0], { x: [-1.4, 1.4], y: [-1.4, 1.4], equal: true, title: 'Complex plane', xlabel: 'Re' });
      const pt = new Plot(L.cv[1], { x: [0, 10], y: [-1.4, 1.4], title: 'Real & imaginary parts vs time', xlabel: 't (s)' });
      const frame = () => {
        const s = sg.v, w = om.v, T = 10;
        pc.begin().circle(0, 0, 1, COLORS.axis, [3, 4]);
        if (mode.v === 'single') {
          const ts = linspace(0, t, Math.max(2, Math.round(t * 60))); const r = tt => Math.exp(s * tt);
          pc.line(ts.map(tt => r(tt) * Math.cos(w * tt)), ts.map(tt => r(tt) * Math.sin(w * tt)), COLORS.c5, 1.4, { alpha: .7 });
          const X = r(t) * Math.cos(w * t), Y = r(t) * Math.sin(w * t);
          pc.arrow(0, 0, X, Y, COLORS.c3, 2.5).line([X, X], [Y, 0], COLORS.c1, 1, { dash: [3, 3] }).line([X, 0], [Y, Y], COLORS.c2, 1, { dash: [3, 3] }).dot(X, 0, COLORS.c1).dot(0, Y, COLORS.c2).end();
          pt.begin().line(ts, ts.map(tt => r(tt) * Math.cos(w * tt)), COLORS.c1, 2.2).line(ts, ts.map(tt => r(tt) * Math.sin(w * tt)), COLORS.c2, 2.2)
            .fn(tt => Math.exp(s * tt), COLORS.axis, 1, { dash: [4, 4] }).fn(tt => -Math.exp(s * tt), COLORS.axis, 1, { dash: [4, 4] }).end();
        } else {
          const a = w * t, h = 0.5; const p1 = [h * Math.cos(a), h * Math.sin(a)], p2 = [h * Math.cos(-a), h * Math.sin(-a)];
          pc.arrow(0, 0, p1[0], p1[1], COLORS.c3, 2.4).arrow(0, 0, p2[0], p2[1], COLORS.c5, 2.4).arrow(p1[0], p1[1], p1[0] + p2[0], 0, COLORS.c5, 1.2).arrow(0, 0, 2 * h * Math.cos(a), 0, COLORS.c1, 3).end();
          const ts = linspace(0, t, Math.max(2, Math.round(t * 60)));
          pt.begin().line(ts, ts.map(tt => Math.cos(w * tt)), COLORS.c1, 2.4).line(ts, ts.map(() => 0), COLORS.c2, 1.5).end();
        }
      };
      UI.draw(frame);
      UI.anim(dt => { if (run) { t += dt; if (t > 10) t = 0; } frame(); });
      UI.section(m, String.raw`<h2>Where is $s$? — the s-plane map</h2><p>Each point $s=\sigma+j\omega$ corresponds to a signal $\text{Re}\{e^{st}\}$. Left half → decays, right half → grows, on the $j\omega$ axis → pure oscillation, on the real axis → no oscillation. Click anywhere in the plane.</p>`);
      const L2 = UI.lab(m, ['sq', 'sq'], { wide: true, two: true });
      const sp = new Plot(L2.cv[0], { x: [-1.5, 1.5], y: [-8, 8], title: 's-plane (click to choose s)', xlabel: 'σ' });
      const st = new Plot(L2.cv[1], { x: [0, 8], y: [-3, 3], title: 'Re{e^{st}} = e^{σt} cos(ωt)', xlabel: 't' });
      let S = { x: -0.3, y: 4 };
      const d2 = UI.draw(() => {
        sp.begin().rectArea(-1.5, -8, 0, 8, COLORS.c4, .07).rectArea(0, -8, 1.5, 8, COLORS.c2, .07).text(-1.4, 7, 'stable / decaying', COLORS.c4).text(0.1, 7, 'growing', COLORS.c2).cross(S.x, S.y, COLORS.c3, 7).cross(S.x, -S.y, COLORS.c3, 5).end();
        st.begin().fn(t => Math.exp(S.x * t), COLORS.axis, 1, { dash: [4, 4] }).fn(t => -Math.exp(S.x * t), COLORS.axis, 1, { dash: [4, 4] }).fn(t => Math.exp(S.x * t) * Math.cos(S.y * t), COLORS.c3, 2.4, { n: 1500 }).end();
      });
      UI.drag(L2.cv[0], sp, () => [S], (i, x, y) => { S = { x, y }; d2(); }, (x, y) => { S = { x, y }; d2(); });
      UI.note(m, 'The mirrored × at $\\sigma - j\\omega$ is there because a real signal $e^{\\sigma t}\\cos\\omega t$ needs both $e^{st}$ and $e^{s^*t}$. This is exactly why poles of real systems come in conjugate pairs (Topic 21).', 'key');
    } });
})();
