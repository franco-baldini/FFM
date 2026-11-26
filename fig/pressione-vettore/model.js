// Modello della figura «pressione-vettore» — libro: Figura 15 (§8.1); il campo e la sua norma ai §8.2, §8.4 e §8.5;
// la rottura O(4) → G_obj al §10.2.2.
//   F(x) = −∇_g τ(x)                    (11)   la forza pulsionale: il gradiente negativo della tensione, nella metrica g = Q⁻² g₀
//   ‖F(x)‖_g = Q(x) · ‖∇₀τ(x)‖₀         (10)   il suo modulo: investimento locale per variazione piatta della tensione
//   Q(x) = 1 / (τ(x) + ε),  ε = 10⁻³    (12)   la relazione fra investimento e tensione, con la costante posta uguale a uno (§8.5.2)
// Nell'Es la tensione dipende dalla sola distanza da un centro, cosicché il campo è radiale: nessuna direzione è
// privilegiata, mentre il centro lo è (§10.2.1). Quando l'oggetto è reperito come separato l'investimento di x_obj fissa
// un asse (§10.2.2): l'investimento si concentra in un punto, nel quale si scava una valle (§8.2). La pulsione come
// vettore è il valore del campo nel punto x₀ in cui lo si valuta: ‖F(x₀)‖_g è il modulo, e la direzione di F(x₀) punta
// verso l'oggetto (§8.2).
//
// Dal libro vengono le tre equazioni, ε e la condizione che la tensione non superi l'unità (§7.4). La FORMA del rilievo
// non c'è né nella figura né nel testo: il profilo a campana dell'addensamento al centro e della valle dell'oggetto, e le
// loro misure, sono scelte di questa figura. L'addensamento occupa il contenitore e fuori si annulla, cosicché nell'Es
// la tensione vi è uniforme e il fondo della valle è esattamente x_obj. La sezione è piana (lo spazio delle
// rappresentazioni ha quattro dimensioni): delle rotazioni O(4) attorno al centro vi restano quelle del piano, e di G_obj
// la riflessione che scambia i due lati dell'asse. L'unità di lunghezza è il raggio del contenitore; x₀ è il suo centro.

export const EPS = 1e-3;                                   // ε, §8.5.2
export const NEED = { tb: 0.93, d: 0.07, a: 1 };           // l'Es: una tensione di fondo, e sopra l'addensamento del bisogno, di raggio a; al centro τ = 1
export const WELL = { s: 1.5 };                            // la larghezza della valle dell'oggetto
// --- misure della figura a stampa, in raggi del contenitore
export const D_OBJ = 2.18;                                 // la distanza di x_obj dal centro
export const ARROWS = 16, R0 = 0.09, LEN = 0.60;           // le sedici frecce dell'Es: da 0,09 a 0,69
export const ANCHOR = R0 + LEN / 2;                        // il punto di mezzo di ogni freccia: è lì che la freccia è ancorata
export const LEN_FLOW = 0.16;                              // le freccette del pannello destro: lunghe 0,16, a 0,41 dal centro in media
export const HOLE = 15.2;                                  // la semiapertura del foro, in gradi
export const RED = [1.003, 1.937];                         // la freccia rossa: dal foro verso x_obj

const bell = (r2, s) => Math.exp(-r2 / (2 * s * s));
// l'addensamento: (1 − r²/a²)³ dentro il raggio a, zero fuori; si raccorda con continuità fino alla derivata seconda
const core = r2 => Math.max(0, 1 - r2 / (NEED.a * NEED.a));
/** La tensione dell'Es: dipende dalla sola distanza dal centro (§10.2.1). */
export const tauEs = (x, y) => NEED.tb + NEED.d * core(x * x + y * y) ** 3;
/** L'investimento di fondo dell'Es, quello che vi ha un punto alla distanza di x_obj: sotto questo valore non c'è oggetto. */
export const Q_MIN = 1 / (NEED.tb + EPS);
export const Q_MAX = 25;
export const BOOK = { q: 10, th: 0 };                      // all'apertura: l'investimento dell'oggetto e la sua direzione, in gradi
export const ES = { q: Q_MIN, th: 0 };

const clampQ = q => Math.min(Q_MAX, Math.max(Q_MIN, q));
/** Dove sta l'oggetto e quanto è profonda la valle: per la (12), τ(x_obj) = 1/Q(x_obj) − ε. */
export function object(P) {
  const a = P.th * Math.PI / 180, q = clampQ(P.q);
  return { x: D_OBJ * Math.cos(a), y: D_OBJ * Math.sin(a), q, depth: q <= Q_MIN ? 0 : Math.max(0, NEED.tb - (1 / q - EPS)) };
}
export function tau(P, x, y) {
  const o = object(P);
  return tauEs(x, y) - o.depth * bell((x - o.x) ** 2 + (y - o.y) ** 2, WELL.s);
}
/** ∇₀τ: il gradiente della tensione nella metrica piatta. */
export function grad(P, x, y) {
  const o = object(P), b = 6 * NEED.d * core(x * x + y * y) ** 2 / (NEED.a * NEED.a);
  const w = o.depth * bell((x - o.x) ** 2 + (y - o.y) ** 2, WELL.s) / (WELL.s * WELL.s);
  return [-b * x + w * (x - o.x), -b * y + w * (y - o.y)];
}
/** (12) */
export const Q = (P, x, y) => 1 / (tau(P, x, y) + EPS);
/**
 * Il campo in un punto. comp: le componenti di F = −∇_g τ = −Q² ∇₀τ (11); norm: il modulo nella metrica g, che per la
 * (10) è Q · ‖∇₀τ‖₀; dir: la direzione, quella in cui la tensione scende più in fretta.
 */
export function field(P, x, y) {
  const [gx, gy] = grad(P, x, y), n0 = Math.hypot(gx, gy), q = Q(P, x, y);
  return { q, n0, norm: q * n0, comp: [-q * q * gx, -q * q * gy], dir: n0 > 1e-12 ? [-gx / n0, -gy / n0] : [0, 0] };
}
/** C'è un oggetto quando la valle c'è: allora il campo ha un asse, e delle rotazioni attorno al centro non ne resta nessuna. */
export const found = P => object(P).depth > 0;
/** La pulsione come vettore: il valore del campo in x₀ (§8.2). angle è la direzione in gradi, null se il campo vi è nullo. */
export function vector(P) {
  const f = field(P, 0, 0), ok = f.norm > 1e-12;
  return { norm: f.norm, q: f.q, n0: f.n0, tau: 1 / f.q - EPS, dir: f.dir, angle: ok ? Math.atan2(f.dir[1], f.dir[0]) * 180 / Math.PI : null };
}
const BOOK_NORM = vector(BOOK).norm;
/** Il modulo del vettore rispetto a quello della figura del libro: è la lunghezza della freccia rossa. */
export const strength = P => vector(P).norm / BOOK_NORM;
/** Il foro si apre con il vettore, fino all'apertura della stampa. */
export const opening = P => Math.min(1, strength(P));

// --- le frecce: tratti di linea del campo, lunghi LEN, ciascuno a cavallo della propria ancora
function march(P, x, y, sign, length, n) {
  const h = length / n, pts = [];
  const d = (u, v) => field(P, u, v).dir;
  let last = null;
  for (let i = 0; i < n; i++) {
    const k1 = d(x, y), k2 = d(x + sign * h / 2 * k1[0], y + sign * h / 2 * k1[1]);
    const k3 = d(x + sign * h / 2 * k2[0], y + sign * h / 2 * k2[1]), k4 = d(x + sign * h * k3[0], y + sign * h * k3[1]);
    const dx = (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]) / 6, dy = (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]) / 6;
    // dove la tensione ha un massimo o una sella il campo è nullo e la direzione si rovescia: la linea finisce lì
    if (Math.hypot(dx, dy) < 0.5 || (last && dx * last[0] + dy * last[1] < 0)) break;
    x += sign * h * dx; y += sign * h * dy; last = [dx, dy];
    pts.push([x, y]);
  }
  return pts;
}
export const anchor = k => { const a = 2 * Math.PI * k / ARROWS; return [ANCHOR * Math.cos(a), ANCHOR * Math.sin(a)]; };
/**
 * La lunghezza delle frecce. Non misura nulla: è quella che hanno nella stampa, 0,60 nell'Es e 0,16 con l'oggetto
 * reperito, e passa dall'una all'altra man mano che il vettore cresce.
 */
export const arrowLength = P => LEN - (LEN - LEN_FLOW) * opening(P) ** 2;
/** La freccia k: i punti della linea del campo che passa per la sua ancora, dalla coda alla punta. */
export function streamlet(P, k, length = arrowLength(P), n = 30) {
  const [x0, y0] = anchor(k);
  if (field(P, x0, y0).n0 <= 1e-12) return [[x0, y0]];
  return [...march(P, x0, y0, -1, length / 2, n).reverse(), [x0, y0], ...march(P, x0, y0, 1, length / 2, n)];
}
/** La linea del campo che parte da un punto, seguita per una lunghezza data: serve a vedere dove porta. */
export const flow = (P, x, y, length, n = 400) => [[x, y], ...march(P, x, y, 1, length, n)];

/** Tutto ciò che la figura legge e scrive, in un colpo solo. */
export function describe(P) {
  const o = object(P), v = vector(P), s = v.norm / BOOK_NORM;
  return { object: o, found: o.depth > 0, vector: v, strength: s, opening: Math.min(1, s), tauObj: tau(P, o.x, o.y), qObj: Q(P, o.x, o.y) };
}
