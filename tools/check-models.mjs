// Stampa i numeri chiave dei modelli JS, da confrontare con il calcolo di riferimento in Python.
import * as A from '../fig/angoscia/model.js';
import * as S from '../fig/sombrero/model.js';
const presets = {
  auto: { src: 'exc', prof: 'rect', q: 5.4, T: 0.9, g: 3 },
  lento: { src: 'exc', prof: 'ramp', q: 5.4, T: 12, g: 3 },
  segnale: { src: 'ego', q: 1.2, g: 3 },
  preparato: { src: 'exc', prof: 'rect', q: 5.4, T: 0.9, g: 13 },
  lattante: { src: 'exc', prof: 'ramp', q: 5.4, T: 12, g: 0.8, thr: 0.3 },
  segnale_lattante: { src: 'ego', q: 1.2, g: 1 }
};
const out = { angoscia: {}, sombrero: {} };
for (const [k, p] of Object.entries(presets)) {
  const tEnd = p.src === 'ego' ? 8 : 14, sim = A.simulate(p, tEnd), m = A.metrics(sim, p.thr ?? 0.5);
  const at = t => { let i = sim.t.findIndex(x => x >= t); return { x: sim.x[i], v: sim.v[i] }; };
  out.angoscia[k] = { peak: m.peak, tPeak: m.tPeak, above: m.above, xmax: m.xmax, x13: at(13).x, xEnd: sim.x[sim.x.length - 1] };
  if (p.src === 'ego') { const i = sim.t.findIndex((t, j) => j > 0 && t === sim.t[j - 1]); out.angoscia[k].vBefore = sim.v[i - 1]; out.angoscia[k].vAfter = sim.v[i]; }
}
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
console.log(JSON.stringify(out, null, 1));
