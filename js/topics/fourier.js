// FOURIER: series, epicycles, transform, properties
(() => {
  const { linspace, range, u, rect, tri, sinc, PI, TAU, C } = DSP;
  const G = 'Fourier Analysis';
  const T0 = 2, w0 = TAU / T0;
  const waves = {
    square: ['Square wave', t => (DSP.mod(t, T0) < T0 / 2 ? 1 : -1)],
    saw: ['Sawtooth', t => 2 * DSP.mod(t + T0 / 2, T0) / T0 - 1],
    tri: ['Triangle', t => 1 - 4 * Math.abs(DSP.mod(t + T0 / 2, T0) / T0 - 0.5)],
    pulse: ['Pulse train (duty D)', null],
    halfrect: ['Half-wave rectified sine', t => Math.max(0, Math.sin(w0 * t))],
    fullrect: ['Full-wave rectified sine', t => Math.abs(Math.sin(w0 * t))],
  };
  function coeffs(f, N) { // complex c_k for k=0..N
    const M = 4000, out = [];
    for (let k = 0; k <= N; k++) { let r = 0, i = 0; for (let n = 0; n < M; n++) { const t = (n + .5) * T0 / M, v = f(t); r += v * Math.cos(k * w0 * t); i -= v * Math.sin(k * w0 * t); } out.push([r / M, i / M]); }
    return out;
  }
  const partial = (c, N) => t => { let s = c[0][0]; for (let k = 1; k <= N; k++) s += 2 * (c[k][0] * Math.cos(k * w0 * t) - c[k][1] * Math.sin(k * w0 * t)); return s; };

  // ─────────────────────────────────────────────
  Topics.add({ id: 'fourier-series', group: G, title: 'Fourier series — building waves from sines', blurb: 'Add harmonics one at a time, see the line spectrum and the Gibbs phenomenon.',
    render(m) {
      UI.section(m, String.raw`<p>Any (reasonable) periodic signal with period $T_0$ is a sum of harmonically related complex exponentials, $\omega_0=2\pi/T_0$:</p>
$$x(t)=\sum_{k=-\infty}^{\infty}c_k\,e^{jk\omega_0t},\qquad c_k=\frac{1}{T_0}\int_{T_0}x(t)\,e^{-jk\omega_0t}\,dt$$
<p>For real signals $c_{-k}=c_k^*$, so equivalently $x(t)=c_0+\sum_{k\ge1}2|c_k|\cos(k\omega_0t+\angle c_k)$. The set of $|c_k|$ is the <b>line spectrum</b>.</p>`);
      const L = UI.lab(m, ['tall', '', '']);
      const w = UI.select(L.ctrl, 'Waveform', Object.entries(waves).map(([k, v]) => [k, v[0]]), 'square', () => pre());
      const N = UI.slider(L.ctrl, { label: 'Harmonics $N$', min: 0, max: 50, step: 1, value: 5, dec: 0 }, () => d());
      const D = UI.slider(L.ctrl, { label: 'Duty cycle $D$ (pulse)', min: 0.05, max: 0.95, value: 0.25 }, () => pre());
      const showH = UI.check(L.ctrl, 'Show individual harmonics', true, () => d());
      UI.buttons(L.ctrl, [['▶ Add harmonics', () => { N.v = 0; d(); let c = 0; UI.anim(dt => { c += dt; if (c > .45) { c = 0; N.v = N.v + 1; d(); } return N.v < 25; }); }]]);
      const ro = UI.readout(L.ctrl);
      const p1 = new Plot(L.cv[0], { x: [-2, 4], y: [-1.6, 1.6], title: 'Partial sum x_N(t) (yellow) vs target (faded)', xlabel: 't (s)' });
      const p2 = new Plot(L.cv[1], { x: [-20.5, 20.5], y: [0, 0.7], title: 'Magnitude spectrum |c_k|', xlabel: 'k (harmonic number)' });
      const p3 = new Plot(L.cv[2], { x: [-20.5, 20.5], y: [-PI - .3, PI + .3], piY: true, title: 'Phase spectrum ∠c_k', xlabel: 'k' });
      let c = [], f;
      const pre = () => { f = w.v === 'pulse' ? (t => (DSP.mod(t + D.v * T0 / 2, T0) < D.v * T0 ? 1 : 0)) : waves[w.v][1]; c = coeffs(f, 50); d(); };
      const d = () => {
        const n = N.v, xN = partial(c, n);
        p1.begin().fn(f, COLORS.white, 1.5, { alpha: .3, n: 2000 });
        if (showH.v) for (let k = 1; k <= Math.min(n, 12); k++) { const r = 2 * C.abs(c[k]); if (r < 1e-3) continue; const ph = C.arg(c[k]); p1.fn(t => r * Math.cos(k * w0 * t + ph), palette(k), 1, { alpha: .45 }); }
        p1.fn(xN, COLORS.c3, 2.4, { n: 2500 }).end();
        const ks = range(-20, 20), mag = ks.map(k => (Math.abs(k) <= n ? C.abs(c[Math.abs(k)]) : 0));
        const mm = Math.max(...range(0, 20).map(k => C.abs(c[k]))); p2.set({ y: [0, mm * 1.15 + 1e-6] });
        p2.begin().stem(ks, ks.map(k => C.abs(c[Math.abs(k)])), COLORS.axis, { alpha: .3 }).stem(ks, mag, COLORS.c1).end();
        p3.begin().stem(ks.filter(k => Math.abs(k) <= n && C.abs(c[Math.abs(k)]) > 1e-3), ks.filter(k => Math.abs(k) <= n && C.abs(c[Math.abs(k)]) > 1e-3).map(k => (k >= 0 ? 1 : -1) * C.arg(c[Math.abs(k)])), COLORS.c2).end();
        let mx = -9; linspace(0, T0, 3000).forEach(t => (mx = Math.max(mx, xN(t))));
        let pw = 0; for (let k = 1; k <= n; k++) pw += 2 * C.abs(c[k]) ** 2; pw += c[0][0] ** 2;
        let tot = 0; linspace(0, T0, 4000).forEach(t => (tot += f(t) ** 2 / 4000));
        ro.set(`$c_0$ (DC) = <b>${c[0][0].toFixed(3)}</b><br>Peak of $x_N$: <b>${mx.toFixed(3)}</b>${w.v === 'square' && n > 5 ? ' (≈9% overshoot = <b>Gibbs</b>)' : ''}<br>Power captured (Parseval): <b>${(100 * pw / tot).toFixed(1)}%</b>`);
      };
      UI.draw(pre);
      UI.note(m, '<b>Gibbs phenomenon:</b> at a jump the partial sum always overshoots by about 9% of the jump — adding more harmonics squeezes the ripple narrower but never removes it. <b>Parseval:</b> average power = $\\sum|c_k|^2$; the readout shows how much power the first $N$ harmonics capture. Note: odd symmetry (square, saw) ⇒ only sines; even symmetry (triangle) ⇒ only cosines; half-wave symmetry ⇒ only odd harmonics.', 'key');

      UI.section(m, String.raw`<h2>Epicycles: the Fourier series as spinning circles</h2><p>Each harmonic $2|c_k|\cos(k\omega_0t+\angle c_k)$ is a rotating arm of length $2|c_k|$ spinning $k$ times faster than the first. Stack the arms tip-to-tail and the height of the last tip traces the waveform.</p>`);
      const L2 = UI.lab(m, ['tall']);
      const N2 = UI.slider(L2.ctrl, { label: 'Circles', min: 1, max: 30, step: 1, value: 6, dec: 0 }, () => { hist = []; });
      const w2 = UI.select(L2.ctrl, 'Waveform', [['square', 'Square'], ['saw', 'Sawtooth'], ['tri', 'Triangle']], 'square', () => { c2 = coeffs(waves[w2.v][1], 30); hist = []; });
      const sp = UI.slider(L2.ctrl, { label: 'Speed', min: 0.05, max: 1, value: 0.25 }, () => {});
      let c2 = coeffs(waves.square[1], 30), tt = 0, hist = [];
      const pe = new Plot(L2.cv[0], { x: [-3.2, 7], y: [-1.9, 1.9], equal: true, grid: false, title: 'Rotating phasors → waveform', xticks: false });
      UI.anim(dt => {
        tt += dt * sp.v; let x = -1.6, y = c2[0][0]; pe.begin();
        for (let k = 1; k <= N2.v; k++) {
          const r = 2 * C.abs(c2[k]); if (r < 1e-4) continue; const th = k * w0 * tt + C.arg(c2[k]) + PI / 2;
          const nx = x + r * Math.cos(th), ny = y + r * Math.sin(th);
          pe.circle(x, y, r, 'rgba(154,167,182,.35)'); pe.line([x, nx], [y, ny], palette(k), 1.8); x = nx; y = ny;
        }
        hist.unshift(y); if (hist.length > 700) hist.pop();
        pe.line([x, 0.6], [y, y], COLORS.c3, 1, { dash: [3, 3] }).dot(x, y, COLORS.c3, 3.5);
        const hx = hist.map((_, i) => 0.6 + i * 0.009); pe.line(hx, hist, COLORS.c3, 2.2).end();
      });
    } });
  function palette(k) { return [COLORS.c1, COLORS.c2, COLORS.c4, COLORS.c5, COLORS.c6, '#7bdff2', '#ff99c8', '#c6f68d'][k % 8]; }

  // ─────────────────────────────────────────────
  const ftSigs = {
    rect: ['rect(t/τ)', tau => t => rect(t / tau), 'τ·sinc(fτ)'],
    exp: ['e^{−t/τ} u(t)', tau => t => (t >= 0 ? Math.exp(-t / tau) : 0), '1 / (1/τ + j2πf)'],
    twoexp: ['e^{−|t|/τ}', tau => t => Math.exp(-Math.abs(t) / tau), '(2/τ) / ((1/τ)² + (2πf)²)'],
    gauss: ['Gaussian e^{−π(t/τ)²}', tau => t => Math.exp(-PI * (t / tau) ** 2), 'τ·e^{−π(fτ)²} — a Gaussian again!'],
    tri: ['tri(t/τ)', tau => t => tri(t / tau), 'τ·sinc²(fτ)'],
    sinc: ['sinc(t/τ)', tau => t => sinc(t / tau), 'τ·rect(fτ) — ideal low-pass shape'],
    burst: ['cos(2π·2t)·rect(t/τ)', tau => t => Math.cos(TAU * 2 * t) * rect(t / tau), '(τ/2)[sinc((f−2)τ) + sinc((f+2)τ)]'],
  };
  Topics.add({ id: 'fourier-transform', group: G, title: 'Fourier transform', blurb: 'From series to transform; time-bandwidth duality — squeeze in time, spread in frequency.',
    render(m) {
      UI.section(m, String.raw`<p>Let the period $T_0\to\infty$: the harmonics get infinitely close and the line spectrum becomes a continuous function — the <b>Fourier transform</b>:</p>
$$X(f)=\int_{-\infty}^{\infty}x(t)\,e^{-j2\pi ft}\,dt\qquad x(t)=\int_{-\infty}^{\infty}X(f)\,e^{j2\pi ft}\,df$$
<p>(With $\omega=2\pi f$: $X(j\omega)=\int x(t)e^{-j\omega t}dt$.) $|X(f)|$ tells you <i>how much</i> of each frequency is present, $\angle X(f)$ <i>where</i> (its timing).</p>`);
      const L = UI.lab(m, ['', '', 'short']);
      const s = UI.select(L.ctrl, 'Signal', Object.entries(ftSigs).map(([k, v]) => [k, v[0]]), 'rect', () => d());
      const tau = UI.slider(L.ctrl, { label: 'Width $\\tau$', min: 0.2, max: 3, value: 1 }, () => d());
      const ro = UI.readout(L.ctrl);
      const p1 = new Plot(L.cv[0], { x: [-5, 5], y: [-1.2, 1.3], title: 'x(t)', xlabel: 't (s)' });
      const p2 = new Plot(L.cv[1], { x: [-5, 5], y: [-0.2, 1], title: 'Magnitude |X(f)|', xlabel: 'f (Hz)' });
      const p3 = new Plot(L.cv[2], { x: [-5, 5], y: [-PI - .3, PI + .3], piY: true, title: 'Phase ∠X(f)', xlabel: 'f (Hz)' });
      const fr = linspace(-5, 5, 401);
      const d = UI.draw(() => {
        const x = ftSigs[s.v][1](tau.v); const X = DSP.ctft(x, -12, 12, 2400, fr); const mag = X.map(C.abs), ph = X.map(C.arg);
        const mm = Math.max(...mag); p2.set({ y: [-0.05 * mm, mm * 1.15] });
        p1.begin().fn(x, COLORS.c1, 2.4, { n: 1500 }).end();
        p2.begin().fill(fr, mag, COLORS.c3, .2).line(fr, mag, COLORS.c3, 2.4).end();
        p3.begin().line(fr, ph.map((v, i) => (mag[i] > mm * 1e-3 ? v : NaN)), COLORS.c2, 1.8).end();
        // bandwidth: half-power (−3 dB) one-sided
        let bw = 0; fr.forEach((f, i) => { if (f >= 0 && mag[i] >= mm / Math.SQRT2) bw = f; });
        ro.set(`Transform pair:<br><b>${ftSigs[s.v][2]}</b><br>−3 dB bandwidth ≈ <b>${bw.toFixed(2)} Hz</b><br>τ × bandwidth ≈ <b>${(tau.v * bw).toFixed(2)}</b> (≈ constant!)`);
      });
      UI.note(m, '<b>Uncertainty / time-bandwidth duality:</b> shrink $\\tau$ and the spectrum widens; stretch it and the spectrum narrows. Their product stays constant — a signal cannot be both short in time and narrow in frequency. Extreme cases: $\\delta(t)\\leftrightarrow 1$ (all frequencies) and $1\\leftrightarrow\\delta(f)$ (one frequency, DC).', 'key');
      UI.section(m, String.raw`<h3>Essential transform pairs</h3><table class="props">
<tr><th>$x(t)$</th><th>$X(f)$</th></tr>
<tr><td>$\delta(t)$</td><td>$1$</td></tr><tr><td>$1$</td><td>$\delta(f)$</td></tr>
<tr><td>$e^{j2\pi f_0t}$</td><td>$\delta(f-f_0)$</td></tr><tr><td>$\cos(2\pi f_0t)$</td><td>$\tfrac12[\delta(f-f_0)+\delta(f+f_0)]$</td></tr>
<tr><td>$\text{rect}(t/\tau)$</td><td>$\tau\,\text{sinc}(f\tau)$</td></tr><tr><td>$e^{-at}u(t),\ a>0$</td><td>$\dfrac{1}{a+j2\pi f}$</td></tr>
<tr><td>$u(t)$</td><td>$\tfrac12\delta(f)+\dfrac{1}{j2\pi f}$</td></tr><tr><td>$\sum_n\delta(t-nT)$</td><td>$\tfrac1T\sum_k\delta(f-k/T)$</td></tr></table>`);
      UI.quiz(m, [{ q: 'A pulse gets 4× shorter. Its spectrum…', opts: ['gets 4× narrower', 'gets 4× wider and 4× lower', 'is unchanged', 'shifts up by 4 Hz'], a: 1, why: 'Scaling: $x(at)\\leftrightarrow\\frac{1}{|a|}X(f/a)$ with $a=4$.' }]);
    } });

  // ─────────────────────────────────────────────
  Topics.add({ id: 'ft-properties', group: G, title: 'Fourier transform properties', blurb: 'Shift ⇒ linear phase, modulation ⇒ spectrum shift, convolution ⇔ multiplication, and more.',
    render(m) {
      UI.section(m, String.raw`<p>Properties let you find new transforms without integrating. Pick one and move the slider: faded curves are the original $x(t)$ / $X(f)$, bright curves are the modified ones.</p>`);
      const L = UI.lab(m, ['', '', 'short']);
      const props = {
        shift: ['Time shift  x(t−t₀) ↔ e^{−j2πft₀}X(f)', 'Shift $t_0$', -2, 2, 1, (x, p) => t => x(t - p), 'Magnitude is <b>unchanged</b>; the phase gains a straight-line slope $-2\\pi t_0$. Delay = linear phase.'],
        scale: ['Scaling  x(at) ↔ (1/|a|) X(f/a)', 'Scale $a$', 0.3, 3, 2, (x, p) => t => x(p * t), 'Compress in time ⇒ expand (and lower) in frequency.'],
        mod: ['Modulation  x(t)cos(2πf_c t) ↔ ½[X(f−f_c)+X(f+f_c)]', 'Carrier $f_c$', 0, 4, 2, (x, p) => t => x(t) * Math.cos(TAU * p * t), 'Multiplying by a cosine copies the spectrum to $\\pm f_c$ at half height — the basis of AM radio (Topic 27).'],
        conv: ['Convolution  x∗x ↔ X(f)·X(f)', 'Width $\\tau$', 0.5, 2, 1, (x, p) => t => p * tri(t / p), 'rect ∗ rect = triangle, so sinc × sinc = sinc². Convolution in time ⇔ <b>multiplication</b> in frequency. This is why filters are designed in the frequency domain.'],
        diff: ['Differentiation  dx/dt ↔ j2πf X(f)', 'Gaussian width', 0.4, 2, 1, (x, p) => t => -2 * PI * t / (p * p) * Math.exp(-PI * (t / p) ** 2), 'Differentiating multiplies by $j2\\pi f$: high frequencies are boosted, DC is killed. (Integration does the opposite.)'],
        rev: ['Time reversal  x(−t) ↔ X(−f)', '(no parameter)', 0, 1, 0, (x) => t => x(-t), 'For real $x$, $X(-f)=X^*(f)$: same magnitude, negated phase.'],
      };
      const pr = UI.select(L.ctrl, 'Property', Object.entries(props).map(([k, v]) => [k, v[0]]), 'shift', () => { const P = props[pr.v]; par.inp.min = P[2]; par.inp.max = P[3]; par.v = P[4]; lab.innerHTML = UI.tex(P[1]); d(); });
      const par = UI.slider(L.ctrl, { label: 'Parameter', min: -2, max: 2, value: 1 }, () => d());
      const lab = par.inp.previousSibling.querySelector('span'); lab.innerHTML = UI.tex(props.shift[1]);
      const ex = UI.el('div', 'note'); m.appendChild(ex);
      const p1 = new Plot(L.cv[0], { x: [-5, 5], y: [-1.3, 1.6], title: 'Time domain', xlabel: 't' });
      const p2 = new Plot(L.cv[1], { x: [-5, 5], y: [-0.1, 1.2], title: '|X(f)|', xlabel: 'f (Hz)' });
      const p3 = new Plot(L.cv[2], { x: [-5, 5], y: [-PI - .3, PI + .3], piY: true, title: '∠X(f)', xlabel: 'f (Hz)' });
      const fr = linspace(-5, 5, 401);
      const d = UI.draw(() => {
        const P = props[pr.v], p = par.v;
        const base = pr.v === 'diff' ? (t => Math.exp(-PI * (t / p) ** 2)) : pr.v === 'conv' ? (t => rect(t / p)) : pr.v === 'rev' ? (t => (t > -0.5 && t < 1.5 ? (1.5 - t) / 2 : 0)) : (t => rect(t));
        const y = P[5](base, p);
        const X = DSP.ctft(base, -12, 12, 2400, fr), Y = DSP.ctft(y, -12, 12, 2400, fr);
        const mX = X.map(C.abs), mY = Y.map(C.abs), mm = Math.max(...mX, ...mY);
        p1.set({ y: pr.v === 'conv' ? [-0.2, 2.2] : [-1.3, 1.6] }).begin().fn(base, COLORS.c1, 1.6, { alpha: .35, n: 1500 }).fn(y, COLORS.c3, 2.4, { n: 1500 }).end();
        p2.set({ y: [-0.05 * mm, mm * 1.15] }).begin().line(fr, mX, COLORS.c1, 1.6, { alpha: .35 }).line(fr, mY, COLORS.c3, 2.4).end();
        p3.begin().line(fr, Y.map((v, i) => (mY[i] > mm * 2e-3 ? C.arg(v) : NaN)), COLORS.c2, 1.6).end();
        ex.innerHTML = UI.tex(P[6]);
      });
      UI.note(m, '<b>Duality</b>: if $x(t)\\leftrightarrow X(f)$ then $X(t)\\leftrightarrow x(-f)$. <b>Parseval</b>: $\\int|x(t)|^2dt=\\int|X(f)|^2df$ — energy is the same in both domains.', 'key');
    } });
})();
