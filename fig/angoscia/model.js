// Modello della figura «angoscia» (libro: §4.5, Figura 7).
// La (3) con l'afflusso Q(t) al posto di Q_fonte e senza forzamento:
//   τ'' = −ω0² τ − γ τ' + Q(t)
// Parametri della figura del libro (ricostruiti dai numeri stampati): ω0 = 0,4; γ = 3; soglia 0,5;
// afflusso breve: quantità 5,4 in 0,9; afflusso lungo: rampa su 12; segnale: fondo 0,6 e impulso 1,2 a t = 4.

export const W0 = 0.4, T0 = 1, T1 = 4, Q0 = 0.6;

// p: {src: 'exc'|'ego', prof: 'rect'|'ramp', q, T, g}
export function Qof(p, t) {
  if (p.src === 'ego') return Q0;
  if (t < T0 || t > T0 + p.T) return 0;
  return p.prof === 'ramp' ? 2 * p.q / (p.T * p.T) * (t - T0) : p.q / p.T;
}

// integrazione RK4 con i passi spezzati sugli istanti di discontinuità; l'impulso è un salto di τ' pari a q
export function simulate(p, tEnd = 14, dt = 0.002) {
  const ev = (p.src === 'ego' ? [T1] : [T0, T0 + p.T]).filter(e => e > 0 && e < tEnd);
  const t = [0], x = [0], v = [0];
  let tc = 0, xc = 0, vc = 0, jumped = false;
  const w2 = W0 * W0, g = p.g;
  while (tc < tEnd - 1e-12) {
    let h = Math.min(dt, tEnd - tc);
    for (const e of ev) if (tc < e - 1e-12 && tc + h > e) h = e - tc;
    const a = tc, b = tc + h, eps = Math.min(1e-9, h * 1e-3);
    const Q = s => Qof(p, Math.min(b - eps, Math.max(a + eps, s)));
    const f = (s, X, Vv) => -w2 * X - g * Vv + Q(s);
    const k1x = vc, k1v = f(a, xc, vc);
    const k2x = vc + h / 2 * k1v, k2v = f(a + h / 2, xc + h / 2 * k1x, vc + h / 2 * k1v);
    const k3x = vc + h / 2 * k2v, k3v = f(a + h / 2, xc + h / 2 * k2x, vc + h / 2 * k2v);
    const k4x = vc + h * k3v, k4v = f(b, xc + h * k3x, vc + h * k3v);
    xc += h / 6 * (k1x + 2 * k2x + 2 * k3x + k4x);
    vc += h / 6 * (k1v + 2 * k2v + 2 * k3v + k4v);
    tc = b;
    t.push(tc); x.push(xc); v.push(vc);
    if (p.src === 'ego' && !jumped && Math.abs(tc - T1) < 1e-9) {
      jumped = true;
      vc += p.q;
      t.push(tc); x.push(xc); v.push(vc);
    }
  }
  return { t, x, v };
}

export function metrics(sim, thr) {
  const { t, x, v } = sim;
  let peak = -Infinity, tPeak = 0, above = 0, xmax = 0;
  for (let i = 0; i < t.length; i++) {
    if (v[i] > peak) { peak = v[i]; tPeak = t[i]; }
    if (x[i] > xmax) xmax = x[i];
    if (i) {
      const dt = t[i] - t[i - 1];
      if (dt <= 0) continue;
      const a = v[i - 1] - thr, b = v[i] - thr;
      if (a > 0 && b > 0) above += dt;
      else if (a > 0 || b > 0) above += dt * Math.max(a, b) / (Math.abs(a) + Math.abs(b));
    }
  }
  return { peak, tPeak, above, xmax };
}
