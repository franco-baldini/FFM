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
const P = { mu: Math.SQRT2, la: 1, ep: 0 }, PK = { mu: Math.SQRT2, la: 1, ep: 0.3 };
out.sombrero = {
  v: S.vRad(P), Vmin: S.Vmin(P), V0: S.V(0, 0, P),
  valleyVariation: Math.max(...[...Array(360).keys()].map(k => S.V(Math.cos(k * Math.PI / 180), Math.sin(k * Math.PI / 180), P))) - Math.min(...[...Array(360).keys()].map(k => S.V(Math.cos(k * Math.PI / 180), Math.sin(k * Math.PI / 180), P))),
  K: { at45: S.V(Math.cos(Math.PI / 4), Math.sin(Math.PI / 4), PK), at0: S.V(1, 0, PK), barrier: S.valleyV(0, PK) - S.valleyV(Math.PI / 4, PK) },
  rTop0: S.rTop(0, P, 0.5, 1.6)
};
console.log(JSON.stringify(out, null, 1));
