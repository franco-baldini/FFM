// Modello della figura «piacere-cinematico» — libro: §4.2, eq. (2), Figura 4.
// Il modello cinematico non contiene forze: la tensione è prescritta, e la (2) ne dà la lettura come piacere.
// La forma prescritta è letta dal disegno del libro; i due coefficienti, che il libro dichiara illustrativi,
// stanno dalla v117 nella didascalia della Figura 5.

export const ENV_A = 21, ENV_T = 110;   // inviluppo concavo: A (1 − e^(−t/T))
export const T_B = 200;                 // istante della Befriedigung, imposta
export const T_FALL = 5;                // durata del crollo
export const T_END = 300;               // fine dell'asse dei tempi
export const RISE = 0.9;                // frazione del periodo in cui il dente sale; nel resto cade
export const YTOP = 1.1036;             // cima dell'asse rispetto al massimo della tensione: 20,5 nel disegno
export const BOOK = { k3: 0.76, k4: 0.145, a: 1, per: 5 };

export const env = t => ENV_A * (1 - Math.exp(-t / ENV_T));
export const denv = t => (ENV_A / ENV_T) * Math.exp(-t / ENV_T);

// eq. (2): p = −k3 (1 + k4 τ) τ̇ · Θ(−τ̇)
export const pleasure = (tau, dtau, k3, k4) => (dtau < 0 ? -k3 * (1 + k4 * tau) * dtau : 0);

// I tratti su cui la velocità della tensione è continua. Fra un tratto e il successivo la tensione
// è continua, la velocità può saltare: è lì che p fa un gradino.
// S: { form: 'saw' | 'smooth' | 'none', a: ampiezza delle ondulazioni, per: periodo }
export function pieces(S) {
  const out = [], { form, a, per } = S;
  if (form === 'saw' && a > 0) {
    for (let k = 0; k * per < T_B - 1e-9; k++) {
      const t0 = k * per, tm = t0 + RISE * per, t1 = t0 + per;
      out.push({ t0, t1: Math.min(tm, T_B), kind: 'rise', tau: t => env(t) + a * (t - t0) / (RISE * per), dtau: t => denv(t) + a / (RISE * per) });
      if (tm < T_B) out.push({ t0: tm, t1: Math.min(t1, T_B), kind: 'fall', tau: t => env(t) + a * (1 - (t - tm) / ((1 - RISE) * per)), dtau: t => denv(t) - a / ((1 - RISE) * per) });
    }
  } else if (form === 'smooth' && a > 0) {
    const w = 2 * Math.PI / per;
    out.push({ t0: 0, t1: T_B, kind: 'smooth', tau: t => env(t) + (a / 2) * (1 - Math.cos(w * t)), dtau: t => denv(t) + (a / 2) * w * Math.sin(w * t) });
  } else {
    out.push({ t0: 0, t1: T_B, kind: 'rise', tau: env, dtau: denv });
  }
  const tauB = out[out.length - 1].tau(T_B);
  out.push({ t0: T_B, t1: T_B + T_FALL, kind: 'collapse', tau: t => tauB * (1 - (t - T_B) / T_FALL), dtau: () => -tauB / T_FALL });
  out.push({ t0: T_B + T_FALL, t1: T_END, kind: 'rest', tau: () => 0, dtau: () => 0 });
  return out;
}

// Campiona la tensione: la polilinea raddoppia i punti dove la velocità salta, perché i gradini di p restino netti.
export function sample(S) {
  const ps = pieces(S), t = [], tau = [], dtau = [], seg = [];
  ps.forEach((pc, i) => {
    const dt = pc.kind === 'smooth' ? S.per / 64 : pc.kind === 'rest' ? pc.t1 - pc.t0 : pc.kind === 'fall' ? (pc.t1 - pc.t0) / 4 : 0.5;
    const n = Math.max(1, Math.ceil((pc.t1 - pc.t0) / dt - 1e-9));
    for (let j = 0; j <= n; j++) {
      const x = j === n ? pc.t1 : pc.t0 + (pc.t1 - pc.t0) * j / n;
      t.push(x); tau.push(pc.tau(x)); dtau.push(pc.dtau(x)); seg.push(i);
    }
  });
  let tauMax = 0;
  for (const v of tau) if (v > tauMax) tauMax = v;
  return { ps, t, tau, dtau, seg, tauB: ps[ps.length - 2].tau(T_B), tauMax };
}

// Le cadute della salita: i tratti in cui la tensione scende, prima della Befriedigung
export function falls(smp) {
  const out = [];
  let i0 = -1;
  const close = i1 => { if (i0 >= 0) { out.push({ i0, i1, t0: smp.t[i0], t1: smp.t[i1] }); i0 = -1; } };
  for (let i = 0; i < smp.t.length; i++) {
    if (smp.ps[smp.seg[i]].kind === 'collapse') { close(i - 1); break; }
    if (smp.dtau[i] < 0) { if (i0 < 0) i0 = i; } else close(i - 1);
  }
  return out;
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

// Il piacere lungo la tensione campionata, con il massimo di ciascun pulso della salita e quello dell'Endlust
export function read(smp, k3, k4) {
  const p = smp.t.map((_, i) => pleasure(smp.tau[i], smp.dtau[i], k3, k4));
  const pulses = falls(smp).map(f => {
    let im = f.i0;
    for (let i = f.i0; i <= f.i1; i++) if (p[i] > p[im]) im = i;
    const q = { t0: f.t0, t1: f.t1, tMax: smp.t[im], pMax: p[im] }, pc = smp.ps[smp.seg[im]];
    if (pc.kind === 'smooth') {
      // nelle ondulazioni lisce la cima del pulso cade fra due punti campionati: la si cerca sulla forma esatta
      const [x, v] = peak(u => pleasure(pc.tau(u), pc.dtau(u), k3, k4), smp.t[Math.max(0, im - 1)], smp.t[Math.min(smp.t.length - 1, im + 1)]);
      if (v > q.pMax) { q.tMax = x; q.pMax = v; }
    }
    return q;
  });
  let pMax = 0;
  for (const v of p) if (v > pMax) pMax = v;
  return { p, pulses, pMax, endlust: { t: T_B, p: pleasure(smp.tauB, -smp.tauB / T_FALL, k3, k4) } };
}

// valori esatti all'istante t; nei punti in cui la velocità salta vale il tratto che comincia
export function at(smp, t, k3, k4) {
  let pc = smp.ps[smp.ps.length - 1];
  for (const q of smp.ps) if (t >= q.t0 && t < q.t1) { pc = q; break; }
  const tau = pc.tau(t), dtau = pc.dtau(t);
  return { tau, dtau, p: pleasure(tau, dtau, k3, k4) };
}
