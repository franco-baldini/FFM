// Figura dinamica «grafo-contiguita» — libro: Figura 13 (§7.2); eq. (9) e definizioni del §7.4; eq. (7) del §7.2.1.
// Le tracce sono nodi, le contiguità archi. Un aperto che contiene una traccia contiene i suoi vicini, poi i
// vicini dei vicini: la zona rossa è ciò che ogni aperto di x deve contenere, e si chiude sull'intorno minimo aperto
// di x, che è la sua componente. La zona blu è lo stesso per y. Le zone danno la regione entro cui l'investimento
// può muoversi, non il valore che vi assume (§7.2).
import { Manipulate, tr, onLang } from '../../assets/ffm-ui.js';
import { drawRich, measureRich, sizeCanvas, FONTS } from '../../assets/ffm-2d.js';
import EQ from './equations.js';
import * as M from './model.js';

const INK = '#263238', EDGE = '#90a4ae', RED = '#c62828', BLUE = '#1565c0', ORANGE = '#e07b00';
const R0 = 0.0585;                       // raggio dei nodi nella figura a stampa, nelle unità del modello
const I = s => `<i>${s}</i>`;
const braces = a => `{${a.map(I).join(', ')}}`;
const math = a => a.map(n => `$${n}$`).join(', ');
const ease = u => (u < 0.5 ? 2 * u * u : 1 - ((-2 * u + 2) ** 2) / 2);
const clamp01 = v => Math.min(1, Math.max(0, v));

const T = {
  title: { it: 'Il grafo di contiguità e la topologia non-Hausdorff', en: 'The contiguity graph and the non-Hausdorff topology' },
  ref: { it: 'Nel libro: Figura 13 (§7.2); eq. (9) e definizioni al §7.4; eq. (7) al §7.2.1', en: 'In the book: §7.2; eq. (9) and definitions in §7.4; eq. (7) in §7.2.1' },
  intro: { it: 'Clicca una traccia: è <i>x</i>. Cliccane un’altra: è <i>y</i>. Oppure scegli uno stato notevole.', en: 'Click a trace: it is <i>x</i>. Click another: it is <i>y</i>. Or pick a notable state.' },
  caption: {
    it: '<p>I nodi sono tracce mnestiche, gli archi sono relazioni di contiguità (co-percezione). Un aperto che contiene un nodo deve contenere anche tutti i suoi vicini: tracce contigue sono inseparabili – non esistono aperti disgiunti che le contengano separatamente. L’inseparabilità è però una proprietà degli aperti e non del campo dell’investimento: essa dice che nessuna propagazione per sola contiguità esce dalla componente, non che investire una traccia comporti investire tutte le tracce ad essa contigue. La non-transitività (<i>x</i> ∼ <i>y</i> e <i>y</i> ∼ <i>z</i> non implica <i>x</i> ∼ <i>z</i>) genera la struttura non banale del grafo.</p><p>La zona rossa è ciò che ogni aperto contenente la traccia <i>x</i> deve contenere: all’apertura il suo vicinato chiuso <i>N</i>[<i>x</i>], come nella figura del libro; poi i vicini dei vicini, fino all’intorno minimo aperto di <i>x</i>, che è l’intera componente. La zona blu è lo stesso per la seconda traccia, <i>y</i>. Le zone danno la regione entro cui l’investimento può muoversi, non il valore che vi assume.</p>',
    en: '<p>The nodes are memory traces, the edges are relations of contiguity (co-perception). An open set that contains a node must also contain all its neighbours: contiguous traces are inseparable – there are no disjoint open sets containing them separately. Inseparability, however, is a property of the open sets and not of the investment field: it says that no propagation by contiguity alone leaves the component, not that investing a trace entails investing all the traces contiguous to it. Non-transitivity (<i>x</i> ∼ <i>y</i> and <i>y</i> ∼ <i>z</i> do not imply <i>x</i> ∼ <i>z</i>) generates the non-trivial structure of the graph.</p><p>The red zone is what every open set containing the trace <i>x</i> must contain: at opening its closed neighbourhood <i>N</i>[<i>x</i>], as in the book’s figure; then the neighbours of the neighbours, up to the minimal open neighbourhood of <i>x</i>, which is the whole component. The blue zone is the same for the second trace, <i>y</i>. The zones give the region within which investment can move, not the value it takes there.</p>'
  },
  obsT: { it: 'Che cosa osservare', en: 'What to look for' },
  obs: [
    { it: 'Premi ▶, oppure clicca una traccia: ciò che ogni suo aperto deve contenere si allarga di vicino in vicino, fino a riempire la componente. L’inseparabilità si propaga attraverso l’intera componente, indipendentemente dalla lunghezza della catena.', en: 'Press ▶, or click a trace: what each of its open sets must contain widens from neighbour to neighbour until it fills the component. Inseparability propagates through the whole component, whatever the length of the chain.' },
    { it: 'Scegli due tracce lontane, per esempio <i>g</i> e <i>f</i>: nessun aperto le separa, eppure la loro distanza di cammino è quattro. La topologia registra ciò che è raggiungibile per contiguità; la distanza, la lunghezza della catena più breve.', en: 'Pick two distant traces, for example <i>g</i> and <i>f</i>: no open set separates them, and yet their path distance is four. The topology records what can be reached by contiguity; the distance, the length of the shortest chain.' },
    { it: 'Scegli «Il primo arco» e toglilo: senza archi ogni traccia forma un aperto singoletto, e la topologia è discreta, di Hausdorff. La non-separabilità nasce con il primo arco.', en: 'Pick “The first edge” and remove it: without edges every trace forms a singleton open set, and the topology is discrete, Hausdorff. Non-separability is born with the first edge.' },
    { it: 'In «Catena e triangolo» le due componenti di tre tracce generano la medesima topologia, ma solo nella catena i due estremi hanno lo stesso vicinato e sono condensabili: la condensabilità è una proprietà del grafo, più fine di quella topologica.', en: 'In “Chain and triangle” the two components of three traces generate the same topology, but only in the chain do the two ends have the same neighbourhood and are condensable: condensability is a property of the graph, finer than the topological one.' }
  ],
  valid: {
    it: 'Il grafo dell’apertura è quello della figura del libro: otto tracce e nove archi. La distanza è quella di cammino della (7), con ogni arco che costa uno. Togliere e rimettere gli archi serve a vedere come cambiano gli aperti: è un artificio della figura.',
    en: 'The graph at opening is that of the book’s figure: eight traces and nine edges. The distance is the path distance of eq. (7), with every edge costing one. Removing and restoring edges serves to see how the open sets change: it is a device of the figure.'
  },
  hint: { it: 'Clicca le tracce per sceglierle; con «mette o toglie un arco», clicca due tracce, oppure un arco per toglierlo.', en: 'Click the traces to pick them; with “adds or removes an edge”, click two traces, or an edge to remove it.' },
  play: { it: 'Fa crescere ciò che ogni aperto di x, e di y, deve contenere', en: 'Grow what every open set of x, and of y, must contain' },
  s0: { it: 'un aperto che contiene', en: 'an open set that contains' },
  s1: { it: 'contiene i suoi vicini', en: 'contains its neighbours' },
  sn: { it: 'e i loro', en: 'and theirs' },
  sEnd: { it: 'è la componente di', en: 'it is the component of' },
  sIso: { it: 'è isolata: forma un aperto singoletto', en: 'is isolated: it forms a singleton open set' },
  sNone: { it: 'clicca una traccia', en: 'click a trace' },
  sEdge: { it: 'clicca la seconda traccia dell’arco', en: 'click the second trace of the edge' },
  lgNode: { it: 'traccia mnestica', en: 'memory trace' },
  lgEdge: { it: 'contiguità (co-percezione)', en: 'contiguity (co-perception)' },
  lgRed: { it: 'contenuto obbligato di ogni aperto di $x$', en: 'compulsory content of every open set of $x$' },
  lgBlue: { it: 'lo stesso per $y$', en: 'the same for $y$' },
  bxOpen: { it: 'ogni aperto porta con sé i vicini', en: 'every open set brings its neighbours along' },
  bxInsep: { it: 'inseparabili', en: 'inseparable' },
  bxEvery: { it: 'ogni aperto di', en: 'every open set of' },
  nt: { it: 'non-transitività', en: 'non-transitivity' },
  ntBox: { it: '$x$ ∼ $y$,  $y$ ∼ $z$  ma  $x$ ≁ $z$', en: '$x$ ∼ $y$,  $y$ ∼ $z$  but  $x$ ≁ $z$' },
  yes: { it: 'sì', en: 'yes' }, no: { it: 'no', en: 'no' },
  none: { it: 'nessuno', en: 'none' },
  of: { it: 'di', en: 'of' },
  sep: { it: 'sì', en: 'yes' },
  contig: { it: 'contigue', en: 'contiguous' }, ncontig: { it: 'non contigue', en: 'not contiguous' },
  nh: { it: 'non-Hausdorff', en: 'non-Hausdorff' }, disc: { it: 'discreta, di Hausdorff', en: 'discrete, Hausdorff' },
  comp: { it: ['componente', 'componenti'], en: ['component', 'components'] }
};

export function mount(host) {
  host.classList.add('ffm-fig');
  host.innerHTML = `
    <h2 class="ffm-title" data-k="title"></h2>
    <p class="ffm-ref" data-k="ref"></p>
    <div class="ffm-mount"></div>
    <section class="ffm-text">
      <div class="ffm-cap" data-k="caption"></div>
      <h3 data-k="obsT"></h3>
      <ul data-k="obs"></ul>
      <p class="ffm-valid" data-k="valid"></p>
    </section>`;
  const texts = () => host.querySelectorAll('[data-k]').forEach(e => {
    const v = T[e.dataset.k];
    e.innerHTML = Array.isArray(v) ? v.map(x => `<li>${tr(x)}</li>`).join('') : tr(v);
  });
  onLang(texts);
  texts();

  let pend = null, geom = null, iKey = '', INFO = null;
  // tutto ciò che la figura dice del grafo e delle due tracce scelte
  function info(V) {
    const key = `${V.edges}|${V.x}|${V.y}`;
    if (key !== iKey) {
      iKey = key;
      const G = M.graph(V.edges), x = V.x, y = V.y, L = x ? M.layers(G, x) : [[]], Ly = y ? M.layers(G, y) : [[]];
      INFO = { G, x, y, L, Ly, Kx: L.length - 1, K: Math.max(L.length, Ly.length) - 1, comps: M.components(G), pair: x && y ? {
        contig: M.contiguous(G, x, y), sep: M.separable(G, x, y), d: M.distance(G, x, y), twin: M.twins(G, x, y), mid: M.between(G, x, y) } : null };
    }
    return INFO;
  }
  const hidden = (id, value) => ({ id, value, when: () => false, label: '', options: [{ v: value, label: '' }] });
  const base = { edges: M.BOOK, mode: 'tracce', nb: true };
  const ST = {
    book: { label: { it: 'Figura del libro', en: 'The book’s figure' }, set: { ...base, x: 'a', y: 'b', k: 1 },
      note: { it: 'Un aperto che contiene <i>a</i> contiene anche i suoi vicini, e <i>b</i> è fra questi: <i>a</i> e <i>b</i>, contigue, sono inseparabili. <i>b</i> sta in ogni aperto di <i>a</i>, <i>a</i> in ogni aperto di <i>b</i>.', en: 'An open set that contains <i>a</i> also contains its neighbours, and <i>b</i> is one of them: <i>a</i> and <i>b</i>, contiguous, are inseparable. <i>b</i> is in every open set of <i>a</i>, <i>a</i> in every open set of <i>b</i>.' } },
    open: { label: { it: 'L’intorno minimo aperto', en: 'The minimal open neighbourhood' }, set: V => { V.k = 0; return { ...base, x: 'g', y: '', k: 4 }; }, duration: 3400,
      note: { it: 'Ogni aperto che contiene <i>g</i> contiene <i>d</i>; contenendo <i>d</i>, contiene <i>a</i> e <i>h</i>; e così via, fino all’intera componente. Due tracce sono inseparabili ogni volta che esiste una catena di contiguità che le collega, indipendentemente dalla lunghezza della catena.', en: 'Every open set that contains <i>g</i> contains <i>d</i>; containing <i>d</i>, it contains <i>a</i> and <i>h</i>; and so on, up to the whole component. Two traces are inseparable whenever a chain of contiguity joins them, whatever the length of the chain.' } },
    nt: { label: { it: 'Non-transitività', en: 'Non-transitivity' }, set: { ...base, x: 'a', y: 'e', k: 1 },
      note: { it: '<i>a</i> ∼ <i>b</i> e <i>b</i> ∼ <i>e</i>, ma <i>a</i> ≁ <i>e</i>: la contiguità non si trasmette da sé lungo la catena. Le due tracce restano inseparabili, a distanza due.', en: '<i>a</i> ∼ <i>b</i> and <i>b</i> ∼ <i>e</i>, but <i>a</i> ≁ <i>e</i>: contiguity is not handed on by itself along the chain. The two traces remain inseparable, at distance two.' } },
    first: { label: { it: 'Il primo arco', en: 'The first edge' }, set: { ...base, edges: M.STATES.primo, x: 'a', y: 'b', k: 1 },
      note: { it: 'La non-separabilità nasce con il primo arco: <i>a</i> e <i>b</i> non hanno più alcun aperto che le distingua. Le altre tracce, isolate, formano aperti di un solo punto e restano separabili. Senza archi la topologia è discreta, e di Hausdorff.', en: 'Non-separability is born with the first edge: <i>a</i> and <i>b</i> no longer have any open set that tells them apart. The other traces, isolated, form one-point open sets and remain separable. Without edges the topology is discrete, and Hausdorff.' } },
    two: { label: { it: 'Due componenti', en: 'Two components' }, set: { ...base, edges: M.STATES.due, x: 'd', y: 'a', k: 9 },
      note: { it: 'Tolto l’arco fra <i>a</i> e <i>d</i> le componenti sono due: tracce di componenti diverse sono separate da aperti disgiunti, e per giunta chiusi. Nessuna catena le collega, e la loro distanza è infinita.', en: 'With the edge between <i>a</i> and <i>d</i> removed there are two components: traces of different components are separated by disjoint open sets, which are closed as well. No chain joins them, and their distance is infinite.' } },
    chain: { label: { it: 'Catena e triangolo', en: 'Chain and triangle' }, set: { ...base, edges: M.STATES.catena, x: 'g', y: 'a', k: 1 },
      note: { it: 'La catena <i>g</i>–<i>d</i>–<i>a</i> e il triangolo <i>b</i>–<i>c</i>–<i>e</i> generano la medesima topologia. Ma nella catena la coppia (<i>g</i>, <i>a</i>) ha lo stesso vicinato ed è condensabile; nel triangolo nessuna coppia lo è. Due tracce condensabili non sono mai contigue.', en: 'The chain <i>g</i>–<i>d</i>–<i>a</i> and the triangle <i>b</i>–<i>c</i>–<i>e</i> generate the same topology. But in the chain the pair (<i>g</i>, <i>a</i>) has the same neighbourhood and is condensable; in the triangle no pair is. Two condensable traces are never contiguous.' } }
  };

  const m = new Manipulate(host.querySelector('.ffm-mount'), {
    id: 'grafo-contiguita',
    eq: EQ,
    intro: T.intro,
    params: [{ id: 'k', hidden: true, min: 0, max: 9, value: 1, color: RED }],
    setters: [
      { id: 'mode', label: { it: 'il clic', en: 'a click' }, value: 'tracce',
        options: [{ v: 'tracce', label: { it: 'sceglie le tracce', en: 'picks the traces' } }, { v: 'archi', label: { it: 'mette o toglie un arco', en: 'adds or removes an edge' } }] },
      hidden('edges', M.BOOK), hidden('x', 'a'), hidden('y', 'b')
    ],
    checks: [
      { id: 'nb', label: { it: 'zone', en: 'zones' }, value: true, view: true },
      { id: 'lab', label: { it: 'scritte', en: 'labels' }, value: true, view: true }
    ],
    states: [ST.book, ST.open, ST.nt, ST.first, ST.two, ST.chain],
    equations: [
      { key: 'open', cls: 'yellow', tag: { it: '(9)', en: '(9)' } },
      { key: 'nh', cls: 'blue', tag: { it: '§7.4', en: '§7.4' } },
      { key: 'dist', cls: 'violet', tag: { it: '(7)', en: '(7)' } },
      { key: 'twin', tag: { it: 'condensazione, §7.4', en: 'condensation, §7.4' } }
    ],
    readouts: [
      { id: 'min', label: { it: 'intorno minimo aperto', en: 'minimal open neighbourhood' }, when: V => !!V.x,
        value: V => { const f = info(V); return f.x ? `${tr(T.of)} ${I(f.x)}:&ensp;${braces(f.L.flat().sort())}` : ''; } },
      { id: 'pair', label: { it: 'le due tracce', en: 'the two traces' }, when: V => !!info(V).pair,
        value: V => { const f = info(V); return f.pair ? `${I(f.x)} ${f.pair.contig ? '∼' : '≁'} ${I(f.y)}:&ensp;${tr(f.pair.contig ? T.contig : T.ncontig)}` : ''; } },
      { id: 'sep', label: { it: 'aperti disgiunti che le separano', en: 'disjoint open sets separating them' }, when: V => !!info(V).pair,
        value: V => { const q = info(V).pair; return q ? tr(q.sep ? T.sep : T.none) : ''; } },
      { id: 'd', label: { it: 'distanza di cammino', en: 'path distance' }, eq: 'ro_d', when: V => !!info(V).pair, value: V => { const q = info(V).pair; return !q ? '' : Number.isFinite(q.d) ? String(q.d) : '∞'; } },
      { id: 'twin', label: { it: 'stesso vicinato (condensabili)', en: 'same neighbourhood (condensable)' }, when: V => !!info(V).pair,
        value: V => { const f = info(V); return !f.pair ? '' : f.pair.twin ? `${tr(T.yes)}:&ensp;<i>N</i>(${I(f.x)}) = <i>N</i>(${I(f.y)}) = ${braces(M.N(f.G, f.x))}` : tr(T.no); } },
      { id: 'top', label: { it: 'la topologia', en: 'the topology' },
        value: V => { const f = info(V), n = f.comps.length; return `${tr(f.G.edges.length ? T.nh : T.disc)}&ensp;·&ensp;${n} ${tr(T.comp)[n === 1 ? 0 : 1]}`; } }
    ],
    tools: [{ icon: 'play', title: T.play, onClick: () => { grow(); return false; } }],
    save: () => exportImage(),
    file: 'grafo-contiguita.png',
    onChange: () => redraw()
  });

  const g = m.graphics;
  const cv = document.createElement('canvas');
  cv.className = 'ffm-2dc';
  cv.style.touchAction = 'manipulation';
  const hint = document.createElement('div');
  hint.className = 'ffm-hint';
  g.append(cv, hint);
  const hintT = () => { hint.textContent = tr(T.hint); };
  onLang(() => { hintT(); redraw(); });
  hintT();
  new ResizeObserver(() => redraw()).observe(g);

  // fa crescere dalle tracce scelte ciò che ogni loro aperto deve contenere, un passo dopo l'altro
  function grow() {
    const V = m.vals;
    if (!V.x) return;
    const K = Math.max(1, info(V).K);
    V.k = 0;
    m.animateTo({ k: K }, 520 * K + 250);
  }

  // --- disposizione: su schermo largo l'intera figura a stampa, con il riquadro della non-transitività; su telefono il solo grafo.
  // Con le scritte ci sono i due riquadri di testo della stampa: su schermo largo dove li mette la stampa, sopra il grafo;
  // su telefono in testa, uno sotto l'altro.
  function layoutOf(W, lines, legendRows, lab) {
    const phone = W < 560, s = phone ? W / 1.6 : W / 3, top = 12 + lines * 19;
    const y0 = lab && !phone ? 0.17 : 0.42, gTop = top + (lab && phone ? 106 : 0), bottom = gTop + (1.72 - y0) * s;
    return { phone, s, top, gTop, bottom, px: x => (phone ? W / 2 + (x - 1.03) * s : x * s), py: y => gTop + (y - y0) * s,
      H: Math.round(bottom + 10 + legendRows * 21 + 6), r: Math.max(11.5, R0 * s) };
  }

  // la frase che accompagna la crescita: «un aperto che contiene g contiene i suoi vicini d; e i loro: a, h; …»
  function sentence(V, f, ks) {
    if (V.mode === 'archi' && pend) return [`${tr(T.sEdge)}:  $${pend}$ – …`];
    if (!f.x) return [tr(T.sNone)];
    if (f.Kx === 0) return [`$${f.x}$ ${tr(T.sIso)}`];
    const out = [`${tr(T.s0)} $${f.x}$`];
    for (let k = 1; k <= Math.min(f.Kx, Math.floor(ks + 1e-6)); k++) {
      if (k > 1) out[out.length - 1] += ';';
      out.push(`${k === 1 ? tr(T.s1) : `${tr(T.sn)}:`} ${math(f.L[k])}`);
    }
    if (ks >= f.Kx - 1e-6) out.push(`– ${tr(T.sEnd)} $${f.x}$`);
    return out;
  }
  const RICH = { size: 13.5, msize: 15.5, color: '#222' };
  function wrap(ctx, parts, maxW) {
    const lines = [[]];
    let w = 0;
    for (const p of parts) {
      const pw = measureRich(ctx, p + '  ', RICH);
      if (w + pw > maxW && lines[lines.length - 1].length) { lines.push([]); w = 0; }
      lines[lines.length - 1].push(p); w += pw;
    }
    return lines.map(l => l.join('  '));
  }

  // --- zone: unione di dischi sui nodi, di barre sugli archi interni e dei triangoli, a tinta uniforme e con un bordo
  const layers = [];
  function zone(ctx, W, H, S, color, n) {
    const cw = ctx.canvas.width, ch = ctx.canvas.height, sc = cw / W;
    const paint = (c, grow) => {
      c.beginPath();
      for (const [x, y, r] of S.discs) if (r + grow > 0.3) { c.moveTo(x + r + grow, y); c.arc(x, y, r + grow, 0, 2 * Math.PI); }
      c.fill();
      for (const t of S.tris) { c.beginPath(); c.moveTo(...t[0]); c.lineTo(...t[1]); c.lineTo(...t[2]); c.closePath(); c.fill(); }
      c.lineCap = 'round';
      for (const [x1, y1, x2, y2, w] of S.bars) if (w + 2 * grow > 0.3) { c.lineWidth = w + 2 * grow; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
    };
    const get = k => {
      const c = layers[k] || (layers[k] = document.createElement('canvas'));
      if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
      const x = c.getContext('2d');
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, cw, ch);
      x.setTransform(sc, 0, 0, sc, 0, 0); x.fillStyle = color; x.strokeStyle = color;
      return [c, x];
    };
    const [cf, xf] = get(2 * n);
    paint(xf, 0);
    const [cl, xl] = get(2 * n + 1);
    paint(xl, 1.5);
    xl.globalCompositeOperation = 'destination-out';
    paint(xl, -0.5);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 0.09; ctx.drawImage(cf, 0, 0);
    ctx.globalAlpha = 0.9; ctx.drawImage(cl, 0, 0);
    ctx.restore();
  }
  // forme della zona: weight(n) dice quanto il nodo n è già dentro (0…1)
  function shapes(G, pos, weight, rb) {
    const S = { discs: [], bars: [], tris: [] }, wb = rb * 1.25, inside = n => weight(n) >= 0.999;
    for (const n of M.NAMES) { const a = weight(n); if (a > 0) S.discs.push([...pos[n], rb * ease(a)]); }
    for (const [u, v] of G.edges) {
      const a = weight(u), b = weight(v);
      if (a <= 0 || b <= 0) continue;
      if (a >= 0.999 && b >= 0.999) { S.bars.push([...pos[u], ...pos[v], wb]); continue; }
      const [p, q, t] = a >= b ? [pos[u], pos[v], b] : [pos[v], pos[u], a];      // la barra parte dal nodo già dentro
      const e = ease(t);
      S.bars.push([...p, p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e, wb * Math.min(1, Math.max(a, b))]);
    }
    for (let i = 0; i < M.NAMES.length; i++) for (let j = i + 1; j < M.NAMES.length; j++) for (let k = j + 1; k < M.NAMES.length; k++) {
      const [u, v, w] = [M.NAMES[i], M.NAMES[j], M.NAMES[k]];
      if (inside(u) && inside(v) && inside(w) && G.adj[u].has(v) && G.adj[v].has(w) && G.adj[u].has(w)) S.tris.push([pos[u], pos[v], pos[w]]);
    }
    return S;
  }

  function draw(ctx, W, V, measureOnly) {
    const f = info(V), ks = Math.min(V.k, Math.max(f.K, 0));
    ctx.font = `13.5px ${FONTS.sans}`;
    const strip = wrap(ctx, sentence(V, f, ks), W - 24);
    // legenda: quante righe servono
    const items = [['node', tr(T.lgNode)], ['edge', tr(T.lgEdge)], ['red', tr(T.lgRed)], ['blue', tr(T.lgBlue)]];
    const LG = { size: 12.5, msize: 14, color: '#333' };
    const widths = items.map(([, t]) => 34 + measureRich(ctx, t, LG) + 26);
    const rows = [[]];
    let acc = 0;
    widths.forEach((w, i) => { if (acc + w > W - 20 && rows[rows.length - 1].length) { rows.push([]); acc = 0; } rows[rows.length - 1].push(i); acc += w; });
    const Lw = layoutOf(W, strip.length, rows.length, !!V.lab), { px, py, r } = Lw;
    if (measureOnly) return Lw;
    const pos = Object.fromEntries(M.NAMES.map(n => [n, [px(M.NODES[n][0]), py(M.NODES[n][1])]]));
    geom = { pos, r };
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, Lw.H);

    // la frase in alto
    strip.forEach((line, i) => drawRich(ctx, line, 12, 22 + i * 19, RICH));

    // zone: ciò che ogni aperto di x (rossa) e di y (blu) deve contenere dopo ks passi; a un passo sono i vicinati chiusi
    const rb = r * 1.62;
    const weight = L => {
      const depth = {};
      L.forEach((layer, k) => layer.forEach(n => { depth[n] = k; }));
      return n => (depth[n] == null ? 0 : depth[n] === 0 ? 1 : clamp01(ks - (depth[n] - 1)));
    };
    if (V.nb && f.y) zone(ctx, W, Lw.H, shapes(f.G, pos, weight(f.Ly), rb * 1.08), BLUE, 0);
    if (V.nb && f.x) zone(ctx, W, Lw.H, shapes(f.G, pos, weight(f.L), rb), RED, 1);

    // archi
    ctx.lineCap = 'round';
    const line = (a, b, color, w, dash) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.beginPath(); ctx.moveTo(...pos[a]); ctx.lineTo(...pos[b]); ctx.stroke(); ctx.setLineDash([]); };
    for (const [u, v] of f.G.edges) line(u, v, EDGE, Math.max(2, r * 0.13));
    if (f.pair) {
      if (f.pair.contig) line(f.x, f.y, RED, Math.max(3.4, r * 0.24));                       // l'arco fra le due tracce, come a–b nella figura del libro
      else if (f.pair.mid) {                                                                  // x ~ m ~ y ma x non ~ y: la non-transitività
        line(f.x, f.pair.mid, ORANGE, Math.max(3, r * 0.2)); line(f.pair.mid, f.y, ORANGE, Math.max(3, r * 0.2));
        line(f.x, f.y, '#9e9e9e', 1.6, [3, 5]);
        const mx = (pos[f.x][0] + pos[f.y][0]) / 2, my = (pos[f.x][1] + pos[f.y][1]) / 2;
        ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(mx - 5, my - 5); ctx.lineTo(mx + 5, my + 5); ctx.moveTo(mx + 5, my - 5); ctx.lineTo(mx - 5, my + 5); ctx.stroke();
      }
    }

    // nodi
    for (const n of M.NAMES) {
      const [x, y] = pos[n], ring = n === f.x ? RED : n === f.y ? BLUE : null;
      if (ring) { ctx.fillStyle = ring; ctx.beginPath(); ctx.arc(x, y, r + 4.6, 0, 2 * Math.PI); ctx.fill(); }
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r + 2, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
      if (pend === n) { ctx.strokeStyle = ORANGE; ctx.lineWidth = 2.2; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(x, y, r + 7.5, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]); }
      drawRich(ctx, `$${n}$`, x, y - 0.5, { align: 'center', mid: true, msize: Math.max(13, r * 0.92), color: '#fff' });
    }

    // i due riquadri di testo della figura a stampa: la regola degli aperti, e l'inseparabilità delle due tracce quando sono contigue
    const boxes = [];
    if (V.lab) {
      const box = (lines, color, cx, cy) => {
        let size = 13, w = 0;
        for (;;) {
          w = Math.max(...lines.map(t => measureRich(ctx, t, { size, msize: size + 1.5 }))) + 24;
          if (w <= W - 12 || size <= 10) break;
          size -= 0.5;
        }
        const lh = size + 6, h = lines.length * lh + 12, x = Math.min(W - w - 6, Math.max(6, cx - w / 2)), y = cy - h / 2;
        ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.strokeStyle = color; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(x, y, w, h, 7); ctx.fill(); ctx.stroke();
        lines.forEach((t, i) => drawRich(ctx, t, x + w / 2, y + 6 + (i + 0.5) * lh, { align: 'center', mid: true, size, msize: size + 1.5, color }));
        boxes.push([x, y, w, h]);
      };
      box(['$U ∋ x$  $⟹$  $U ⊇ N(x)$', tr(T.bxOpen)], BLUE, Lw.phone ? W / 2 : px(0.404), Lw.phone ? Lw.top + 27 : py(0.421));
      if (f.pair && f.pair.contig) {
        box([`$${f.x} ∼ ${f.y}$  $⟹$  ${tr(T.bxInsep)}:`, `$${f.y} ∈$ ${tr(T.bxEvery)} $${f.x}$,  $${f.x} ∈$ ${tr(T.bxEvery)} $${f.y}$`],
          RED, Lw.phone ? W / 2 : px(1.122), Lw.phone ? Lw.top + 79 : py(0.2565));
      }
    }
    geom.boxes = boxes.length;

    // le scritte delle due zone, finché sono i vicinati chiusi: N[x] e N[y]. Stanno dal lato opposto ai vicini,
    // spostate quanto serve per non finire sopra un nodo, sopra un riquadro, fuori dal quadro o sulla legenda
    const near1 = clamp01(1 - Math.abs(ks - 1) / 0.3);
    if (V.lab && V.nb && near1 > 0.01) {
      const placed = [], yMax = Lw.bottom - 8, xMax = Lw.phone ? W - 30 : px(2.12);
      const tag = (n, text, color) => {
        const nb = M.N(f.G, n), c = nb.reduce((q, v) => [q[0] + pos[v][0] / nb.length, q[1] + pos[v][1] / nb.length], [0, 0]);
        const a0 = Math.atan2(pos[n][1] - c[1], pos[n][0] - c[0]), dist = r * 3.3;
        let best = null;
        for (const da of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.4, -2.4, Math.PI]) {
          const tx = pos[n][0] + Math.cos(a0 + da) * dist, ty = pos[n][1] + Math.sin(a0 + da) * dist;
          let cost = Math.abs(da);
          if (tx < 30 || tx > xMax || ty < Lw.gTop + 12 || ty > yMax) cost += 1000;
          for (const [bx, by, bw, bh] of boxes) if (tx > bx - 26 && tx < bx + bw + 26 && ty > by - 22 && ty < by + bh + 22) cost += 100;
          for (const q of M.NAMES) if (q !== n && Math.hypot(tx - pos[q][0], ty - pos[q][1]) < r + 24) cost += 100;
          for (const [qx, qy] of placed) if (Math.hypot(tx - qx, ty - qy) < 44) cost += 100;
          if (!best || cost < best.cost) best = { cost, tx, ty };
        }
        placed.push([best.tx, best.ty]);
        ctx.save();
        ctx.globalAlpha = near1;
        drawRich(ctx, text, best.tx, best.ty, { align: 'center', mid: true, size: 14, msize: 15.5, color, halo: 4 });
        ctx.restore();
      };
      if (f.x && f.Kx >= 1) tag(f.x, `$N[${f.x}]$`, RED);
      if (f.y && f.Ly.length > 1) tag(f.y, `$N[${f.y}]$`, BLUE);
    }

    // il riquadro della non-transitività, come nella figura a stampa (solo su schermo largo)
    if (!Lw.phone) {
      const P = { x: [px(2.4), py(0.545)], y: [px(2.695), py(0.883)], z: [px(2.4), py(1.219)] };
      const seg = (a, b, color, w, dash) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.beginPath(); ctx.moveTo(...P[a]); ctx.lineTo(...P[b]); ctx.stroke(); ctx.setLineDash([]); };
      seg('x', 'z', '#9e9e9e', 1.6, [3, 5]); seg('x', 'y', ORANGE, 2.8); seg('y', 'z', ORANGE, 2.8);
      const mx = P.x[0] - 12, my = (P.x[1] + P.z[1]) / 2;
      ctx.strokeStyle = RED; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(mx - 5, my - 5); ctx.lineTo(mx + 5, my + 5); ctx.moveTo(mx + 5, my - 5); ctx.lineTo(mx - 5, my + 5); ctx.stroke();
      for (const k of 'xyz') {
        ctx.fillStyle = '#fff3e0'; ctx.strokeStyle = ORANGE; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(P[k][0], P[k][1], r * 1.25, r * 0.78, 0, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
        drawRich(ctx, `$${k}$`, P[k][0], P[k][1] - 0.5, { align: 'center', mid: true, msize: Math.max(13, r * 0.85), color: '#6d4c00' });
      }
      const ntW = measureRich(ctx, tr(T.ntBox), { size: 13, msize: 14.5 }) + 22;
      ctx.strokeStyle = ORANGE; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.roundRect(px(2.55) - ntW / 2, py(1.43) - 14, ntW, 28, 6); ctx.stroke();
      drawRich(ctx, tr(T.ntBox), px(2.55), py(1.43), { align: 'center', mid: true, size: 13, msize: 14.5, color: ORANGE });
      drawRich(ctx, tr(T.nt), px(2.55), py(1.56), { align: 'center', mid: true, size: 13, color: ORANGE, italic: true });
    }

    // legenda
    let y = Lw.bottom + 10 + 10;
    for (const row of rows) {
      const total = row.reduce((s, i) => s + widths[i], 0) - 26;
      let x = Math.max(10, (W - total) / 2);
      for (const i of row) {
        const [kind, text] = items[i];
        if (kind === 'node') { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + 13, y, 6.5, 0, 2 * Math.PI); ctx.fill(); }
        else if (kind === 'edge') { ctx.strokeStyle = EDGE; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 26, y); ctx.stroke(); }
        else {
          const col = kind === 'red' ? RED : BLUE;
          ctx.fillStyle = kind === 'red' ? 'rgba(198,40,40,.09)' : 'rgba(21,101,192,.09)'; ctx.strokeStyle = col; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.roundRect(x + 1, y - 7.5, 25, 15, 5); ctx.fill(); ctx.stroke();
        }
        drawRich(ctx, text, x + 34, y, { ...LG, mid: true });
        x += widths[i];
      }
      y += 21;
    }
    return Lw;
  }

  function redraw() {
    const W = cv.clientWidth || g.clientWidth || 700, V = m.vals;
    const probe = document.createElement('canvas').getContext('2d');
    const Lw = draw(probe, W, V, true);
    draw(sizeCanvas(cv, W, Lw.H), W, V);
    const f = info(V), ks = Math.min(V.k, Math.max(f.K, 0)), inside = L => L.slice(0, Math.floor(ks + 1e-6) + 1).flat().sort().join('');
    cv.dataset.x = V.x; cv.dataset.y = V.y; cv.dataset.edges = V.edges; cv.dataset.k = String(ks);
    cv.dataset.red = f.x ? inside(f.L) : ''; cv.dataset.blue = f.y ? inside(f.Ly) : ''; cv.dataset.boxes = String(geom.boxes);   // per le prove
    cv.dataset.pos = JSON.stringify(Object.fromEntries(Object.entries(geom.pos).map(([n, q]) => [n, q.map(Math.round)])));     // per le prove
  }

  function exportImage() {
    const W = cv.clientWidth || 700, V = m.vals, c = document.createElement('canvas');
    const Lw = draw(document.createElement('canvas').getContext('2d'), W, V, true);
    draw(sizeCanvas(c, W, Lw.H, 3), W, V);
    return c;
  }

  // --- il clic: sceglie le tracce, oppure mette e toglie gli archi
  function hit(e) {
    if (!geom) return {};
    const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, reach = Math.max(geom.r + 9, 23);
    let node = null, best = reach;
    for (const n of M.NAMES) { const d = Math.hypot(x - geom.pos[n][0], y - geom.pos[n][1]); if (d < best) { best = d; node = n; } }
    if (node) return { node };
    let edge = null, bd = 9;
    for (const [u, v] of M.parse(m.vals.edges)) {
      const [x1, y1] = geom.pos[u], [x2, y2] = geom.pos[v], t = clamp01(((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2));
      const d = Math.hypot(x - x1 - t * (x2 - x1), y - y1 - t * (y2 - y1));
      if (d < bd) { bd = d; edge = u + v; }
    }
    return { edge };
  }
  cv.addEventListener('pointerdown', e => {
    const V = m.vals, h = hit(e);
    if (V.mode === 'archi') {
      if (h.node) {
        if (pend == null) pend = h.node;
        else { const a = pend; pend = null; if (a !== h.node) { m.userSet({ edges: M.toggle(V.edges, a, h.node) }); return; } }
        redraw();
      } else if (h.edge) { pend = null; m.userSet({ edges: M.toggle(V.edges, h.edge[0], h.edge[1]) }); }
      return;
    }
    if (!h.node) return;
    if (!V.x || V.y || h.node === V.x) { m.userSet({ x: h.node, y: '' }); grow(); }       // una traccia nuova: è x, e la zona rossa riparte da lei
    else { m.userSet({ y: h.node }); grow(); }                                                // la seconda è y: le due zone ripartono insieme
  });
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const h = hit(e); cv.style.cursor = h.node || (m.vals.mode === 'archi' && h.edge) ? 'pointer' : 'default'; } });

  redraw();
  return { m, cv, setVariant() {} };
}
