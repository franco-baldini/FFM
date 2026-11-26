// Modello della figura «metrica-conforme» — libro: §5.3, eq. (5), Figura 11; §14.2 per la gola.
//   ds² = (1/Q(x)²) · ds0²          la distanza è divisa per l'investimento, non per il suo quadrato
// La figura mostra una sezione a due dimensioni dello spazio delle rappresentazioni: una rete di nodi
// (le rappresentazioni) e di archi (le connessioni associative), e su di essa il campo dell'investimento Q.
// Il costo di un percorso è la sua lunghezza nella metrica conforme: ∫ ds = ∫ ds0 / Q.

// La sezione: 6 × 5 unità, come nella figura a stampa
export const DOMAIN = { x: [-3, 3], y: [-2.5, 2.5] };

// I nodi, gli archi e il percorso rosso sono quelli della figura a stampa (misurati sull'immagine)
export const NODES = {
  A: [-2.60, 1.42], B: [-1.43, 2.03], C: [-0.26, 1.52], D: [1.10, 1.94], E: [-2.21, -0.22], F: [-0.94, 0.40], G: [0.52, 0.30],
  H: [2.46, 1.31], I: [-1.52, -1.55], J: [1.88, 0.20], K: [-0.16, -1.14], L: [1.00, -1.65], M: [2.46, -1.24]
};
export const EDGES = ['AB', 'AE', 'BC', 'BF', 'CD', 'CF', 'CG', 'DG', 'DH', 'EF', 'EI', 'FG', 'FK', 'GJ', 'GK', 'HJ', 'IK', 'JM', 'KL', 'LM'];
export const PATH = ['B', 'F', 'G', 'K', 'L'];

// L'investimento del disegno del libro, ricostruito dalla figura: una sola zona investita, a campana,
// su un fondo uniforme. Q_alto è l'investimento al centro della zona, Q_basso quello del fondo.
export const BOOK = { lam: 1, qa: 3.7, qb: 1, s: 1.2, cx: 0.8, cy: -0.9 };
// La gola del §14.2: investimento dieci ai due capi del percorso e un decimo nella gola. La larghezza delle
// due zone è scelta in modo che la gola occupi nove decimi del tragitto: la distanza vale allora nove volte quella piatta.
export const GORGE = { lam: 1, qa: 10, qb: 0.1, s: 0.1 };
export const EPS = 1e-3;                 // tetto sull'investimento: Q ≤ 1/ε (§8.5.2, §9.3)

// I centri delle zone investite: uno solo, dove lo si mette, oppure i due capi del percorso rosso
export const centres = (P, mode = 'zona') => (mode === 'capi' ? [NODES[PATH[0]], NODES[PATH[PATH.length - 1]]] : [[P.cx, P.cy]]);

/**
 * Il campo dell'investimento Q(x1, x2): fondo Q_basso, che sale a Q_alto al centro di ciascuna zona, con
 * larghezza σ; il tutto riscalato da λ (la riscalatura Q → λQ del §5.3). Con due zone il campo vale
 * Q_alto in entrambi i centri e non lo supera mai.
 */
export function field(P, mode = 'zona') {
  const cs = centres(P, mode), k = 1 / (2 * P.s * P.s), d = P.qa - P.qb;
  return (x, y) => {
    let miss = 1;
    for (const [a, b] of cs) miss *= 1 - Math.exp(-((x - a) ** 2 + (y - b) ** 2) * k);
    return Math.min(1 / EPS, P.lam * (P.qb + d * (1 - miss)));
  };
}

// estremi del campo sulla sezione (per la scala verticale e i colori)
export function extremes(P, mode = 'zona') {
  const Q = field(P, mode), { x: X, y: Y } = DOMAIN;
  let lo = Infinity, hi = -Infinity;
  const see = (x, y) => { const q = Q(x, y); if (q < lo) lo = q; if (q > hi) hi = q; };
  for (let i = 0; i <= 24; i++) for (let j = 0; j <= 20; j++) see(X[0] + (X[1] - X[0]) * i / 24, Y[0] + (Y[1] - Y[0]) * j / 20);
  for (const [a, b] of centres(P, mode)) see(Math.min(X[1], Math.max(X[0], a)), Math.min(Y[1], Math.max(Y[0], b)));
  return { lo, hi };
}

const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// ∫ ds0 / Q lungo il segmento da a a b (regola di Simpson)
export function segmentCost(Q, a, b, n = 400) {
  const L = dist(a, b);
  let s = 0;
  for (let i = 0; i <= n; i++) {
    const u = i / n, w = i === 0 || i === n ? 1 : i % 2 ? 4 : 2;
    s += w / Q(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u);
  }
  return L * s / (3 * n);
}

/** Il costo di un percorso sulla rete: nello spazio piatto (∫ds0, la sua lunghezza) e nello spazio deformato (∫ds). */
export function pathCost(Q, path = PATH) {
  let flat = 0, conf = 0;
  for (let i = 1; i < path.length; i++) {
    const a = NODES[path[i - 1]], b = NODES[path[i]];
    flat += dist(a, b);
    conf += segmentCost(Q, a, b);
  }
  return { flat, conf, ratio: conf / flat };
}

// punti di un arco per disegnarlo adagiato sulla superficie
export function edgePoints(e, n = 14) {
  const a = NODES[e[0]], b = NODES[e[1]], out = [];
  for (let i = 0; i <= n; i++) out.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
  return out;
}
