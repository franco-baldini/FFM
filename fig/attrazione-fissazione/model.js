// Modello della figura «attrazione-fissazione» — libro: Figura 17 (§8.4); la norma della forza al §8.4, eq. (10);
// la relazione fra investimento e tensione al §8.5.2, eq. (12); l'equazione del moto al §8.5.3, eq. (13); la
// viscosità al §9.2, eq. (22); la piega del settore legato al §A1.1; il polo e la soglia sull'esponente al §A1.4.
//
// Il paesaggio è quello della figura a stampa, misurato sull'immagine, in una sezione piana (x1, x2): la tensione vale
// uno sul plateau; l'oggetto x_obj è una valle bassa e aperta; il polo x_f è un imbuto stretto e poco profondo.
//     τ(x) = 1 − d_o G_o(x) − d G_f(x)            G: campane; d_o = 0,9; d è l'abbassamento dell'intorno del polo
//     ρ(x) = 1 + (r − 1) G_f(x)                    l'investimento in rapporto a quello che la (12) darebbe
//     Q(x) = ρ(x) / (τ(x) + ε)                     la (12), rotta al polo del fattore r (§A1.1, §A1.4)
//     γ(x) = γ0 + A ρ(x)ⁿ                          la (22), con il deposito δγ = A Bⁿ del §A1.4 a fondo unitario
// Fuori dal polo ρ = 1 e la relazione costitutiva vale; al centro del polo ρ = r, il contrasto del polo sul fondo.
// La metrica è g = Q⁻² g0, con g0 piatta. I punti rappresentativi partono in quiete e seguono la (13) senza forzamento:
//     ẍ + Γ ẋ ẋ = −g⁻¹ ∂τ − γ ẋ ,   cioè   ẍ = 2 (∂lnQ·ẋ) ẋ − |ẋ|² ∂lnQ − Q² ∂τ − γ ẋ .
// Il polo non ha forza propria: al suo centro il gradiente del suo abbassamento è nullo, e vi resta soltanto la
// pendenza della valle dell'oggetto, che fa da gradiente esterno. La velocità di transito va come Q²/γ (§A1.4):
// fra polo e fondo il rapporto è r² (γ0 + a)/(γ0 + a rⁿ), con a = A il deposito sul fondo, e vale uno alla soglia
//     n* = 2 + ln(1 + (γ0/a)(1 − r⁻²)) / ln r .
// Un punto lasciato in quiete non esce da solo da nessuna delle due valli, perché la viscosità può soltanto consumarne
// l'energia (§9.2, eq. 18). La seconda prova mostra l'uscita: un punto fermo sul fondo di ciascuna riceve la stessa
// spinta, cioè la stessa energia cinetica iniziale – una «perturbazione», nel linguaggio del §9.2. Quello di x_obj esce
// dalla valle; quello di x_f no: «il blocco del flusso in uscita» è «l'impossibilità per l'investimento già depositato di
// spostarsi» (§8.4). Il fondo dell'imbuto si può occupare perché qui il contrasto è finito, come sul grafo (§A1.4):
// nel limite continuo, dove l'investimento diverge, il punto di fissazione non è né raggiunto né abbandonato (§10.5).

export const EPS = 1e-3;                                  // ε della (12), §8.5.2
export const DOMAIN = { x: [-1, 1], y: [-0.8, 0.8] };     // la sezione disegnata, con le proporzioni della stampa
export const OBJ = { x: 0.32, y: -0.14, s: 0.3, d: 0.9 };    // la valle dell'oggetto: centro, larghezza, profondità; τ(x_obj) = 0,1
export const POLE = { x: -0.35, y: 0.24, s: 0.083, ring: 0.21 };   // il polo: centro, larghezza della campana (l'imbuto della stampa), raggio dell'anello rosso
export const D_PRINT = 0.33;                              // la profondità dell'imbuto nella stampa
export const G0 = 0.2, A_DEP = 0.2;                       // viscosità costituzionale e deposito sul fondo: uguali, come nella taratura della soglia al §A1.4; piccoli, perché il moto abbia inerzia
export const N_BOOK = 3;                                  // l'esponente del deposito nella corsa della Figura 73 (§A1.7): «il cubo dell'investimento legato»
export const FOLD = { c: 0.6, la: 1.2, chi: 6, tau: 2.601078 };   // la taratura del §A1.1 e la tensione a cui il libro legge le tre radici
export const R_MAX = 12, N_MAX = 5, D_MAX = 0.5;          // estremi dei cursori
export const T_END = 12;                                  // la durata del moto mostrato
export const T_PUSH = 2;                                  // la durata della prova della spinta: i due moti si decidono entro l'unità
export const START = { radius: 1, step: 6.5, k: 4 };      // le partenze: su un arco attorno a x_obj, a passi di sei gradi e mezzo ai due lati del polo
export const NPTS = 2 * START.k + 1;
// la prova della spinta: l'energia cinetica data ai due punti, pari alla tensione del plateau, e il punto verso cui è spinto
// quello di x_obj, che è la punta della freccia verde della stampa (il «flusso in uscita»)
export const PUSH = { energy: 1, toward: [0.758, -0.262] };
export const VALLEY_R = 0.7;                              // entro questo raggio da x_obj un punto è contato «nella valle»: la tensione vi è scesa sotto 0,95

// --- la piega del settore legato, §A1.1: all'equilibrio τ + ε = c/B + λ B³ − B⁵/χ
export const foldCurve = B => FOLD.c / B + FOLD.la * B ** 3 - B ** 5 / FOLD.chi;
function root(f, a, b) {
  let fa = f(a);
  for (let i = 0; i < 200; i++) {
    const m = 0.5 * (a + b), fm = f(m);
    if ((fa < 0) === (fm < 0)) { a = m; fa = fm; } else b = m;
  }
  return 0.5 * (a + b);
}
// le tre radici alla tensione del libro: il ramo normale, la soglia, il polo; e il contrasto fra polo e fondo
export function fold() {
  const f = B => foldCurve(B) - FOLD.tau;
  const normal = root(f, 0.05, 0.5), threshold = root(f, 0.8, 1.8), pole = root(f, 2.2, 2.9);
  return { normal, threshold, pole, contrast: pole / normal, constitutive: FOLD.c / FOLD.tau };
}
export const R_BOOK = Math.round(fold().contrast * 100) / 100;   // 10,82: «quasi undici volte» (§A1.4), al passo del cursore
export const BOOK = { r: R_BOOK, n: N_BOOK, d: D_PRINT, t: 0 };

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const pars = P => ({ r: clamp(P.r, 1, R_MAX), n: clamp(P.n, 0, N_MAX), d: clamp(P.d, 0, D_MAX) });
const IO = 1 / (2 * OBJ.s * OBJ.s), IP = 1 / (2 * POLE.s * POLE.s);

// --- i campi in un punto: [τ, ∂1τ, ∂2τ, ρ, Q, ∂1 lnQ, ∂2 lnQ, γ]
export function fields(P, x, y, out = new Float64Array(8)) {
  const { r, n, d } = pars(P);
  const ax = x - OBJ.x, ay = y - OBJ.y, go = OBJ.d * Math.exp(-(ax * ax + ay * ay) * IO);
  const bx = x - POLE.x, by = y - POLE.y, b2 = bx * bx + by * by;
  const bell = Math.exp(-b2 * IP), gw = d * bell, gf = (r - 1) * bell;
  const tau = 1 - go - gw, tx = 2 * IO * ax * go + 2 * IP * bx * gw, ty = 2 * IO * ay * go + 2 * IP * by * gw;
  const rho = 1 + gf, rx = -2 * IP * bx * gf, ry = -2 * IP * by * gf, q = 1 / (tau + EPS);
  out[0] = tau; out[1] = tx; out[2] = ty; out[3] = rho; out[4] = rho * q;
  out[5] = rx / rho - tx * q; out[6] = ry / rho - ty * q;
  out[7] = G0 + A_DEP * Math.pow(rho, n);
  return out;
}
export const tau = (P, x, y) => fields(P, x, y)[0];
export const rho = (P, x, y) => fields(P, x, y)[3];
export const invest = (P, x, y) => fields(P, x, y)[4];        // Q
export const gamma = (P, x, y) => fields(P, x, y)[7];
// eq. (10): ‖F‖_g = Q ‖∇0 τ‖0
export function forceNorm(P, x, y) { const f = fields(P, x, y); return f[4] * Math.hypot(f[1], f[2]); }
// l'accelerazione della (13), senza forzamento
export function acc(P, x, y, vx, vy) {
  const f = fields(P, x, y), lv = f[5] * vx + f[6] * vy, v2 = vx * vx + vy * vy, q2 = f[4] * f[4];
  return [2 * lv * vx - v2 * f[5] - q2 * f[1] - f[7] * vx, 2 * lv * vy - v2 * f[6] - q2 * f[2] - f[7] * vy];
}
// energia meccanica, §9.2 eq. (17): ½ Q⁻² |ẋ|² + τ
export function energy(P, x, y, vx, vy) { const f = fields(P, x, y); return 0.5 * (vx * vx + vy * vy) / (f[4] * f[4]) + f[0]; }

// --- §A1.4: il rapporto delle velocità di transito fra polo e fondo, e la soglia sull'esponente
export const transitRatio = (r, n) => r * r * (G0 + A_DEP) / (G0 + A_DEP * Math.pow(r, n));
export function nStar(r) {
  if (r < 1 + 1e-9) return 2 + 2 * G0 / A_DEP;                 // il limite per r → 1
  return 2 + Math.log(1 + (G0 / A_DEP) * (1 - 1 / (r * r))) / Math.log(r);
}
// i valori al centro del polo: tensione, investimento, quello che la (12) darebbe, viscosità, gradiente esterno, norma (10)
export function atPole(P) {
  const f = fields(P, POLE.x, POLE.y), slope = Math.hypot(f[1], f[2]);
  return { tau: f[0], Q: f[4], Q12: 1 / (f[0] + EPS), gamma: f[7], slope, force: f[4] * slope, force12: slope / (f[0] + EPS) };
}

// --- gli anelli attorno al polo, la «mesh addensata» della didascalia: sette cerchi a passi uguali di ∫ρ dR,
// cioè fitti in proporzione all'investimento; senza piega sono equidistanti. L'ultimo sta a nove decimi dell'anello rosso.
const erf = x => { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x < 0 ? -y : y; };
export function meshRings(P, count = 7) {
  const { r } = pars(P), s = POLE.s, out = 0.9 * POLE.ring, k = (r - 1) * s * Math.sqrt(Math.PI / 2);
  const I = R => R + k * erf(R / (s * Math.SQRT2)), tot = I(out), radii = [];
  for (let j = 1; j <= count; j++) radii.push(j === count ? out : root(R => I(R) - tot * j / count, 0, out));
  return radii;
}

// --- le partenze: NPTS punti su un arco di raggio START.radius attorno a x_obj, simmetrici rispetto alla retta per x_obj e x_f
const A0 = Math.atan2(POLE.y - OBJ.y, POLE.x - OBJ.x), UX = Math.cos(A0), UY = Math.sin(A0);
export function startPoint(k) {
  const a = A0 + k * START.step * Math.PI / 180;
  return [OBJ.x + START.radius * Math.cos(a), OBJ.y + START.radius * Math.sin(a)];
}
// la riflessione rispetto alla retta per x_obj e x_f: scambia la partenza k con la −k, e lascia fermi i campi
function mirror(x, y) { const wx = x - OBJ.x, wy = y - OBJ.y, p = 2 * (wx * UX + wy * UY); return [OBJ.x + p * UX - wx, OBJ.y + p * UY - wy]; }
function mirrorV(vx, vy) { const p = 2 * (vx * UX + vy * UY); return [p * UX - vx, p * UY - vy]; }

// --- l'integrazione della (13). L'attrito è lineare nella velocità e al polo diventa enorme: è trattato in forma
// esatta (integratore esponenziale di Runge–Kutta del quarto ordine, schema di Krogstad), con la viscosità fissata
// al valore d'inizio passo e lo scarto lasciato al termine non lineare. Il passo è scelto dimezzandolo e confrontando.
const INV = [1, 1, 1 / 2, 1 / 6, 1 / 24, 1 / 120, 1 / 720, 1 / 5040, 1 / 40320, 1 / 362880, 1 / 3628800, 1 / 39916800, 1 / 479001600,
  1 / 6227020800, 1 / 87178291200, 1 / 1307674368000, 1 / 20922789888000, 1 / 355687428096000, 1 / 6402373705728000, 1 / 121645100408832000,
  1 / 2432902008176640000, 1 / 51090942171709440000, 1 / 1.1240007277776077e21];
// e^z e φ1 … φ4 per z ≤ 0:  φk(z) = Σ z^j/(j+k)!
function phis(z, o) {
  if (z > -0.5) {
    let p1 = 0, p2 = 0, p3 = 0, p4 = 0, zj = 1;
    for (let j = 0; j <= 18; j++) { p1 += zj * INV[j + 1]; p2 += zj * INV[j + 2]; p3 += zj * INV[j + 3]; p4 += zj * INV[j + 4]; zj *= z; }
    o[0] = 1 + z * p1; o[1] = p1; o[2] = p2; o[3] = p3; o[4] = p4;
  } else {
    const e = Math.exp(z), p1 = (e - 1) / z, p2 = (p1 - 1) / z, p3 = (p2 - 0.5) / z, p4 = (p3 - 1 / 6) / z;
    o[0] = e; o[1] = p1; o[2] = p2; o[3] = p3; o[4] = p4;
  }
  return o;
}

// v0: la velocità iniziale; clip: il moto finisce se il punto esce dalla sezione disegnata (l'istante è reso in «exit»)
export function integrate(P0, x0, y0, T = T_END, tol = 1e-7, v0 = [0, 0], clip = false) {
  const P = pars(P0), F = new Float64Array(8), ph = new Float64Array(5), pf = new Float64Array(5);
  const N = [0, 0];
  // il termine non lineare: connessione, forza, e lo scarto della viscosità da quella d'inizio passo
  const nl = (x, y, vx, vy, gn) => {
    fields(P, x, y, F);
    const lv = F[5] * vx + F[6] * vy, v2 = vx * vx + vy * vy, q2 = F[4] * F[4], dg = F[7] - gn;
    N[0] = 2 * lv * vx - v2 * F[5] - q2 * F[1] - dg * vx;
    N[1] = 2 * lv * vy - v2 * F[6] - q2 * F[2] - dg * vy;
  };
  const S = new Float64Array(4);
  // un passo h dallo stato u; scrive in S
  const step = (ux, uy, uvx, uvy, h) => {
    const gn = fields(P, ux, uy, F)[7], z = -gn * h, h2 = 0.5 * h;
    phis(0.5 * z, ph); phis(z, pf);
    nl(ux, uy, uvx, uvy, gn);
    const n1x = N[0], n1y = N[1];
    // U2
    const ax = ux + h2 * ph[1] * uvx + h2 * h2 * ph[2] * n1x, ay = uy + h2 * ph[1] * uvy + h2 * h2 * ph[2] * n1y;
    const avx = ph[0] * uvx + h2 * ph[1] * n1x, avy = ph[0] * uvy + h2 * ph[1] * n1y;
    nl(ax, ay, avx, avy, gn);
    const n2x = N[0], n2y = N[1];
    // U3
    const bx = ax + h * h2 * ph[3] * (n2x - n1x), by = ay + h * h2 * ph[3] * (n2y - n1y);
    const bvx = avx + h * ph[2] * (n2x - n1x), bvy = avy + h * ph[2] * (n2y - n1y);
    nl(bx, by, bvx, bvy, gn);
    const n3x = N[0], n3y = N[1];
    // U4
    const cx = ux + h * pf[1] * uvx + h * h * pf[2] * n1x + 2 * h * h * pf[3] * (n3x - n1x), cy = uy + h * pf[1] * uvy + h * h * pf[2] * n1y + 2 * h * h * pf[3] * (n3y - n1y);
    const cvx = pf[0] * uvx + h * pf[1] * n1x + 2 * h * pf[2] * (n3x - n1x), cvy = pf[0] * uvy + h * pf[1] * n1y + 2 * h * pf[2] * (n3y - n1y);
    nl(cx, cy, cvx, cvy, gn);
    const n4x = N[0], n4y = N[1];
    const b1v = pf[1] - 3 * pf[2] + 4 * pf[3], b2v = 2 * pf[2] - 4 * pf[3], b4v = 4 * pf[3] - pf[2];
    const b1x = pf[2] - 3 * pf[3] + 4 * pf[4], b2x = 2 * pf[3] - 4 * pf[4], b4x = 4 * pf[4] - pf[3];
    S[0] = ux + h * pf[1] * uvx + h * h * (b1x * n1x + b2x * (n2x + n3x) + b4x * n4x);
    S[1] = uy + h * pf[1] * uvy + h * h * (b1x * n1y + b2x * (n2y + n3y) + b4x * n4y);
    S[2] = pf[0] * uvx + h * (b1v * n1x + b2v * (n2x + n3x) + b4v * n4x);
    S[3] = pf[0] * uvy + h * (b1v * n1y + b2v * (n2y + n3y) + b4v * n4y);
  };
  const ts = [0], xs = [x0], ys = [y0], vxs = [v0[0]], vys = [v0[1]];
  let t = 0, x = x0, y = y0, vx = v0[0], vy = v0[1], h = 1e-3, guard = 0, exit = null;
  const HMAX = 0.08, outside = (a, b) => Math.max(Math.abs(a) - DOMAIN.x[1], Math.abs(b) - DOMAIN.y[1]);
  while (t < T - 1e-12 && guard++ < 400000) {
    if (t + h > T) h = T - t;
    step(x, y, vx, vy, h);
    const fx = S[0], fy = S[1], fvx = S[2], fvy = S[3];
    step(x, y, vx, vy, 0.5 * h);
    const mx = S[0], my = S[1], mvx = S[2], mvy = S[3];
    step(mx, my, mvx, mvy, 0.5 * h);
    const sv = tol * (1 + Math.hypot(S[2], S[3]));
    const err = Math.max(Math.abs(S[0] - fx) / tol, Math.abs(S[1] - fy) / tol, Math.abs(S[2] - fvx) / sv, Math.abs(S[3] - fvy) / sv) / 15;
    if (err <= 1 || h < 1e-9) {
      t += h;
      x = S[0] + (S[0] - fx) / 15; y = S[1] + (S[1] - fy) / 15; vx = S[2] + (S[2] - fvx) / 15; vy = S[3] + (S[3] - fvy) / 15;
      ts.push(t); xs.push(x); ys.push(y); vxs.push(vx); vys.push(vy);
      if (clip && outside(x, y) > 0) {
        // il punto è uscito in questo passo: lo si riporta sul bordo, lungo l'interpolante del passo
        const n = ts.length, tr = { t: ts, x: xs, y: ys, vx: vxs, vy: vys };
        let a = ts[n - 2], b = t;
        for (let i = 0; i < 40; i++) { const mid = 0.5 * (a + b), q = hermite(tr, n - 2, mid); if (outside(q[0], q[1]) > 0) b = mid; else a = mid; }
        const q = hermite(tr, n - 2, a);
        ts[n - 1] = a; xs[n - 1] = q[0]; ys[n - 1] = q[1]; vxs[n - 1] = q[2]; vys[n - 1] = q[3];
        exit = a;
        break;
      }
    }
    h = Math.min(HMAX, h * Math.min(3, Math.max(0.2, 0.9 * Math.pow(Math.max(err, 1e-10), -0.2))));
  }
  return { t: Float64Array.from(ts), x: Float64Array.from(xs), y: Float64Array.from(ys), vx: Float64Array.from(vxs), vy: Float64Array.from(vys), exit };
}

// lo stato all'istante t nel passo che comincia all'indice lo: interpolazione cubica di Hermite
function hermite(tr, lo, t) {
  const hi = lo + 1;
  const h = tr.t[hi] - tr.t[lo], s = (t - tr.t[lo]) / h, s2 = s * s, s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
  const d00 = (6 * s2 - 6 * s) / h, d10 = 3 * s2 - 4 * s + 1, d01 = -d00, d11 = 3 * s2 - 2 * s;
  return [
    h00 * tr.x[lo] + h10 * h * tr.vx[lo] + h01 * tr.x[hi] + h11 * h * tr.vx[hi],
    h00 * tr.y[lo] + h10 * h * tr.vy[lo] + h01 * tr.y[hi] + h11 * h * tr.vy[hi],
    d00 * tr.x[lo] + d10 * tr.vx[lo] + d01 * tr.x[hi] + d11 * tr.vx[hi],
    d00 * tr.y[lo] + d10 * tr.vy[lo] + d01 * tr.y[hi] + d11 * tr.vy[hi]
  ];
}
// lo stato all'istante t lungo una traiettoria
function sample(tr, t) {
  const n = tr.t.length;
  if (t <= 0) return [tr.x[0], tr.y[0], tr.vx[0], tr.vy[0]];
  if (t >= tr.t[n - 1]) return [tr.x[n - 1], tr.y[n - 1], tr.vx[n - 1], tr.vy[n - 1]];
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tr.t[m] <= t) lo = m; else hi = m; }
  return hermite(tr, lo, t);
}

// --- il moto dei punti per i valori correnti: le traiettorie da un lato della retta di simmetria sono calcolate,
// quelle dall'altro lato ne sono l'immagine speculare
export function motion(P0, T = T_END) {
  const P = pars(P0), K = START.k, half = [];
  for (let k = 0; k <= K; k++) { const [x0, y0] = startPoint(k); half.push(integrate(P, x0, y0, T)); }
  const F = new Float64Array(8);
  // lo stato del punto k (da −K a K) all'istante t
  const at = (k, t) => {
    let [x, y, vx, vy] = sample(half[Math.abs(k)], Math.min(T, Math.max(0, t)));
    if (k < 0) { [x, y] = mirror(x, y); [vx, vy] = mirrorV(vx, vy); }
    fields(P, x, y, F);
    const dPole = Math.hypot(x - POLE.x, y - POLE.y), dObj = Math.hypot(x - OBJ.x, y - OBJ.y);
    return { x, y, vx, vy, tau: F[0], Q: F[4], gamma: F[7], dtau: F[1] * vx + F[2] * vy, speed: Math.hypot(vx, vy), dPole, dObj,
      inRing: dPole < POLE.ring, inValley: dObj < VALLEY_R };
  };
  // quanti punti stanno entro l'anello rosso e quanti nella valle dell'oggetto all'istante t
  const count = t => {
    let ring = 0, valley = 0;
    for (let k = -K; k <= K; k++) { const s = at(k, t); if (s.inRing) ring++; else if (s.inValley) valley++; }
    return { ring, valley };
  };
  // la traccia del punto k: campioni fitti in tempo, per il disegno
  const track = (k, m = 480) => {
    const out = new Float64Array(3 * (m + 1));
    for (let i = 0; i <= m; i++) {
      const s = at(k, T * i / m);
      out[3 * i] = s.x; out[3 * i + 1] = s.y; out[3 * i + 2] = s.tau;
    }
    return out;
  };
  // il tempo che il punto k passa entro il raggio dato dal centro del polo
  const stay = (k, radius = 2 * POLE.s, m = 6000) => {
    let n = 0;
    for (let i = 0; i <= m; i++) if (at(k, T * i / m).dPole < radius) n++;
    return n * T / (m + 1);
  };
  return { P, T, K, half, at, count, track, stay, steps: half.map(h => h.t.length - 1) };
}

// --- la prova della spinta. Il fondo dell'imbuto: il minimo della tensione vicino al polo, che la pendenza della valle
// sposta di poco dal centro; se l'abbassamento è troppo piccolo perché ci sia un minimo, è il centro del polo.
export function poleBottom(P0) {
  const P = pars(P0), F = new Float64Array(8), A = new Float64Array(8), B = new Float64Array(8), h = 1e-5;
  let x = POLE.x, y = POLE.y;
  for (let i = 0; i < 60; i++) {
    fields(P, x, y, F); fields(P, x + h, y, A); fields(P, x, y + h, B);
    const gx = F[1], gy = F[2], hxx = (A[1] - gx) / h, hxy = (A[2] - gy) / h, hyy = (B[2] - gy) / h, det = hxx * hyy - hxy * hxy;
    if (!(det > 0 && hxx > 0)) break;
    const dx = (hyy * gx - hxy * gy) / det, dy = (hxx * gy - hxy * gx) / det;
    x -= dx; y -= dy;
    if (Math.hypot(x - POLE.x, y - POLE.y) > POLE.ring) break;
    if (Math.hypot(dx, dy) < 1e-12) return [x, y, true];
  }
  return [POLE.x, POLE.y, false];
}
// Due punti, uno sul fondo di x_obj e uno sul fondo di x_f, ricevono la stessa energia cinetica PUSH.energy, nella
// metrica conforme: ½ Q⁻² |ẋ|² (§9.2, eq. 17). Quello di x_obj è spinto lungo la freccia verde della stampa, quello di x_f
// verso l'oggetto, dove la pendenza della valle lo aiuterebbe a uscire.
export function pushed(P0, T = T_PUSH, energy = PUSH.energy) {
  const P = pars(P0), F = new Float64Array(8), b = poleBottom(P), a = Math.atan2(PUSH.toward[1] - OBJ.y, PUSH.toward[0] - OBJ.x);
  const starts = [[OBJ.x, OBJ.y], [b[0], b[1]]], dirs = [[Math.cos(a), Math.sin(a)], [-UX, -UY]];
  const tr = starts.map(([x, y], i) => { const v = fields(P, x, y, F)[4] * Math.sqrt(2 * energy); return integrate(P, x, y, T, 1e-7, [v * dirs[i][0], v * dirs[i][1]], true); });
  // lo stato del punto i (0: quello di x_obj, 1: quello di x_f) all'istante t; gone: è uscito dalla sezione disegnata
  const at = (i, t) => {
    const [x, y, vx, vy] = sample(tr[i], Math.min(T, Math.max(0, t)));
    fields(P, x, y, F);
    const gone = tr[i].exit !== null && t >= tr[i].exit;
    return { x, y, vx, vy, tau: F[0], Q: F[4], gamma: F[7], dtau: F[1] * vx + F[2] * vy, speed: gone ? 0 : Math.hypot(vx, vy), dist: Math.hypot(x - starts[i][0], y - starts[i][1]), gone };
  };
  // la distanza massima raggiunta dal proprio fondo e l'istante in cui è raggiunta
  const far = tr.map((q, i) => {
    let d = 0, t = 0;
    for (let j = 0; j < q.t.length; j++) { const e = Math.hypot(q.x[j] - starts[i][0], q.y[j] - starts[i][1]); if (e > d) { d = e; t = q.t[j]; } }
    return { d, t };
  });
  return { P, T, tr, at, starts, dirs, far, exit: tr.map(q => q.exit), steps: tr.map(q => q.t.length - 1), bottom: b };
}

