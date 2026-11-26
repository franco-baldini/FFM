// Grafi di contiguità (cap. 7 del libro): le tracce sono nodi, le contiguità (co-percezioni) archi di un grafo non
// orientato G = (T, ~). Un grafo è scritto come stringa canonica dei suoi archi («ab,ac,…»): due lettere per arco.
// Qui stanno le sole nozioni che il libro definisce: vicinato, aperti, componenti, tracce condensabili, quoziente.

export const keyOf = es => [...new Set(es.map(e => [...e].sort().join('')))].sort().join(',');
export const parse = k => (k ? k.split(',') : []);
/** Gli archi di una scena: le tracce di una medesima scena sono co-percepite tutte con tutte (§5.1, §7.3). */
export const scene = s => { const out = []; for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) out.push(s[i] + s[j]); return out; };

/** Il grafo sulle tracce date: per ogni traccia, quelle a essa contigue. La contiguità è simmetrica e non riflessiva. */
export function graph(names, k) {
  const adj = Object.fromEntries(names.map(n => [n, new Set()]));
  const edges = parse(k);
  for (const [u, v] of edges) if (u !== v && adj[u] && adj[v]) { adj[u].add(v); adj[v].add(u); }
  return { names, adj, edges };
}
/** N(x) := {z ∈ T : z ~ x}, il vicinato di x (§7.4). */
export const N = (G, x) => [...G.adj[x]].sort();
export const contiguous = (G, x, y) => G.adj[x].has(y);
export const sameN = (G, x, y) => { const a = N(G, x), b = N(G, y); return a.length === b.length && a.every((v, i) => v === b[i]); };

/** L'intorno minimo aperto di x: la componente raggiungibile da x per catene di contiguità (§7.2). */
export function component(G, x) {
  const seen = new Set([x]), todo = [x];
  while (todo.length) for (const v of G.adj[todo.pop()]) if (!seen.has(v)) { seen.add(v); todo.push(v); }
  return [...seen].sort();
}
/** (9): U è aperto se contiene, con ogni sua traccia, tutte quelle a essa contigue. */
export const isOpen = (G, U) => { const s = new Set(U); return U.every(x => [...G.adj[x]].every(y => s.has(y))); };
/** Due tracce sono separate da aperti disgiunti se e solo se stanno in componenti diverse (§7.4). */
export const separable = (G, x, y) => x !== y && !component(G, x).includes(y);

/** §7.4: x ≡ y ⟺ N(x) = N(y) ≠ ∅ oppure x = y. Due tracce così sono condensabili, e non sono mai contigue. */
export const twins = (G, x, y) => x === y || (G.adj[x].size > 0 && sameN(G, x, y));
/** Le classi di ≡: i nodi del quoziente, cioè le figure che il grafo lascia fondere. */
export function classes(G) {
  const out = [], seen = new Set();
  for (const n of G.names) if (!seen.has(n)) { const c = G.names.filter(m => twins(G, n, m)); c.forEach(m => seen.add(m)); out.push(c); }
  return out;
}
/** Una traccia contigua a entrambe, se c'è: è lei a tenere x e y nella stessa componente. */
export const common = (G, x, y) => N(G, x).filter(v => G.adj[y].has(v))[0] ?? null;
/** Aggiunge la co-percezione fra u e v. Le co-percezioni si aggiungono soltanto (§7.4). */
export const add = (k, u, v) => (u === v ? k : keyOf([...parse(k), u + v]));
