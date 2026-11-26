// Il quadro comune alle due figure del piacere (Figure 4 e 5 del libro): la tensione e il piacere
// in un solo riquadro, come nelle figure a stampa, con la legenda, le tre scritte che indicano
// il crescendo del Vorlust, l'Endlust e la Befriedigung, la sonda che legge i valori sotto il puntatore
// e la riproduzione del decorso nel tempo.
import { Plot2D, drawRich, measureRich, sizeCanvas, arrow } from '../../assets/ffm-2d.js';
import { tr, fmtSig, onLang } from '../../assets/ffm-ui.js';
import { MMA } from '../../assets/ffm-colors.js';

// A e B: tavolozza di Mathematica; C: i colori delle figure del libro
export const PAL = {
  A: { tau: MMA[3], p: MMA[2], tauInk: '#c2451c', pInk: '#5f7a12', aux: '#6f6f6f' },
  C: { tau: '#d62728', p: '#2ca02c', tauInk: '#d62728', pInk: '#2e7d32', aux: '#6f6f6f' }
};
PAL.B = PAL.A;

export const LBL = {
  vorlust: { it: 'crescendo del Vorlust', en: 'crescendo of the Vorlust' },
  endlust: { it: 'Endlust', en: 'Endlust' },
  befr: { it: 'Befriedigung', en: 'Befriedigung' },
  replay: { it: 'Riproduci il decorso nel tempo', en: 'Replay the time course' },
  hover: { it: 'passa il puntatore sul grafico per leggere i valori', en: 'move the pointer over the graph to read the values' },
  touch: { it: 'tocca il grafico per leggere i valori', en: 'touch the graph to read the values' },
  labels: { it: 'scritte', en: 'labels' }
};

// Il fattore con cui il piacere è disegnato quando, sulla scala della tensione, uscirebbe dal riquadro:
// il più grande fra 1, 1/2, 1/5, 1/10… che lo tiene dentro. La legenda lo dichiara.
export function fitFactor(pMax, top) {
  if (!(pMax > top)) return 1;
  for (const d of [2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000]) if (pMax / d <= 0.97 * top) return 1 / d;
  return 1e-5;
}
// Ingrandimento: il più grande fra 1, 2, 5, 10… che tiene il valore dato entro la frazione data dell'asse.
export function magnify(value, top, frac = 0.3) {
  if (!(value > 0)) return 1;
  let k = 1;
  for (const c of [2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]) if (c * value <= frac * top) k = c;
  return k;
}
const factorLabel = k => (k === 1 ? '$p(t)$' : k > 1 ? `${k} × $p(t)$` : `$p(t)$ / ${Math.round(1 / k)}`);

// indice dell'ultimo punto con ascissa non maggiore di t
export function indexAt(ts, t) {
  let a = 0, b = ts.length - 1;
  if (t <= ts[0]) return 0;
  if (t >= ts[b]) return b;
  while (b - a > 1) { const c = (a + b) >> 1; if (ts[c] <= t) a = c; else b = c; }
  return a;
}

const coarse = () => !!window.matchMedia?.('(pointer: coarse)').matches;

/**
 * m: il pannello Manipulate; o.compute(): i dati correnti
 *   { t, tau, p, x: [0, xmax], y: [ymin, ymax], ny, pScale,
 *     marks: {vorlust: {t, v}, endlust: {t, v}, befr: {t, v}}  (punti indicati dalle tre scritte),
 *     probe(t) -> {tau, dtau, p}, under(ctx, plot, pal, tEnd), over(ctx, plot, pal, tEnd) }
 * o.variant(): 'A' | 'B' | 'C'; o.labels(): se disegnare le scritte; o.onProbe(valori | null, dati)
 */
export function createPanel(m, o) {
  const cv = document.createElement('canvas');
  cv.className = 'ffm-2dc';
  cv.style.touchAction = 'pan-y';
  m.graphics.appendChild(cv);
  let tNow = null, probeT = null, playBtn = null, last = null, plotNow = null;
  const heightFor = W => Math.round(Math.min(540, Math.max(290, W * 0.53)));
  const pal = () => PAL[o.variant()] || PAL.A;

  function draw(ctx, W, H, D, clean) {
    const P = pal(), v = o.variant(), small = W < 520;
    const L = small ? 44 : 56, R = small ? 10 : 16, T = 28, B = 46;   // sopra il riquadro, la striscia della lettura al puntatore
    const rect = { x: L, y: T, w: W - L - R, h: H - T - B };
    const plot = new Plot2D({ rect, x: D.x, y: D.y, style: v === 'B' ? 'axes' : 'frame', grid: v !== 'A', nx: small ? 4 : 6, ny: D.ny || 5, xLabel: '$t$' });
    plot.frame(ctx);
    const n = tNow == null ? D.t.length : indexAt(D.t, tNow) + 1;
    const tEnd = tNow == null ? D.x[1] : tNow;
    D.under?.(ctx, plot, P, tEnd);
    const k = D.pScale || 1;
    const ps = k === 1 ? D.p : D.p.map(q => q * k);
    plot.lineDense(ctx, D.t, ps, { color: P.p, width: 1.7, n });
    plot.lineDense(ctx, D.t, D.tau, { color: P.tau, width: 3, n });
    D.over?.(ctx, plot, P, tEnd);

    // le tre scritte, dove le mette la figura del libro: a sinistra del punto indicato le due del piacere, a destra quella del crollo
    if (o.labels() && tNow == null) {
      const size = small ? 11.5 : 13.5;
      const inside = (X, Y) => X >= rect.x && X <= rect.x + rect.w && Y >= rect.y && Y <= rect.y + rect.h;
      const note = (text, tx, ty, ink, side, gap, up, from) => {
        if (!inside(tx, ty)) return;
        const w = measureRich(ctx, text, { size, italic: true });
        let x0 = side === 'left' ? tx - gap - w : tx + gap;
        x0 = Math.min(rect.x + rect.w - 6 - w, Math.max(rect.x + 6, x0));
        const y0 = Math.min(rect.y + rect.h - 8, Math.max(rect.y + size + 4, ty - up));
        const ax = from > 1 ? x0 + w + 3 : x0 + w * from, ay = y0 + (from > 1 ? 1 : 6);
        arrow(ctx, ax, ay, tx, ty, { color: ink, width: 1.3, head: 7 });
        drawRich(ctx, text, x0, y0, { size, italic: true, color: ink, halo: 4 });
      };
      const M = D.marks || {};
      if (M.vorlust) note(tr(LBL.vorlust), plot.X(M.vorlust.t) - 3, plot.Y(M.vorlust.v * k) - 4, P.pInk, 'left', rect.w * 0.01, rect.h * 0.115, 0.62);
      if (M.endlust) note(tr(LBL.endlust), plot.X(M.endlust.t) - 5, plot.Y(M.endlust.v * k), P.pInk, 'left', rect.w * 0.05, rect.h * 0.07, 2);
      if (M.befr) note(tr(LBL.befr), plot.X(M.befr.t) + 6, plot.Y(M.befr.v), P.tauInk, 'right', rect.w * 0.08, rect.h * 0.14, 0.28);
    }

    // legenda, in alto a destra come nelle figure del libro
    const fs = small ? 12.5 : 14, items = [['$\\tau(t)$', P.tau, 3], [factorLabel(k), P.p, 1.7]];
    const lw = Math.max(...items.map(it => measureRich(ctx, it[0], { size: fs }))) + (small ? 44 : 54), lh = items.length * 22 + 8;
    const lx = rect.x + rect.w - lw - 8, ly = rect.y + 8;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.strokeStyle = '#cfcfcf';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.rect(Math.round(lx) + 0.5, Math.round(ly) + 0.5, Math.round(lw), lh);
    ctx.fill();
    ctx.stroke();
    items.forEach(([txt, col, wd], i) => {
      const y = ly + 15 + i * 22;
      ctx.strokeStyle = col;
      ctx.lineWidth = wd;
      ctx.beginPath();
      ctx.moveTo(lx + 9, y);
      ctx.lineTo(lx + (small ? 28 : 37), y);
      ctx.stroke();
      drawRich(ctx, txt, lx + (small ? 35 : 45), y, { size: fs, mid: true, color: '#222' });
    });
    ctx.restore();

    // la sonda: una linea verticale all'istante letto, con i due punti sulle curve
    const tp = tNow ?? (clean ? null : probeT);
    if (tp != null && tp >= D.x[0] && tp <= D.x[1]) {
      const q = D.probe(tp), X = Math.round(plot.X(tp)) + 0.5;
      ctx.save();
      ctx.strokeStyle = 'rgba(0,0,0,.38)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(X, rect.y + 1);
      ctx.lineTo(X, rect.y + rect.h - 1);
      ctx.stroke();
      ctx.restore();
      if (q.p * k <= D.y[1]) plot.dot(ctx, tp, q.p * k, { color: P.p, r: 4 });
      plot.dot(ctx, tp, q.tau, { color: P.tau, r: 4.5 });
      // la lettura: istante, tensione e sua velocità, piacere
      const size = small ? 11.5 : 13, gap = small ? 9 : 14;
      const parts = [[`$t$ = ${fmtSig(tp, 4)}`, '#333'], [`$\\tau$ = ${fmtSig(q.tau, 3)}`, P.tauInk], [`$\\dot{\\tau}$ = ${fmtSig(q.dtau, 3)}`, P.tauInk], [`$p$ = ${fmtSig(q.p, 3)}`, P.pInk]];
      const ws = parts.map(([txt]) => measureRich(ctx, txt, { size })), tot = ws.reduce((u, w) => u + w, 0) + gap * (parts.length - 1);
      let x = Math.min(rect.x + rect.w - tot, Math.max(rect.x, X - tot / 2));
      parts.forEach(([txt, col], i) => { drawRich(ctx, txt, x, rect.y - 9, { size, color: col }); x += ws[i] + gap; });
    } else if (!clean) {
      drawRich(ctx, tr(coarse() ? LBL.touch : LBL.hover), rect.x + 1, rect.y - 9, { size: small ? 11.5 : 12.5, italic: true, color: '#8f8f8f' });
    }
    return plot;
  }

  function redraw() {
    const W = cv.clientWidth || m.graphics.clientWidth || 700, H = heightFor(W);
    last = o.compute();
    plotNow = draw(sizeCanvas(cv, W, H), W, H, last);
    const tp = tNow ?? probeT;
    cv.dataset.probe = tp == null ? '' : tp.toFixed(3);       // l'istante letto, per le prove automatiche
    o.onProbe?.(tp != null && tp >= last.x[0] && tp <= last.x[1] ? { t: tp, ...last.probe(tp) } : null, last);
  }
  new ResizeObserver(() => redraw()).observe(m.graphics);
  onLang(() => redraw());

  // la sonda segue il puntatore sul riquadro
  const pick = e => {
    if (!plotNow || tNow != null) return;
    const b = cv.getBoundingClientRect(), r = plotNow.o.rect, X = e.clientX - b.left, Y = e.clientY - b.top;
    const t = plotNow.o.x[0] + (X - r.x) / r.w * (plotNow.o.x[1] - plotNow.o.x[0]);
    const nt = X >= r.x && X <= r.x + r.w && Y >= r.y - 6 && Y <= r.y + r.h + 6 ? t : null;
    if (nt === probeT) return;
    probeT = nt;
    redraw();
  };
  cv.addEventListener('pointermove', pick);
  cv.addEventListener('pointerdown', pick);
  cv.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch' && probeT != null) { probeT = null; redraw(); } });

  function toggleReplay(btn) {
    playBtn = btn || playBtn;
    if (tNow != null) { tNow = null; redraw(); return false; }
    const t0 = performance.now(), dur = 7000;
    const step = now => {
      if (tNow == null) return;
      const D = last || o.compute();
      tNow = Math.min(D.x[1], D.x[0] + Math.max(0, now - t0) / dur * (D.x[1] - D.x[0]));
      redraw();
      if (tNow < D.x[1]) requestAnimationFrame(step);
      else { tNow = null; redraw(); playBtn?.setAttribute('aria-pressed', 'false'); }
    };
    tNow = 0;
    probeT = null;
    requestAnimationFrame(step);
    return true;
  }

  function exportImage() {
    const W = cv.clientWidth || 700, H = heightFor(W), c = document.createElement('canvas');
    const ctx = sizeCanvas(c, W, H, 3);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);
    const keep = tNow;
    tNow = null;
    draw(ctx, W, H, o.compute(), true);
    tNow = keep;
    return c;
  }

  return {
    cv, redraw, toggleReplay, exportImage,
    get replaying() { return tNow != null; },
    get probing() { return probeT; },
    setProbe(t) { probeT = t; redraw(); }
  };
}
