// Small DSP / math helper library used by all topics.
const DSP = (() => {
  const PI = Math.PI, TAU = 2 * Math.PI;
  const linspace = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

  // elementary signals
  const u = t => (t >= 0 ? 1 : 0);
  const rect = t => (Math.abs(t) < 0.5 ? 1 : Math.abs(t) === 0.5 ? 0.5 : 0);
  const tri = t => Math.max(0, 1 - Math.abs(t));
  const sinc = x => (Math.abs(x) < 1e-9 ? 1 : Math.sin(PI * x) / (PI * x));
  const ramp = t => (t > 0 ? t : 0);
  const sgn = t => (t > 0 ? 1 : t < 0 ? -1 : 0);
  const mod = (a, m) => ((a % m) + m) % m;

  // complex numbers as [re, im]
  const C = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
    mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
    div: (a, b) => { const d = b[0] * b[0] + b[1] * b[1] || 1e-300; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; },
    abs: a => Math.hypot(a[0], a[1]),
    arg: a => Math.atan2(a[1], a[0]),
    exp: th => [Math.cos(th), Math.sin(th)],
  };

  // radix-2 FFT (in-place on copies). re, im arrays length power of 2
  function fft(reIn, imIn) {
    const n = reIn.length; const re = reIn.slice(), im = imIn ? imIn.slice() : new Array(n).fill(0);
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
      if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = -TAU / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let k = 0; k < len / 2; k++) {
          const a = i + k, b = a + len / 2;
          const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
          const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
        }
      }
    }
    return { re, im };
  }
  // direct DFT for arbitrary N
  function dft(x) {
    const N = x.length, re = [], im = [];
    for (let k = 0; k < N; k++) {
      let sr = 0, si = 0;
      for (let n = 0; n < N; n++) { const a = -TAU * k * n / N; sr += x[n] * Math.cos(a); si += x[n] * Math.sin(a); }
      re.push(sr); im.push(si);
    }
    return { re, im };
  }
  // DTFT of finite sequence x[n] (n0 = index of first sample) at frequencies w
  function dtft(x, n0, ws) {
    return ws.map(w => { let r = 0, i = 0; x.forEach((v, k) => { const n = n0 + k; r += v * Math.cos(w * n); i -= v * Math.sin(w * n); }); return [r, i]; });
  }
  // numerical continuous-time Fourier transform of f on [a,b] with N points
  function ctft(f, a, b, N, freqs) {
    const dt = (b - a) / N, ts = []; for (let i = 0; i < N; i++) ts.push(a + (i + 0.5) * dt);
    const fs = ts.map(f);
    return freqs.map(fr => { let r = 0, im = 0; for (let i = 0; i < N; i++) { const a2 = -TAU * fr * ts[i]; r += fs[i] * Math.cos(a2); im += fs[i] * Math.sin(a2); } return [r * dt, im * dt]; });
  }
  // discrete convolution
  function conv(x, h) {
    const y = new Array(x.length + h.length - 1).fill(0);
    for (let i = 0; i < x.length; i++) for (let j = 0; j < h.length; j++) y[i + j] += x[i] * h[j];
    return y;
  }
  // polynomial (coeffs highest power first) from complex roots -> real coeffs
  function polyFromRoots(roots) {
    let p = [[1, 0]];
    roots.forEach(r => {
      const q = new Array(p.length + 1).fill(0).map(() => [0, 0]);
      for (let i = 0; i < p.length; i++) { q[i] = C.add(q[i], p[i]); q[i + 1] = C.sub(q[i + 1], C.mul(p[i], r)); }
      p = q;
    });
    return p.map(c => c[0]);
  }
  // evaluate rational function given zeros, poles, gain at complex point s
  function evalZP(zeros, poles, k, s) {
    let num = [k, 0], den = [1, 0];
    zeros.forEach(z => { num = C.mul(num, C.sub(s, z)); });
    poles.forEach(p => { den = C.mul(den, C.sub(s, p)); });
    return C.div(num, den);
  }
  // difference equation filter: a[0] y[n] = sum b x - sum a[1..] y
  function lfilter(b, a, x) {
    const y = new Array(x.length).fill(0);
    for (let n = 0; n < x.length; n++) {
      let acc = 0;
      for (let k = 0; k < b.length; k++) if (n - k >= 0) acc += b[k] * x[n - k];
      for (let k = 1; k < a.length; k++) if (n - k >= 0) acc -= a[k] * y[n - k];
      y[n] = acc / a[0];
    }
    return y;
  }
  // simulate continuous LTI H(s)=N(s)/D(s) response via state-space + RK4
  // num, den: coefficient arrays highest power first, deg(num) < deg(den)
  function simulateTF(num, den, input, t0, t1, n, x0) {
    const a0 = den[0]; const d = den.map(v => v / a0); const order = d.length - 1;
    const nn = new Array(order + 1 - num.length).fill(0).concat(num.map(v => v / a0)); // pad
    // controllable canonical form; y = sum c_i x_i (with feedthrough nn[0])
    const D = nn[0]; const cvec = []; for (let i = 1; i <= order; i++) cvec.push(nn[i] - D * d[i]);
    const f = (x, uu) => { const dx = new Array(order); for (let i = 0; i < order - 1; i++) dx[i] = x[i + 1]; let s = uu; for (let i = 0; i < order; i++) s -= d[order - i] * x[i]; dx[order - 1] = s; return dx; };
    const ts = linspace(t0, t1, n), h = ts[1] - ts[0]; let x = x0 ? x0.slice() : new Array(order).fill(0); const y = [];
    for (let i = 0; i < n; i++) {
      const t = ts[i], uu = input(t);
      let out = D * uu; for (let j = 0; j < order; j++) out += cvec[order - 1 - j] * x[j]; y.push(out);
      const k1 = f(x, uu), um = input(t + h / 2), ue = input(t + h);
      const k2 = f(x.map((v, j) => v + h / 2 * k1[j]), um);
      const k3 = f(x.map((v, j) => v + h / 2 * k2[j]), um);
      const k4 = f(x.map((v, j) => v + h * k3[j]), ue);
      x = x.map((v, j) => v + h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
    }
    return { t: ts, y };
  }
  // Gaussian random (Box-Muller) with seedable LCG for reproducible noise
  function rng(seed = 1) { let s = seed >>> 0; return () => { s = (1664525 * s + 1013904223) >>> 0; return s / 4294967296; }; }
  function gaussGen(seed) { const r = rng(seed); return () => { const u1 = Math.max(r(), 1e-12), u2 = r(); return Math.sqrt(-2 * Math.log(u1)) * Math.cos(TAU * u2); }; }

  const fmt = (v, d = 2) => (Math.abs(v) < 1e-10 ? 0 : v).toFixed(d);
  return { PI, TAU, linspace, range, u, rect, tri, sinc, ramp, sgn, mod, C, fft, dft, dtft, ctft, conv, polyFromRoots, evalZP, lfilter, simulateTF, rng, gaussGen, fmt };
})();
