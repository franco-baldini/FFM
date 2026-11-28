// Stampa i numeri chiave dei modelli JS, da confrontare con il calcolo di riferimento in Python.
import * as A from '../fig/angoscia/model.js';
import * as S from '../fig/sombrero/model.js';
import * as K from '../fig/piacere-cinematico/model.js';
import * as D from '../fig/piacere-dinamico/model.js';
const presets = {
  auto: { src: 'exc', prof: 'rect', q: 5.4, T: 0.9, g: 3 },
  lento: { src: 'exc', prof: 'ramp', q: 5.4, T: 12, g: 3 },
  segnale: { src: 'ego', q: 1.2, g: 3 },
  preparato: { src: 'exc', prof: 'rect', q: 5.4, T: 0.9, g: 13 },
  lattante: { src: 'exc', prof: 'ramp', q: 5.4, T: 12, g: 0.8, thr: 0.3 },
  impulso_lattante: { src: 'ego', q: 1.2, g: 1 }     // un impulso con la viscosità del lattante: si prolunga, e per questo il lattante non produce il segnale
};
const out = { angoscia: {}, sombrero: {} };
for (const [k, p] of Object.entries(presets)) {
  const tEnd = p.src === 'ego' ? 8 : 14, sim = A.simulate(p, tEnd), m = A.metrics(sim, p.thr ?? 0.5);
  const at = t => { let i = sim.t.findIndex(x => x >= t); return { x: sim.x[i], v: sim.v[i] }; };
  out.angoscia[k] = { peak: m.peak, tPeak: m.tPeak, above: m.above, xmax: m.xmax, x13: at(13).x, xEnd: sim.x[sim.x.length - 1] };
  if (p.src === 'ego') { const i = sim.t.findIndex((t, j) => j > 0 && t === sim.t[j - 1]); out.angoscia[k].vBefore = sim.v[i - 1]; out.angoscia[k].vAfter = sim.v[i]; }
}
// --- le precisazioni delle versioni v117–v120 al §4.5: la condizione doppia (sotto 1/γ l'immissione aggiunge alla
// derivata la quantità stessa e non di più; a tensione ferma una quantità minore della soglia non basta mai, dove
// la tensione sta già salendo ne basta meno) e il regime sottosmorzato (la derivata
// non supera mai Q/ω0, sicché la soglia sull'afflusso ha per pavimento ω0 per il valore critico)
const peakOf = (q, T, g) => A.metrics(A.simulate({ src: 'exc', prof: 'rect', q, T, g }, 14), 0.5).peak;
out.angoscia_v117 = {
  w0: A.W0,
  shortT: [0.9, 0.5, 0.2, 0.05, 0.01].map(T => ({ T, peak: peakOf(5.4, T, 3) })),
  small: [0.9, 0.2, 0.05, 0.01].map(T => ({ T, peak: peakOf(0.4, T, 3) })),
  under: [0.01, 0.1, 0.4, 0.79].map(g => ({ g, Q: 0.6, peak: peakOf(0.6 * 12, 12, g) })),
  floor: [0.01, 0.1, 0.4, 0.8, 3].map(g => ({ g, Q: 0.19, peak: peakOf(0.19 * 12, 12, g) })),
  // v120: dove la tensione sta già salendo basta meno. L'impulso dell'Io sopra l'afflusso di fondo, a viscosità 3
  signal: [0.33, 0.34, 0.4].map(q => { const s = A.simulate({ src: 'ego', q, g: 3 }, 8), i = s.t.findIndex((t, j) => j > 0 && t === s.t[j - 1]);
    return { q, before: s.v[i - 1], after: s.v[i], peak: A.metrics(s, 0.5).peak, above: A.metrics(s, 0.5).above }; })
};
const P = { mu: Math.SQRT2, la: 1 };
const ang = [...Array(360).keys()].map(k => S.V(S.vRad(P) * Math.cos(k * Math.PI / 180), S.vRad(P) * Math.sin(k * Math.PI / 180), P));
// la discesa di riferimento fatta col campionatore della figura, a passi di un fotogramma (1/60 s = 0,104 unità di tempo)
function descent(e0, T, h = (1 / 60) / 0.16) {
  const smp = new S.Sampler(), ts = [];
  for (let t = 0; t < T; t += h) ts.push(...smp.step(h, S.QC + S.fallExcess(t, e0, T)));
  return ts;
}
const crep = (ts, e0, T, delta) => ts.filter(t => t < T && S.fallDrift(S.fallExcess(t, e0, T), e0, T) > delta).length;
const rest = (ts, e0, T, f) => ts.filter(t => t > T * (1 - 1 / f)).length / ts.length;
out.sombrero = {
  v: S.vRad(P), Vmin: S.Vmin(P), V0: S.V(0, 0, P),
  valleyVariation: Math.max(...ang) - Math.min(...ang),
  curvature: (S.dVr(S.vRad(P) + 1e-5, P) - S.dVr(S.vRad(P) - 1e-5, P)) / 2e-5,
  rTop: S.rTop(P, 0.5, 1.6), VatRTop: S.Vr(S.rTop(P, 0.5, 1.6), P),
  QC: S.QC, QW: S.QW, QS: S.QS, TS: S.TS, notch: S.NOTCH,
  interval: Object.fromEntries([2.5, 2.3, 1.67, 1.1, 1.02].map(q => [q, S.interval(q)])),
  intervalAtThreshold: String(S.interval(1)), intervalBelow: String(S.interval(0.25)),
  descents: [[0.67, 56], [1.3, 56], [1, 2000]].map(([e0, T]) => {
    const ts = descent(e0, T);
    return { e0, T, n: ts.length, total: S.fallTotal(e0, T), last: ts[ts.length - 1], crep01: crep(ts, e0, T, 0.1), crep001: crep(ts, e0, T, 0.01), rest2: rest(ts, e0, T, 2), rest10: rest(ts, e0, T, 10),
      leftHalf: S.fallLeft(e0 / 2, e0, T), driftHalf: S.fallDrift(e0 / 2, e0, T) };
  })
};

// --- Figura 4, modello cinematico del piacere: gli stati notevoli e la curva del libro su una griglia fitta
const kin = (S0, k3 = K.BOOK.k3, k4 = K.BOOK.k4) => {
  const smp = K.sample(S0), r = K.read(smp, k3, k4), n = r.pulses.length;
  return { pulses: n, first: n ? r.pulses[0].pMax : null, last: n ? r.pulses[n - 1].pMax : null, tFirst: n ? r.pulses[0].tMax : null,
    heights: r.pulses.map(x => x.pMax), endlust: r.endlust.p, tauB: smp.tauB, tauMax: smp.tauMax, pMax: r.pMax };
};
const saw = { form: 'saw', a: K.BOOK.a, per: K.BOOK.per };
const grid = (n, h) => Array.from({ length: n + 1 }, (_, i) => i / h);
const kSmp = K.sample(saw), kT = grid(6000, 20);
out.cinematico = {
  book: { ...K.BOOK, envA: K.ENV_A, envT: K.ENV_T, tB: K.T_B, tFall: K.T_FALL, rise: K.RISE, tEnd: K.T_END, ytop: K.YTOP },
  states: {
    denti: kin(saw), liscia: kin({ form: 'none', a: 0, per: 5 }), senza_amplificazione: kin(saw, K.BOOK.k3, 0),
    ondulazioni_lisce: kin({ form: 'smooth', a: 1, per: 5 }), periodo_3: kin({ form: 'saw', a: 1, per: 3 }),
    ampiezza_piccola: kin({ form: 'saw', a: 0.05, per: 5 }), periodo_7: kin({ form: 'saw', a: 1.5, per: 7 })
  },
  curve: { t: kT, tau: kT.map(t => K.at(kSmp, t, K.BOOK.k3, K.BOOK.k4).tau), p: kT.map(t => K.at(kSmp, t, K.BOOK.k3, K.BOOK.k4).p) }
};

// --- Figura 5, modello dinamico del piacere: il disegno, gli stati notevoli, i numeri delle note al §4.3
const dyn = (P, f = 0.95) => {
  const c = D.course(P, f);
  return { P, f, tB: c.tB, tauB: c.tauB, falls: c.falls.length, firstFall: c.falls.length ? c.falls[0].t0 : null, vorMax: c.vorMax,
    endlust: c.endlust.p, tauMin: c.tauMin, tauMax: c.tauMax, dur: c.dur, xmax: c.xmax, tinf: c.S.tinf, zeta: c.S.zeta, points: c.t.length };
};
const ex = g => ({ w0: 0.4, g, Q: 1, a: 1, wF: 2 });
const cB = D.course(D.BOOK), dT = grid(3000, 10);
out.dinamico = {
  book: D.BOOK, k3: D.K3, k4: D.K4, collapse: D.COLLAPSE, ytop: D.YTOP,
  cases: {
    disegno: dyn(D.BOOK), disegno_90: dyn(D.BOOK, 0.9), disegno_99: dyn(D.BOOK, 0.99),
    viscosita_piccola: dyn({ ...D.BOOK, g: 0.02 }), troppo_viscoso: dyn({ ...D.BOOK, g: 2.3 }), senza_forzamento: dyn({ ...D.BOOK, a: 0 }),
    esempio: dyn(ex(3)), critico: dyn({ ...D.BOOK, g: 0.1 }), disegno_vecchio: dyn({ ...D.BOOK, a: 0.145 }),
    sottosmorzato_forte: dyn({ w0: 0.3, g: 0.05, Q: 0.5, a: 1.5, wF: 1.1 }), estremo: dyn({ w0: 0.02, g: 10, Q: 0.065, a: 0.145, wF: 5 })
  },
  nota255: Object.fromEntries([0.95, 0.9, 0.99].map(f => [f, [0.5, 3, 10].map(g => D.course(ex(g), f).falls.length)])),
  nota255_rapido: [40, 200].map(wF => D.course({ ...ex(0.5), wF }).falls.length),
  nota254: { convessa: [0.1, 1, 5].map(z => D.envelopeTimes({ ...ex(z * 0.8), a: 0 }).share), supera: D.envelopeTimes({ ...ex(0.5), a: 0 }).over },
  pulses: cB.falls.map(x => [x.tMax, x.pMax]),
  curve: { t: dT, tau: dT.map(t => cB.at(t).tau), p: dT.map(t => cB.at(t).p) }
};
// --- Figura 11, metrica conforme: i costi del percorso rosso negli stati notevoli e il campo in alcuni punti
const G = await import('../fig/metrica-conforme/model.js');
const met = (P, mode = 'zona') => {
  const Q = G.field(P, mode), c = G.pathCost(Q), e = G.extremes(P, mode);
  return { P, mode, flat: c.flat, conf: c.conf, ratio: c.ratio, lo: e.lo, hi: e.hi, samples: Object.values(G.NODES).map(([x, y]) => Q(x, y)).concat([Q(0, 0), Q(-3, 2.5), Q(3, -2.5)]) };
};
out.metrica = {
  domain: G.DOMAIN, nodes: G.NODES, edges: G.EDGES, path: G.PATH, book: G.BOOK, gorge: G.GORGE, eps: G.EPS,
  cases: {
    piatto: met({ ...G.BOOK, qa: 1 }), libro: met(G.BOOK), raddoppiato: met({ ...G.BOOK, lam: 2 }), dimezzato: met({ ...G.BOOK, lam: 0.5 }),
    gola: met({ ...G.BOOK, ...G.GORGE }, 'capi'), fuori: met({ ...G.BOOK, cx: 2.6, cy: 2.1 }),
    capi_larghi: met({ ...G.BOOK, qa: 6, qb: 0.4, s: 0.8 }, 'capi'), zona_stretta: met({ ...G.BOOK, qa: 10, qb: 0.1, s: 0.1, cx: -0.94, cy: 0.4 }),
    estremo: met({ lam: 4, qa: 10, qb: 0.1, s: 3, cx: 3, cy: 2.5 })
  }
};
// --- Figura 13, grafo di contiguità: aperti, componenti, distanze e tracce condensabili negli stati notevoli
const T = await import('../fig/grafo-contiguita/model.js');
const gr = k => {
  const Gk = T.graph(k), pairs = {};
  for (const x of T.NAMES) for (const y of T.NAMES) if (x < y) pairs[x + y] = { contig: T.contiguous(Gk, x, y), sep: T.separable(Gk, x, y), d: Number.isFinite(T.distance(Gk, x, y)) ? T.distance(Gk, x, y) : null, twin: T.twins(Gk, x, y), mid: T.between(Gk, x, y) };
  return { key: k, layers: Object.fromEntries(T.NAMES.map(n => [n, T.layers(Gk, n)])), closedN: Object.fromEntries(T.NAMES.map(n => [n, T.closedN(Gk, n)])),
    components: T.components(Gk), twins: T.twinPairs(Gk), pairs };
};
out.grafo = { nodes: T.NODES, book: T.BOOK, cases: { libro: gr(T.BOOK), senza_archi: gr(''), primo_arco: gr(T.STATES.primo), due_componenti: gr(T.STATES.due), catena_triangolo: gr(T.STATES.catena),
  tolto_ab: gr(T.toggle(T.BOOK, 'a', 'b')), aggiunto_gh: gr(T.toggle(T.BOOK, 'g', 'h')) } };
// --- Figura 14, condensazione: la coppia (x, y) e il quoziente su tutti i grafi che si ottengono aggiungendo
// co-percezioni a partire dalle tracce isolate (il contesto a, b, c, d resta contiguo): 15 archi facoltativi, 32768 grafi
const C = await import('../fig/condensazione/model.js');
const OPT = [...'abcd'].flatMap(q => ['x' + q, 'y' + q]).concat(['xy'], [...'xyabcd'].map(q => q + 'e')).map(e => [...e].sort().join(''));
const fam = [];
for (let m = 0; m < (1 << OPT.length); m++) {
  const k = C.keyOf([...C.parse(C.CONTEXT), ...OPT.filter((e, i) => (m >> i) & 1)]), d = C.describe(k);
  fam.push([d.cond ? 1 : 0, d.why, d.sep ? 1 : 0, d.contig ? 1 : 0, d.cls.map(c => c.join('')).join(' '), d.Ux.join(''), d.Uy.join('')].join('|'));
}
const cd = k => { const d = C.describe(k); return { key: k, Nx: d.Nx, Ny: d.Ny, contig: d.contig, same: d.same, empty: d.empty, cond: d.cond, why: d.why, sep: d.sep, classes: d.cls.map(c => c.join('')), common: d.common, Ux: d.Ux, Uy: d.Uy, whole: d.whole }; };
out.condensazione = { pos: C.POS, fused: C.FUSED, book: C.BOOK, context: C.CONTEXT, drawn: C.DRAWN, scenes: C.SCENES, optional: OPT, family: fam,
  cases: { libro: cd(C.BOOK), disegno_originale: cd(C.DRAWN), nuova: cd(C.STATES.nuova), insieme: cd(C.STATES.insieme), isolate: cd(C.STATES.isolate),
    riacquistata: cd(C.add(C.STATES.nuova, 'y', 'e')), minimo: cd(C.keyOf([...C.scene('xab'), ...C.scene('yab')])), minimo_piu_uno: cd(C.keyOf([...C.scene('xab'), ...C.scene('yab'), 'ex'])) } };
// --- Figura 15, dalla pressione al vettore: la tensione, il campo e le sedici frecce negli stati notevoli, lungo il
// cursore dell'investimento e al variare della direzione dell'oggetto
const PV = await import('../fig/pressione-vettore/model.js');
const PTS = [[0, 0], [0.39, 0], [-0.39, 0], [0, 0.39], [0.3, -0.5], [-0.7, 0.2], [1, 0], [1.6, 0.4], [2.18, 0], [2.5, -0.3], [-1.5, 1.2], [0.05, 0.02], [1.54, 1.54], [-0.2, -0.33]];
const pvLines = P => Array.from({ length: PV.ARROWS }, (_, k) => {
  const s = PV.streamlet(P, k);
  let L = 0;
  for (let i = 1; i < s.length; i++) L += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
  return { tail: s[0], tip: s[s.length - 1], len: L, n: s.length, taus: s.map(q => PV.tau(P, q[0], q[1])) };
});
const pv = P => {
  const d = PV.describe(P), fl = PV.flow(P, 0, 0, 2.6);
  return { P, object: d.object, found: d.found, vector: d.vector, strength: d.strength, opening: d.opening, tauObj: d.tauObj, qObj: d.qObj, arrowLength: PV.arrowLength(P),
    samples: PTS.map(([x, y]) => { const f = PV.field(P, x, y); return { tau: PV.tau(P, x, y), grad: PV.grad(P, x, y), Q: f.q, n0: f.n0, norm: f.norm, comp: f.comp, dir: f.dir }; }),
    lines: pvLines(P), flowEnd: fl[fl.length - 1] };
};
const invQ = Array.from({ length: 41 }, (_, i) => 1 / (1 / PV.Q_MIN + (1 / PV.Q_MAX - 1 / PV.Q_MIN) * i / 40));
out.pressione = { eps: PV.EPS, need: PV.NEED, well: PV.WELL, d_obj: PV.D_OBJ, arrows: PV.ARROWS, r0: PV.R0, len: PV.LEN, anchor: PV.ANCHOR, len_flow: PV.LEN_FLOW, hole: PV.HOLE, red: PV.RED,
  q_min: PV.Q_MIN, q_max: PV.Q_MAX, book: PV.BOOK, points: PTS,
  cases: { es: pv(PV.ES), libro: pv(PV.BOOK), ruotato: pv({ q: PV.BOOK.q, th: 135 }), profondo: pv({ q: PV.Q_MAX, th: 0 }), poco: pv({ q: 1.3, th: 0 }), medio: pv({ q: 2.2, th: -60 }),
    es_ruotato: pv({ q: PV.Q_MIN, th: 77 }), primo_passo: pv({ q: 1.11, th: 22.5 }), sotto_il_minimo: pv({ q: 0.5, th: 0 }), sopra_il_massimo: pv({ q: 400, th: 0 }) },
  sweep: invQ.map(q => { const d = PV.describe({ q, th: 0 }); return [q, d.object.depth, d.vector.norm, d.strength, d.opening, d.vector.tau, d.vector.angle, PV.arrowLength({ q, th: 0 })]; }),
  turn: [-180, -157.5, -112.5, -90, -45, -22.5, 0, 22.5, 45, 67.5, 90, 135, 180, 13, -71.3, 101.9].map(th => {
    const P = { q: PV.BOOK.q, th }, d = PV.describe(P);
    return { th, norm: d.vector.norm, angle: d.vector.angle, depth: d.object.depth, tauObj: d.tauObj, tips: pvLines(P).map(l => l.tip), tails: pvLines(P).map(l => l.tail) };
  }) };
// --- Figura 16, le valli secondarie lungo la geodetica: il paesaggio, il moto della (13) lungo la linea rossa per varie
// profondità delle valli e varie viscosità, i pulsi di piacere, l'energia meccanica, la soglia dell'arresto
const VS = await import('../fig/valli-secondarie/model.js');
const VS_PTS = [[1, 0], [0.9, 0], [0.832, 0], [0.7, 0.05], [0.5, -0.08], [0.3, 0.02], [0.239, 0], [0.1, 0.1], [0.05, -0.03], [0, 0], [-0.1, 0.2], [0.6, 0.3], [1.04, -0.33]];
const VS_VEL = [[0, 0], [-0.4, 0], [-0.3, 0.2], [1.1, -0.7], [0.05, 0.9]];
const vsRun = (a, g) => {
  const m = VS.motion({ a, g }), fr = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 0.99, 1];
  return { a, g, kind: m.kind, name: m.name, T: m.T, tLast: m.tLast, steps: m.n, vorMax: m.vorMax,
    endlust: m.endlust ? { p: m.endlust.pMax, s: m.endlust.sMax, t: m.endlust.tMax } : null,
    pulses: m.pulses.map(q => [q.t0, q.t1, q.tMax, q.sMax, q.pMax, q.end ? 1 : 0]),
    samples: fr.map(f => { const q = m.at(f * m.tLast); return [f * m.tLast, q.s, q.v, q.tau, q.p, q.E, q.Q]; }),
    sMin: Math.min(...m.s), sMax: Math.max(...m.s), eFirst: m.E[0], eLast: m.E[m.n - 1],
    pNeg: Math.min(...m.p), risePleasure: Math.max(...m.p.map((q, i) => (m.dtau[i] > 0 ? q : 0))) };
};
const vsGrid = [0, ...Array.from({ length: 61 }, (_, i) => VS.G_MIN * (VS.G_MAX / VS.G_MIN) ** (i / 60))];
out.valli = {
  eps: VS.EPS, well: VS.WELL, width: VS.WIDTH, valleys: VS.VALLEYS, domain: VS.DOMAIN, start: VS.START, k3: VS.K3, k4: VS.K4,
  a_max: VS.A_MAX, g_min: VS.G_MIN, g_max: VS.G_MAX, t_cap: VS.T_CAP, t_still: VS.T_STILL, book: VS.BOOK, g0: VS.G0,
  points: VS_PTS, velocities: VS_VEL,
  profile: Object.fromEntries([0, 0.5, 1, 2].map(a => [a, Array.from({ length: 41 }, (_, i) => { const q = VS.profile({ a }, i / 40); return [i / 40, q.tau, q.d1, q.d2]; })])),
  field: Object.fromEntries([0.4, 1].map(a => [a, VS_PTS.map(([x, y]) => ({ tau: VS.tau2({ a }, x, y), grad: VS.grad2({ a }, x, y),
    acc: VS_VEL.map(([vx, vy]) => VS.acc2({ a, g: 0.7 }, x, y, vx, vy)), acc0: VS_VEL.map(([vx, vy]) => VS.acc2({ a, g: 0 }, x, y, vx, vy)) }))])),
  extrema: Object.fromEntries([0.25, 0.5, 1, 2].map(a => [a, VS.extrema({ a })])),
  cost: Object.fromEntries([0, 0.5, 1, 2].map(a => [a, VS.cost({ a })])),
  critical: Object.fromEntries([0, 0.1, 0.5, 1, 1.5, 2].map(a => [a, VS.critical({ a })])),
  threshold: Object.fromEntries([0, 0.1, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2].map(a => [a, VS.threshold({ a })])),
  runs: [[1, 0], [1, VS.G0], [1, 0.3], [1, 0.4], [1, 0.6], [1, 0.62], [1, 0.65], [1, 0.7], [1, 1], [1, 5], [1, 8], [1, 15], [1, 20], [0.5, 0], [0.5, 0.2], [0.5, 0.45], [2, 0.3], [2, 1], [2, 12], [2, 20],
    [0.2, 0.1], [0.2, 0.3], [0.05, 0], [0.05, 5], [0.01, 0], [0, 0], [0, 1]].map(([a, g]) => vsRun(a, g)),
  sweep: Object.fromEntries([0.1, 0.25, 0.5, 1, 1.5, 2].map(a => [a, vsGrid.map(g => { const m = VS.motion({ a, g }); return [g, m.kind, m.name, m.T, m.pulses.length]; })]))
};
// --- Figura 17, attrazione normale e fissazione: la piega del §A1.1, i campi (tensione, investimento, viscosità), la
// norma (10), l'accelerazione della (13), la soglia sull'esponente, gli anelli, le partenze, il moto dei nove punti
const AF = await import('../fig/attrazione-fissazione/model.js');
const AF_P = { libro: AF.BOOK, piatto5: { r: AF.R_BOOK, n: 5, d: 0 }, piatto3: { r: AF.R_BOOK, n: 3, d: 0 }, sotto: { r: AF.R_BOOK, n: 1.5, d: AF.D_PRINT },
  senza: { r: 1, n: 3, d: AF.D_PRINT }, niente: { r: 1, n: 3, d: 0 }, medio: { r: 4, n: 2.5, d: 0.2 }, estremo: { r: 12, n: 5, d: 0.5 } };
const AF_PTS = [[AF.POLE.x, AF.POLE.y], [AF.OBJ.x, AF.OBJ.y], [-0.4, 0.3], [-0.3, 0.2], [-0.5, 0.35], [0, 0], [0.2, -0.3], [0.5, 0.1], [-0.9, 0.7], [0.9, -0.7], [-0.36, 0.11], [-0.27, 0.27]];
const AF_VEL = [[0, 0], [0.5, -0.3], [-0.2, 0.9], [3, 1], [-0.01, 0.02]];
const afTimes = [0.25, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12];
const afBis = (f, lo, hi) => { for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (f(mid)) hi = mid; else lo = mid; } return hi; };
const afRun = P => {
  const m = AF.motion(P), pts = [];
  for (let k = 0; k <= m.K; k++) {
    let dmin = 9, tIn = null, tOut = null, tObj = null;
    for (let i = 0; i <= 12000; i++) {
      const t = i / 1000, s = m.at(k, t);
      dmin = Math.min(dmin, s.dPole);
      if (tIn === null && s.inRing) tIn = t;
      if (tIn !== null && s.inRing) tOut = t;
      if (tObj === null && s.dObj < 0.05) tObj = t;
    }
    const e = m.at(k, m.T);
    pts.push({ k, samples: afTimes.map(t => { const s = m.at(k, t); return [t, s.x, s.y, s.vx, s.vy, s.tau, s.dtau]; }), dmin, tIn, tOut: e.inRing ? null : tOut, tObj, endRing: e.inRing, endSpeed: e.speed, endDPole: e.dPole, stay: m.stay(k),
      mirror: (() => { const a = m.at(k, 3.3), b = m.at(-k, 3.3); return [a.x, a.y, a.vx, a.vy, b.x, b.y, b.vx, b.vy]; })() });
  }
  return { P, steps: m.steps, counts: [0, 1, 2, 3, 4, 5, 6, 8, 10, 12].map(t => [t, m.count(t).ring, m.count(t).valley]), pts };
};
// la prova della spinta: i due moti campionati, con l'istante e il punto d'uscita e la distanza massima dal fondo
const afPushTimes = [0, 0.005, 0.01, 0.02, 0.03, 0.05, 0.1, 0.2, 0.3, 0.5, 0.59, 1, 1.5, 2];
const afPush = (P, e = AF.PUSH.energy, T = AF.T_PUSH) => {
  const m = AF.pushed(P, T, e);
  return { P, e, T, bottom: m.bottom, starts: m.starts, dirs: m.dirs, exit: m.exit, far: m.far, steps: m.steps,
    exitAt: m.exit.map((t, i) => { if (t === null) return null; const s = m.at(i, t); return [s.x, s.y, s.vx, s.vy]; }),
    samples: [0, 1].map(i => afPushTimes.filter(t => t <= T && (m.exit[i] === null || t < m.exit[i])).map(t => { const s = m.at(i, t); return [t, s.x, s.y, s.vx, s.vy, s.tau, s.dist]; })) };
};
// la spinta che basta a ciascun punto per lasciare la propria valle: quello dell'oggetto esce dalla sezione o resta oltre il
// raggio della valle, quello del polo esce dalla sezione o resta fuori dall'anello rosso
const afOut = (P, i, e) => { const m = AF.pushed(P, AF.T_END, e); return m.exit[i] !== null || m.at(i, AF.T_END).dist > (i === 0 ? AF.VALLEY_R : AF.POLE.ring); };
const afThr = (P, i, top = 400) => { if (!afOut(P, i, top)) return null; let lo = 0.01, hi = top; for (let k = 0; k < 40; k++) { const mid = Math.sqrt(lo * hi); if (afOut(P, i, mid)) hi = mid; else lo = mid; } return hi; };
// la salita che ciascun punto ha davanti: fino al bordo della sezione lungo la spinta, e fino alla sella fra l'imbuto e la valle
const afClimb = P => {
  const m = AF.pushed(P), b = m.bottom, d = m.dirs[1], e = m.at(0, m.exit[0] ?? 0);
  let top = -1, at = 0;
  for (let s = 0; s <= 0.6; s += 0.0005) { const t = AF.tau(P, b[0] + s * d[0], b[1] + s * d[1]); if (t > top) { top = t; at = s; } }
  return { valley: m.exit[0] === null ? null : e.tau - AF.tau(P, AF.OBJ.x, AF.OBJ.y), edge: [e.x, e.y], pole: top - AF.tau(P, b[0], b[1]), saddle: at, tauBottom: AF.tau(P, b[0], b[1]) };
};
out.attrazione = {
  push: {
    energy: AF.PUSH.energy, toward: AF.PUSH.toward, t_push: AF.T_PUSH,
    runs: Object.fromEntries(Object.entries(AF_P).map(([k, P]) => [k, afPush(P)])),
    // con spinte diverse: fin dove arrivano i due punti, e se escono
    scan: [0.25, 0.5, 0.9, 1, 1.5, 3].map(e => { const m = AF.pushed(AF.BOOK, AF.T_END, e); return { e, far: m.far.map(q => q.d), exit: m.exit, end: [0, 1].map(i => m.at(i, AF.T_END).dist) }; }),
    climb: afClimb(AF.BOOK),
    thr_obj: afThr(AF.BOOK, 0),
    thr_pole: [2.3, 2.5, 3, 3.5, 4].map(n => [n, afThr({ ...AF.BOOK, n }, 1)]),
    thr_pole_r: [2, 6, AF.R_BOOK, 12].map(r => [r, afThr({ ...AF.BOOK, r }, 1)]),
    thr_pole_d: [0, 0.1, 0.2, AF.D_PRINT, 0.5].map(d => [d, afThr({ ...AF.BOOK, d }, 1)])
  },
  eps: AF.EPS, domain: AF.DOMAIN, obj: AF.OBJ, pole: AF.POLE, d_print: AF.D_PRINT, g0: AF.G0, a_dep: AF.A_DEP, n_book: AF.N_BOOK, r_book: AF.R_BOOK, fold_cal: AF.FOLD, book: AF.BOOK,
  r_max: AF.R_MAX, n_max: AF.N_MAX, d_max: AF.D_MAX, t_end: AF.T_END, start: AF.START, npts: AF.NPTS, valley_r: AF.VALLEY_R,
  fold: AF.fold(),
  fold_curve: [0.1, 0.232, 0.5, 0.6559, 1, 1.336, 2, 2.069, 2.511, 3].map(B => [B, AF.foldCurve(B)]),
  fields: Object.fromEntries(Object.entries(AF_P).map(([k, P]) => [k, AF_PTS.map(([x, y]) => ({ x, y, f: Array.from(AF.fields(P, x, y)), force: AF.forceNorm(P, x, y),
    acc: AF_VEL.map(([vx, vy]) => AF.acc(P, x, y, vx, vy)), energy: AF_VEL.map(([vx, vy]) => AF.energy(P, x, y, vx, vy)) }))])),
  nstar: [1, 1.0001, 1.5, 2, 3, 5, 8, 10, AF.R_BOOK, 12, 100].map(r => [r, AF.nStar(r)]),
  ratio: [1, 2, 5, 10, AF.R_BOOK, 12].flatMap(r => [0, 1, 2, AF.nStar(r), 3, 5].map(n => [r, n, AF.transitRatio(r, n)])),
  at_pole: Object.fromEntries(Object.entries(AF_P).map(([k, P]) => [k, AF.atPole(P)])),
  rings: Object.fromEntries([1, 2, 5, AF.R_BOOK, 12].map(r => [r, AF.meshRings({ r, n: 3, d: 0 })])),
  starts: Array.from({ length: AF.NPTS }, (_, i) => AF.startPoint(i - AF.START.k)),
  runs: Object.fromEntries(Object.entries(AF_P).map(([k, P]) => [k, afRun(P)])),
  // da quale esponente il punto centrale è ancora entro l'anello alla fine: con l'imbuto della stampa e con la tensione piatta
  hold_print: afBis(n => AF.motion({ r: AF.R_BOOK, n, d: AF.D_PRINT }).at(0, AF.T_END).inRing, 1.2, 3),
  hold_flat: afBis(n => AF.motion({ r: AF.R_BOOK, n, d: 0 }).at(0, AF.T_END).inRing, 3, 5),
  held_vs_n: [1.5, 1.8, 2, 2.29, 2.5, 3, 4, 5].map(n => [n, AF.motion({ r: AF.R_BOOK, n, d: AF.D_PRINT }).count(AF.T_END).ring, AF.motion({ r: AF.R_BOOK, n, d: 0 }).count(AF.T_END).ring]),
  held_vs_r: [1, 2, 3, 4, 6, 8, AF.R_BOOK, 12].map(r => [r, AF.motion({ r, n: 3, d: AF.D_PRINT }).count(AF.T_END).ring]),
  // nessun punto esce dalla sezione disegnata, per nessuna combinazione dei cursori
  excursion: (() => {
    let worst = -9;
    for (const r of [1, 2, 4, 7, AF.R_BOOK, 12]) for (const n of [0, 1, 2, 2.3, 3, 4, 5]) for (const d of [0, 0.1, 0.2, AF.D_PRINT, 0.5]) {
      const m = AF.motion({ r, n, d });
      for (const h of m.half) for (let i = 0; i < h.t.length; i++) worst = Math.max(worst, Math.abs(h.x[i]) - 1, Math.abs(h.y[i]) - 0.8);
      for (let k = -m.K; k < 0; k++) for (let i = 0; i <= 400; i++) { const s = m.at(k, m.T * i / 400); worst = Math.max(worst, Math.abs(s.x) - 1, Math.abs(s.y) - 0.8); }
    }
    return worst;
  })()
};
console.log(JSON.stringify(out, null, 1));
