// SYSTEMS: properties with live tests
(() => {
  const { linspace, u, rect, tri, PI } = DSP;
  const G = 'Systems & their properties';
  const T0 = -8, T1 = 8, N = 1601, ts = linspace(T0, T1, N), dt = ts[1] - ts[0];
  const samp = f => ts.map(f);
  const interp = (arr, t) => { const p = (t - T0) / dt; if (p < 0 || p > N - 1) return 0; const i = Math.floor(p), fr = p - i; return i >= N - 1 ? arr[N - 1] : arr[i] * (1 - fr) + arr[i + 1] * fr; };
  // each system: (x: function) => function ; plus property truth table
  const systems = {
    gain: { name: 'y(t) = 3 x(t)', f: x => t => 3 * x(t), p: [1, 1, 1, 1, 1, 1] },
    square: { name: 'y(t) = x²(t)', f: x => t => x(t) ** 2, p: [1, 1, 0, 1, 1, 0] },
    offset: { name: 'y(t) = x(t) + 1', f: x => t => x(t) + 1, p: [1, 1, 0, 1, 1, 1] },
    delay: { name: 'y(t) = x(t − 1)', f: x => t => x(t - 1), p: [0, 1, 1, 1, 1, 1] },
    advance: { name: 'y(t) = x(t + 1)', f: x => t => x(t + 1), p: [0, 0, 1, 1, 1, 1] },
    tx: { name: 'y(t) = t · x(t)', f: x => t => t * x(t), p: [1, 1, 1, 0, 0, 0] },
    scale: { name: 'y(t) = x(2t)', f: x => t => x(2 * t), p: [0, 0, 1, 0, 1, 1] },
    rev: { name: 'y(t) = x(−t)', f: x => t => x(-t), p: [0, 0, 1, 0, 1, 1] },
    integ: { name: 'y(t) = ∫₋∞ᵗ x(τ)dτ', f: x => { const a = samp(x); const c = []; let s = 0; a.forEach(v => { s += v * dt; c.push(s); }); return t => interp(c, t); }, p: [0, 1, 1, 1, 0, 1] },
    avg: { name: 'y(t) = ∫ x(τ)dτ over [t−1, t]', f: x => { const a = samp(x); const c = []; let s = 0; a.forEach(v => { s += v * dt; c.push(s); }); return t => interp(c, t) - interp(c, t - 1); }, p: [0, 1, 1, 1, 1, 0] },
    cosx: { name: 'y(t) = cos(x(t))', f: x => t => Math.cos(x(t)), p: [1, 1, 0, 1, 1, 0] },
    xcos: { name: 'y(t) = x(t) cos(3t)  (modulator)', f: x => t => x(t) * Math.cos(3 * t), p: [1, 1, 1, 0, 1, 0] },
  };
  const names = ['Memoryless', 'Causal', 'Linear', 'Time-invariant', 'BIBO stable', 'Invertible'];
  const why = {
    gain: ['Output depends only on x(t) now.', 'No future values used.', 'Scaling and adding commute with ×3.', 'Gain doesn\'t care when.', '|y| ≤ 3|x|.', 'x = y/3.'],
    square: ['Present value only.', '', '(2x)² = 4x² ≠ 2x². Fails homogeneity.', '', 'Bounded in ⇒ bounded out.', 'x and −x give the same output.'],
    offset: ['', '', 'Zero input gives y = 1 ≠ 0 — a linear system must map 0 → 0. ("Incrementally linear".)', '', '', 'x = y − 1.'],
    delay: ['Needs a past value x(t−1).', 'Uses the past only.', '', '', '', 'Advance by 1.'],
    advance: ['', 'Needs the FUTURE value x(t+1).', '', '', '', ''],
    tx: ['', '', '', 'The gain "t" depends on time: shifting x doesn\'t simply shift y.', 'x = 1 (bounded) gives y = t → ∞.', 'Cannot recover x(0) (multiplied by 0).'],
    scale: ['y(1) needs x(2).', 'y(1) = x(2) is in the future.', '', 'Shifting the input by t₀ shifts the output by t₀/2.', '', 'x(t) = y(t/2).'],
    rev: ['', 'y(−1) = x(1) — future.', '', 'Shift right input → output shifts left.', '', 'Apply again.'],
    integ: ['Remembers all the past.', '', '', '', 'x = u(t) (bounded) ⇒ y = r(t) → ∞.', 'x = dy/dt.'],
    avg: ['Uses the last second.', '', '', '', '|y| ≤ max|x| · 1.', 'Sinusoids with period 1 give y = 0 — not invertible.'],
    cosx: ['', '', 'cos(a x) ≠ a cos(x).', '', '|y| ≤ 1 always.', 'cos is many-to-one.'],
    xcos: ['', '', 'Multiplying by a fixed function is linear.', 'The carrier is tied to absolute time.', '', 'x(t) lost where cos(3t) = 0.'],
  };
  Topics.add({ id: 'properties', group: G, title: 'System properties — live tester', blurb: 'Linearity, time-invariance, causality, memory, stability, invertibility. Test each one visually.',
    render(m) {
      UI.section(m, String.raw`<p>A <b>system</b> $\mathcal{S}$ maps an input signal to an output: $y(t)=\mathcal{S}\{x(t)\}$. Six properties classify systems:</p>
<table class="props"><tr><th>Property</th><th>Definition</th></tr>
<tr><td><b>Memoryless</b></td><td>$y(t)$ depends only on $x(t)$ at the same instant.</td></tr>
<tr><td><b>Causal</b></td><td>$y(t)$ depends only on present and past input — never the future.</td></tr>
<tr><td><b>Linear</b></td><td>Superposition: $\mathcal{S}\{a x_1+b x_2\}=a\,\mathcal{S}\{x_1\}+b\,\mathcal{S}\{x_2\}$.</td></tr>
<tr><td><b>Time-invariant</b></td><td>Delaying the input just delays the output: $x(t-t_0)\to y(t-t_0)$.</td></tr>
<tr><td><b>BIBO stable</b></td><td>Every bounded input gives a bounded output.</td></tr>
<tr><td><b>Invertible</b></td><td>Distinct inputs give distinct outputs (you can undo the system).</td></tr></table>
<p>Pick a system and run the two experiments below. If the cyan and pink curves lie on top of each other, the property holds.</p>`);
      const top = UI.el('div', 'card'); m.appendChild(top);
      const pickWrap = UI.el('div'); top.appendChild(pickWrap);
      const sys = UI.select(pickWrap, 'System under test', Object.entries(systems).map(([k, v]) => [k, v.name]), 'square', () => { d1(); d2(); table(); });
      const tbl = UI.el('div'); top.appendChild(tbl);
      const table = () => {
        const s = systems[sys.v]; let h = '<table class="props" style="margin-top:12px"><tr><th>Property</th><th></th><th>Why</th></tr>';
        names.forEach((nm, i) => { h += `<tr><td>${nm}</td><td><span class="badge ${s.p[i] ? 'yes' : 'no'}">${s.p[i] ? 'YES' : 'NO'}</span></td><td style="color:var(--muted)">${why[sys.v][i] || ''}</td></tr>`; });
        tbl.innerHTML = h + '</table>';
      };
      table();
      const x1 = t => tri((t + 1) / 1.5), x2 = t => Math.sin(1.7 * t) * Math.exp(-0.15 * t * t);
      // Linearity
      UI.section(m, '<h2>Experiment 1 — Superposition (linearity)</h2><p>Pink: feed $a x_1 + b x_2$ in. Cyan: feed $x_1$ and $x_2$ in separately, then combine $a y_1 + b y_2$.</p>');
      const L1 = UI.lab(m, ['', 'tall']);
      const a = UI.slider(L1.ctrl, { label: '$a$', min: -2, max: 2, step: 0.1, value: 2 }, () => d1());
      const b = UI.slider(L1.ctrl, { label: '$b$', min: -2, max: 2, step: 0.1, value: 0.5 }, () => d1());
      const r1 = UI.readout(L1.ctrl);
      UI.legend(L1.ctrl, [[COLORS.c2, '$\\mathcal{S}\\{ax_1+bx_2\\}$'], [COLORS.c1, '$a\\mathcal{S}\\{x_1\\}+b\\mathcal{S}\\{x_2\\}$']]);
      const pa = new Plot(L1.cv[0], { x: [-6, 6], y: [-1.5, 1.5], title: 'Inputs: x₁ (yellow), x₂ (purple)', xlabel: 't' });
      const pb = new Plot(L1.cv[1], { x: [-6, 6], y: [-5, 5], title: 'Outputs compared', xlabel: 't' });
      const d1 = UI.draw(() => {
        const S = systems[sys.v].f, A = a.v, B = b.v;
        const yc = S(t => A * x1(t) + B * x2(t)), y1 = S(x1), y2 = S(x2), ys = t => A * y1(t) + B * y2(t);
        pa.begin().fn(x1, COLORS.c3, 2).fn(x2, COLORS.c5, 2).end();
        const xs = linspace(-6, 6, 700); const yA = xs.map(yc), yB = xs.map(ys);
        let mx = 1; yA.concat(yB).forEach(v => (mx = Math.max(mx, Math.abs(v)))); pb.set({ y: [-mx * 1.15, mx * 1.15] });
        pb.begin().line(xs, yA, COLORS.c2, 4, { alpha: .8 }).line(xs, yB, COLORS.c1, 2).end();
        let err = 0; yA.forEach((v, i) => (err = Math.max(err, Math.abs(v - yB[i]))));
        r1.set(`Max difference: <b>${err.toFixed(3)}</b><br>${err < 1e-3 ? '<span class="badge yes">superposition holds</span>' : '<span class="badge no">not linear</span>'}`);
      });
      // Time invariance
      UI.section(m, '<h2>Experiment 2 — Time-invariance</h2><p>Pink: delay the input by $t_0$, then pass it through. Cyan: pass it through, then delay the output by $t_0$.</p>');
      const L2 = UI.lab(m, ['tall']);
      const t0 = UI.slider(L2.ctrl, { label: 'Delay $t_0$', min: -3, max: 3, step: 0.1, value: 1.5 }, () => d2());
      const r2 = UI.readout(L2.ctrl);
      UI.legend(L2.ctrl, [[COLORS.c2, '$\\mathcal{S}\\{x(t-t_0)\\}$'], [COLORS.c1, '$y(t-t_0)$'], [COLORS.axis, '$y(t)$']]);
      const pc = new Plot(L2.cv[0], { x: [-6, 6], y: [-3, 3], title: 'Shift-then-system vs system-then-shift', xlabel: 't' });
      const d2 = UI.draw(() => {
        const S = systems[sys.v].f, T = t0.v, x = t => x1(t) + 0.5 * x2(t);
        const y = S(x), yA = S(t => x(t - T)); const xs = linspace(-6, 6, 700); const A = xs.map(yA), B = xs.map(t => y(t - T));
        let mx = 1; A.concat(B).forEach(v => (mx = Math.max(mx, Math.abs(v)))); pc.set({ y: [-mx * 1.15, mx * 1.15] });
        pc.begin().line(xs, xs.map(y), COLORS.axis, 1.2, { dash: [4, 4] }).line(xs, A, COLORS.c2, 4, { alpha: .8 }).line(xs, B, COLORS.c1, 2).end();
        let err = 0; A.forEach((v, i) => (err = Math.max(err, Math.abs(v - B[i]))));
        r2.set(`Max difference: <b>${err.toFixed(3)}</b><br>${err < 2e-3 ? '<span class="badge yes">time-invariant</span>' : '<span class="badge no">time-varying</span>'}`);
      });
      UI.note(m, 'Systems that are both <b>Linear</b> and <b>Time-Invariant</b> (LTI) are the heart of this course: they are completely described by one signal — the impulse response $h(t)$ — and the output is always the convolution $y = x * h$. Next topic!', 'key');
      UI.quiz(m, [
        { q: 'Is $y[n]=x[n]+x[n-1]+2$ linear?', opts: ['Yes', 'No'], a: 1, why: 'The constant 2 means zero input gives non-zero output.' },
        { q: 'Is $y(t)=x(t/3)$ causal?', opts: ['Yes', 'No'], a: 1, why: 'At $t=-3$, $y(-3)=x(-1)$ — a future value relative to $t=-3$.' },
      ]);
    } });
})();
