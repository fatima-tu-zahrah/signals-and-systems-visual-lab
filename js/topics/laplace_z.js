// LAPLACE & Z: s-plane explorer, 1st/2nd-order systems, z-plane explorer
(() => {
  const { linspace, range, PI, TAU, C } = DSP;
  const G = 'Laplace & z-Transforms';
  const expand = items => { const P = [], Z = []; items.forEach(it => { const L = it.t === 'p' ? P : Z; if (Math.abs(it.y) < 1e-9) L.push([it.x, 0]); else { L.push([it.x, it.y]); L.push([it.x, -it.y]); } }); return { P, Z }; };

  // ─────────────────────────────────────────────
  Topics.add({ id: 'laplace', group: G, title: 'Laplace transform & the s-plane', blurb: 'Drag poles and zeros; watch $|H(s)|$, the frequency response and $h(t)$ change together.',
    render(m) {
      UI.section(m, String.raw`<p>The Laplace transform generalizes Fourier by allowing growth/decay $e^{-\sigma t}$ as well as oscillation:</p>
$$X(s)=\int_{0^-}^{\infty}x(t)\,e^{-st}\,dt,\qquad s=\sigma+j\omega$$
<p>An LTI system described by a differential equation has a rational <b>transfer function</b> $H(s)=\dfrac{Y(s)}{X(s)}=K\dfrac{\prod(s-z_i)}{\prod(s-p_i)}$. <b>Poles</b> (×) are where $|H|\to\infty$; <b>zeros</b> (○) where $H=0$. The poles alone decide the natural behaviour of $h(t)$; the frequency response is $H(s)$ evaluated on the $j\omega$ axis.</p>`);
      const L = UI.lab(m, ['sq', '', ''], {});
      const presets = {
        under: [{ t: 'p', x: -0.5, y: 3 }],
        over: [{ t: 'p', x: -0.8, y: 0 }, { t: 'p', x: -3, y: 0 }],
        lead: [{ t: 'p', x: -0.4, y: 2.5 }, { t: 'z', x: -1.5, y: 0 }],
        notch: [{ t: 'p', x: -1, y: 0 }, { t: 'p', x: -1, y: 0.0001 + 2.5 }, { t: 'z', x: 0, y: 3 }],
        third: [{ t: 'p', x: -0.3, y: 2 }, { t: 'p', x: -2, y: 0 }],
        unstable: [{ t: 'p', x: 0.25, y: 2.5 }],
      };
      // notch: zero pair on axis requires deg num < deg den → 4 poles: pair + pair. fix by using pole pair + real... we use two real poles + pair zeros? keep proper by adding second pair:
      presets.notch = [{ t: 'p', x: -0.6, y: 1.5 }, { t: 'p', x: -0.6, y: 4.5 }, { t: 'z', x: 0, y: 3 }];
      const ps = UI.select(L.ctrl, 'Preset', [['under', 'Underdamped pair'], ['over', 'Two real poles (overdamped)'], ['lead', 'Pole pair + zero'], ['third', '3rd order'], ['notch', 'Notch (zeros on jω axis)'], ['unstable', 'Unstable pair (RHP)']], 'under', () => { items = presets[ps.v].map(o => ({ ...o })); d(); });
      const showHeat = UI.check(L.ctrl, 'Show |H(s)| as heat-map', true, () => d());
      const ro = UI.readout(L.ctrl);
      UI.note(L.ctrl, '<b>Drag</b> × and ○. Drag onto the real axis to make it a single real root.');
      let items = presets.under.map(o => ({ ...o }));
      const sp = new Plot(L.cv[0], { x: [-5, 2], y: [-6, 6], title: 's-plane  (shaded = ROC for causal h)', xlabel: 'σ' });
      const pf = new Plot(L.cv[1], { x: [0, 8], y: [0, 2], title: 'Frequency response |H(jω)|', xlabel: 'ω (rad/s)' });
      const ph = new Plot(L.cv[2], { x: [0, 12], y: [-1, 1], title: 'Impulse response h(t)', xlabel: 't (s)' });
      const d = UI.draw(() => {
        const { P, Z } = expand(items);
        let k = 1; const H0 = DSP.evalZP(Z, P, 1, [0, 0]); if (C.abs(H0) > 1e-6 && isFinite(C.abs(H0))) k = 1 / C.abs(H0); else k = 1;
        const H = s => DSP.evalZP(Z, P, k, s);
        sp.begin(); if (showHeat.v) sp.heat((x, y) => (Math.log10(C.abs(H([x, y])) + 1e-9) + 1.5) / 3, heatColor, 4);
        const rmax = Math.max(...P.map(p => p[0])); sp.rectArea(rmax, -10, 3, 10, COLORS.c4, .12).vline(rmax, COLORS.c4, [5, 4]);
        sp.line([0, 0], [-10, 10], COLORS.c3, 2, { alpha: .8 }).text(0.08, 5.5, 'jω axis', COLORS.c3);
        P.forEach(p => sp.cross(p[0], p[1], '#fff', 7)); Z.forEach(z => sp.dot(z[0], z[1], '#fff', 6, true)); sp.end();
        const ws = linspace(0, 8, 500), mag = ws.map(w => C.abs(H([0, w]))); const mm = Math.min(50, Math.max(1.2, ...mag.filter(isFinite)));
        pf.set({ y: [0, mm * 1.1] }).begin().fill(ws, mag, COLORS.c3, .15).line(ws, mag, COLORS.c3, 2.4); P.forEach(p => { if (p[1] > 0) pf.vline(p[1], COLORS.c2, [3, 4]); }); pf.end();
        const num = DSP.polyFromRoots(Z).map(v => v * k), den = DSP.polyFromRoots(P);
        const x0 = new Array(den.length - 1).fill(0); x0[x0.length - 1] = 1;
        const r = DSP.simulateTF(num, den, () => 0, 0, 12, 1500, x0); let hm = 0.2; r.y.forEach(v => (hm = Math.max(hm, Math.abs(v)))); hm = Math.min(hm, 1e3);
        ph.set({ y: [-hm * 1.1, hm * 1.1] }).begin().line(r.t, r.y, COLORS.c1, 2.2).end();
        const stable = rmax < 0;
        ro.set(`Poles: ${P.map(p => `${p[0].toFixed(2)}${p[1] ? (p[1] > 0 ? '+' : '−') + Math.abs(p[1]).toFixed(2) + 'j' : ''}`).join(', ')}<br>Zeros: ${Z.length ? Z.map(p => `${p[0].toFixed(2)}${p[1] ? (p[1] > 0 ? '+' : '−') + Math.abs(p[1]).toFixed(2) + 'j' : ''}`).join(', ') : 'none'}<br>${stable ? '<span class="badge yes">stable: all poles in LHP</span>' : '<span class="badge no">unstable: ROC excludes jω axis</span>'}`);
      });
      UI.drag(L.cv[0], sp, () => { const { P, Z } = expand(items); return items.map(it => ({ x: it.x, y: Math.abs(it.y) })).concat(items.map(it => ({ x: it.x, y: -Math.abs(it.y) }))); },
        (i, x, y) => { const it = items[i % items.length]; it.x = Math.max(-4.9, Math.min(1.9, x)); it.y = Math.abs(y) < 0.25 ? 0 : Math.min(5.9, Math.abs(y)); d(); });
      UI.note(m, '<b>Reading the s-plane:</b> a pole at $\\sigma\\pm j\\omega_d$ contributes $e^{\\sigma t}\\cos(\\omega_d t)$ to $h(t)$. Further left ⇒ faster decay. Further from the real axis ⇒ faster oscillation. Closer to the $j\\omega$ axis ⇒ sharper resonance peak in $|H(j\\omega)|$. A causal system is <b>stable iff every pole has $\\sigma<0$</b>, i.e. the ROC includes the $j\\omega$ axis (so the Fourier transform exists).', 'key');
      UI.section(m, String.raw`<h3>Key Laplace pairs &amp; properties</h3><table class="props"><tr><th>$x(t)$</th><th>$X(s)$</th><th>ROC</th></tr>
<tr><td>$\delta(t)$</td><td>$1$</td><td>all $s$</td></tr><tr><td>$u(t)$</td><td>$1/s$</td><td>$\sigma>0$</td></tr>
<tr><td>$e^{-at}u(t)$</td><td>$1/(s+a)$</td><td>$\sigma>-a$</td></tr><tr><td>$t\,e^{-at}u(t)$</td><td>$1/(s+a)^2$</td><td>$\sigma>-a$</td></tr>
<tr><td>$e^{-at}\cos(\omega_0t)u(t)$</td><td>$\dfrac{s+a}{(s+a)^2+\omega_0^2}$</td><td>$\sigma>-a$</td></tr>
<tr><td>$\dot x(t)$</td><td>$sX(s)-x(0^-)$</td><td></td></tr><tr><td>$x(t-t_0)u(t-t_0)$</td><td>$e^{-st_0}X(s)$</td><td></td></tr><tr><td>$x*h$</td><td>$X(s)H(s)$</td><td></td></tr></table>`);
    } });

  // ─────────────────────────────────────────────
  Topics.add({ id: 'second-order', group: G, title: 'First- & second-order systems', blurb: 'Time constant, damping ratio, overshoot, settling time and resonance — all from two sliders.',
    render(m) {
      UI.section(m, String.raw`<h2>First order: $H(s)=\dfrac{1}{\tau s+1}$</h2><p>An RC circuit, a cooling cup of coffee, a thermometer. One real pole at $s=-1/\tau$. Step response $y(t)=1-e^{-t/\tau}$ reaches <b>63%</b> at $t=\tau$ and ≈98% at $4\tau$.</p>`);
      const L1 = UI.lab(m, ['']);
      const tau = UI.slider(L1.ctrl, { label: 'Time constant $\\tau$ (s)', min: 0.2, max: 3, value: 1 }, () => d1());
      const p1 = new Plot(L1.cv[0], { x: [0, 10], y: [-0.05, 1.2], title: 'Step response', xlabel: 't (s)' });
      const ro1 = UI.readout(L1.ctrl);
      const d1 = UI.draw(() => {
        const T = tau.v; p1.begin().hline(1, COLORS.axis).hline(0.632, COLORS.c3).vline(T, COLORS.c3).vline(4 * T, COLORS.c4).fn(t => 1 - Math.exp(-t / T), COLORS.c1, 2.6).dot(T, 0.632, COLORS.c3, 5).text(T, 0.5, ' t = τ', COLORS.c3).text(4 * T, 0.3, ' 4τ', COLORS.c4).end();
        ro1.set(`Pole at $s=-${(1 / T).toFixed(2)}$<br>Bandwidth (−3 dB) = <b>${(1 / T).toFixed(2)} rad/s</b><br>Settling (2%) ≈ <b>${(4 * T).toFixed(2)} s</b>`);
      });
      UI.section(m, String.raw`<h2>Second order: $H(s)=\dfrac{\omega_n^2}{s^2+2\zeta\omega_ns+\omega_n^2}$</h2><p>A mass-spring-damper, an RLC circuit, a car suspension. Poles at $s=-\zeta\omega_n\pm j\omega_n\sqrt{1-\zeta^2}$ — they move around a circle of radius $\omega_n$ as $\zeta$ changes.</p>
<ul><li>$\zeta=0$: <b>undamped</b> (oscillates forever)</li><li>$0<\zeta<1$: <b>underdamped</b> (overshoot &amp; ringing)</li><li>$\zeta=1$: <b>critically damped</b> (fastest without overshoot)</li><li>$\zeta>1$: <b>overdamped</b> (two real poles, sluggish)</li></ul>`);
      const L2 = UI.lab(m, ['tall', 'sq', ''], {});
      const z = UI.slider(L2.ctrl, { label: 'Damping ratio $\\zeta$', min: 0, max: 2, value: 0.3 }, () => d2());
      const wn = UI.slider(L2.ctrl, { label: 'Natural frequency $\\omega_n$ (rad/s)', min: 0.5, max: 4, value: 2 }, () => d2());
      const ro2 = UI.readout(L2.ctrl);
      UI.buttons(L2.ctrl, [['▶ Sweep ζ', () => { z.v = 0; UI.anim(dt => { z.v = z.v + dt * 0.35; d2(); return z.v < 2; }); }]]);
      const ps = new Plot(L2.cv[0], { x: [0, 12], y: [-0.1, 2.05], title: 'Step response', xlabel: 't (s)' });
      const pz = new Plot(L2.cv[1], { x: [-5, 1], y: [-4.5, 4.5], equal: true, title: 'Poles (path as ζ goes 0 → 2)', xlabel: 'σ' });
      const pb = new Plot(L2.cv[2], { x: [-1, 1.5], y: [-40, 20], title: 'Bode magnitude 20log₁₀|H(jω)| (dB) vs log₁₀ω', xlabel: 'log₁₀ ω' });
      const d2 = UI.draw(() => {
        const Z = z.v, W = wn.v;
        const r = DSP.simulateTF([W * W], [1, 2 * Z * W, W * W], () => 1, 0, 12, 1200);
        ps.begin().hline(1, COLORS.axis).hline(1.02, 'rgba(6,214,160,.5)', [2, 3]).hline(0.98, 'rgba(6,214,160,.5)', [2, 3]).line(r.t, r.y, COLORS.c1, 2.6);
        if (Z < 1 && Z > 0) { const tp = PI / (W * Math.sqrt(1 - Z * Z)), os = Math.exp(-Z * PI / Math.sqrt(1 - Z * Z)); ps.dot(tp, 1 + os, COLORS.c2, 5).text(tp, 1 + os + 0.08, `${(os * 100).toFixed(1)}% overshoot`, COLORS.c2, 'center'); }
        let ts = 0; r.y.forEach((v, i) => { if (Math.abs(v - 1) > 0.02) ts = r.t[i]; }); if (ts < 11.9) ps.vline(ts, COLORS.c4);
        ps.end();
        pz.begin().circle(0, 0, W, COLORS.axis, [3, 4]);
        const path = []; for (let q = 0; q <= 1; q += 0.02) path.push([-q * W, W * Math.sqrt(1 - q * q)]);
        pz.line(path.map(p => p[0]), path.map(p => p[1]), COLORS.c5, 1.5, { alpha: .6 }).line(path.map(p => p[0]), path.map(p => -p[1]), COLORS.c5, 1.5, { alpha: .6 });
        const poles = Z < 1 ? [[-Z * W, W * Math.sqrt(1 - Z * Z)], [-Z * W, -W * Math.sqrt(1 - Z * Z)]] : [[-Z * W + W * Math.sqrt(Z * Z - 1), 0], [-Z * W - W * Math.sqrt(Z * Z - 1), 0]];
        pz.line([-5, 1], [0, 0], COLORS.c5, 1.5, { alpha: .6 }); poles.forEach(p => pz.cross(p[0], p[1], COLORS.c2, 7)); pz.end();
        const lw = linspace(-1, 1.5, 400); const mag = lw.map(l => { const w = 10 ** l; return 20 * Math.log10(W * W / Math.hypot(W * W - w * w, 2 * Z * W * w)); });
        pb.begin().line(lw, mag, COLORS.c3, 2.4).vline(Math.log10(W), COLORS.c2).hline(-3, COLORS.c4).end();
        const kind = Z === 0 ? 'undamped' : Z < 1 ? 'underdamped' : Math.abs(Z - 1) < 0.01 ? 'critically damped' : 'overdamped';
        ro2.set(`Type: <b>${kind}</b><br>${Z < 1 ? `Overshoot $e^{-\\zeta\\pi/\\sqrt{1-\\zeta^2}}$ = <b>${(100 * Math.exp(-Z * PI / Math.sqrt(1 - Z * Z))).toFixed(1)}%</b><br>Damped freq. $\\omega_d$ = <b>${(W * Math.sqrt(1 - Z * Z)).toFixed(2)}</b> rad/s<br>` : ''}Settling (2%) ≈ <b>${Z > 0 ? (ts >= 11.9 ? '> 12' : ts.toFixed(2)) : '∞'} s</b>${Z > 0 && Z < 0.707 ? `<br>Resonant peak: <b>${(20 * Math.log10(1 / (2 * Z * Math.sqrt(1 - Z * Z)))).toFixed(1)} dB</b>` : ''}`);
      });
      UI.quiz(m, [{ q: 'A system has poles at $-2\\pm j4$. Which is true?', opts: ['Overdamped', 'Unstable', 'Underdamped, $\\omega_d=4$, decays like $e^{-2t}$', 'Critically damped'], a: 2, why: 'Complex LHP poles ⇒ underdamped; imaginary part = $\\omega_d$, real part = decay rate.' }]);
    } });

  // ─────────────────────────────────────────────
  Topics.add({ id: 'ztransform', group: G, title: 'z-transform & the z-plane', blurb: 'The DT twin of Laplace: poles, zeros, the unit circle, stability and digital frequency response.',
    render(m) {
      UI.section(m, String.raw`$$X(z)=\sum_{n=-\infty}^{\infty}x[n]\,z^{-n},\qquad H(z)=\frac{\sum b_kz^{-k}}{\sum a_kz^{-k}}$$
<p>Setting $z=e^{j\Omega}$ (walking around the <b>unit circle</b>) gives the DTFT — the frequency response. The mapping $z=e^{sT}$ sends the $j\omega$ axis to the unit circle and the left half-plane <i>inside</i> it, so a causal DT system is <b>stable iff all poles are inside the unit circle</b>.</p>
<p><b>Geometric intuition:</b> $|H(e^{j\Omega})|$ = (product of distances from the point on the circle to the zeros) ÷ (product of distances to the poles). Near a pole ⇒ peak; on a zero ⇒ null.</p>`);
      const L = UI.lab(m, ['sq', '', '']);
      const presets = {
        lp: [{ t: 'p', x: 0.85, y: 0 }, { t: 'z', x: -1, y: 0 }],
        hp: [{ t: 'p', x: -0.7, y: 0 }, { t: 'z', x: 1, y: 0 }],
        res: [{ t: 'p', x: 0.6, y: 0.7 }],
        notch: [{ t: 'z', x: 0.5, y: 0.866 }, { t: 'p', x: 0.45, y: 0.78 }],
        comb: [{ t: 'z', x: 1, y: 0 }, { t: 'z', x: -1, y: 0 }, { t: 'z', x: 0, y: 1 }],
        unstable: [{ t: 'p', x: 0.75, y: 0.75 }],
      };
      const ps = UI.select(L.ctrl, 'Preset', [['lp', 'Low-pass'], ['hp', 'High-pass'], ['res', 'Resonator (pole pair)'], ['notch', 'Notch at Ω = π/3'], ['comb', 'FIR: zeros only'], ['unstable', 'Unstable (outside circle)']], 'lp', () => { items = presets[ps.v].map(o => ({ ...o })); d(); });
      const heat = UI.check(L.ctrl, 'Show |H(z)| heat-map', true, () => d());
      const Om = UI.slider(L.ctrl, { label: 'Probe frequency $\\Omega$', min: 0, max: PI, value: 1, fmt: v => (v / PI).toFixed(2) + 'π' }, () => d());
      const ro = UI.readout(L.ctrl);
      UI.note(L.ctrl, '<b>Drag</b> × and ○. The yellow lines show the distance vectors used in the geometric rule.');
      let items = presets.lp.map(o => ({ ...o }));
      const zp = new Plot(L.cv[0], { x: [-1.6, 1.6], y: [-1.6, 1.6], equal: true, title: 'z-plane', xlabel: 'Re z' });
      const fr = new Plot(L.cv[1], { x: [0, PI], y: [0, 2], piX: true, title: '|H(e^{jΩ})|', xlabel: 'Ω' });
      const ir = new Plot(L.cv[2], { x: [-0.5, 30.5], y: [-1, 1], title: 'Impulse response h[n]', xlabel: 'n' });
      const d = UI.draw(() => {
        const { P, Z } = expand(items); const Hraw = s => DSP.evalZP(Z, P, 1, s);
        const ws = linspace(0, PI, 400); const raw = ws.map(w => C.abs(Hraw(C.exp(w)))); const k = 1 / Math.max(...raw.filter(isFinite), 1e-9);
        const H = s => C.mul([k, 0], Hraw(s));
        zp.begin(); if (heat.v) zp.heat((x, y) => (Math.log10(C.abs(H([x, y])) + 1e-9) + 1.5) / 3, heatColor, 4);
        const rmax = P.length ? Math.max(...P.map(p => Math.hypot(p[0], p[1]))) : 0;
        zp.circle(0, 0, 1, COLORS.c3).circle(0, 0, rmax || 0.001, COLORS.c4, [5, 4]);
        const e = C.exp(Om.v); P.concat(Z).forEach(p => zp.line([p[0], e[0]], [p[1], e[1]], 'rgba(255,209,102,.7)', 1.2)); zp.dot(e[0], e[1], COLORS.c3, 5);
        P.forEach(p => zp.cross(p[0], p[1], '#fff', 7)); Z.forEach(z => zp.dot(z[0], z[1], '#fff', 6, true)); zp.end();
        const mag = raw.map(v => v * k);
        fr.set({ y: [0, 1.15] }).begin().fill(ws, mag, COLORS.c3, .15).line(ws, mag, COLORS.c3, 2.4).vline(Om.v, COLORS.c2).dot(Om.v, C.abs(H(e)), COLORS.c2, 5).end();
        const b = DSP.polyFromRoots(Z).map(v => v * k), a = DSP.polyFromRoots(P); const L0 = Math.max(a.length, b.length);
        // positive powers → z^-1 form: pad numerator on the left (delay); if more zeros than poles, add poles at z=0 (pad a on the right) to stay causal
        const bb = new Array(L0 - b.length).fill(0).concat(b), aa = a.concat(new Array(L0 - a.length).fill(0));
        const ns = range(0, 30); const h = DSP.lfilter(bb, aa, ns.map(n => (n === 0 ? 1 : 0)));
        let hm = 0.3; h.forEach(v => (hm = Math.max(hm, Math.abs(v)))); hm = Math.min(hm, 1e3);
        ir.set({ y: [-hm * 1.1, hm * 1.1] }).begin().stem(ns, h.map(v => Math.max(-1e3, Math.min(1e3, v))), COLORS.c1).end();
        ro.set(`$|H(e^{j${(Om.v / PI).toFixed(2)}\\pi})|$ = <b>${C.abs(H(e)).toFixed(3)}</b><br>Max pole radius: <b>${rmax.toFixed(3)}</b><br>${!P.length ? '<span class="badge yes">FIR: always stable</span>' : rmax < 1 ? '<span class="badge yes">stable (ROC |z| > ' + rmax.toFixed(2) + ' contains the unit circle)</span>' : '<span class="badge no">unstable</span>'}`);
      });
      UI.drag(L.cv[0], zp, () => items.map(it => ({ x: it.x, y: Math.abs(it.y) })).concat(items.map(it => ({ x: it.x, y: -Math.abs(it.y) }))),
        (i, x, y) => { const it = items[i % items.length]; it.x = Math.max(-1.5, Math.min(1.5, x)); it.y = Math.abs(y) < 0.06 ? 0 : Math.min(1.5, Math.abs(y)); d(); });
      UI.section(m, String.raw`<h3>Key z-transform pairs</h3><table class="props"><tr><th>$x[n]$</th><th>$X(z)$</th><th>ROC</th></tr>
<tr><td>$\delta[n]$</td><td>$1$</td><td>all $z$</td></tr><tr><td>$u[n]$</td><td>$\dfrac{1}{1-z^{-1}}$</td><td>$|z|>1$</td></tr>
<tr><td>$a^nu[n]$</td><td>$\dfrac{1}{1-az^{-1}}$</td><td>$|z|>|a|$</td></tr><tr><td>$-a^nu[-n-1]$</td><td>$\dfrac{1}{1-az^{-1}}$</td><td>$|z|<|a|$</td></tr>
<tr><td>$x[n-k]$</td><td>$z^{-k}X(z)$</td><td></td></tr><tr><td>$x*h$</td><td>$X(z)H(z)$</td><td></td></tr></table>
<div class="note">Same formula, different ROC ⇒ different signal! The ROC is part of the answer.</div>`);
      UI.quiz(m, [{ q: '$H(z)=\\dfrac{1}{1-1.2z^{-1}}$, causal. Stable?', opts: ['Yes', 'No'], a: 1, why: 'Pole at $z=1.2$ lies outside the unit circle; $h[n]=1.2^n u[n]$ grows.' }]);
    } });
})();
