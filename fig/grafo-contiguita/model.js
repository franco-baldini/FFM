// Modello della figura «grafo-contiguita» — libro: Figura 13 (§7.2), eq. (9) e definizioni del §7.4, eq. (7) del §7.2.1.
// Le tracce mnestiche sono i nodi di un grafo non orientato G = (T, ~); gli archi sono le contiguità (co-percezioni).
//   Un insieme U di tracce è aperto se  x ∈ U e x ~ y ⟹ y ∈ U                         (9)
// Ne segue che l'intorno minimo aperto di una traccia è la sua componente connessa, e che due tracce
// della stessa componente non hanno aperti che le separino.

// I nodi della figura a stampa: posizioni misurate sull'immagine, in unità di un terzo della sua larghezza
export const NODES = {
  a: [0.906, 0.938], b: [1.275, 0.609], c: [1.234, 1.143], d: [0.578, 1.225],
  e: [1.623, 0.528], f: [1.685, 1.061], g: [0.372, 0.650], h: [0.619, 1.594]
};
export const NAMES = Object.keys(NODES);
// Gli archi della figura a stampa
export const BOOK_EDGES = ['ab', 'ac', 'ad', 'bc', 'be', 'ce', 'cf', 'dg', 'dh'];

// un insieme di archi come stringa canonica («ab,ac,…»), e viceversa
export const keyOf = es => [...new Set(es.map(e => [...e].sort().join('')))].sort().join(',');
export const parse = k => (k ? k.split(',') : []);
export const BOOK = keyOf(BOOK_EDGES);

/** Il grafo: per ogni traccia, le tracce contigue. La contiguità è simmetrica e non riflessiva. */
export function graph(k) {
  const adj = Object.fromEntries(NAMES.map(n => [n, new Set()]));
  const edges = parse(k);
  for (const [u, v] of edges) { if (u !== v) { adj[u].add(v); adj[v].add(u); } }
  return { adj, edges };
}

// N(x): il vicinato di x, le tracce contigue a x (§7.4); N[x]: il vicinato chiuso, x compresa (Figura 13)
export const N = (G, x) => [...G.adj[x]].sort();
export const closedN = (G, x) => [x, ...N(G, x)].sort();
export const contiguous = (G, x, y) => G.adj[x].has(y);

/**
 * Ciò che ogni aperto contenente x deve contenere, passo per passo: x; poi i suoi vicini; poi i vicini dei vicini…
 * Restituisce gli strati: layers[k] sono le tracce aggiunte al passo k, cioè quelle a distanza di cammino k da x.
 * L'unione di tutti è l'intorno minimo aperto di x: la componente raggiungibile da x per catene di contiguità.
 */
export function layers(G, x) {
  const seen = new Set([x]), out = [[x]];
  for (;;) {
    const next = [];
    for (const u of out[out.length - 1]) for (const v of G.adj[u]) if (!seen.has(v)) { seen.add(v); next.push(v); }
    if (!next.length) return out;
    out.push(next.sort());
  }
}
export const component = (G, x) => layers(G, x).flat().sort();
export function components(G) {
  const seen = new Set(), out = [];
  for (const n of NAMES) if (!seen.has(n)) { const c = component(G, n); c.forEach(v => seen.add(v)); out.push(c); }
  return out;
}

// (9): U è aperto se contiene, con ogni sua traccia, tutte quelle ad essa contigue
export const isOpen = (G, U) => { const s = new Set(U); return U.every(x => [...G.adj[x]].every(y => s.has(y))); };
// due tracce sono separate da aperti disgiunti se e solo se stanno in componenti diverse
export const separable = (G, x, y) => x !== y && !component(G, x).includes(y);

// (7): la distanza di cammino, con ogni arco che costa uno; infinita fra componenti diverse
export function distance(G, x, y) {
  const L = layers(G, x);
  for (let k = 0; k < L.length; k++) if (L[k].includes(y)) return k;
  return Infinity;
}

// §7.4: x ≡ y se N(x) = N(y) ≠ ∅ oppure x = y (tracce condensabili: stessi vicini, e almeno uno)
export function twins(G, x, y) {
  if (x === y) return true;
  const a = N(G, x), b = N(G, y);
  return a.length > 0 && a.length === b.length && a.every((v, i) => v === b[i]);
}
export function twinPairs(G) {
  const out = [];
  for (let i = 0; i < NAMES.length; i++) for (let j = i + 1; j < NAMES.length; j++) if (twins(G, NAMES[i], NAMES[j])) out.push(NAMES[i] + NAMES[j]);
  return out;
}

// mette o toglie l'arco fra u e v
export function toggle(k, u, v) {
  if (u === v) return k;
  const e = [u, v].sort().join(''), es = parse(k);
  return keyOf(es.includes(e) ? es.filter(q => q !== e) : [...es, e]);
}

// una catena x ~ m ~ y fra due tracce non contigue: il caso della non-transitività
export function between(G, x, y) {
  if (x === y || contiguous(G, x, y)) return null;
  const m = N(G, x).filter(v => G.adj[y].has(v));
  return m.length ? m[0] : null;
}

// i grafi degli stati notevoli
export const STATES = {
  primo: keyOf(['ab']),                                           // il primo arco
  due: keyOf(BOOK_EDGES.filter(e => e !== 'ad')),                 // due componenti: tolto l'arco a–d
  catena: keyOf(['dg', 'ad', 'bc', 'be', 'ce'])                   // la catena g–d–a e il triangolo b–c–e
};
