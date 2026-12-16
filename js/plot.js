// Lightweight canvas plotting for the lab.
const COLORS = { c1: '#4cc9f0', c2: '#f72585', c3: '#ffd166', c4: '#06d6a0', c5: '#b388ff', c6: '#ff8c42', grid: '#222c3a', axis: '#5b6b80', text: '#9aa7b6', white: '#e6edf3' };

function niceStep(span, target) {
  const raw = span / target, mag = Math.pow(10, Math.floor(Math.log10(raw))), r = raw / mag;
  return (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag;
}
function fmtTick(v, step) {
  if (Math.abs(v) < step * 1e-6) return '0';
  const d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  return v.toFixed(Math.min(d, 4));
}
function piLabel(v) {
  const k = Math.round(v / Math.PI * 4); // quarters of pi
  if (k === 0) return '0';
  const g = (a, b) => (b ? g(b, a % b) : Math.abs(a)); const d = g(k, 4); const num = k / d, den = 4 / d;
  const s = (num === 1 ? '' : num === -1 ? '−' : String(num).replace('-', '−')) + 'π';
  return den === 1 ? s : s + '/' + den;
}

class Plot {
  constructor(canvas, o = {}) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.o = Object.assign({ x: [-1, 1], y: [-1, 1], grid: true, pad: [26, 14, 26, 44], xlabel: '', ylabel: '', title: '', equal: false, piX: false, piY: false, xticks: null }, o);
  }
  set(o) { Object.assign(this.o, o); return this; }
  resize() {
    const dpr = window.devicePixelRatio || 1, w = this.cv.clientWidth || 600, h = this.cv.clientHeight || 230;
    if (this.cv.width !== Math.round(w * dpr) || this.cv.height !== Math.round(h * dpr)) { this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); }
    this.W = w; this.H = h; this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let [pt, pr, pb, pl] = this.o.pad; if (this.o.title) pt += 6;
    this.L = pl; this.R = w - pr; this.T = pt; this.B = h - pb;
    this.xr = this.o.x.slice(); this.yr = this.o.y.slice();
    if (this.o.equal) { // equal aspect: expand range
      const sx = (this.R - this.L) / (this.xr[1] - this.xr[0]), sy = (this.B - this.T) / (this.yr[1] - this.yr[0]);
      if (sx > sy) { const c = (this.xr[0] + this.xr[1]) / 2, half = (this.R - this.L) / sy / 2; this.xr = [c - half, c + half]; }
      else { const c = (this.yr[0] + this.yr[1]) / 2, half = (this.B - this.T) / sx / 2; this.yr = [c - half, c + half]; }
    }
  }
  X(x) { return this.L + (x - this.xr[0]) / (this.xr[1] - this.xr[0]) * (this.R - this.L); }
  Y(y) { return this.B - (y - this.yr[0]) / (this.yr[1] - this.yr[0]) * (this.B - this.T); }
  invX(px) { return this.xr[0] + (px - this.L) / (this.R - this.L) * (this.xr[1] - this.xr[0]); }
  invY(py) { return this.yr[0] + (this.B - py) / (this.B - this.T) * (this.yr[1] - this.yr[0]); }
  begin() {
    this.resize(); const c = this.ctx, o = this.o;
    c.clearRect(0, 0, this.W, this.H); c.font = '11px Inter,system-ui,sans-serif';
    const ticks = (r, pi, nTarget) => {
      if (pi) { const st = Math.PI / (r[1] - r[0] > 8 * Math.PI ? 0.5 : r[1] - r[0] > 3 * Math.PI ? 1 : 2); const out = []; for (let v = Math.ceil(r[0] / st) * st; v <= r[1] + 1e-9; v += st) out.push(v); return { v: out, lab: piLabel }; }
      const st = niceStep(r[1] - r[0], nTarget); const out = []; for (let v = Math.ceil(r[0] / st - 1e-9) * st; v <= r[1] + 1e-9; v += st) out.push(v); return { v: out, lab: v => fmtTick(v, st) };
    };
    const tx = ticks(this.xr, o.piX, Math.max(3, (this.R - this.L) / 80)), ty = ticks(this.yr, o.piY, Math.max(2, (this.B - this.T) / 45));
    c.lineWidth = 1;
    if (o.grid) {
      c.strokeStyle = COLORS.grid; c.beginPath();
      tx.v.forEach(v => { const p = Math.round(this.X(v)) + .5; c.moveTo(p, this.T); c.lineTo(p, this.B); });
      ty.v.forEach(v => { const p = Math.round(this.Y(v)) + .5; c.moveTo(this.L, p); c.lineTo(this.R, p); });
      c.stroke();
    }
    // axes through zero if visible
    c.strokeStyle = COLORS.axis; c.beginPath();
    const y0 = this.yr[0] <= 0 && this.yr[1] >= 0 ? this.Y(0) : this.B, x0 = this.xr[0] <= 0 && this.xr[1] >= 0 ? this.X(0) : this.L;
    c.moveTo(this.L, Math.round(y0) + .5); c.lineTo(this.R, Math.round(y0) + .5); c.moveTo(Math.round(x0) + .5, this.T); c.lineTo(Math.round(x0) + .5, this.B); c.stroke();
    c.fillStyle = COLORS.text; c.textAlign = 'center'; c.textBaseline = 'top';
    tx.v.forEach(v => { if (o.xticks === false) return; c.fillText(tx.lab(v), this.X(v), this.B + 4); });
    c.textAlign = 'right'; c.textBaseline = 'middle';
    ty.v.forEach(v => c.fillText(ty.lab(v), this.L - 5, this.Y(v)));
    if (o.title) { c.textAlign = 'left'; c.textBaseline = 'top'; c.fillStyle = COLORS.white; c.font = '600 12.5px Inter,system-ui,sans-serif'; c.fillText(o.title, this.L + 4, 5); }
    c.font = '11px Inter,system-ui,sans-serif';
    if (o.xlabel) { c.textAlign = 'right'; c.textBaseline = 'bottom'; c.fillStyle = COLORS.text; c.fillText(o.xlabel, this.R - 2, this.B - 3); }
    c.save(); c.beginPath(); c.rect(this.L, this.T, this.R - this.L, this.B - this.T); c.clip(); this._clipped = true;
    return this;
  }
  end() { if (this._clipped) { this.ctx.restore(); this._clipped = false; } return this; }
  line(xs, ys, color = COLORS.c1, w = 2, o = {}) {
    const c = this.ctx; c.strokeStyle = color; c.lineWidth = w; c.globalAlpha = o.alpha ?? 1; c.setLineDash(o.dash || []); c.lineJoin = 'round';
    c.beginPath(); let pen = false;
    for (let i = 0; i < xs.length; i++) {
      const y = ys[i]; if (!isFinite(y)) { pen = false; continue; }
      const px = this.X(xs[i]), py = Math.max(-1e4, Math.min(1e4, this.Y(y)));
      if (pen) c.lineTo(px, py); else { c.moveTo(px, py); pen = true; }
    }
    c.stroke(); c.setLineDash([]); c.globalAlpha = 1; return this;
  }
  fn(f, color, w = 2, o = {}) {
    const n = o.n || Math.max(200, Math.round((this.R - this.L) * 1.5)); const xs = DSP.linspace(this.xr[0], this.xr[1], n);
    return this.line(xs, xs.map(f), color, w, o);
  }
  fill(xs, ys, color, alpha = 0.25, base = 0) {
    const c = this.ctx; c.fillStyle = color; c.globalAlpha = alpha; c.beginPath(); c.moveTo(this.X(xs[0]), this.Y(base));
    for (let i = 0; i < xs.length; i++) c.lineTo(this.X(xs[i]), this.Y(ys[i]));
    c.lineTo(this.X(xs[xs.length - 1]), this.Y(base)); c.closePath(); c.fill(); c.globalAlpha = 1; return this;
  }
  stem(ns, ys, color = COLORS.c1, o = {}) {
    const c = this.ctx; c.strokeStyle = color; c.fillStyle = color; c.lineWidth = o.w || 1.6; c.globalAlpha = o.alpha ?? 1; const r = o.r ?? 3.2;
    for (let i = 0; i < ns.length; i++) {
      const px = this.X(ns[i]), py = this.Y(ys[i]), p0 = this.Y(0);
      c.beginPath(); c.moveTo(px, p0); c.lineTo(px, py); c.stroke();
      c.beginPath(); c.arc(px, py, r, 0, 7); o.hollow ? c.stroke() : c.fill();
    }
    c.globalAlpha = 1; return this;
  }
  impulse(x, a, color = COLORS.c1, label) {
    const c = this.ctx, px = this.X(x), p0 = this.Y(0), py = this.Y(a); c.strokeStyle = color; c.fillStyle = color; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(px, p0); c.lineTo(px, py); c.stroke();
    const dir = py < p0 ? 1 : -1; c.beginPath(); c.moveTo(px, py); c.lineTo(px - 5, py + 9 * dir); c.lineTo(px + 5, py + 9 * dir); c.closePath(); c.fill();
    if (label) this.text(x, a, label, color, 'left', 8, dir > 0 ? -4 : 12);
    return this;
  }
  vline(x, color = COLORS.axis, dash = [4, 4], w = 1.2) { const c = this.ctx; c.strokeStyle = color; c.lineWidth = w; c.setLineDash(dash); c.beginPath(); c.moveTo(this.X(x), this.T); c.lineTo(this.X(x), this.B); c.stroke(); c.setLineDash([]); return this; }
  hline(y, color = COLORS.axis, dash = [4, 4], w = 1.2) { const c = this.ctx; c.strokeStyle = color; c.lineWidth = w; c.setLineDash(dash); c.beginPath(); c.moveTo(this.L, this.Y(y)); c.lineTo(this.R, this.Y(y)); c.stroke(); c.setLineDash([]); return this; }
  dot(x, y, color = COLORS.c3, r = 4, hollow = false) { const c = this.ctx; c.fillStyle = color; c.strokeStyle = color; c.lineWidth = 2; c.beginPath(); c.arc(this.X(x), this.Y(y), r, 0, 7); hollow ? c.stroke() : c.fill(); return this; }
  cross(x, y, color = COLORS.c2, s = 6) { const c = this.ctx, px = this.X(x), py = this.Y(y); c.strokeStyle = color; c.lineWidth = 2.4; c.beginPath(); c.moveTo(px - s, py - s); c.lineTo(px + s, py + s); c.moveTo(px + s, py - s); c.lineTo(px - s, py + s); c.stroke(); return this; }
  circle(x, y, r, color = COLORS.axis, dash = []) { const c = this.ctx; c.strokeStyle = color; c.lineWidth = 1.5; c.setLineDash(dash); c.beginPath(); c.ellipse(this.X(x), this.Y(y), Math.abs(this.X(r) - this.X(0)), Math.abs(this.Y(r) - this.Y(0)), 0, 0, 7); c.stroke(); c.setLineDash([]); return this; }
  arrow(x1, y1, x2, y2, color = COLORS.c3, w = 2) {
    const c = this.ctx, a = this.X(x1), b = this.Y(y1), p = this.X(x2), q = this.Y(y2), ang = Math.atan2(q - b, p - a);
    c.strokeStyle = color; c.fillStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(a, b); c.lineTo(p, q); c.stroke();
    if (Math.hypot(p - a, q - b) > 6) { c.beginPath(); c.moveTo(p, q); c.lineTo(p - 9 * Math.cos(ang - .4), q - 9 * Math.sin(ang - .4)); c.lineTo(p - 9 * Math.cos(ang + .4), q - 9 * Math.sin(ang + .4)); c.closePath(); c.fill(); }
    return this;
  }
  rectArea(x1, y1, x2, y2, color, alpha = .15) { const c = this.ctx; c.fillStyle = color; c.globalAlpha = alpha; c.fillRect(this.X(x1), this.Y(y2), this.X(x2) - this.X(x1), this.Y(y1) - this.Y(y2)); c.globalAlpha = 1; return this; }
  text(x, y, s, color = COLORS.white, align = 'left', dx = 0, dy = 0, font) { const c = this.ctx; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.font = font || '12px Inter,system-ui,sans-serif'; c.fillText(s, this.X(x) + dx, this.Y(y) + dy); return this; }
  // draw an image (heatmap) from a value function over the full plot area
  heat(fn, colormap, res = 3) {
    const c = this.ctx, w = Math.ceil((this.R - this.L) / res), h = Math.ceil((this.B - this.T) / res);
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
      const x = this.invX(this.L + (i + .5) * res), y = this.invY(this.T + (j + .5) * res);
      c.fillStyle = colormap(fn(x, y)); c.fillRect(this.L + i * res, this.T + j * res, res + .5, res + .5);
    }
    return this;
  }
}
// map 0..1 to a perceptual-ish "magma-like" colour
function heatColor(v) {
  v = Math.max(0, Math.min(1, v));
  const stops = [[13, 17, 23], [40, 30, 90], [120, 40, 140], [220, 60, 110], [250, 150, 60], [255, 240, 160]];
  const p = v * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(p)), f = p - i, a = stops[i], b = stops[i + 1];
  return `rgb(${a[0] + (b[0] - a[0]) * f | 0},${a[1] + (b[1] - a[1]) * f | 0},${a[2] + (b[2] - a[2]) * f | 0})`;
}
