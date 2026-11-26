// Figura dinamica «metrica-conforme» — libro: Figura 11 (§5.3), eq. (5); la gola al §14.2.
// Una sezione a due dimensioni dello spazio delle rappresentazioni: la rete dei nodi e degli archi resta
// quella, l'investimento Q la incava in pozzi metrici, e il costo del percorso rosso è ∫ds = ∫ds0/Q.
import { Manipulate, tr, fmt, fmtSig, onLang } from '../../assets/ffm-ui.js';
import { View3D } from '../../assets/ffm-3d.js';
import { drawRich, measureRich } from '../../assets/ffm-2d.js';
import { CMAPS, MMA, css } from '../../assets/ffm-colors.js';
import EQ from './equations.js';
import * as M from './model.js';

const X = M.DOMAIN.x, Y = M.DOMAIN.y;
const Z0 = [0.7, 4.0];                     // l'intervallo verticale dell'apertura: l'investimento della figura a stampa
const VIEW = [0.398, -0.724, 0.564];       // il punto di vista della figura a stampa
const SURF_A = [0.98, 0.8, 0.56];
const NAVY = '#22303f', RED = '#c22b2b', EDGE = '#44525f', BLUE = '#1f5fa8', VIOLET = MMA[4];
const FLAT = { lam: 1, qa: 1, qb: 1 };
const AWAY = { cx: 2.6, cy: 2.1 };         // la zona investita lontano dal percorso rosso
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const Pv = V => ({ lam: V.lam, qa: V.qa, qb: V.qb, s: V.s, cx: V.cx, cy: V.cy });
const isFlat = V => Math.abs(V.qa - V.qb) < 1e-9 && Math.abs(V.lam * V.qb - 1) < 1e-9;
const cost = v => (v >= 100 ? fmt(v, 0) : v >= 1 ? fmt(v, 1) : fmtSig(v, 2));
const QA = { it: 'Q<sub style="font-style:normal">alto</sub>', en: 'Q<sub style="font-style:normal">high</sub>' };
const QB = { it: 'Q<sub style="font-style:normal">basso</sub>', en: 'Q<sub style="font-style:normal">low</sub>' };

const T = {
  title: { it: 'La metrica conforme: l’investimento deforma le distanze', en: 'The conformal metric: investment deforms distances' },
  ref: { it: 'Nel libro: Figura 11 (§5.3), eq. (5); per la gola, §14.2', en: 'In the book: §5.3, eq. (5); for the gorge, §14.2' },
  intro: { it: 'Scegli uno stato notevole, muovi i cursori, oppure trascina la zona investita sulla mappa.', en: 'Pick a notable state, move the sliders, or drag the invested zone on the map.' },
  caption: {
    it: '<p>Una sezione a due dimensioni dello spazio delle rappresentazioni: i nodi sono rappresentazioni, gli archi le connessioni associative. Dove l’investimento <i>Q</i> è alto l’elemento di lunghezza si contrae localmente, e la superficie vi si incava in un pozzo metrico, tanto più profondo quanto più alto è l’investimento. La metrica conforme d<i>s</i><sup>2</sup> = <i>Q</i><sup>−2</sup> d<i>s</i><sub>0</sub><sup>2</sup> preserva gli angoli ma non le distanze: la struttura qualitativa delle connessioni associative non cambia, ma il costo per percorrerle sì. Il costo del percorso rosso è la sua lunghezza: ∫d<i>s</i><sub>0</sub> nello spazio piatto, ∫d<i>s</i> in quello deformato.</p><p>La distanza fra due nodi non dipende però dal loro investimento ma da quello lungo tutto il cammino che li congiunge: due nodi fortemente investiti separati da una gola in cui l’investimento crolla restano lontani (§14.2).</p><p>La figura del libro affianca lo spazio piatto, a investimento uniforme, e lo spazio deformato: qui si apre sul secondo, e il primo è lo stato «Spazio piatto». La rappresentazione è necessariamente ridotta a tre dimensioni: lo spazio <i>R</i><sub>0</sub> è quadridimensionale e la struttura reale del paesaggio non è interamente visualizzabile. La figura mostra una sezione bidimensionale dello spazio, con la profondità del pozzo metrico, crescente con <i>Q</i>, come terza dimensione.</p>',
    en: '<p>A two-dimensional section of the space of representations: the nodes are representations, the edges the associative connections. Where the investment <i>Q</i> is high the length element contracts locally, and the surface sinks there into a metric well, the deeper the higher the investment. The conformal metric d<i>s</i><sup>2</sup> = <i>Q</i><sup>−2</sup> d<i>s</i><sub>0</sub><sup>2</sup> preserves angles but not distances: the qualitative structure of the associative connections does not change, but the cost of travelling along them does. The cost of the red path is its length: ∫d<i>s</i><sub>0</sub> in flat space, ∫d<i>s</i> in the deformed one.</p><p>The distance between two nodes does not depend on their own investment, however, but on the investment along the whole path that joins them: two strongly invested nodes separated by a gorge in which investment collapses remain far apart (§14.2).</p><p>The book’s figure sets flat space, with uniform investment, beside deformed space: this one opens on the second, and the first is the state “Flat space”. The representation is necessarily reduced to three dimensions: the space <i>R</i><sub>0</sub> is four-dimensional, and the real structure of the landscape cannot be visualised in full. The figure shows a two-dimensional section of the space, with the depth of the metric well, increasing with <i>Q</i>, as the third dimension.</p>'
  },
  obsT: { it: 'Che cosa osservare', en: 'What to look for' },
  obs: [
    { it: 'Passa da «Spazio piatto» a «Spazio deformato»: i nodi, gli archi e gli angoli fra gli archi restano quelli, ma il percorso rosso, che nello spazio piatto costa 6,0, ne costa 3,1.', en: 'Go from “Flat space” to “Deformed space”: the nodes, the edges and the angles between the edges stay as they are, but the red path, which costs 6.0 in flat space, now costs 3.1.' },
    { it: 'Porta <i>λ</i> a 2: l’investimento raddoppia dappertutto e il costo si dimezza. Raddoppiare l’investimento dimezza le distanze, non le riduce a un quarto: a essere diviso per il quadrato dell’investimento è il quadrato della distanza.', en: 'Bring <i>λ</i> to 2: the investment doubles everywhere and the cost is halved. Doubling the investment halves distances, it does not reduce them to a quarter: what is divided by the square of the investment is the square of the distance.' },
    { it: 'Trascina la zona investita sulla mappa, lontano dal percorso rosso: il costo torna quasi quello dello spazio piatto. Ciò che accorcia le distanze è l’investimento sul cammino.', en: 'Drag the invested zone on the map, away from the red path: the cost goes back almost to that of flat space. What shortens distances is the investment on the path.' },
    { it: 'Scegli «Una gola sul cammino»: i due capi del percorso sono fortemente investiti, ma fra l’uno e l’altro l’investimento crolla, e la distanza sale a nove volte quella piatta. L’enunciato corrente – la distanza fra nodi fortemente investiti è piccola – è falso in generale.', en: 'Pick “A gorge on the path”: the two ends of the path are strongly invested, but between them investment collapses, and the distance rises to nine times the flat one. The usual statement – the distance between strongly invested nodes is small – is false in general.' }
  ],
  valid: {
    it: 'I valori sono illustrativi. La rete, il percorso rosso e l’investimento dell’apertura sono quelli della figura del libro, ricostruiti dall’immagine: una zona investita a campana con <i>Q</i> = 3,7 al centro, posto in (0,8; −0,9), larghezza 1,2 e fondo <i>Q</i> = 1. Con questi valori il percorso rosso costa 6,0 nello spazio piatto e 3,1 in quello deformato, come a stampa. La forma a campana è una scelta del disegno: il libro non prescrive la forma del campo. Nello stato della gola la larghezza delle due zone è scelta in modo che la gola occupi nove decimi del tragitto. L’investimento è positivo e ha un tetto, <i>Q</i> ≤ 1/<i>ε</i> (§8.5.2): i cursori restano molto al di sotto. L’asse verticale riporta <i>Q</i>, crescente verso il basso, e si allunga quando l’investimento esce dall’intervallo dell’apertura.',
    en: 'The values are illustrative. The network, the red path and the investment at opening are those of the book’s figure, reconstructed from the image: a bell-shaped invested zone with <i>Q</i> = 3.7 at its centre, placed at (0.8, −0.9), width 1.2 and background <i>Q</i> = 1. With these values the red path costs 6.0 in flat space and 3.1 in the deformed one, as in print. The bell shape is a choice of the drawing: the book does not prescribe the form of the field. In the gorge state the width of the two zones is chosen so that the gorge takes up nine tenths of the way. Investment is positive and has a ceiling, <i>Q</i> ≤ 1/<i>ε</i> (§8.5.2): the sliders stay far below it. The vertical axis shows <i>Q</i>, increasing downwards, and stretches when the investment leaves the range of the opening.'
  },
  hint: { it: 'Trascina per ruotare; rotella o due dita per avvicinare; doppio clic per la vista iniziale.', en: 'Drag to rotate; scroll or pinch to zoom; double-click for the initial view.' },
  top: { it: 'Vista dall’alto', en: 'Top view' },
  rot: { it: 'Rotazione automatica', en: 'Auto-rotate' },
  morph: { it: 'Dallo spazio piatto a quello deformato', en: 'From flat space to deformed space' },
  qhi: { it: '$Q$ alto', en: '$Q$ high' },
  qlo: { it: '$Q$ basso', en: '$Q$ low' },
  ends: { it: 'ai due capi', en: 'at the two ends' },
  range: { it: ['da', 'a'], en: ['from', 'to'] },
  strip: { it: 'costo del percorso rosso', en: 'cost of the red path' }
};

export function mount(host, opt = {}) {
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

  let variant = opt.variant || 'A';
  let view = null, cKey = '', C = null;

  // il campo, i suoi estremi e i costi del percorso rosso, per i valori correnti
  function compute(V) {
    const P = Pv(V), key = JSON.stringify([P, V.mode]);
    if (key !== cKey) {
      cKey = key;
      const Q = M.field(P, V.mode), ext = M.extremes(P, V.mode), span = Math.max(Z0[1] - Z0[0], ext.hi - ext.lo);
      // asse verticale rovesciato: l'investimento cresce verso il basso
      const z = [Math.max(Z0[1], ext.hi + 0.08 * span), Math.max(0, Math.min(Z0[0], ext.lo - 0.08 * span))];
      C = { Q, ext, z, cost: M.pathCost(Q), centres: M.centres(P, V.mode) };
    }
    return C;
  }
  // colore della superficie e della mappa: A tinta unita, B gradiente di Mathematica, C dal giallo al rosso come nel libro
  function colourOf(c) {
    if (variant === 'C') { const top = Math.max(M.BOOK.qa, c.ext.hi); return q => CMAPS.ylorrd(clamp(0.04 + 0.82 * (q - 1) / (top - 1), 0, 1)); }
    return q => CMAPS.mma(1 - (q - c.z[1]) / (c.z[0] - c.z[1]));
  }

  const BOOK_SET = { ...M.BOOK, mode: 'zona', ref: false };
  const ST = {
    flat: { label: { it: 'Spazio piatto', en: 'Flat space' }, set: { ...BOOK_SET, ...FLAT },
      note: { it: 'Con investimento uniforme lo spazio è piatto: nessuna distanza è contratta, e il costo del percorso rosso è la sua lunghezza, ∫d<i>s</i><sub>0</sub> = 6,0.', en: 'With uniform investment space is flat: no distance is contracted, and the cost of the red path is its length, ∫d<i>s</i><sub>0</sub> = 6.0.' } },
    book: { label: { it: 'Spazio deformato', en: 'Deformed space' }, set: { ...BOOK_SET }, duration: V => (isFlat(V) ? 2600 : 1100),
      note: { it: 'Dove l’investimento è alto l’elemento di lunghezza si contrae: lo stesso percorso costa 3,1. La rete delle connessioni è quella di prima.', en: 'Where investment is high the length element contracts: the same path costs 3.1. The network of connections is the same as before.' } },
    double: { label: { it: 'Investimento raddoppiato', en: 'Investment doubled' }, set: { ...BOOK_SET, lam: 2, ref: true },
      note: { it: 'L’investimento è raddoppiato dappertutto, <i>λ</i> = 2: il costo si dimezza, da 3,1 a 1,5. Raddoppiare l’investimento dimezza le distanze, non le riduce a un quarto.', en: 'Investment is doubled everywhere, <i>λ</i> = 2: the cost is halved, from 3.1 to 1.5. Doubling the investment halves distances, it does not reduce them to a quarter.' } },
    gorge: { label: { it: 'Una gola sul cammino', en: 'A gorge on the path' }, set: { ...BOOK_SET, ...M.GORGE, mode: 'capi', ref: true },
      note: { it: 'Investimento dieci ai due capi del percorso e un decimo nella gola, che occupa nove decimi del tragitto: la distanza vale nove volte quella piatta. Due nodi fortemente investiti, separati da una gola in cui l’investimento crolla, restano lontani (§14.2).', en: 'Investment ten at the two ends of the path and one tenth in the gorge, which takes up nine tenths of the way: the distance is nine times the flat one. Two strongly invested nodes, separated by a gorge in which investment collapses, remain far apart (§14.2).' } },
    away: { label: { it: 'Investimento fuori dal cammino', en: 'Investment off the path' }, set: { ...BOOK_SET, ...AWAY },
      note: { it: 'La stessa zona investita, spostata lontano dal percorso rosso: il costo torna quasi quello dello spazio piatto, 5,8 contro 6,0. Ciò che accorcia le distanze è l’investimento sul cammino (§14.2).', en: 'The same invested zone, moved away from the red path: the cost goes back almost to that of flat space, 5.8 against 6.0. What shortens distances is the investment on the path (§14.2).' } }
  };

  // la mappa: la sezione vista dall'alto, con la rete e la zona investita, che si trascina
  const pad = {
    id: 'zone', extent: 3, size: 132,
    label: { it: 'zona investita sulla mappa', en: 'invested zone on the map' },
    toXY: V => [V.cx, V.cy],
    fromXY: (x, y) => ({ cx: clamp(x, X[0], X[1]), cy: clamp(y, Y[0], Y[1]) }),
    show: V => (V.mode === 'capi' ? tr(T.ends) : `(${fmt(V.cx, 1)}; ${fmt(V.cy, 1)})`),
    disabled: V => V.mode === 'capi',
    paintKey: V => { compute(V); return `${cKey}|${variant}`; },
    paint: (ctx, S, V) => {
      const c = compute(V), col = colourOf(c), u = S / 6;
      const px = x => (x + 3) * u, py = y => (3 - y) * u;
      ctx.fillStyle = '#e4e4e4';
      ctx.fillRect(0, 0, S, S);
      const nx = 48, ny = 40, w = 6 * u / nx, h = 5 * u / ny;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const x = X[0] + (i + 0.5) * 6 / nx, y = Y[0] + (j + 0.5) * 5 / ny;
        ctx.fillStyle = css(col(c.Q(x, y)));
        ctx.fillRect(px(x) - w / 2 - 0.3, py(y) - h / 2 - 0.3, w + 0.6, h + 0.6);
      }
      ctx.lineCap = 'round';
      const seg = (a, b, color, lw) => { ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(px(a[0]), py(a[1])); ctx.lineTo(px(b[0]), py(b[1])); ctx.stroke(); };
      for (const e of M.EDGES) seg(M.NODES[e[0]], M.NODES[e[1]], EDGE, 1);
      for (let i = 1; i < M.PATH.length; i++) seg(M.NODES[M.PATH[i - 1]], M.NODES[M.PATH[i]], RED, 2.2);
      for (const [k, p] of Object.entries(M.NODES)) {
        const end = k === M.PATH[0] || k === M.PATH[M.PATH.length - 1];
        ctx.fillStyle = end ? RED : NAVY;
        ctx.beginPath(); ctx.arc(px(p[0]), py(p[1]), end ? 3.2 : 2.6, 0, 2 * Math.PI); ctx.fill();
      }
      // la larghezza di ciascuna zona
      ctx.strokeStyle = 'rgba(20,20,20,.55)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
      for (const [a, b] of c.centres) { ctx.beginPath(); ctx.arc(px(a), py(b), Math.max(2, V.s * u), 0, 2 * Math.PI); ctx.stroke(); }
      ctx.setLineDash([]);
    }
  };

  const m = new Manipulate(host.querySelector('.ffm-mount'), {
    id: 'metrica-conforme',
    eq: EQ,
    intro: T.intro,
    params: [
      { id: 'lam', sym: 'λ', name: { it: 'riscalatura dell’investimento', en: 'rescaling of the investment' }, min: 0.5, max: 4, value: M.BOOK.lam, scale: 'log', sig: 3, color: VIOLET,
        marks: [{ v: 1, label: '1', color: '#555' }, { v: 2, label: '2', color: '#555' }] },
      { id: 'qa', sym: QA, name: { it: 'nelle zone investite', en: 'in the invested zones' }, min: 1, max: 10, step: 0.1, digits: 1, value: M.BOOK.qa, color: RED },
      { id: 'qb', sym: QB, name: { it: 'sul fondo', en: 'in the background' }, min: 0.1, max: 1, step: 0.05, value: M.BOOK.qb, color: BLUE },
      { id: 's', sym: '', name: { it: 'larghezza delle zone investite', en: 'width of the invested zones' }, min: 0.1, max: 3, value: M.BOOK.s, scale: 'log', sig: 3, color: '#555' },
      { id: 'cx', hidden: true, min: X[0], max: X[1], value: M.BOOK.cx, color: RED },
      { id: 'cy', hidden: true, min: Y[0], max: Y[1], value: M.BOOK.cy, color: RED }
    ],
    pads: [pad],
    setters: [{
      id: 'mode', label: { it: 'investimento', en: 'investment' }, value: 'zona',
      options: [{ v: 'zona', label: { it: 'in una zona', en: 'in one zone' } }, { v: 'capi', label: { it: 'ai due capi del percorso', en: 'at the two ends of the path' } }]
    }],
    checks: [
      { id: 'ref', label: { it: 'spazio piatto di riferimento', en: 'flat space for reference' }, value: false, view: true },
      { id: 'lab', label: { it: 'scritte', en: 'labels' }, value: true, view: true }
    ],
    states: [ST.flat, ST.book, ST.double, ST.gorge, ST.away],
    equations: [
      { key: 'metric', cls: 'yellow', tag: { it: '(5)', en: '(5)' } },
      { key: 'flat', cls: 'blue', tag: { it: 'spazio piatto', en: 'flat space' } },
      { key: 'scale', cls: 'violet', tag: { it: '§5.3', en: '§5.3' } }
    ],
    readouts: [
      { id: 'flat', label: { it: 'costo del percorso rosso nello spazio piatto', en: 'cost of the red path in flat space' }, eq: 'ro_flat', value: V => cost(compute(V).cost.flat) },
      { id: 'conf', label: { it: 'nello spazio deformato', en: 'in deformed space' }, eq: 'ro_conf', value: V => cost(compute(V).cost.conf) },
      { id: 'ratio', eq: 'ro_ratio', value: V => { const r = compute(V).cost.ratio; return fmt(r, r >= 0.995 ? 1 : 2); } },
      { id: 'loc', label: { it: 'elemento di lunghezza, da dove l’investimento è alto a dove è basso', en: 'length element, from where investment is high to where it is low' }, eq: 'ro_loc',
        value: V => { const e = compute(V).ext; return e.hi - e.lo < 1e-9 ? `= ${fmtSig(1 / e.hi, 2)}` : `&ensp;${tr(T.range)[0]} ${fmtSig(1 / e.hi, 2)} ${tr(T.range)[1]} ${fmtSig(1 / e.lo, 2)}`; } }
    ],
    tools: [
      { icon: 'play', title: T.morph, onClick: mm => { mm.stopAll(); Object.assign(mm.vals, { ...BOOK_SET, ...FLAT }); mm.goState(ST.book); return false; } },
      { icon: 'top', title: T.top, onClick: () => { view.viewTop(); return false; } },
      { icon: 'rotate', title: T.rot, toggle: true, onClick: () => { view.auto = !view.auto; return view.auto; } }
    ],
    save: () => exportImage(),
    file: 'metrica-conforme.png',
    onChange: V => update(V),
    onReset: () => view.viewDefault(700)
  });

  const g = m.graphics;
  const g3 = document.createElement('div');
  const hint = document.createElement('div');
  hint.className = 'ffm-hint';
  g.append(g3, hint);
  const phone = window.innerWidth < 640;
  view = new View3D(g3, {
    range: { x: X, y: Y, z: [Z0[1], Z0[0]] }, box: [1, 5 / 6, 0.27], viewPoint: VIEW, fit: phone ? 1.02 : 0.8,
    axes: { x: '$x_1$', y: '$x_2$', z: '$Q$' }, lighting: variant === 'A' ? 'mathematica' : 'neutral'
  });
  view.renderer.domElement.addEventListener('dblclick', () => view.viewDefault());
  const hintT = () => { hint.textContent = tr(T.hint); };
  onLang(() => { hintT(); view.dirty = true; });
  hintT();
  // le due scritte della figura a stampa stanno ai capi dell'asse verticale: in basso l'investimento è alto, in alto è basso
  const zEdge = (v, end) => {
    const zs = v.range.z, zm = (zs[0] + zs[1]) / 2;
    const c = [[X[0], Y[0]], [X[0], Y[1]], [X[1], Y[0]], [X[1], Y[1]]].reduce((u, w) => (v.project(v.W(w[0], w[1], zm))[0] < v.project(v.W(u[0], u[1], zm))[0] ? w : u));
    return [c[0], c[1], zs[end]];
  };
  // viste dall'alto i due capi dell'asse cadono nello stesso punto: lì le scritte si tolgono
  let labelsOn = true;
  const tall = v => { const a = v.project(v.W(...zEdge(v, 0))), b = v.project(v.W(...zEdge(v, 1))); return labelsOn && Math.hypot(a[0] - b[0], a[1] - b[1]) > 26; };
  const lHi = { text: T.qhi, p: v => zEdge(v, 0), dx: -24, dy: 13, align: 'right', color: RED, weight: 600, show: tall };
  const lLo = { text: T.qlo, p: v => zEdge(v, 1), dx: -6, dy: -15, align: 'right', color: BLUE, weight: 600, show: tall };
  view.labels.push(lHi, lLo);

  function update(V) {
    const c = compute(V), Q = c.Q, col = colourOf(c);
    view.range = { x: X, y: Y, z: c.z };
    const light = variant === 'A' ? 'mathematica' : 'neutral';
    if (view.lighting !== light) view.setLighting(light);
    view.gridSurface('surf', { x: X, y: Y, nx: 120, ny: 100, f: Q, meshX: 20, meshY: 20, color: SURF_A, colorBy: variant === 'A' ? null : q => col(q) });
    view.gridSurface('flat', { x: X, y: Y, nx: 20, ny: 20, f: () => 1, fill: false, meshX: 20, meshY: 20, color: SURF_A, lineColor: 0x1f5fa8, lineOpacity: 0.5 });
    view.show('flat', !!V.ref);
    const lift3 = pts => pts.map(([x, y]) => [x, y, Q(x, y)]);
    const red = new Set();
    for (let i = 1; i < M.PATH.length; i++) {
      const e = M.PATH[i - 1] + M.PATH[i];
      red.add(e); red.add(e[1] + e[0]);
      view.path('p' + i, lift3(M.edgePoints(e, 18)), { r: 0.0125, color: RED, lift: 0.007, flat: true });
    }
    M.EDGES.forEach((e, i) => { if (!red.has(e)) view.path('e' + i, lift3(M.edgePoints(e, 14)), { r: 0.006, color: EDGE, lift: 0.004, flat: true }); });
    const ends = [M.PATH[0], M.PATH[M.PATH.length - 1]];
    const at = k => [...M.NODES[k], Q(...M.NODES[k])];
    view.dots('nodes', Object.keys(M.NODES).filter(k => !ends.includes(k)).map(at), { r: 0.031, color: NAVY, glow: 0.3 });
    view.dots('ends', ends.map(at), { r: 0.037, color: RED, glow: 0.35 });
    labelsOn = !!V.lab;
    view.dirty = true;
  }

  // l'immagine da salvare: la vista, e sotto il costo del percorso rosso nei due spazi, come nella figura a stampa
  function exportImage() {
    const s = 3, a = view.exportPNG(s), c = compute(m.vals), H = 34;
    const out = document.createElement('canvas');
    out.width = a.width;
    out.height = a.height + H * s;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(a, 0, 0);
    ctx.setTransform(s, 0, 0, s, 0, 0);
    const text = `${tr(T.strip)}:   ∫d$s_0$ = ${cost(c.cost.flat)}      ∫d$s$ = ${cost(c.cost.conf)}`;
    const o = { size: 13.5, msize: 15, color: '#222', mid: true };
    drawRich(ctx, text, (a.width / s - measureRich(ctx, text, o)) / 2, a.height / s + H / 2 - 2, { ...o, align: 'left' });
    return out;
  }

  return {
    m, view,
    setVariant(v) { variant = v; cKey = ''; m.queue(); }
  };
}
