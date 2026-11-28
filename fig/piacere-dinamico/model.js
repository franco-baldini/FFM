// Modello della figura «piacere-dinamico» — libro: §4.3, eq. (3), Figura 5.
//   τ̈ = −ω0² τ − γ τ̇ + Q_fonte + α sin(ω_F t),  dalla quiete: τ(0) = 0, τ̇(0) = 0
// La (3) è lineare, e qui è risolta in forma chiusa; il controllo in Python la integra numericamente.
// La Befriedigung non viene dalla (3): è imposta dall'esterno, all'incontro con l'oggetto.

// Parametri del disegno del libro (il libro li dichiara illustrativi; dalla v117 la didascalia della Figura 5
// ne dà i valori). Il forzamento ha periodo 13,7,
// cioè ω_F = 2π/13,7 ≈ 0,4586, e ampiezza pari all'eccitazione somatica (α = Q_fonte): è la condizione
// delle note al §4.3 perché la tensione non scenda sotto lo zero. La figura a stampa è disegnata
// con gli stessi numeri da tools/stampa/figura5.py.
export const BOOK = { w0: 0.05, g: 0.2, Q: 0.065, a: 0.065, wF: 2 * Math.PI / 13.7 };
export const K3 = 0.76, K4 = 0.145;      // coefficienti della (2) nel disegno, gli stessi della Figura 4
export const COLLAPSE = 0.6;             // durata del crollo in unità di 1/ω0: 12 unità di tempo nel disegno
export const YTOP = 1.0305;              // cima dell'asse rispetto al massimo della tensione: 25,5 nel disegno

// eq. (2): p = −k3 (1 + k4 τ) τ̇ · Θ(−τ̇)
export const pleasure = (tau, dtau) => (dtau < 0 ? -K3 * (1 + K4 * tau) * dtau : 0);

// Soluzione esatta della (3). Restituisce tau(t), dtau(t) e le grandezze che il §4.3 nomina.
export function solve(P) {
  const { w0, g, Q, a, wF } = P;
  const tinf = Q / (w0 * w0);                       // asintoto dell'inviluppo: Q_fonte/ω0²
  const den = (w0 * w0 - wF * wF) ** 2 + (g * wF) ** 2;
  const C = a * (w0 * w0 - wF * wF) / den;          // risposta stazionaria al forzamento: C sin + D cos
  const D = -a * g * wF / den;
  const disc = g * g - 4 * w0 * w0;
  // la parte transitoria per dati iniziali (y, v): coppia [funzione, derivata]
  let mk, rate, fast = null, wd = null;
  if (disc > 1e-12) {
    const s = Math.sqrt(disc), r1 = (-g + s) / 2, r2 = (-g - s) / 2;
    mk = (y, v) => { const c1 = (v - r2 * y) / (r1 - r2), c2 = y - c1; return [t => c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t), t => c1 * r1 * Math.exp(r1 * t) + c2 * r2 * Math.exp(r2 * t)]; };
    rate = -r1; fast = -r2;
  } else if (disc < -1e-12) {
    const h = g / 2;
    wd = Math.sqrt(-disc) / 2;
    mk = (y, v) => { const b = (v + h * y) / wd; return [t => Math.exp(-h * t) * (y * Math.cos(wd * t) + b * Math.sin(wd * t)), t => Math.exp(-h * t) * ((b * wd - h * y) * Math.cos(wd * t) - (y * wd + h * b) * Math.sin(wd * t))]; };
    rate = h;
  } else {
    const h = g / 2;
    mk = (y, v) => { const b = v + h * y; return [t => Math.exp(-h * t) * (y + b * t), t => Math.exp(-h * t) * (b - h * (y + b * t))]; };
    rate = h;
  }
  const [hom, dhom] = mk(-tinf - D, -C * wF);       // perché τ(0) = 0 e τ̇(0) = 0
  const tau = t => tinf + C * Math.sin(wF * t) + D * Math.cos(wF * t) + hom(t);
  const dtau = t => C * wF * Math.cos(wF * t) - D * wF * Math.sin(wF * t) + dhom(t);
  const ddtau = t => -w0 * w0 * tau(t) - g * dtau(t) + Q + a * Math.sin(wF * t);
  // l'inviluppo: la stessa equazione senza forzamento
  const [eh, deh] = mk(-tinf, 0);
  const envelope = t => tinf + eh(t), denvelope = t => deh(t);
  return {
    tau, dtau, ddtau, envelope, denvelope, tinf, rate, fast, wd,
    critical: 2 * w0,                                // smorzamento critico
    zeta: g / (2 * w0),                              // viscosità in unità dello smorzamento critico
    vLimit: Q / g,                                   // velocità limite nel regime sovrasmorzato
    tChar: g / (w0 * w0),                            // tempo con cui il richiamo rallenta la salita
    amp: a / Math.sqrt(den),                         // ampiezza delle ondulazioni a regime
    vOsc: a * wF / Math.sqrt(den)                    // velocità con cui oscillano
  };
}

// Orizzonte entro cui cercare l'istante in cui la tensione raggiunge la frazione f dell'asintoto
function horizon(P, S, f) {
  const TF = 2 * Math.PI / P.wF;
  if (S.wd) return Math.PI / S.wd + 2 * TF;                     // sottosmorzato: prima del primo massimo dell'inviluppo
  const s1 = S.rate, s2 = S.fast ?? s1;
  const k = s2 > s1 * (1 + 1e-9) ? s2 / (s2 - s1) : 1 + Math.log(1 / (1 - f));
  return Math.log(Math.max(1.01, k) / (1 - f)) / s1 * 1.05 + 3 * TF + 2 / s2;
}

// massimo di una funzione a una sola gobba su [lo, hi], per sezione aurea
const peak = (fn, lo, hi, n = 40) => {
  const r = (Math.sqrt(5) - 1) / 2;
  let a = hi - r * (hi - lo), b = lo + r * (hi - lo), fa = fn(a), fb = fn(b);
  for (let k = 0; k < n; k++) {
    if (fa < fb) { lo = a; a = b; fa = fb; b = lo + r * (hi - lo); fb = fn(b); } else { hi = b; b = a; fb = fa; a = hi - r * (hi - lo); fa = fn(a); }
  }
  const x = (lo + hi) / 2;
  return [x, fn(x)];
};

const bisect = (fn, lo, hi, n = 48) => {
  let flo = fn(lo);
  for (let k = 0; k < n; k++) { const mid = (lo + hi) / 2, fm = fn(mid); if ((fm < 0) === (flo < 0)) { lo = mid; flo = fm; } else hi = mid; }
  return (lo + hi) / 2;
};

/**
 * Il decorso completo: la salita secondo la (3) finché la tensione raggiunge la frazione f dell'asintoto,
 * poi la Befriedigung imposta: crollo lineare fino a zero.
 * Restituisce la polilinea (t, tau, dtau, p), l'istante dell'incontro e le cadute della salita.
 */
export function course(P, f = 0.95, maxPts = 220000) {
  const S = solve(P), TF = 2 * Math.PI / P.wF, target = f * S.tinf;
  let H = horizon(P, S, f), tB = null, t = [], tau = [], dtau = [], dt = 0;
  for (let tries = 0; tries < 6 && tB == null; tries++) {
    dt = Math.max(Math.min(TF / 64, H / 2400), H / maxPts);
    const n = Math.ceil(H / dt);
    t = new Array(n + 1); tau = new Array(n + 1); dtau = new Array(n + 1);
    let hit = -1;
    for (let i = 0; i <= n; i++) {
      const x = i * dt;
      t[i] = x; tau[i] = S.tau(x); dtau[i] = S.dtau(x);
      if (i > 0 && tau[i] >= target) { hit = i; break; }
    }
    if (hit > 0) {
      tB = bisect(x => S.tau(x) - target, t[hit - 1], t[hit]);
      t.length = hit; tau.length = hit; dtau.length = hit;
      t.push(tB); tau.push(S.tau(tB)); dtau.push(S.dtau(tB));
    } else H *= 1.6;
  }
  if (tB == null) tB = t[t.length - 1];
  const tauB = tau[tau.length - 1], nClimb = t.length;

  // Le cadute della salita: i tratti in cui la tensione scende. Una caduta più breve del passo
  // di campionamento non lascia punti a velocità negativa: la si cerca nel minimo della velocità.
  const eps = 1e-9 * (S.vLimit + S.vOsc + 1e-300);
  const near = S.vOsc * (P.wF * dt) ** 2 + 4 * eps;
  const dd = i => -P.w0 * P.w0 * tau[i] - P.g * dtau[i] + P.Q + P.a * Math.sin(P.wF * t[i]);
  const falls = [];
  let open = -1, tauMin = 0, tauMax = 0, ddPrev = dd(0);
  for (let i = 0; i < nClimb; i++) {
    if (tau[i] < tauMin) tauMin = tau[i];
    if (tau[i] > tauMax) tauMax = tau[i];
    const neg = dtau[i] < -eps;
    if (neg && open < 0) open = i;
    if (!neg && open >= 0) { falls.push({ i0: open, i1: i - 1 }); open = -1; }
    if (i > 0) {
      const ddNow = dd(i);
      if (!neg && dtau[i - 1] >= -eps && ddPrev < 0 && ddNow >= 0 && Math.min(dtau[i - 1], dtau[i]) < near) {
        const tm = bisect(S.ddtau, t[i - 1], t[i], 40), vm = S.dtau(tm);
        if (vm < -eps) falls.push({ hidden: true, tm, vm, taum: S.tau(tm) });
      }
      ddPrev = ddNow;
    }
  }
  if (open >= 0) falls.push({ i0: open, i1: nClimb - 1 });

  // la Befriedigung: crollo lineare, poi quiete
  const dur = COLLAPSE / P.w0, xmax = 1.5 * Math.max(tB, 10 / P.w0);
  t.push(tB, tB + dur, tB + dur, xmax);
  tau.push(tauB, 0, 0, 0);
  dtau.push(-tauB / dur, -tauB / dur, 0, 0);
  const p = new Array(t.length);
  for (let i = 0; i < t.length; i++) p[i] = pleasure(tau[i], dtau[i]);
  const pulses = falls.map(fl => {
    if (fl.hidden) return { t0: fl.tm, t1: fl.tm, tMax: fl.tm, pMax: pleasure(fl.taum, fl.vm) };
    let im = fl.i0;
    for (let i = fl.i0; i <= fl.i1; i++) if (p[i] > p[im]) im = i;
    return { t0: t[fl.i0], t1: t[fl.i1], tMax: t[im], pMax: p[im], i0: fl.i0, im };
  });
  // I valori campionati stanno un poco sotto la cima vera: la si cerca sulla soluzione esatta,
  // per tutti i pulsi se sono pochi, altrimenti per i maggiori.
  const exactP = x => pleasure(S.tau(x), S.dtau(x));
  const order = pulses.map((q, k) => k).filter(k => pulses[k].im != null);
  if (order.length > 400) order.sort((u, w) => pulses[w].pMax - pulses[u].pMax).splice(8);
  for (const k of order) {
    const q = pulses[k];
    const [x, v] = peak(exactP, t[Math.max(0, q.im - 1)], t[Math.min(nClimb - 1, q.im + 1)]);
    if (v > q.pMax) { q.tMax = x; q.pMax = v; }
  }
  // l'inizio esatto della prima caduta: dove la velocità si annulla
  const q0 = pulses[0];
  if (q0 && q0.i0 > 0 && dtau[q0.i0 - 1] >= 0) q0.t0 = bisect(S.dtau, t[q0.i0 - 1], t[q0.i0]);
  let vorMax = 0;
  for (const q of pulses) { if (q.pMax > vorMax) vorMax = q.pMax; delete q.i0; delete q.im; }
  return {
    S, t, tau, dtau, p, nClimb, tB, tauB, dur, xmax, falls: pulses, vorMax, tauMin, tauMax,
    endlust: { t: tB, p: pleasure(tauB, -tauB / dur) },
    at(x) {
      if (x <= tB) { const u = S.tau(x), w = S.dtau(x); return { tau: u, dtau: w, p: pleasure(u, w) }; }
      if (x < tB + dur) { const u = tauB * (1 - (x - tB) / dur), w = -tauB / dur; return { tau: u, dtau: w, p: pleasure(u, w) }; }
      return { tau: 0, dtau: 0, p: 0 };
    }
  };
}

/**
 * L'inviluppo (nota al §4.3): sale dalla quiete verso l'asintoto, comincia convesso e diventa concavo oltre il flesso.
 * Restituisce l'istante del flesso e quello in cui l'inviluppo raggiunge la frazione f dell'asintoto.
 */
export function envelopeTimes(P, f = 0.95) {
  const S = solve({ ...P, a: 0 });
  const H = S.wd ? Math.PI / S.wd : horizon({ ...P, a: 0 }, S, f), n = 4000;
  // il flesso: dove la pendenza smette di crescere, cioè dove la derivata seconda cambia segno
  let tInfl = null, tReach = null;
  for (let i = 1; i <= n && (tInfl == null || tReach == null); i++) {
    const a = H * (i - 1) / n, b = H * i / n;
    if (tInfl == null && S.ddtau(a) > 0 && S.ddtau(b) <= 0) tInfl = bisect(S.ddtau, a, b);
    if (tReach == null && S.envelope(b) >= f * S.tinf) tReach = bisect(x => S.envelope(x) - f * S.tinf, a, b);
  }
  // sovraelongazione: quanto il primo massimo supera l'asintoto (zero se il sistema non è sottosmorzato)
  const over = S.wd ? Math.exp(-(P.g / 2) * Math.PI / S.wd) : 0;
  return { S, tInfl, tReach, share: tInfl != null && tReach ? tInfl / tReach : null, over };
}
