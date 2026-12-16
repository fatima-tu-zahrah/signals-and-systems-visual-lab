// SAMPLING & DISCRETE FOURIER: aliasing, reconstruction, DTFT/DFT, spectrogram
(() => {
  const { linspace, range, sinc, PI, TAU, C } = DSP;
  const G = 'Sampling & Discrete-Time Fourier';

  // ─────────────────────────────────────────────
  Topics.add({ id: 'sampling', group: G, title: 'Sampling theorem & aliasing', blurb: 'Sample too slowly and a fast sine masquerades as a slow one. See the spectral replicas fold.',
    render(m) {
      UI.section(m, String.raw`<p>Sampling at $f_s=1/T_s$ makes the spectrum <b>periodic</b>: copies of $X(f)$ appear at every multiple of $f_s$:</p>
$$X_s(f)=f_s\sum_{k=-\infty}^{\infty}X(f-kf_s)$$
<p><b>Nyquist–Shannon:</b> a signal band-limited to $f_{max}$ can be perfectly recovered if $f_s>2f_{max}$. Otherwise the copies overlap and a tone at $f_0$ shows up at the <b>alias</b> frequency $f_a=|f_0-k f_s|$ (nearest multiple $k$) inside $[0,f_s/2]$.</p>`);
      const L = UI.lab(m, ['tall', '']);
      const f0 = UI.slider(L.ctrl, { label: 'Signal frequency $f_0$ (Hz)', min: 0.2, max: 12, step: 0.1, value: 4.5, dec: 1 }, () => d());
      const fs = UI.slider(L.ctrl, { label: 'Sampling rate $f_s$ (Hz)', min: 1, max: 30, step: 0.5, value: 6, dec: 1 }, () => d());
      const ro = UI.readout(L.ctrl);
      UI.legend(L.ctrl, [[COLORS.c1, 'true signal'], [COLORS.c3, 'samples'], [COLORS.c2, 'what you reconstruct']]);
      const p1 = new Plot(L.cv[0], { x: [0, 2], y: [-1.4, 1.4], title: 'Time domain', xlabel: 't (s)' });
      const p2 = new Plot(L.cv[1], { x: [-30, 30], y: [0, 1.3], title: 'Spectrum of the sampled signal (shaded: −fs/2 … fs/2)', xlabel: 'f (Hz)' });
      const d = UI.draw(() => {
        const F = f0.v, S = fs.v, k = Math.round(F / S), fa = Math.abs(F - k * S);
        const ns = range(0, Math.floor(2 * S)), tn = ns.map(n => n / S);
        const sgn = F - k * S >= 0 ? 1 : -1;
        p1.begin().fn(t => Math.cos(TAU * F * t), COLORS.c1, 1.6, { alpha: .6, n: 3000 }).fn(t => Math.cos(TAU * fa * t * sgn), COLORS.c2, 2.4, { dash: [6, 4], n: 1500 }).stem(tn, tn.map(t => Math.cos(TAU * F * t)), COLORS.c3).end();
        p2.begin().rectArea(-S / 2, 0, S / 2, 2, COLORS.c4, .12);
        for (let j = -8; j <= 8; j++) { [F, -F].forEach((ff, q) => { const x = ff + j * S; if (Math.abs(x) > 31) return; const inBand = Math.abs(x) <= S / 2 + 1e-9; p2.impulse(x, j === 0 ? 1 : 0.8, j === 0 ? COLORS.c1 : inBand ? COLORS.c2 : 'rgba(154,167,182,.55)'); }); }
        p2.vline(S / 2, COLORS.c4).vline(-S / 2, COLORS.c4).end();
        const ok = S > 2 * F;
        ro.set(`Nyquist rate $2f_0$ = <b>${(2 * F).toFixed(1)} Hz</b><br>Samples per cycle: <b>${(S / F).toFixed(2)}</b><br>${ok ? '<span class="badge yes">no aliasing</span>' : '<span class="badge no">ALIASED</span>'}<br>Apparent frequency: <b>${fa.toFixed(2)} Hz</b>`);
      });
      UI.note(m, 'Try $f_0=5$, $f_s=5$: every sample lands on the same phase — the tone looks like DC (0 Hz)! Try $f_0=5.5$, $f_s=6$: it looks like a slow 0.5 Hz wave. Real ADCs put an <b>anti-aliasing low-pass filter</b> in front of the sampler to prevent this.');

      UI.section(m, String.raw`<h2>The wagon-wheel effect</h2><p>A film camera samples a spinning wheel at 24 frames/s. When the wheel's rotation rate is near a multiple of the frame rate, it appears to crawl slowly, stand still, or even spin <i>backwards</i>. That's aliasing you've seen in movies.</p>`);
      const L2 = UI.lab(m, ['sq'], { two: false });
      const rps = UI.slider(L2.ctrl, { label: 'Wheel speed (rev/s)', min: -2, max: 30, step: 0.1, value: 23, dec: 1 }, () => {});
      const fps = UI.slider(L2.ctrl, { label: 'Camera frame rate (fps)', min: 4, max: 30, step: 1, value: 24, dec: 0 }, () => {});
      const ro2 = UI.readout(L2.ctrl);
      const pw = new Plot(L2.cv[0], { x: [-2.4, 2.4], y: [-1.2, 1.2], equal: true, grid: false, title: 'Left: what the camera sees · Right: true motion', xticks: false });
      let t = 0, shown = 0, acc = 0;
      UI.anim(dt => {
        t += dt * 0.25; acc += dt * 0.25; // slowed real time ×0.25 so it's watchable
        if (acc >= 1 / fps.v) { acc -= 1 / fps.v; shown = t; }
        const wheel = (cx, ang, col) => { pw.circle(cx, 0, 1, COLORS.axis); for (let k = 0; k < 4; k++) { const a = ang + k * PI / 2; pw.line([cx, cx + Math.cos(a)], [0, Math.sin(a)], k === 0 ? COLORS.c2 : col, k === 0 ? 3 : 2); } };
        pw.begin(); wheel(-1.15, -TAU * rps.v * shown, COLORS.c3); wheel(1.15, -TAU * rps.v * t, COLORS.c1); pw.end();
        const fa = rps.v - fps.v * Math.round(rps.v / fps.v);
        ro2.set(`Apparent speed: <b>${fa.toFixed(2)} rev/s</b> ${Math.abs(fa) < 0.05 ? '(frozen!)' : fa * rps.v < 0 ? '(<b>backwards!</b>)' : ''}<br><small>(4-fold symmetric spokes alias even more; the red spoke is the true one. Shown at ¼ real-time.)</small>`);
      });
    } });

  // ─────────────────────────────────────────────
  Topics.add({ id: 'reconstruction', group: G, title: 'Reconstruction: sinc interpolation', blurb: 'How the samples are turned back into a continuous signal — ideal sinc vs hold vs linear.',
    render(m) {
      UI.section(m, String.raw`<p>The ideal reconstruction filter is a low-pass with cutoff $f_s/2$, whose impulse response is a sinc. So each sample launches its own sinc pulse and the sum rebuilds the signal exactly (if Nyquist was respected):</p>
$$x(t)=\sum_{n}x[n]\;\text{sinc}\!\left(\frac{t-nT_s}{T_s}\right)$$
<p>Each sinc is 1 at its own sample and <b>0 at every other sample</b>, so they don't disturb each other there.</p>`);
      const L = UI.lab(m, ['tall', '']);
      const fs = UI.slider(L.ctrl, { label: 'Sampling rate $f_s$ (Hz)', min: 1.5, max: 10, step: 0.1, value: 4, dec: 1 }, () => d());
      const meth = UI.select(L.ctrl, 'Method', [['sinc', 'Ideal (sinc)'], ['zoh', 'Zero-order hold (staircase)'], ['lin', 'Linear (connect the dots)']], 'sinc', () => d());
      const showP = UI.check(L.ctrl, 'Show individual sinc pulses', true, () => d());
      const ro = UI.readout(L.ctrl);
      const x = t => 0.6 * Math.sin(TAU * 0.8 * t) + 0.4 * Math.cos(TAU * 1.3 * t + 1);
      const p1 = new Plot(L.cv[0], { x: [0, 4], y: [-1.4, 1.4], title: 'Samples and reconstruction (bandwidth of x: 1.3 Hz)', xlabel: 't (s)' });
      const p2 = new Plot(L.cv[1], { x: [0, 4], y: [-0.8, 0.8], title: 'Reconstruction error', xlabel: 't (s)' });
      const d = UI.draw(() => {
        const S = fs.v, Ts = 1 / S, ns = range(-40, Math.ceil(4 * S) + 40);
        const rec = { sinc: t => ns.reduce((s, n) => s + x(n * Ts) * sinc((t - n * Ts) / Ts), 0), zoh: t => x(Math.floor(t / Ts) * Ts), lin: t => { const n = Math.floor(t / Ts), f = t / Ts - n; return x(n * Ts) * (1 - f) + x((n + 1) * Ts) * f; } }[meth.v];
        p1.begin();
        if (meth.v === 'sinc' && showP.v) ns.filter(n => n * Ts >= -0.5 && n * Ts <= 4.5).forEach((n, i) => p1.fn(t => x(n * Ts) * sinc((t - n * Ts) / Ts), [COLORS.c1, COLORS.c5, COLORS.c6, COLORS.c4][i % 4], 1, { alpha: .45, n: 600 }));
        p1.fn(x, COLORS.white, 1.4, { alpha: .35, n: 1200 }).fn(rec, COLORS.c3, 2.4, { n: 1500 });
        const tn = ns.map(n => n * Ts).filter(t => t >= 0 && t <= 4); p1.stem(tn, tn.map(x), COLORS.c2).end();
        const xs = linspace(0.5, 3.5, 600); let e = 0; xs.forEach(t => (e = Math.max(e, Math.abs(rec(t) - x(t)))));
        p2.begin().fn(t => rec(t) - x(t), COLORS.c2, 1.8, { n: 1200 }).end();
        ro.set(`$f_s$ / Nyquist rate = <b>${(S / 2.6).toFixed(2)}</b><br>Max error (middle): <b>${e.toFixed(4)}</b><br>${S > 2.6 ? 'Above Nyquist ✓' : '<span class="badge no">below Nyquist — aliasing</span>'}`);
      });
      UI.note(m, 'Real DACs use a zero-order hold followed by a smoothing filter. The ideal sinc is non-causal and infinitely long — practical systems approximate it by <b>oversampling</b>.');
    } });

  // ─────────────────────────────────────────────
  Topics.add({ id: 'dtft-dft', group: G, title: 'DTFT, DFT & spectral leakage', blurb: 'The DFT samples the DTFT. Windows, zero-padding, leakage and resolution — visually.',
    render(m) {
      UI.section(m, String.raw`<p>The <b>DTFT</b> of a sequence is a continuous, $2\pi$-periodic function of $\Omega$:</p>
$$X(e^{j\Omega})=\sum_{n}x[n]\,e^{-j\Omega n}$$
<p>A computer can only evaluate finitely many points. The <b>$N$-point DFT</b> (computed fast by the <b>FFT</b>) gives $N$ equally spaced samples of the DTFT of the $N$-sample block:</p>
$$X[k]=\sum_{n=0}^{N-1}x[n]\,e^{-j2\pi kn/N}=X(e^{j\Omega})\Big|_{\Omega=2\pi k/N}$$`);
      const L = UI.lab(m, ['', 'tall']);
      const N = UI.slider(L.ctrl, { label: 'Block length $N$', min: 8, max: 64, step: 1, value: 16, dec: 0 }, () => d());
      const w0 = UI.slider(L.ctrl, { label: 'Tone $\\Omega_0$ (× π)', min: 0.05, max: 0.95, step: 0.005, value: 0.28, dec: 3 }, () => d());
      const tone2 = UI.slider(L.ctrl, { label: '2nd tone offset (× π) (0 = off)', min: 0, max: 0.3, step: 0.005, value: 0, dec: 3 }, () => d());
      const win = UI.select(L.ctrl, 'Window', [['rect', 'Rectangular (none)'], ['hann', 'Hann'], ['hamming', 'Hamming'], ['black', 'Blackman']], 'rect', () => d());
      const db = UI.check(L.ctrl, 'Magnitude in dB', false, () => d());
      UI.buttons(L.ctrl, [['Snap tone to a bin', () => { const k = Math.round(w0.v * N.v / 2); w0.v = 2 * k / N.v; d(); }, 1]]);
      const ro = UI.readout(L.ctrl);
      UI.legend(L.ctrl, [[COLORS.c1, 'DTFT (continuous)'], [COLORS.c3, 'DFT bins'], [COLORS.c2, 'true tone']]);
      const p1 = new Plot(L.cv[0], { x: [-0.5, 64.5], y: [-1.3, 1.3], title: 'x[n] · w[n] (the block the DFT sees)', xlabel: 'n' });
      const p2 = new Plot(L.cv[1], { x: [0, PI], y: [0, 1], piX: true, title: 'Magnitude spectrum, 0 … π', xlabel: 'Ω (rad/sample)' });
      const d = UI.draw(() => {
        const n = N.v, W = w0.v * PI, W2 = (w0.v + tone2.v) * PI;
        const wf = { rect: () => 1, hann: k => 0.5 - 0.5 * Math.cos(TAU * k / (n - 1)), hamming: k => 0.54 - 0.46 * Math.cos(TAU * k / (n - 1)), black: k => 0.42 - 0.5 * Math.cos(TAU * k / (n - 1)) + 0.08 * Math.cos(2 * TAU * k / (n - 1)) }[win.v];
        const ns = range(0, n - 1), x = ns.map(k => (Math.cos(W * k) + (tone2.v > 0 ? 0.6 * Math.cos(W2 * k) : 0)) * wf(k));
        p1.set({ x: [-0.5, n - 0.5] }).begin().fn(t => wf(t) * (Math.cos(W * t) + (tone2.v > 0 ? 0.6 * Math.cos(W2 * t) : 0)), COLORS.axis, 1, { alpha: .5 }).stem(ns, x, COLORS.c1).end();
        const M = 4096, re = x.concat(new Array(M - n).fill(0)); const F = DSP.fft(re); const mag = F.re.map((r, i) => Math.hypot(r, F.im[i]));
        const half = mag.slice(0, M / 2 + 1), om = half.map((_, i) => TAU * i / M); const ref = Math.max(...half);
        const dft = DSP.dft(x), dm = dft.re.map((r, i) => Math.hypot(r, dft.im[i])), ks = range(0, Math.floor(n / 2)), dom = ks.map(k => TAU * k / n);
        const tr = v => (db.v ? Math.max(-80, 20 * Math.log10(v / ref + 1e-12)) : v / ref);
        p2.set({ y: db.v ? [-80, 5] : [0, 1.1] }).begin().vline(W, COLORS.c2, [4, 3], 1.5);
        if (tone2.v > 0) p2.vline(W2, COLORS.c2, [4, 3], 1.5);
        p2.line(om, half.map(tr), COLORS.c1, 1.6);
        if (db.v) ks.forEach(k => p2.dot(dom[k], tr(dm[k]), COLORS.c3, 3.5)); else p2.stem(dom, ks.map(k => tr(dm[k])), COLORS.c3);
        p2.end();
        const bin = w0.v * n / 2;
        ro.set(`Bin spacing $2\\pi/N$ = <b>${(2 / n).toFixed(3)}π</b><br>Tone at bin <b>${bin.toFixed(2)}</b> ${Math.abs(bin - Math.round(bin)) < 1e-6 ? '(on a bin ⇒ no visible leakage)' : '(between bins ⇒ <b>leakage</b>)'}<br>Main-lobe width ≈ <b>${({ rect: 2, hann: 4, hamming: 4, black: 6 }[win.v] * 2 / n).toFixed(3)}π</b>`);
      });
      UI.note(m, '<b>Leakage</b>: a finite block is the signal multiplied by a window, so the spectrum is convolved with the window\'s transform (a sinc-like shape). Unless the tone sits exactly on a bin, energy smears into all bins. <b>Windows</b> (Hann, Blackman) lower the side-lobes at the cost of a wider main lobe. <b>Zero-padding</b> only interpolates the DTFT — it does <i>not</i> improve resolution; only a longer $N$ does (try separating two close tones).', 'key');
      UI.quiz(m, [{ q: 'You need to resolve two tones $0.02\\pi$ rad/sample apart with a rectangular window. Roughly how many samples?', opts: ['10', '50', '100', '1000'], a: 2, why: 'Resolution ≈ $2\\pi/N$ ⇒ $N \\gtrsim 2\\pi/(0.02\\pi)=100$.' }]);
    } });

  // ─────────────────────────────────────────────
  Topics.add({ id: 'spectrogram', group: G, title: 'Spectrogram (short-time Fourier transform)', blurb: 'How frequency content changes over time — and the time-vs-frequency resolution trade-off.',
    render(m) {
      UI.section(m, String.raw`<p>The Fourier transform tells you <i>which</i> frequencies are present, but not <i>when</i>. The <b>STFT</b> slides a short window along the signal and takes a DFT of each piece:</p>
$$X[m,k]=\sum_{n}x[n]\,w[n-mH]\,e^{-j2\pi kn/N}$$<p>Plotting $|X[m,k]|$ as brightness gives a <b>spectrogram</b> — the picture behind music apps, speech analysis and bat-call research.</p>`);
      const L = UI.lab(m, ['short', 'tall']);
      const sg = UI.select(L.ctrl, 'Signal', [['chirp', 'Linear chirp 20 → 450 Hz'], ['tones', 'Three tones in sequence'], ['two', 'Two close tones (200 & 220 Hz)'], ['click', 'Tone + short clicks']], 'chirp', () => d());
      const win = UI.select(L.ctrl, 'Window length $N$', [['32', '32 samples (good time res.)'], ['64', '64'], ['128', '128'], ['256', '256 (good freq. res.)']], '64', () => d());
      const ro = UI.readout(L.ctrl);
      const fs = 1000, Ns = 2048;
      const p1 = new Plot(L.cv[0], { x: [0, Ns / fs], y: [-1.6, 1.6], title: 'x(t)', xlabel: 't (s)' });
      const p2 = new Plot(L.cv[1], { x: [0, Ns / fs], y: [0, fs / 2], title: 'Spectrogram |STFT| (dB)', xlabel: 't (s)' });
      const d = UI.draw(() => {
        const g = DSP.gaussGen(7);
        const x = range(0, Ns - 1).map(n => { const t = n / fs; switch (sg.v) {
          case 'chirp': return Math.cos(TAU * (20 * t + 0.5 * (430 / (Ns / fs)) * t * t));
          case 'tones': return Math.cos(TAU * (t < 0.7 ? 100 : t < 1.4 ? 300 : 200) * t);
          case 'two': return Math.cos(TAU * 200 * t) + Math.cos(TAU * 220 * t);
          default: return 0.6 * Math.cos(TAU * 250 * t) + (n % 512 < 3 ? 3 : 0); } }).map(v => v + 0.02 * g());
        const Nw = +win.v, H = Nw / 4, frames = []; const w = range(0, Nw - 1).map(k => 0.5 - 0.5 * Math.cos(TAU * k / (Nw - 1)));
        for (let s = 0; s + Nw <= Ns; s += H) { const seg = range(0, 255).map(k => (k < Nw ? x[s + k] * w[k] : 0)); const F = DSP.fft(seg); frames.push({ t: (s + Nw / 2) / fs, m: F.re.slice(0, 129).map((r, i) => 20 * Math.log10(Math.hypot(r, F.im[i]) + 1e-6)) }); }
        let mx = -999; frames.forEach(f => f.m.forEach(v => (mx = Math.max(mx, v))));
        p1.begin().line(range(0, Ns - 1).map(n => n / fs), x, COLORS.c1, 1).end();
        p2.begin().heat((t, f) => { const i = Math.round((t * fs - Nw / 2) / H); if (i < 0 || i >= frames.length) return 0; const best = frames[i]; const k = Math.min(128, Math.max(0, Math.round(f / (fs / 256)))); return (best.m[k] - mx + 60) / 60; }, heatColor, 3).end();
        ro.set(`Time resolution ≈ <b>${(Nw / fs * 1000).toFixed(0)} ms</b><br>Frequency resolution ≈ <b>${(fs / Nw).toFixed(1)} Hz</b><br>Product is fixed — you can't have both.`);
      });
      UI.note(m, 'Set the signal to "Two close tones" — with 32 samples they merge into one blob; with 256 they separate into two lines. Now pick "Tone + short clicks" — the short window shows the clicks sharply, the long one smears them. That is the <b>uncertainty principle</b> again.', 'key');
    } });
})();
