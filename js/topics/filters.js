// FREQUENCY RESPONSE, FILTERS & COMMUNICATION
(() => {
  const { linspace, range, PI, TAU, C } = DSP;
  const G = 'Filters & Applications';

  // ─────────────────────────────────────────────
  Topics.add({ id: 'freq-response', group: G, title: 'Frequency response & Bode plots', blurb: 'Sine in ⇒ sine out: an LTI system only scales and shifts each frequency.',
    render(m) {
      UI.section(m, String.raw`<p>Because $e^{j\omega t}$ is an eigenfunction of every LTI system, a sinusoid goes in and the <i>same-frequency</i> sinusoid comes out — only its amplitude and phase change:</p>
$$\cos(\omega t)\;\longrightarrow\;|H(j\omega)|\cos\big(\omega t+\angle H(j\omega)\big)$$
<p>A <b>Bode plot</b> shows $20\log_{10}|H|$ (dB) and $\angle H$ against $\log\omega$. On log axes, every pole bends the magnitude down by −20 dB/decade, every zero up by +20 dB/decade, so plots can be sketched from straight-line <b>asymptotes</b>.</p>`);
      const L = UI.lab(m, ['', '', '']);
      const sys = {
        lp: ['RC low-pass  1/(1+s/ωc)', (s, c) => C.div([1, 0], C.add([1, 0], C.div(s, [c, 0])))],
        hp: ['RC high-pass  (s/ωc)/(1+s/ωc)', (s, c) => C.div(C.div(s, [c, 0]), C.add([1, 0], C.div(s, [c, 0])))],
        bp: ['Band-pass (Q = 2)', (s, c) => { const q = 2; return C.div(C.mul([c / q, 0], s), C.add(C.add(C.mul(s, s), C.mul([c / q, 0], s)), [c * c, 0])); }],
        lp2: ['2nd-order low-pass (ζ = 0.2)', (s, c) => C.div([c * c, 0], C.add(C.add(C.mul(s, s), C.mul([0.4 * c, 0], s)), [c * c, 0]))],
        int: ['Integrator  ωc/s', (s, c) => C.div([c, 0], s)],
        delay: ['Pure delay  e^{−s·0.5}', (s) => { const e = Math.exp(-0.5 * s[0]); return [e * Math.cos(-0.5 * s[1]), e * Math.sin(-0.5 * s[1])]; }],
      };
      const S = UI.select(L.ctrl, 'System', Object.entries(sys).map(([k, v]) => [k, v[0]]), 'lp', () => d());
      const wc = UI.slider(L.ctrl, { label: 'Corner frequency $\\omega_c$ (rad/s)', min: 0.5, max: 10, value: 2 }, () => d());
      const w = UI.slider(L.ctrl, { label: 'Input frequency $\\omega$ (rad/s)', min: 0.1, max: 50, step: 0.05, value: 2 }, () => d());
      const ro = UI.readout(L.ctrl);
      UI.legend(L.ctrl, [[COLORS.c1, 'input cos(ωt)'], [COLORS.c2, 'output (steady state)']]);
      const pt = new Plot(L.cv[0], { x: [0, 6], y: [-1.6, 1.6], title: 'Input vs output in time', xlabel: 't (s)' });
      const pm = new Plot(L.cv[1], { x: [-1, 2], y: [-50, 15], title: 'Bode magnitude (dB)', xlabel: 'log₁₀ ω' });
      const pp = new Plot(L.cv[2], { x: [-1, 2], y: [-200, 100], title: 'Bode phase (degrees)', xlabel: 'log₁₀ ω' });
      let t0 = 0;
      const d = UI.draw(() => {
        const H = s => sys[S.v][1](s, wc.v), W = w.v, h = H([0, W]), g = C.abs(h), ph = C.arg(h);
        const per = TAU / W; pt.set({ x: [0, Math.max(3 * per, 0.6)] });
        pt.begin().fn(t => Math.cos(W * t), COLORS.c1, 2, { n: 1500 }).fn(t => g * Math.cos(W * t + ph), COLORS.c2, 2.6, { n: 1500 }).end();
        const lw = linspace(-1, 2, 500), Hs = lw.map(l => H([0, 10 ** l]));
        const md = Hs.map(v => 20 * Math.log10(C.abs(v) + 1e-12)); let pd = Hs.map(v => C.arg(v) * 180 / PI);
        if (S.v === 'delay') { pd = lw.map(l => -0.5 * 10 ** l * 180 / PI); }
        pm.begin().line(lw, md, COLORS.c3, 2.4).hline(-3, COLORS.c4).vline(Math.log10(wc.v), COLORS.c5).vline(Math.log10(W), COLORS.c2, [2, 2]).dot(Math.log10(W), 20 * Math.log10(g + 1e-12), COLORS.c2, 5);
        if (S.v === 'lp') pm.line([-1, Math.log10(wc.v), 2], [0, 0, -20 * (2 - Math.log10(wc.v))], COLORS.white, 1, { dash: [6, 4], alpha: .6 });
        if (S.v === 'hp') pm.line([-1, Math.log10(wc.v), 2], [-20 * (Math.log10(wc.v) + 1), 0, 0], COLORS.white, 1, { dash: [6, 4], alpha: .6 });
        pm.end();
        pp.set({ y: S.v === 'delay' ? [-1500, 50] : [-200, 100] }).begin().line(lw, pd, COLORS.c5, 2.4).vline(Math.log10(W), COLORS.c2, [2, 2]).dot(Math.log10(W), S.v === 'delay' ? -0.5 * W * 180 / PI : ph * 180 / PI, COLORS.c2, 5).end();
        ro.set(`Gain $|H(j\\omega)|$ = <b>${g.toFixed(3)}</b> (${(20 * Math.log10(g + 1e-12)).toFixed(1)} dB)<br>Phase = <b>${(ph * 180 / PI).toFixed(1)}°</b><br>Time shift = <b>${(-ph / W).toFixed(3)} s</b>`);
      });
      UI.note(m, 'Sweep the input frequency across $\\omega_c$ on the low-pass: below it the output tracks the input; at $\\omega_c$ it is 3 dB down (×0.707) and lags 45°; far above it is tiny and lags 90°. The <b>pure delay</b> has flat magnitude but phase falling linearly with ω — every frequency is delayed by the same time.', 'key');
    } });

  // ─────────────────────────────────────────────
  Topics.add({ id: 'filters', group: G, title: 'Filters: ideal vs real (Butterworth)', blurb: 'Clean a noisy signal with low-, high- and band-pass filters, and see why ideal filters can\'t be built.',
    render(m) {
      UI.section(m, String.raw`<p>A <b>filter</b> passes some frequencies and blocks others. An <b>ideal</b> low-pass is a perfect brick wall $H(f)=\text{rect}(f/2f_c)$ — but its impulse response is a sinc that extends to $t=-\infty$, so it's <b>non-causal</b> and can't be built. Real filters trade sharpness for realizability. The <b>Butterworth</b> family is maximally flat in the pass-band:</p>
$$|H(f)|^2=\frac{1}{1+(f/f_c)^{2N}}$$<p>Higher order $N$ ⇒ steeper roll-off ($-20N$ dB/decade) ⇒ closer to ideal.</p>`);
      const L = UI.lab(m, ['', '', '']);
      const type = UI.select(L.ctrl, 'Filter type', [['lp', 'Low-pass'], ['hp', 'High-pass'], ['bp', 'Band-pass'], ['bs', 'Band-stop']], 'lp', () => d());
      const fc = UI.slider(L.ctrl, { label: 'Cutoff / centre $f_c$ (Hz)', min: 2, max: 60, step: 0.5, value: 12, dec: 1 }, () => d());
      const N = UI.slider(L.ctrl, { label: 'Order $N$', min: 1, max: 10, step: 1, value: 4, dec: 0 }, () => d());
      const nz = UI.slider(L.ctrl, { label: 'Noise level', min: 0, max: 1, value: 0.35 }, () => d());
      const ideal = UI.check(L.ctrl, 'Use ideal brick-wall instead', false, () => d());
      const ro = UI.readout(L.ctrl);
      UI.legend(L.ctrl, [[COLORS.c1, 'clean: 3 Hz + 25 Hz tones'], [COLORS.c5, 'noisy input'], [COLORS.c3, 'filtered output']]);
      const fs = 256, Nn = 512;
      const p1 = new Plot(L.cv[0], { x: [-0.5, fs / 2], y: [-0.05, 1.15], title: 'Filter magnitude |H(f)| over input spectrum', xlabel: 'f (Hz)' });
      const p2 = new Plot(L.cv[1], { x: [0, 1.5], y: [-2.6, 2.6], title: 'Input (noisy) & output', xlabel: 't (s)' });
      const p3 = new Plot(L.cv[2], { x: [0, 1.5], y: [-2, 2], title: 'Output vs the clean components', xlabel: 't (s)' });
      const d = UI.draw(() => {
        const g = DSP.gaussGen(11); const t = range(0, Nn - 1).map(n => n / fs);
        const s1 = t.map(tt => Math.sin(TAU * 3 * tt)), s2 = t.map(tt => 0.6 * Math.sin(TAU * 25 * tt)), x = t.map((_, i) => s1[i] + s2[i] + nz.v * g());
        const bw = fc.v * 0.5; const H = f => { f = Math.abs(f); const lp = c => (ideal.v ? (f <= c ? 1 : 0) : 1 / Math.sqrt(1 + (f / c) ** (2 * N.v))); const hp = c => (ideal.v ? (f >= c ? 1 : 0) : (f === 0 ? 0 : 1 / Math.sqrt(1 + (c / f) ** (2 * N.v))));
          return { lp: lp(fc.v), hp: hp(fc.v), bp: lp(fc.v + bw / 2) * hp(Math.max(0.5, fc.v - bw / 2)), bs: 1 - lp(fc.v + bw / 2) * hp(Math.max(0.5, fc.v - bw / 2)) }[type.v]; };
        const F = DSP.fft(x); const fk = range(0, Nn - 1).map(k => (k <= Nn / 2 ? k : k - Nn) * fs / Nn);
        const Yr = F.re.map((v, k) => v * H(fk[k])), Yi = F.im.map((v, k) => v * H(fk[k]));
        const yb = DSP.fft(Yr, Yi.map(v => -v)); const y = yb.re.map(v => v / Nn); // inverse via conj trick
        const spec = range(0, Nn / 2).map(k => Math.hypot(F.re[k], F.im[k]) / (Nn / 2)), fr = range(0, Nn / 2).map(k => k * fs / Nn);
        const sm = Math.max(...spec);
        p1.begin().fill(fr, spec.map(v => v / sm), COLORS.c5, .3).line(fr, spec.map(v => v / sm), COLORS.c5, 1).fn(H, COLORS.c3, 2.6, { n: 800 }).vline(3, COLORS.c1, [2, 3]).vline(25, COLORS.c1, [2, 3]).end();
        p2.begin().line(t, x, COLORS.c5, 1, { alpha: .7 }).line(t, y, COLORS.c3, 2.2).end();
        p3.begin().line(t, s1, COLORS.c1, 1.2, { dash: [4, 3] }).line(t, s2, COLORS.c4, 1.2, { dash: [4, 3] }).line(t, y, COLORS.c3, 2.2).end();
        ro.set(`$|H|$ at 3 Hz: <b>${H(3).toFixed(3)}</b><br>$|H|$ at 25 Hz: <b>${H(25).toFixed(3)}</b><br>Roll-off: <b>${ideal.v ? '∞ (ideal)' : -20 * N.v + ' dB/decade'}</b>`);
      });
      UI.note(m, 'Goal: set a low-pass with $f_c\\approx 10$ Hz to keep only the slow 3 Hz tone; or a band-pass centred at 25 Hz to pull out the fast tone. (This demo filters in the frequency domain with zero phase. Real-time causal filters also add phase delay — see Topic 24.)');
      UI.section(m, String.raw`<h2>Why the ideal filter is impossible</h2><p>The impulse response of an ideal low-pass is $h(t)=2f_c\,\text{sinc}(2f_ct)$ — it starts before $t=0$, i.e. the filter would respond before the impulse arrives.</p>`);
      const L2 = UI.lab(m, ['']);
      const fc2 = UI.slider(L2.ctrl, { label: '$f_c$ (Hz)', min: 0.2, max: 2, value: 0.5 }, () => d2());
      const p4 = new Plot(L2.cv[0], { x: [-6, 6], y: [-0.6, 2.2], title: 'Ideal low-pass impulse response (shaded: the non-causal part)', xlabel: 't (s)' });
      const d2 = UI.draw(() => { const f = fc2.v; const xs = linspace(-6, 0, 600); p4.set({ y: [-0.5 * f, 2.2 * f] }).begin().fill(xs, xs.map(t => 2 * f * DSP.sinc(2 * f * t)), COLORS.c2, .3).fn(t => 2 * f * DSP.sinc(2 * f * t), COLORS.c3, 2.4, { n: 1200 }).vline(0, COLORS.c2, [], 1.5).end(); });
    } });

  // ─────────────────────────────────────────────
  Topics.add({ id: 'fir', group: G, title: 'Digital FIR filters: moving average & echo', blurb: 'Simple DT filters you can build with a few delays, multipliers and adders.',
    render(m) {
      UI.section(m, String.raw`<p>A <b>finite impulse response (FIR)</b> filter is just a weighted sum of recent inputs:</p>
$$y[n]=\sum_{k=0}^{M-1}b_k\,x[n-k]\qquad\Rightarrow\qquad h[n]=b_n,\quad H(e^{j\Omega})=\sum_k b_ke^{-j\Omega k}$$
<p>No feedback ⇒ always stable, and with symmetric taps the phase is exactly linear (no waveform distortion).</p>`);
      const L = UI.lab(m, ['short', '', '']);
      const kind = UI.select(L.ctrl, 'Filter', [['ma', 'Moving average (low-pass)'], ['diff', 'First difference (high-pass)'], ['echo', 'Echo: x[n] + α·x[n−D]'], ['hann', 'Hann-weighted smoother']], 'ma', () => d());
      const M = UI.slider(L.ctrl, { label: 'Length $M$ / delay $D$', min: 2, max: 25, step: 1, value: 5, dec: 0 }, () => d());
      const al = UI.slider(L.ctrl, { label: 'Echo gain $\\alpha$', min: -1, max: 1, value: 0.7 }, () => d());
      const ro = UI.readout(L.ctrl);
      const p1 = new Plot(L.cv[0], { x: [-1.5, 26.5], y: [-1.1, 1.1], title: 'Impulse response h[n] (= the taps)', xlabel: 'n' });
      const p2 = new Plot(L.cv[1], { x: [0, PI], y: [0, 1.1], piX: true, title: '|H(e^{jΩ})|', xlabel: 'Ω' });
      const p3 = new Plot(L.cv[2], { x: [0, 150], y: [-2, 2], title: 'Noisy step + ripple in (faded), filtered out (yellow)', xlabel: 'n' });
      const d = UI.draw(() => {
        const n = M.v; let b;
        if (kind.v === 'ma') b = new Array(n).fill(1 / n);
        else if (kind.v === 'diff') b = [0.5, -0.5];
        else if (kind.v === 'echo') { b = new Array(n + 1).fill(0); b[0] = 1; b[n] = al.v; }
        else { b = range(0, n - 1).map(k => 0.5 - 0.5 * Math.cos(TAU * (k + 1) / (n + 1))); const s = b.reduce((a, c) => a + c, 0); b = b.map(v => v / s); }
        const ns = range(0, b.length - 1);
        p1.set({ y: [-1.1, 1.1] }).begin().stem(ns, b, COLORS.c1).end();
        const ws = linspace(0, PI, 400); const H = ws.map(w => C.abs(b.reduce((acc, bk, k) => C.add(acc, [bk * Math.cos(w * k), -bk * Math.sin(w * k)]), [0, 0])));
        const hm = Math.max(1, ...H); p2.set({ y: [0, hm * 1.1] }).begin().fill(ws, H, COLORS.c3, .15).line(ws, H, COLORS.c3, 2.4).end();
        const g = DSP.gaussGen(5); const xi = range(0, 149).map(k => (k > 40 ? 1 : 0) + 0.4 * Math.sin(2.6 * k) + 0.25 * g() - (k > 100 ? 1.5 : 0));
        const y = DSP.lfilter(b, [1], xi);
        p3.begin().line(range(0, 149), xi, COLORS.c5, 1.2, { alpha: .5 }).line(range(0, 149), y, COLORS.c3, 2.2).end();
        const zerosAt = kind.v === 'ma' ? range(1, Math.floor(n / 2)).map(k => `${(2 * k / n).toFixed(2)}π`).join(', ') : '';
        ro.set(`Taps: [${b.slice(0, 8).map(v => v.toFixed(2)).join(', ')}${b.length > 8 ? ', …' : ''}]<br>${kind.v === 'ma' ? `Nulls at Ω = ${zerosAt}` : kind.v === 'echo' ? `Comb filter: ${n} peaks/notches across 0…2π` : kind.v === 'diff' ? 'Kills DC, passes fast changes (edge detector)' : 'Smoother roll-off, lower side-lobes than MA'}`);
      });
      UI.note(m, 'Notice the trade-off in the moving average: a longer window removes more noise but blurs the step edges. The echo filter\'s frequency response is a <b>comb</b> — that\'s the "hollow" sound of a room or a flanger effect.', 'key');
    } });

  // ─────────────────────────────────────────────
  Topics.add({ id: 'modulation', group: G, title: 'Amplitude modulation (AM)', blurb: 'Shift a message up to a radio carrier and back — the modulation property at work.',
    render(m) {
      UI.section(m, String.raw`<p>To transmit a low-frequency message $m(t)$ by radio, multiply it onto a high-frequency carrier. By the modulation property, the spectrum moves to $\pm f_c$:</p>
$$\underbrace{m(t)\cos(2\pi f_ct)}_{\text{DSB-SC}}\;\longleftrightarrow\;\tfrac12\big[M(f-f_c)+M(f+f_c)\big]$$
$$\underbrace{[1+\mu\,m(t)]\cos(2\pi f_ct)}_{\text{conventional AM}}\quad\text{(adds a carrier spike; envelope = message if } \mu\le1)$$
<p><b>Demodulation</b>: multiply again by $\cos(2\pi f_ct)$ (moves copies to 0 and $\pm2f_c$), then low-pass filter.</p>`);
      const L = UI.lab(m, ['', '', '', '']);
      const mode = UI.select(L.ctrl, 'Scheme', [['am', 'Conventional AM'], ['dsb', 'DSB-SC']], 'am', () => d());
      const fm = UI.slider(L.ctrl, { label: 'Message freq. $f_m$ (Hz)', min: 0.5, max: 5, step: 0.1, value: 2, dec: 1 }, () => d());
      const fcS = UI.slider(L.ctrl, { label: 'Carrier freq. $f_c$ (Hz)', min: 8, max: 40, step: 0.5, value: 20, dec: 1 }, () => d());
      const mu = UI.slider(L.ctrl, { label: 'Modulation index $\\mu$', min: 0.1, max: 1.8, value: 0.7 }, () => d());
      const ro = UI.readout(L.ctrl);
      const fs = 512, Nn = 1024;
      const p1 = new Plot(L.cv[0], { x: [0, 2], y: [-2.9, 2.9], title: 'Message m(t) and transmitted s(t)', xlabel: 't (s)' });
      const p2 = new Plot(L.cv[1], { x: [-60, 60], y: [0, 1.1], title: 'Spectrum |S(f)|', xlabel: 'f (Hz)' });
      const p3 = new Plot(L.cv[2], { x: [-60, 60], y: [0, 1.1], title: 'After multiplying by cos(2πf_c t) again: |V(f)| — LPF (shaded) keeps the baseband', xlabel: 'f (Hz)' });
      const p4 = new Plot(L.cv[3], { x: [0, 2], y: [-1.6, 1.6], title: 'Recovered message (after LPF)', xlabel: 't (s)' });
      const spec = x => { const F = DSP.fft(x); const ks = range(-Nn / 2, Nn / 2 - 1); return { f: ks.map(k => k * fs / Nn), a: ks.map(k => { const i = (k + Nn) % Nn; return Math.hypot(F.re[i], F.im[i]) / Nn; }), F }; };
      const d = UI.draw(() => {
        const t = range(0, Nn - 1).map(n => n / fs), M = t.map(tt => Math.cos(TAU * fm.v * tt)), car = t.map(tt => Math.cos(TAU * fcS.v * tt));
        const s = t.map((_, i) => (mode.v === 'am' ? (1 + mu.v * M[i]) : M[i]) * car[i]);
        const S = spec(s); const sm = Math.max(...S.a);
        p1.begin().line(t, s, COLORS.c5, 1.2).line(t, M.map(v => (mode.v === 'am' ? 1 + mu.v * v : v)), COLORS.c3, 2, { dash: [6, 3] }).line(t, M.map(v => (mode.v === 'am' ? -(1 + mu.v * v) : -v)), COLORS.c3, 1, { dash: [6, 3], alpha: .5 }).end();
        p2.begin().line(S.f, S.a.map(v => v / sm), COLORS.c1, 1.8).end();
        const v = s.map((x, i) => 2 * x * car[i]); const V = spec(v); const vm = Math.max(...V.a);
        p3.begin().rectArea(-fcS.v / 2, 0, fcS.v / 2, 2, COLORS.c4, .15).line(V.f, V.a.map(x => x / vm), COLORS.c2, 1.8).end();
        // LPF in freq domain
        const F = V.F; const fk = range(0, Nn - 1).map(k => (k <= Nn / 2 ? k : k - Nn) * fs / Nn); const keep = f => (Math.abs(f) < fcS.v / 2 && Math.abs(f) > 0.2 ? 1 : 0);
        const out = DSP.fft(F.re.map((x, k) => x * keep(fk[k])), F.im.map((x, k) => -x * keep(fk[k]))).re.map(x => x / Nn);
        const sc = mode.v === 'am' ? mu.v : 1;
        p4.begin().line(t, M, COLORS.axis, 1.2, { dash: [4, 3] }).line(t, out.map(x => x / sc), COLORS.c4, 2.4).end();
        ro.set(`Sidebands at $f_c\\pm f_m$ = <b>${(fcS.v - fm.v).toFixed(1)}</b> &amp; <b>${(fcS.v + fm.v).toFixed(1)} Hz</b><br>Bandwidth = $2f_m$ = <b>${(2 * fm.v).toFixed(1)} Hz</b>${mode.v === 'am' ? `<br>${mu.v > 1 ? '<span class="badge no">over-modulated: envelope distorted</span>' : '<span class="badge yes">envelope = message</span>'}` : ''}`);
      });
      UI.note(m, 'Push $\\mu$ above 1 in conventional AM: the envelope (dashed) crosses zero and a simple envelope detector would distort the message. Set $f_c$ below $2f_m$… the sidebands collide — the carrier must be well above the message bandwidth.');
    } });
})();
