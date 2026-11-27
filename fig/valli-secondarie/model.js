// Modello della figura «valli-secondarie» — libro: Figura 16 (§8.3); l'equazione del moto al §8.5.3, eq. (13);
// la relazione fra investimento e tensione al §8.5.2, eq. (12); il piacere al §4.2, eq. (2); l'energia meccanica e la
// sua dissipazione al §9.2, eq. (17) e (18).
//
// Il paesaggio è quello della figura a stampa, in una sezione piana (x1, x2): la tensione vale uno sul plateau,
// il pozzo dell'oggetto sta nell'origine e le quattro valli secondarie sono allineate sull'asse x1, che è la linea
// rossa. Lungo quella linea la coordinata s va da 0 (x_obj) a 1 (il capo destro). Per la (12), con la costante uguale
// a uno, Q = 1/(τ + ε); la metrica è g = Q⁻² g0, con g0 piatta. Il punto rappresentativo parte in quiete dal capo
// destro e segue la (13) con viscosità uniforme γ:
//     ẍ + Γ ẋ ẋ = −g⁻¹ ∂τ − γ ẋ ,   cioè, lungo la linea,   s̈ = −Q τ′ (Q + ṡ²) − γ ṡ .
// Il forzamento non è aggiunto come termine a parte: le cadute di tensione che nel modello scalare esso produce nel
// tempo stanno qui nelle valli del paesaggio, tenuto fermo durante il moto («Il termine α sin(ω_F t) del modello
// scalare è il corrispettivo unidimensionale di questa successione di valli», §8.3 e didascalia).
// Per simmetria rispetto all'asse il moto resta sulla linea. Finisce al primo arrivo in x_obj.
// La viscosità uniforme è il valore basale γ0, costituzionale, che non è mai nullo e che, finché resta omogeneo, non
// piega il moto (§6.1.1): la figura si apre con un valore piccolo, G0; lo zero del cursore è il caso limite del
// settore conservativo (§8.5.3).

export const EPS = 1e-3;                    // ε della (12), §8.5.2
export const WELL = { d: 0.9, s: 0.103 };   // il pozzo dell'oggetto: profondità e larghezza (campana); τ(x_obj) = 0,1
export const WIDTH = 0.055;                 // larghezza delle valli secondarie
// le valli secondarie della stampa, dal plateau verso l'oggetto: posizione lungo la linea e profondità
export const VALLEYS = [
  { name: 'V1', c: 0.832, d: 0.08 },
  { name: 'V2', c: 0.625, d: 0.13 },
  { name: 'V3', c: 0.425, d: 0.20 },
  { name: 'V4', c: 0.239, d: 0.28 }
];
export const DOMAIN = { x: [-0.154, 1.052], y: [-0.34, 0.34] };   // la sezione disegnata, come nella stampa
export const START = 1;                     // il capo destro della linea rossa
export const K3 = 0.76, K4 = 0.145;         // coefficienti della (2): i valori illustrativi delle Figure 4 e 5
export const A_MAX = 2;                     // profondità massima delle valli, rispetto alla stampa
export const G_MIN = 0.02, G_MAX = 20;      // estremi del cursore della viscosità (a sinistra di G_MIN: zero)
export const T_CAP = 100;                   // oltre questo tempo il moto non è più seguito
export const T_STILL = 10;                  // durata mostrata quando il punto non si muove
export const G0 = 0.1;                      // la viscosità all'apertura: piccola e non nulla (§6.1.1); la cifra è una scelta della figura, un sesto della soglia dell'arresto
export const BOOK = { a: 1, g: G0, t: 0 };

const clampA = a => Math.min(A_MAX, Math.max(0, a));
const I2 = 1 / (2 * WELL.s * WELL.s), J2 = 1 / (2 * WIDTH * WIDTH);

// eq. (12): Q = 1/(τ + ε)
export const invest = tau => 1 / (tau + EPS);
// eq. (2): p = −k3 (1 + k4 τ) τ̇ · Θ(−τ̇)
export const pleasure = (tau, dtau) => (dtau < 0 ? -K3 * (1 + K4 * tau) * dtau : 0);

// la tensione nella sezione piana
export function tau2(P, x, y) {
  const a = clampA(P.a), r2 = x * x + y * y;
  let t = 1 - WELL.d * Math.exp(-r2 * I2);
  for (const v of VALLEYS) t -= a * v.d * Math.exp(-((x - v.c) ** 2 + y * y) * J2);
  return t;
}
export function grad2(P, x, y) {
  const a = clampA(P.a), e = WELL.d * Math.exp(-(x * x + y * y) * I2);
  let gx = 2 * I2 * x * e, gy = 2 * I2 * y * e;
  for (const v of VALLEYS) {
    const u = x - v.c, g = a * v.d * Math.exp(-(u * u + y * y) * J2);
    gx += 2 * J2 * u * g; gy += 2 * J2 * y * g;
  }
  return [gx, gy];
}
// l'accelerazione che la (13) dà nella sezione piana: con g = Q⁻² g0 e Q = 1/(τ + ε), i simboli di Christoffel danno
// Γ ẋ ẋ = 2 Q (ẋ·∇τ) ẋ − Q |ẋ|² ∇τ, e la forza è −Q² ∇τ
export function acc2(P, x, y, vx, vy) {
  const q = invest(tau2(P, x, y)), [gx, gy] = grad2(P, x, y), g = P.g || 0;
  const vg = vx * gx + vy * gy, v2 = vx * vx + vy * vy;
  return [-q * q * gx - 2 * q * vg * vx + q * v2 * gx - g * vx, -q * q * gy - 2 * q * vg * vy + q * v2 * gy - g * vy];
}

// la tensione lungo la linea, con le sue prime due derivate: scrive in o.tau, o.d1, o.d2 e restituisce o
function profiler(a) {
  const ds = VALLEYS.map(v => a * v.d), cs = VALLEYS.map(v => v.c);
  return (s, o) => {
    const e = WELL.d * Math.exp(-s * s * I2);
    let t = 1 - e, d1 = 2 * I2 * s * e, d2 = 2 * I2 * e * (1 - 2 * I2 * s * s);
    for (let k = 0; k < cs.length; k++) {
      const u = s - cs[k], g = ds[k] * Math.exp(-u * u * J2);
      t -= g; d1 += 2 * J2 * u * g; d2 += 2 * J2 * g * (1 - 2 * J2 * u * u);
    }
    o.tau = t; o.d1 = d1; o.d2 = d2;
    return o;
  };
}
export function profile(P, s) { return profiler(clampA(P.a))(s, {}); }
export const tau = (P, s) => profile(P, s).tau;

// Minimi e dossi della tensione lungo la linea, fra l'oggetto e il capo destro.
// Restituisce { mins: [{s, tau, w0, name}], humps: [{s, tau}] }, in ordine di s crescente; il primo minimo è x_obj.
// w0 è la frequenza propria nel minimo: la radice della curvatura moltiplicata per l'investimento (§8.3, §10.5).
export function extrema(P) {
  const f = profiler(clampA(P.a)), o = {}, N = 2000, mins = [{ s: 0, tau: f(0, o).tau, w0: invest(o.tau) * Math.sqrt(Math.max(0, o.d2)), name: 'obj' }], humps = [];
  // si parte poco a destra dell'oggetto: lì la pendenza è già quella del pozzo
  let prev = f(START / N, o).d1;
  for (let i = 2; i <= N; i++) {
    const s1 = START * i / N, d = f(s1, o).d1;
    if ((prev > 0 && d <= 0) || (prev < 0 && d >= 0)) {
      let lo = START * (i - 1) / N, hi = s1;
      const up = prev > 0;                                   // la pendenza passa da positiva a negativa: un dosso
      for (let k = 0; k < 60; k++) { const mid = (lo + hi) / 2; if ((f(mid, o).d1 > 0) === up) lo = mid; else hi = mid; }
      const s = (lo + hi) / 2;
      f(s, o);
      if (up) humps.push({ s, tau: o.tau });
      else {
        let name = null, best = Infinity;
        for (const v of VALLEYS) if (Math.abs(v.c - s) < best) { best = Math.abs(v.c - s); name = v.name; }
        mins.push({ s, tau: o.tau, w0: invest(o.tau) * Math.sqrt(Math.max(0, o.d2)), name });
      }
    }
    prev = d;
  }
  return { mins, humps };
}

// il costo del cammino dal capo destro all'oggetto: la sua lunghezza nella metrica conforme, ∫ds = ∫ds0/Q = ∫(τ + ε) ds0
export function cost(P, n = 2000) {
  const f = profiler(clampA(P.a)), o = {};
  let sum = 0;
  for (let i = 0; i <= n; i++) sum += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * (f(START * i / n, o).tau + EPS);
  return sum * START / n / 3;
}

// --- Runge-Kutta di Dormand e Prince, ordine 5(4), a passo adattativo
const A21 = 1 / 5, A31 = 3 / 40, A32 = 9 / 40, A41 = 44 / 45, A42 = -56 / 15, A43 = 32 / 9;
const A51 = 19372 / 6561, A52 = -25360 / 2187, A53 = 64448 / 6561, A54 = -212 / 729;
const A61 = 9017 / 3168, A62 = -355 / 33, A63 = 46732 / 5247, A64 = 49 / 176, A65 = -5103 / 18656;
const B1 = 35 / 384, B3 = 500 / 1113, B4 = 125 / 192, B5 = -2187 / 6784, B6 = 11 / 84;
const E1 = 71 / 57600, E3 = -71 / 16695, E4 = 71 / 1920, E5 = -17253 / 339200, E6 = 22 / 525, E7 = -1 / 40;
const RTOL = 1e-9, ATOL = 1e-11, HMAX = 0.01, SETTLED = 1e-4, STILL = 1e-3;

/**
 * Integra la (13) lungo la linea dal capo destro, in quiete. opt.quick: si ferma appena l'esito è deciso,
 * e lavora con una tolleranza più larga (serve a cercare la soglia della viscosità).
 * Restituisce i passi { t, s, v, acc } e come il moto finisce:
 *   kind 'object'  il punto arriva in x_obj (al tempo T);
 *        'valley'  si ferma in una valle secondaria (where: indice in mins, name: V1 … V4);
 *        'plateau' non si muove;  'moving'  al tempo T_CAP è ancora in cammino.
 */
function integrate(P, opt = {}) {
  const a = clampA(P.a), gam = Math.max(0, P.g || 0), f = profiler(a), o = {};
  const ex = extrema(P), hs = ex.humps, ms = ex.mins;
  const accel = (s, v) => { f(s, o); const q = 1 / (o.tau + EPS); return -q * o.d1 * (q + v * v) - gam * v; };
  const energy = (s, v) => { f(s, o); const q = 1 / (o.tau + EPS); return 0.5 * v * v / (q * q) + o.tau; };
  // il bacino in cui sta s: fra il dosso di sinistra (indice b − 1) e quello di destra (indice b); ms[b] ne è il fondo
  const basin = s => { let b = 0; while (b < hs.length && s > hs[b].s) b++; return b; };
  const rtol = opt.quick ? 1e-6 : RTOL, atol = opt.quick ? 1e-8 : ATOL, hmax = opt.quick ? 0.05 : HMAX;
  const T = [0], S = [START], V = [0], A = [accel(START, 0)];
  let t = 0, s = START, v = 0, k1v = A[0], h = 1e-3, kind = null, where = null, trapped = false, far = 0;
  // un passo di Dormand e Prince da (s, v), con l'accelerazione k1v già calcolata: scrive in st il nuovo stato e l'errore stimato
  const st = { s: 0, v: 0, a: 0, err: 0 };
  const step = hh => {
    const k1s = v;
    const k2s = v + hh * A21 * k1v, k2v = accel(s + hh * A21 * k1s, k2s);
    const k3s = v + hh * (A31 * k1v + A32 * k2v), k3v = accel(s + hh * (A31 * k1s + A32 * k2s), k3s);
    const k4s = v + hh * (A41 * k1v + A42 * k2v + A43 * k3v), k4v = accel(s + hh * (A41 * k1s + A42 * k2s + A43 * k3s), k4s);
    const k5s = v + hh * (A51 * k1v + A52 * k2v + A53 * k3v + A54 * k4v), k5v = accel(s + hh * (A51 * k1s + A52 * k2s + A53 * k3s + A54 * k4s), k5s);
    const k6s = v + hh * (A61 * k1v + A62 * k2v + A63 * k3v + A64 * k4v + A65 * k5v), k6v = accel(s + hh * (A61 * k1s + A62 * k2s + A63 * k3s + A64 * k4s + A65 * k5s), k6s);
    const s1 = s + hh * (B1 * k1s + B3 * k3s + B4 * k4s + B5 * k5s + B6 * k6s), v1 = v + hh * (B1 * k1v + B3 * k3v + B4 * k4v + B5 * k5v + B6 * k6v);
    const k7v = accel(s1, v1);
    const es = hh * (E1 * k1s + E3 * k3s + E4 * k4s + E5 * k5s + E6 * k6s + E7 * v1), ev = hh * (E1 * k1v + E3 * k3v + E4 * k4v + E5 * k5v + E6 * k6v + E7 * k7v);
    st.s = s1; st.v = v1; st.a = k7v;
    st.err = Math.sqrt(((es / (atol + rtol * Math.max(Math.abs(s), Math.abs(s1)))) ** 2 + (ev / (atol + rtol * Math.max(Math.abs(v), Math.abs(v1)))) ** 2) / 2);
  };
  // senza valli al capo destro non c'è pendenza: il punto non parte
  if (Math.abs(A[0]) < 1e-12) { T.push(T_CAP); S.push(START); V.push(0); A.push(A[0]); kind = 'plateau'; }
  for (let n = 0; n < 400000 && kind === null; n++) {
    if (t + h > T_CAP) h = T_CAP - t;
    step(h);
    const err = st.err;
    if (err > 1) { h *= Math.max(0.2, 0.9 * err ** -0.2); continue; }
    if (st.s <= 0) {
      // l'arrivo: si cerca il passo che porta esattamente in x_obj, per corde successive sui passi rifatti
      let lo = 0, flo = s, hi = h, fhi = st.s, hh = h;
      for (let k = 0; k < 40 && hi - lo > 1e-15; k++) {
        hh = lo - flo * (hi - lo) / (fhi - flo);
        if (!(hh > lo && hh < hi)) hh = (lo + hi) / 2;
        step(hh);
        if (Math.abs(st.s) < 1e-15) break;
        if (st.s > 0) { lo = hh; flo = st.s; } else { hi = hh; fhi = st.s; }
      }
      T.push(t + hh); S.push(0); V.push(st.v); A.push(st.a);
      kind = 'object'; where = 0;
      break;
    }
    t += h; s = st.s; v = st.v; k1v = st.a;
    T.push(t); S.push(s); V.push(v); A.push(k1v);
    far = Math.max(far, Math.abs(s - START));
    const b = basin(s), E = energy(s, v);
    if (b > 0) {
      // con la viscosità l'energia non risale: sotto il dosso di sinistra il punto non passa più
      if (gam > 0 && E < hs[b - 1].tau) trapped = true;
      const bottom = ms[b] ? ms[b].tau : null;
      if (bottom !== null) {
        const barrier = Math.min(hs[b - 1].tau, b < hs.length ? hs[b].tau : 1) - bottom;
        if (E - bottom < SETTLED * barrier) { kind = 'valley'; where = b; }
      }
      if (opt.quick && trapped) { kind = 'valley'; where = b; }
    }
    if (kind === null && t >= T_CAP - 1e-12) kind = far < STILL ? 'plateau' : 'moving';
    h = Math.min(hmax, h * Math.min(5, Math.max(0.2, 0.9 * err ** -0.2)));
  }
  if (kind === null) kind = 'moving';
  return { T, S, V, A, kind, where, ex, f, gam };
}
// polinomio cubico di Hermite sul passo: valori y0, y1 e derivate d0, d1 agli estremi, u fra 0 e 1
function herm(y0, d0, y1, d1, h, u) {
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * y0 + (u3 - 2 * u2 + u) * h * d0 + (-2 * u3 + 3 * u2) * y1 + (u3 - u2) * h * d1;
}

// il punto arriva all'oggetto?
export const reaches = P => integrate(P, { quick: true }).kind === 'object';

// La viscosità oltre la quale il punto non arriva più all'oggetto, cercata per bisezione sul cursore;
// null se non c'è (senza valli il punto non parte; oppure arriva per ogni viscosità del cursore).
export function threshold(P) {
  if (!reaches({ a: P.a, g: 0 })) return null;
  if (reaches({ a: P.a, g: G_MAX })) return null;
  let lo = Math.log(G_MIN / 4), hi = Math.log(G_MAX);
  if (!reaches({ a: P.a, g: Math.exp(lo) })) return null;
  for (let k = 0; k < 18; k++) { const mid = (lo + hi) / 2; if (reaches({ a: P.a, g: Math.exp(mid) })) lo = mid; else hi = mid; }
  return Math.exp((lo + hi) / 2);
}

// lo smorzamento critico della prima valle che il punto incontra: il doppio della frequenza propria (§10.5); null se non c'è
export function critical(P) {
  const m = extrema(P).mins;
  return m.length > 1 ? 2 * m[m.length - 1].w0 : null;
}

const golden = (fn, lo, hi, n = 40) => {
  const r = (Math.sqrt(5) - 1) / 2;
  let a = hi - r * (hi - lo), b = lo + r * (hi - lo), fa = fn(a), fb = fn(b);
  for (let k = 0; k < n; k++) {
    if (fa < fb) { lo = a; a = b; fa = fb; b = lo + r * (hi - lo); fb = fn(b); } else { hi = b; b = a; fb = fa; a = hi - r * (hi - lo); fa = fn(a); }
  }
  return (lo + hi) / 2;
};

/**
 * Il moto completo, con ciò che la figura ne legge.
 *   t, s, v: i passi;  tau, p, E: tensione, piacere (2) ed energia meccanica (17) a ogni passo;
 *   kind, where, name: come finisce;  T: quanto dura (il tempo dell'arrivo, o quello in cui il punto è fermo);
 *   pulses: le cadute della tensione, ciascuna con il suo pulso di piacere { t0, t1, tMax, sMax, pMax, end };
 *           end: true per la caduta nel pozzo dell'oggetto, che finisce sul suo fondo con l'arrivo (l'Endlust);
 *   vorMax: il maggiore dei pulsi che precedono l'arrivo;  endlust: il pulso dell'arrivo, o null;
 *   at(t): lo stato all'istante t.
 */
export function motion(P) {
  const R = integrate(P), { T: t, S: s, V: v, A: acc, f, gam } = R, n = t.length, o = {};
  const tauA = new Array(n), p = new Array(n), E = new Array(n), dtau = new Array(n);
  for (let i = 0; i < n; i++) {
    f(s[i], o);
    const q = 1 / (o.tau + EPS);
    tauA[i] = o.tau; dtau[i] = o.d1 * v[i]; p[i] = pleasure(o.tau, dtau[i]); E[i] = 0.5 * v[i] * v[i] / (q * q) + o.tau;
  }
  const still = R.kind === 'plateau';
  const Tend = still ? T_STILL : t[n - 1];
  const index = x => {
    if (x <= t[0]) return 0;
    if (x >= t[n - 1]) return n - 1;
    let a = 0, b = n - 1;
    while (b - a > 1) { const c = (a + b) >> 1; if (t[c] <= x) a = c; else b = c; }
    return a;
  };
  const at = x => {
    const i = index(x);
    let ss, vv;
    if (i >= n - 1 || x <= t[0]) { const j = x <= t[0] ? 0 : n - 1; ss = s[j]; vv = v[j]; }
    else { const h = t[i + 1] - t[i], u = (x - t[i]) / h; ss = herm(s[i], v[i], s[i + 1], v[i + 1], h, u); vv = herm(v[i], acc[i], v[i + 1], acc[i + 1], h, u); }
    f(ss, o);
    const q = 1 / (o.tau + EPS), dt = o.d1 * vv;
    return { t: Math.min(Math.max(x, 0), Tend), s: ss, v: vv, tau: o.tau, Q: q, dtau: dt, p: pleasure(o.tau, dt), E: 0.5 * vv * vv / (q * q) + o.tau, i };
  };
  // le cadute della tensione e i loro pulsi
  const pulses = [];
  let open = -1;
  const close = i1 => {
    let im = open;
    for (let i = open; i <= i1; i++) if (p[i] > p[im]) im = i;
    if (p[im] > 1e-9) {
      const lo = t[Math.max(0, im - 1)], hi = t[Math.min(n - 1, im + 1)];
      const tm = hi > lo ? golden(x => at(x).p, lo, hi) : t[im], q = at(tm), best = q.p > p[im] ? q : { p: p[im], s: s[im] };
      pulses.push({ t0: t[Math.max(0, open - 1)], t1: t[i1], tMax: q.p > p[im] ? tm : t[im], sMax: best.s, pMax: best.p, end: R.kind === 'object' && s[i1] < WELL.s / 2 });
    }
    open = -1;
  };
  for (let i = 0; i < n; i++) {
    const neg = dtau[i] < 0;
    if (neg && open < 0) open = i;
    if (!neg && open >= 0) close(i - 1);
  }
  if (open >= 0) close(n - 1);
  const endlust = pulses.find(q => q.end) || null;
  let vorMax = 0;
  for (const q of pulses) if (!q.end && q.pMax > vorMax) vorMax = q.pMax;
  const m = R.where != null ? R.ex.mins[R.where] : null;
  return {
    t, s, v, tau: tauA, p, E, dtau, n, kind: R.kind, where: R.where, name: R.kind === 'object' ? 'obj' : m ? m.name : null,
    T: Tend, tLast: t[n - 1], ex: R.ex, gam, pulses, vorMax, endlust, at, index
  };
}
