// Modello della figura «condensazione» — libro: Figura 14 (§7.3); definizione e corollario al §7.4; eq. (9).
// Due tracce x e y con lo stesso vicinato non vuoto, N(x) = N(y) ≠ ∅, sono strutturalmente indistinguibili:
//   x ≡ y  ⟺  N(x) = N(y) ≠ ∅  oppure  x = y,     N(x) := {z ∈ T : z ~ x}
// La coppia nasce da due scene che condividono tutti gli altri membri (§7.3): qui {x, a, b, c, d} e {y, a, b, c, d},
// ciascuna delle quali entra nel grafo come sottografo completo. Basta una co-percezione nuova che tocchi una sola
// delle due tracce perché la classe si spezzi; e una scena che le contenga entrambe le rende contigue, e il
// corollario le esclude: due tracce condensabili non sono mai state co-percepite.
import * as G from '../comune/grafo.js';

// Le tracce della figura a stampa, e una traccia nuova, e, che entra con la sua prima co-percezione: sta in alto,
// sopra i vicini, dove i suoi archi verso le altre tracce non passano sopra nessun nodo.
// Posizioni misurate sull'immagine, in pixel della stampa dal centro del pannello.
export const POS = { x: [-99.3, 0], y: [99.3, 0], a: [-289, -240.85], b: [-289, 240.85], c: [289, -240.85], d: [289, 240.85], e: [0, -344] };
export const FUSED = { x: [-25.9, 0], y: [25.6, 0] };          // x e y nel terzo pannello della stampa, fuse
export const NAMES = Object.keys(POS);
export const PRINT = ['x', 'y', 'a', 'b', 'c', 'd'];           // le tracce disegnate nel libro
export const NEW = 'e';
export const CONTEXT = G.keyOf(G.scene('abcd'));               // i vicini, contigui fra loro
export const SCENES = ['xabcd', 'yabcd'];                      // le due scene della figura
export const BOOK = G.keyOf(SCENES.flatMap(G.scene));          // il grafo dell'apertura
export const DRAWN = G.keyOf([...'abcd'].flatMap(q => ['x' + q, 'y' + q]));   // i soli archi del disegno originale

export const STATES = {
  nuova: G.add(BOOK, 'x', NEW),                                // una co-percezione nuova che tocca solo x
  insieme: G.add(BOOK, 'x', 'y'),                              // una scena che le contiene entrambe
  isolate: CONTEXT                                             // x e y isolate: vicinato vuoto
};

/** Le tracce iscritte: quelle della figura, e la traccia nuova quando ha almeno una co-percezione. */
export const inscribed = k => (G.parse(k).some(e => e.includes(NEW)) ? NAMES : PRINT);
export const graph = k => G.graph(inscribed(k), k);

/** Tutto ciò che la figura dice della coppia (x, y) e del quoziente. */
export function describe(k) {
  const g = graph(k), Nx = G.N(g, 'x'), Ny = G.N(g, 'y');
  const contig = G.contiguous(g, 'x', 'y'), same = G.sameN(g, 'x', 'y'), empty = Nx.length === 0 && Ny.length === 0;
  const cond = same && !empty;                                 // x ≡ y
  const sep = G.separable(g, 'x', 'y');
  const cls = G.classes(g);
  return { g, Nx, Ny, contig, same, empty, cond, sep, cls, common: G.common(g, 'x', 'y'),
    Ux: G.component(g, 'x'), Uy: G.component(g, 'y'), whole: G.component(g, 'x').length === g.names.length,
    why: cond ? 'cond' : contig ? 'contig' : empty ? 'empty' : 'diff' };
}
export const { add, parse, keyOf, scene } = G;
