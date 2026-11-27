// ffm-2d.js — grafici 2D alla Mathematica (riquadro con tacche interne su quattro lati)
// e scrittura delle etichette: parole in Arimo, simboli in corsivo STIX Two.

import { fmt } from './ffm-ui.js';

export const FONTS = {
  sans: 'Arimo, Arial, Helvetica, sans-serif',
  serif: '"STIX Two Text", "Times New Roman", Times, serif'
};

function decimals(step) {
  for (let d = 0; d < 6; d++) if (Math.abs(Math.round(step * 10 ** d) - step * 10 ** d) < 1e-6) return d;
  return 6;
}
export function niceTicks(lo, hi, n = 5) {
  const raw = (hi - lo) / n;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const f = raw / mag;
  const m = f < 1.5 ? 1 : f < 2.25 ? 2 : f < 3.5 ? 2.5 : f < 7.5 ? 5 : 10;
  const step = m * mag;
  const vals = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-9; v += step) vals.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return { vals, step, minor: m === 2 ? 4 : 5, d: decimals(step) };
}
export const fmtTick = (v, t) => fmt(v, t.d);

// --- etichette miste: "parole $x_1$ altre parole"; nel modo matematico: _x, _{xy}, ^x, \dot{x}, lettere greche alla TeX;
// {\rm obj} scrive le lettere in tondo, come nei pedici che sono parole; {\bf F} in tondo nero, come i vettori
const GREEK = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ϵ', varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'ϕ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω', Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω', infty: '∞', cdot: '·', le: '≤', ge: '≥', partial: '∂' };
// come in TeX, lo spazio che segue un comando non conta
const greek = m => m.replace(/\\([A-Za-z]+) ?/g, (all, w) => (w === 'dot' ? all : GREEK[w] ?? all));
function parse(s) {
  const runs = [];
  const parts = String(s).split('$');
  parts.forEach((part, i) => {
    if (!part) return;
    if (i % 2 === 0) { runs.push({ t: part, math: false, lvl: 0 }); return; }
    part = greek(part);
    let j = 0;
    while (j < part.length) {
      let lvl = 0, dot = false, rm = false, bf = false, t = '';
      if (part[j] === '_' || part[j] === '^') {
        lvl = part[j] === '_' ? -1 : 1;
        j++;
      }
      if (part.startsWith('\\dot{', j)) {
        const e = part.indexOf('}', j);
        t = part.slice(j + 5, e);
        dot = true;
        j = e + 1;
      } else if (part[j] === '{') {
        const e = part.indexOf('}', j);
        t = part.slice(j + 1, e);
        j = e + 1;
      } else {
        t = [...part.slice(j)][0];
        j += t.length;
      }
      if (t.startsWith('\\rm ')) { t = t.slice(4); rm = true; }
      if (t.startsWith('\\bf ')) { t = t.slice(4); rm = true; bf = true; }
      for (const ch of [...t]) runs.push({ t: ch, math: true, lvl, dot, rm, bf });
    }
  });
  return runs;
}
const isLetter = ch => /[A-Za-zͰ-Ͽ]/.test(ch);

function layout(ctx, s, o) {
  const size = o.size || 13;
  const msize = o.msize || Math.round(size * 1.18);
  const runs = parse(s).map(r => {
    let font, dy = 0;
    if (!r.math) font = `${o.italic ? 'italic ' : ''}${o.weight || 400} ${size}px ${FONTS.sans}`;
    else {
      const sz = r.lvl ? msize * 0.7 : msize;
      font = `${isLetter(r.t) && !r.rm ? 'italic ' : ''}${r.bf ? 700 : 400} ${sz}px ${FONTS.serif}`;
      dy = r.lvl < 0 ? msize * 0.24 : r.lvl > 0 ? -msize * 0.36 : 0;
    }
    ctx.font = font;
    return { ...r, font, dy, w: ctx.measureText(r.t).width, sz: r.lvl ? msize * 0.7 : msize };
  });
  return { runs, w: runs.reduce((a, r) => a + r.w, 0), size, msize };
}

export function measureRich(ctx, s, o = {}) { return layout(ctx, s, o).w; }

// disegna l'etichetta; o: {size, msize, color, align:'left'|'center'|'right', mid:true (centro verticale), halo, italic, weight}
export function drawRich(ctx, s, x, y, o = {}) {
  const L = layout(ctx, s, o);
  let x0 = o.align === 'center' ? x - L.w / 2 : o.align === 'right' ? x - L.w : x;
  const y0 = o.mid ? y + L.size * 0.36 : y;
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = o.color || '#222';
  for (const r of L.runs) {
    ctx.font = r.font;
    if (o.halo) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = o.halo;
      ctx.strokeStyle = o.haloColor || 'rgba(255,255,255,.92)';
      ctx.strokeText(r.t, x0, y0 + r.dy);
    }
    ctx.fillText(r.t, x0, y0 + r.dy);
    if (r.dot) {
      ctx.beginPath();
      ctx.arc(x0 + r.w * 0.6, y0 + r.dy - r.sz * 0.62, r.sz * 0.075, 0, Math.PI * 2);
      ctx.fill();
    }
    x0 += r.w;
  }
  ctx.restore();
  return L.w;
}

// --- grafico con riquadro (style 'frame', come Plot[..., Frame -> True]) o con assi ('axes')
export class Plot2D {
  constructor(o) { this.o = Object.assign({ style: 'frame', xLabels: true, yLabels: true, nx: 7, ny: 4 }, o); }
  X(v) { const { rect: r, x } = this.o; return r.x + (v - x[0]) / (x[1] - x[0]) * r.w; }
  Y(v) { const { rect: r, y } = this.o; return r.y + r.h - (v - y[0]) / (y[1] - y[0]) * r.h; }

  frame(ctx) {
    const o = this.o, r = o.rect;
    const xt = o.xTicks || niceTicks(o.x[0], o.x[1], o.nx);
    const yt = o.yTicks || niceTicks(o.y[0], o.y[1], o.ny);
    const ink = '#3a3a3a', tick = '#4a4a4a';
    const px = v => Math.round(v) + 0.5;
    ctx.save();
    ctx.lineWidth = 1;
    if (o.grid || o.style === 'axes') {
      ctx.strokeStyle = '#e9e9e9';
      ctx.beginPath();
      for (const v of xt.vals) { ctx.moveTo(px(this.X(v)), r.y); ctx.lineTo(px(this.X(v)), r.y + r.h); }
      for (const v of yt.vals) { ctx.moveTo(r.x, px(this.Y(v))); ctx.lineTo(r.x + r.w, px(this.Y(v))); }
      ctx.stroke();
    }
    ctx.strokeStyle = ink;
    ctx.beginPath();
    if (o.style === 'frame') ctx.rect(px(r.x), px(r.y), Math.round(r.w), Math.round(r.h));
    else {
      const y0 = o.y[0] <= 0 && o.y[1] >= 0 ? this.Y(0) : r.y + r.h;
      ctx.moveTo(r.x, px(y0)); ctx.lineTo(r.x + r.w, px(y0));
      ctx.moveTo(px(r.x), r.y); ctx.lineTo(px(r.x), r.y + r.h);
    }
    ctx.stroke();
    ctx.strokeStyle = tick;
    ctx.beginPath();
    const T = 6, t = 3;
    const sub = (ts, f) => {
      const ms = ts.step / ts.minor;
      const a = ts.vals[0] - ts.step, b = ts.vals[ts.vals.length - 1] + ts.step;
      for (let v = a; v <= b + 1e-9; v += ms) {
        const major = Math.abs(v / ts.step - Math.round(v / ts.step)) < 1e-6;
        f(v, major ? T : t);
      }
    };
    if (o.style === 'frame') {
      sub(xt, (v, L) => {
        if (v < o.x[0] - 1e-9 || v > o.x[1] + 1e-9) return;
        const X = px(this.X(v));
        ctx.moveTo(X, r.y + r.h); ctx.lineTo(X, r.y + r.h - L);
        ctx.moveTo(X, r.y); ctx.lineTo(X, r.y + L);
      });
      sub(yt, (v, L) => {
        if (v < o.y[0] - 1e-9 || v > o.y[1] + 1e-9) return;
        const Y = px(this.Y(v));
        ctx.moveTo(r.x, Y); ctx.lineTo(r.x + L, Y);
        ctx.moveTo(r.x + r.w, Y); ctx.lineTo(r.x + r.w - L, Y);
      });
    } else {
      const y0 = o.y[0] <= 0 && o.y[1] >= 0 ? this.Y(0) : r.y + r.h;
      for (const v of xt.vals) { const X = px(this.X(v)); ctx.moveTo(X, y0); ctx.lineTo(X, y0 + 4); }
      for (const v of yt.vals) { const Y = px(this.Y(v)); ctx.moveTo(r.x, Y); ctx.lineTo(r.x - 4, Y); }
    }
    ctx.stroke();
    ctx.fillStyle = '#2a2a2a';
    ctx.font = `400 12px ${FONTS.sans}`;
    if (o.xLabels) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const yb = o.style === 'frame' || !(o.y[0] <= 0 && o.y[1] >= 0) ? r.y + r.h + 5 : this.Y(0) + 6;
      for (const v of xt.vals) ctx.fillText((o.xFmt || (u => fmtTick(u, xt)))(v), this.X(v), yb);
    }
    if (o.yLabels) {
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (const v of yt.vals) ctx.fillText((o.yFmt || (u => fmtTick(u, yt)))(v), r.x - 6, this.Y(v));
    }
    ctx.restore();
    if (o.yLabel) {
      ctx.save();
      ctx.translate(r.x - (o.yLabelGap || 40), r.y + r.h / 2);
      ctx.rotate(-Math.PI / 2);
      drawRich(ctx, o.yLabel, 0, 0, { align: 'center', mid: true, size: 13, color: '#222' });
      ctx.restore();
    }
    if (o.xLabel) drawRich(ctx, o.xLabel, r.x + r.w / 2, r.y + r.h + 32, { align: 'center', size: 13, color: '#222' });
  }

  clip(ctx) {
    const r = this.o.rect;
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    ctx.clip();
  }

  line(ctx, xs, ys, { color = '#5E81B5', width = 2.2, dash = null, n } = {}) {
    const m = n ?? xs.length;
    this.clip(ctx);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.setLineDash(dash || []);
    ctx.beginPath();
    for (let i = 0; i < m; i++) {
      const X = this.X(xs[i]), Y = this.Y(ys[i]);
      if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // curva fitta: quando i punti sono molti più dei pixel, per ogni colonna si tracciano
  // il primo valore, gli estremi e l'ultimo, sicché le ondulazioni strette non si perdono
  lineDense(ctx, xs, ys, { color = '#5E81B5', width = 2.2, n } = {}) {
    const m = n ?? xs.length, r = this.o.rect;
    if (m < 3 * r.w) return this.line(ctx, xs, ys, { color, width, n: m });
    this.clip(ctx);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.setLineDash([]);
    ctx.beginPath();
    let col = null, lo = 0, hi = 0, iLo = 0, iHi = 0, last = 0, started = false;
    const flush = () => {
      if (col == null) return;
      const X = col + 0.5, a = iLo < iHi ? lo : hi, b = iLo < iHi ? hi : lo;
      if (!started) { ctx.moveTo(X, this.Y(a)); started = true; } else ctx.lineTo(X, this.Y(a));
      ctx.lineTo(X, this.Y(b));
      ctx.lineTo(X, this.Y(last));
    };
    for (let i = 0; i < m; i++) {
      const c = Math.floor(this.X(xs[i]) * 2) / 2, y = ys[i];
      if (c !== col) { flush(); col = c; lo = hi = y; iLo = iHi = i; }
      if (y < lo) { lo = y; iLo = i; }
      if (y > hi) { hi = y; iHi = i; }
      last = y;
    }
    flush();
    ctx.stroke();
    ctx.restore();
  }

  // riempie fra la curva e il livello base, solo dove la curva sta sopra (above) o sotto
  fillTo(ctx, xs, ys, base, { color = 'rgba(235,98,53,.22)', above = true, n } = {}) {
    const m = n ?? xs.length;
    this.clip(ctx);
    ctx.fillStyle = color;
    ctx.beginPath();
    let open = false;
    for (let i = 0; i < m; i++) {
      const inside = above ? ys[i] > base : ys[i] < base;
      if (inside && !open) { ctx.moveTo(this.X(xs[i]), this.Y(base)); open = true; }
      if (inside) ctx.lineTo(this.X(xs[i]), this.Y(ys[i]));
      if ((!inside || i === m - 1) && open) { ctx.lineTo(this.X(xs[Math.max(0, inside ? i : i - 1)]), this.Y(base)); ctx.closePath(); open = false; }
    }
    ctx.fill();
    ctx.restore();
  }

  hline(ctx, y, { color = '#888', width = 1.2, dash = [6, 4] } = {}) {
    const r = this.o.rect;
    this.clip(ctx);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash || []);
    ctx.beginPath();
    ctx.moveTo(r.x, this.Y(y));
    ctx.lineTo(r.x + r.w, this.Y(y));
    ctx.stroke();
    ctx.restore();
  }

  dot(ctx, x, y, { color = '#c62828', r = 4.5, ring = '#fff' } = {}) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = ring;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(this.X(x), this.Y(y), r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  arrowUp(ctx, x, y0, y1, { color = '#5E81B5', width = 2.2 } = {}) {
    const X = this.X(x), A = this.Y(y0), B = Math.max(this.o.rect.y + 4, this.Y(y1));
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(X, A);
    ctx.lineTo(X, B + 7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(X, B);
    ctx.lineTo(X - 4.5, B + 9);
    ctx.lineTo(X + 4.5, B + 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

// freccia fra due punti in pixel: per le annotazioni che indicano un punto della curva
export function arrow(ctx, x0, y0, x1, y1, { color = '#333', width = 1.4, head = 7 } = {}) {
  const d = Math.hypot(x1 - x0, y1 - y0);
  if (d < head + 2) return;
  const ux = (x1 - x0) / d, uy = (y1 - y0) / d;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1 - ux * head * 0.8, y1 - uy * head * 0.8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - ux * head - uy * head * 0.42, y1 - uy * head + ux * head * 0.42);
  ctx.lineTo(x1 - ux * head + uy * head * 0.42, y1 - uy * head - ux * head * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// prepara un canvas alla risoluzione del dispositivo (o a una scala data, per l'esportazione)
export function sizeCanvas(c, w, h, scale) {
  const s = scale || Math.min(window.devicePixelRatio || 1, 2);
  c.width = Math.round(w * s);
  c.height = Math.round(h * s);
  c.style.height = `${h}px`;
  const ctx = c.getContext('2d');
  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return ctx;
}
