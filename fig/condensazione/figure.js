// Figura dinamica «condensazione» — libro: Figura 14 (§7.3); definizione e corollario al §7.4; eq. (9).
// Tre pannelli, come a stampa: il grafo, con x e y che hanno lo stesso vicinato; l'aperto che le contiene entrambe;
// le figure manifeste, cioè il quoziente per ≡ calcolato sul grafo intero. Due clic sul primo pannello aggiungono
// una co-percezione: le co-percezioni si aggiungono e non si tolgono, come il corollario del §7.4 presuppone.
import { Manipulate, tr, onLang } from '../../assets/ffm-ui.js';
import { drawRich, measureRich, sizeCanvas } from '../../assets/ffm-2d.js';
import EQ from './equations.js';
import * as M from './model.js';

const INK = '#263238', EDGE = '#90a4ae', LIGHT = '#bcc8cf', BLUE = '#3182ba', RED = '#ca3939', ORANGE = '#e07b00';
const UFILL = '#e3f0fa', ULINE = '#4a90c9', TBLUE = '#1565c0', GREY = '#37474f', CROSS = '#c62828';
const R = 52.5, UR = 408, CX = [548.6, 1715.5, 2882.4], ROW = 784.85;      // misure della figura a stampa, in pixel
const CTX = new Set(M.parse(M.CONTEXT));
const rad = d => d * Math.PI / 180;
const U1 = [Math.cos(rad(16)), Math.sin(rad(16))], U2 = [-Math.cos(rad(70)), -Math.sin(rad(70))];   // le diagonali della stampa
const I = s => `<i>${s}</i>`;
const braces = a => (a.length ? `{${a.map(I).join(', ')}}` : '∅');
const setOf = a => (a.length ? `{${a.map(n => `$${n}$`).join(', ')}}` : '$∅$');
const ease = u => (u < 0.5 ? 2 * u * u : 1 - ((-2 * u + 2) ** 2) / 2);

const T = {
  title: { it: 'La condensazione: due tracce con lo stesso vicinato non vuoto sono strutturalmente indistinguibili', en: 'Condensation: two traces with the same non-empty neighbourhood are structurally indistinguishable' },
  ref: { it: 'Nel libro: Figura 14 (§7.3); definizione e corollario al §7.4; eq. (9)', en: 'In the book: §7.3; definition and corollary in §7.4; eq. (9)' },
  intro: { it: 'Clicca due tracce nel primo pannello: una co-percezione nuova le lega. Oppure scegli uno stato notevole.', en: 'Click two traces in the first panel: a new co-perception joins them. Or pick a notable state.' },
  caption: {
    it: '<p>Il lavoro del sogno le fonde in una rappresentazione unica perché nel <i>S. percez.</i> nessuna proprietà del grafo le distingue. Che non esista alcun aperto che contenga l’una senza l’altra è la condizione di possibilità della condensazione e non la sua caratterizzazione: vale per ogni coppia di tracce della stessa componente, mentre ciò che seleziona questa coppia è la coincidenza dei vicinati. Nel sogno di Irma, diverse pazienti occupano la stessa posizione nella rete del desiderio – stessi vicini: colpa, resistenza, fallimento – e vengono condensate in un’unica figura.</p><p>Il primo pannello è il grafo: <i>x</i> e <i>y</i> sono contigue ad <i>a</i>, <i>b</i>, <i>c</i>, <i>d</i>, e i vicini sono contigui fra loro (archi chiari), perché le due scene, {<i>x</i>, <i>a</i>, <i>b</i>, <i>c</i>, <i>d</i>} e {<i>y</i>, <i>a</i>, <i>b</i>, <i>c</i>, <i>d</i>}, condividono tutti gli altri membri. Il secondo mostra l’intorno minimo aperto di <i>x</i>. Il terzo è il quoziente per ≡, calcolato sul grafo intero: le figure che il grafo lascia fondere.</p>',
    en: '<p>The dream-work fuses them into a single representation because in the <i>S. percez.</i> no property of the graph tells them apart. That no open set contains the one without the other is the condition of possibility of condensation and not its characterisation: it holds for every pair of traces of the same component, whereas what selects this pair is the coincidence of the neighbourhoods. In the dream of Irma, several patients occupy the same position in the network of desire – same neighbours: guilt, resistance, failure – and are condensed into a single figure.</p><p>The first panel is the graph: <i>x</i> and <i>y</i> are contiguous to <i>a</i>, <i>b</i>, <i>c</i>, <i>d</i>, and the neighbours are contiguous to one another (light edges), because the two scenes, {<i>x</i>, <i>a</i>, <i>b</i>, <i>c</i>, <i>d</i>} and {<i>y</i>, <i>a</i>, <i>b</i>, <i>c</i>, <i>d</i>}, share all their other members. The second shows the minimal open neighbourhood of <i>x</i>. The third is the quotient by ≡, computed on the whole graph: the figures the graph allows to fuse.</p>'
  },
  obsT: { it: 'Che cosa osservare', en: 'What to look for' },
  obs: [
    { it: 'Clicca <i>x</i> e poi <i>e</i>, la traccia nuova: basta una sola co-percezione nuova che tocchi una delle due tracce e non l’altra perché i vicinati cessino di coincidere e la classe si spezzi. Nel quoziente, dove c’era un nodo ce ne sono due.', en: 'Click <i>x</i> and then <i>e</i>, the new trace: a single new co-perception that touches one of the two traces and not the other is enough for the neighbourhoods to cease to coincide and for the class to break. In the quotient, where there was one node there are two.' },
    { it: 'Il pannello centrale intanto non cambia: nessun aperto contiene l’una senza l’altra, come prima. L’inseparabilità vale per ogni coppia di tracce della stessa componente; a selezionare la coppia è la coincidenza dei vicinati.', en: 'Meanwhile the central panel does not change: no open set contains the one without the other, as before. Inseparability holds for every pair of traces of the same component; what selects the pair is the coincidence of the neighbourhoods.' },
    { it: 'Lega ora <i>e</i> anche a <i>y</i>: i vicinati tornano a coincidere e la coppia è di nuovo condensabile. La gemellarità è una configurazione storicamente acquisita e storicamente revocabile.', en: 'Now join <i>e</i> to <i>y</i> as well: the neighbourhoods coincide again and the pair is condensable once more. Twinhood is a configuration historically acquired and historically revocable.' },
    { it: 'Clicca <i>x</i> e poi <i>y</i>: dopo la scena che le contiene entrambe le due tracce sono contigue, e il corollario le esclude dalla condensabilità. Due tracce condensabili non sono mai state co-percepite.', en: 'Click <i>x</i> and then <i>y</i>: after the scene that contains them both the two traces are contiguous, and the corollary excludes them from condensability. Two condensable traces have never been co-perceived.' }
  ],
  valid: {
    it: 'Il grafo dell’apertura è quello della figura del libro. Le co-percezioni si aggiungono e non si tolgono, come il corollario del §7.4 presuppone; per ricominciare c’è il ritorno alla figura del libro. La traccia <i>e</i> non è nel libro: è la traccia nuova che una co-percezione porta con sé. Il terzo pannello mostra ciò che il grafo lascia fondere, non il lavoro del sogno: il lavoro del sogno non crea l’indistinguibilità, la sfrutta.',
    en: 'The graph at opening is that of the book’s figure. Co-perceptions are added and never removed, as the corollary of §7.4 presupposes; to start again there is the return to the book’s figure. The trace <i>e</i> is not in the book: it is the new trace that a co-perception brings with it. The third panel shows what the graph allows to fuse, not the dream-work: the dream-work does not create the indistinguishability, it exploits it.'
  },
  hint: { it: 'Clicca due tracce nel primo pannello: una co-percezione nuova le lega. Le co-percezioni si aggiungono e non si tolgono.', en: 'Click two traces in the first panel: a new co-perception joins them. Co-perceptions are added and never removed.' },
  hintPend: { it: 'Scelta %: clicca la seconda traccia', en: 'Picked %: click the second trace' },
  hintNew: { it: ' – oppure e, una traccia nuova.', en: ' – or e, a new trace.' },
  hintAlready: { it: '% e § sono già contigue: nulla da aggiungere.', en: '% and § are already contiguous: nothing to add.' },
  // --- le scritte dei tre pannelli; quelle della figura a stampa sono le prime di ogni gruppo
  sub1: {
    cond: { it: ['due tracce distinte', 'con lo stesso vicinato'], en: ['two distinct traces', 'with the same neighbourhood'] },
    contig: { it: ['due tracce co-percepite:', 'contigue'], en: ['two traces co-perceived:', 'contiguous'] },
    diff: { it: ['due tracce', 'con vicinati diversi'], en: ['two traces', 'with different neighbourhoods'] },
    empty: { it: ['due tracce isolate:', 'il vicinato è vuoto'], en: ['two isolated traces:', 'the neighbourhood is empty'] }
  },
  head2: { no: { it: 'Nessun aperto separa $x$ da $y$', en: 'No open set separates $x$ from $y$' }, yes: { it: 'Aperti disgiunti separano $x$ da $y$', en: 'Disjoint open sets separate $x$ from $y$' } },
  chain: { it: 'una catena di contiguità le collega:  $y ∈ U$', en: 'a chain of contiguity joins them:  $y ∈ U$' },
  arrow1: { it: ['inseparabilità', 'in $R_0$'], en: ['inseparability', 'in $R_0$'] },
  arrow2: { it: ['lavoro', 'del sogno'], en: ['dream-work'] },
  head3: { yes: { it: 'Condensazione: una sola figura manifesta', en: 'Condensation: a single manifest figure' }, no: { it: 'Nessuna condensazione: due figure manifeste', en: 'No condensation: two manifest figures' } },
  sub3: {
    cond: { it: ['distinte e inseparabili in $R_0$ –', 'fuse soltanto nel contenuto manifesto'], en: ['distinct and inseparable in $R_0$ –', 'fused only in the manifest content'] },
    contig: { it: ['contigue: il corollario', 'le esclude dalla condensabilità'], en: ['contiguous: the corollary', 'excludes them from condensability'] },
    diff: { it: ['vicinati diversi:', 'non condensabili'], en: ['different neighbourhoods:', 'not condensable'] },
    empty: { it: ['vicinato vuoto: la clausola', 'le esclude dalla condensabilità'], en: ['empty neighbourhood: the clause', 'excludes them from condensability'] }
  },
  legend: { it: 'contiguità fra i vicini', en: 'contiguity among the neighbours' },
  legend2: { it: ': le due scene, {$x$, $a$, $b$, $c$, $d$} e {$y$, $a$, $b$, $c$, $d$}, condividono tutti gli altri membri', en: ': the two scenes, {$x$, $a$, $b$, $c$, $d$} and {$y$, $a$, $b$, $c$, $d$}, share all their other members' },
  yes: { it: 'sì', en: 'yes' }, no: { it: 'no', en: 'no' }, none: { it: 'nessuno', en: 'none' },
  contig: { it: 'contigue', en: 'contiguous' }, ncontig: { it: 'non contigue', en: 'not contiguous' },
  why: {
    cond: { it: 'sì: <i>x</i> ≡ <i>y</i>', en: 'yes: <i>x</i> ≡ <i>y</i>' }, contig: { it: 'no: sono contigue', en: 'no: they are contiguous' },
    diff: { it: 'no: vicinati diversi', en: 'no: different neighbourhoods' }, empty: { it: 'no: il vicinato è vuoto', en: 'no: the neighbourhood is empty' }
  },
  from: { it: ['da', 'tracce'], en: ['from', 'traces'] }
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

  let pend = null, pendKey = '', already = null, geom = null, iKey = null, INFO = null, shown = null;
  const info = V => { if (V.edges !== iKey) { iKey = V.edges; INFO = M.describe(V.edges); } return INFO; };
  const fusedIn = d => d.cls.some(c => c.length > 1);
  const hidden = (id, value) => ({ id, value, when: () => false, label: '', options: [{ v: value, label: '' }] });
  const ST = {
    book: { label: { it: 'Figura del libro', en: 'The book’s figure' }, set: { edges: M.BOOK, f: 1 },
      note: { it: '<i>x</i> e <i>y</i> hanno lo stesso vicinato non vuoto, {<i>a</i>, <i>b</i>, <i>c</i>, <i>d</i>}: sono distinte, inseparabili e strutturalmente indistinguibili. Il lavoro del sogno non crea l’indistinguibilità, la sfrutta.', en: '<i>x</i> and <i>y</i> have the same non-empty neighbourhood, {<i>a</i>, <i>b</i>, <i>c</i>, <i>d</i>}: they are distinct, inseparable and structurally indistinguishable. The dream-work does not create the indistinguishability, it exploits it.' } },
    nuova: { label: { it: 'Una co-percezione nuova', en: 'A new co-perception' }, set: { edges: M.STATES.nuova, f: 0 },
      note: { it: 'Basta una sola co-percezione nuova che tocchi una delle due tracce e non l’altra perché i vicinati cessino di coincidere e la classe si spezzi: nel quoziente, dove c’era un nodo ce ne sono due. Le due tracce restano inseparabili.', en: 'A single new co-perception that touches one of the two traces and not the other is enough for the neighbourhoods to cease to coincide and for the class to break: in the quotient, where there was one node there are two. The two traces remain inseparable.' } },
    insieme: { label: { it: 'Una scena con entrambe', en: 'A scene with both' }, set: { edges: M.STATES.insieme, f: 0 },
      note: { it: 'Dopo la scena che le contiene entrambe le due tracce sono contigue, e il corollario del §7.4 le esclude dalla condensabilità: due tracce condensabili non sono mai state co-percepite.', en: 'After the scene that contains them both the two traces are contiguous, and the corollary of §7.4 excludes them from condensability: two condensable traces have never been co-perceived.' } },
    isolate: { label: { it: 'Tracce isolate', en: 'Isolated traces' }, set: { edges: M.STATES.isolate, f: 0 },
      note: { it: 'Due tracce isolate hanno entrambe il vicinato vuoto: senza la clausola risulterebbero condensabili l’una con l’altra. Ma formano aperti singoletto, e sono separabili.', en: 'Two isolated traces both have an empty neighbourhood: without the clause they would turn out to be condensable with each other. But they form singleton open sets, and are separable.' } }
  };

  const m = new Manipulate(host.querySelector('.ffm-mount'), {
    id: 'condensazione',
    eq: EQ,
    intro: T.intro,
    params: [{ id: 'f', hidden: true, min: 0, max: 1, value: 1, color: RED }],       // quanto le tracce condensabili sono fuse nel terzo pannello
    setters: [hidden('edges', M.BOOK)],
    checks: [{ id: 'lab', label: { it: 'scritte', en: 'labels' }, value: true, view: true }],
    states: [ST.book, ST.nuova, ST.insieme, ST.isolate],
    equations: [
      { key: 'open', cls: 'yellow', tag: { it: '(9)', en: '(9)' } },
      { key: 'nb', cls: 'blue', tag: { it: 'vicinato, §7.4', en: 'neighbourhood, §7.4' } },
      { key: 'twin', tag: { it: 'condensazione, §7.4', en: 'condensation, §7.4' } }
    ],
    readouts: [
      { id: 'nb', label: { it: 'i vicinati', en: 'the neighbourhoods' },
        value: V => { const d = info(V); return `<i>N</i>(<i>x</i>) = ${braces(d.Nx)},&ensp;<i>N</i>(<i>y</i>) = ${braces(d.Ny)}`; } },
      { id: 'pair', label: { it: 'le due tracce', en: 'the two traces' }, value: V => { const d = info(V); return `<i>x</i> ${d.contig ? '∼' : '≁'} <i>y</i>:&ensp;${tr(d.contig ? T.contig : T.ncontig)}`; } },
      { id: 'sep', label: { it: 'aperti disgiunti che le separano', en: 'disjoint open sets separating them' }, value: V => tr(info(V).sep ? T.yes : T.none) },
      { id: 'cond', label: { it: 'condensabili', en: 'condensable' }, value: V => tr(T.why[info(V).why]) },
      { id: 'man', label: { it: 'figure manifeste', en: 'manifest figures' }, value: V => { const d = info(V), w = tr(T.from); return `${d.cls.length},&ensp;${w[0]} ${d.g.names.length} ${w[1]}`; } }
    ],
    save: () => exportImage(),
    file: 'condensazione.png',
    onChange: () => redraw()
  });

  const g = m.graphics;
  const cv = document.createElement('canvas');
  cv.className = 'ffm-2dc';
  cv.style.touchAction = 'manipulation';
  const hint = document.createElement('div');
  hint.className = 'ffm-hint';
  g.append(cv, hint);
  const hintT = () => {
    const V = m.vals;
    if (already) hint.textContent = tr(T.hintAlready).replace('%', already[0]).replace('§', already[1]);
    else if (pend) hint.textContent = tr(T.hintPend).replace('%', pend) + (M.inscribed(V.edges).includes(M.NEW) ? '.' : tr(T.hintNew));
    else hint.textContent = tr(T.hint);
  };
  onLang(() => redraw());
  new ResizeObserver(() => redraw()).observe(g);

  // --- disposizione: su schermo largo i tre pannelli affiancati, come a stampa; su telefono uno sotto l'altro
  function layoutOf(W, lab, legendLines) {
    const wide = W >= 760;
    if (wide) {
      const s = W / 3432, top = lab ? 38 : 8, cy = top + (UR + 14) * s, ySub = cy + (UR + 6) * s + 14;
      const panels = CX.map(x => ({ cx: x * s, cy, yHead: 20, ySub }));
      const arrows = [1110, 2276].map(xp => { const x = xp * s; return { x1: x - 16, y1: cy - 18 * s, x2: x + 16, y2: cy - 18 * s, lx: x, ly: cy + 132 * s, vertical: false }; });   // dove le mette la stampa
      const yLeg = ySub + 17 + 30;
      return { wide, s, panels, arrows, yLeg, H: Math.round((lab ? yLeg + 14 + (legendLines - 1) * 17 : cy + (UR + 14) * s) + 4), headSize: Math.min(13.5, W / 74) };
    }
    const s = Math.min(0.5, (W - 12) / (2 * UR + 44)), headH = lab ? 44 : 8, subH = lab ? 46 : 6, gapH = lab ? 46 : 30;
    const panels = [], arrows = [];
    let y = 4;
    for (let k = 0; k < 3; k++) {
      const cy = y + headH + (UR + 14) * s, below = (k === 1 ? UR + 14 : 312) * s;
      panels.push({ cx: W / 2, cy, yHead: y + 20, ySub: cy + below + 14 });
      y = cy + below + subH;
      if (k < 2) { arrows.push({ x1: W / 2 - 62, y1: y + 6, x2: W / 2 - 62, y2: y + gapH - 8, lx: W / 2 + 8, ly: y + gapH / 2 - 7, vertical: true }); y += gapH; }
    }
    const yLeg = y + 16;
    return { wide, s, panels, arrows, yLeg, H: Math.round((lab ? yLeg + 14 + (legendLines - 1) * 17 : y) + 4), headSize: 13.5 };
  }

  // --- il tracciato di un arco fra due tracce: diritto, salvo le due diagonali fra i vicini (come a stampa) e i due
  // archi lunghi della traccia nuova, che girano al largo di x e di y
  function trace(ctx, e, P) {
    const p = P[e[0]], q = P[e[1]];
    ctx.beginPath();
    if (e === 'ad') { ctx.moveTo(...p); ctx.bezierCurveTo(p[0] + 620 * U1[0] * P.s, p[1] + 620 * U1[1] * P.s, q[0] + 290 * U2[0] * P.s, q[1] + 290 * U2[1] * P.s, ...q); }
    else if (e === 'bc') { ctx.moveTo(...q); ctx.bezierCurveTo(q[0] - 620 * U1[0] * P.s, q[1] + 620 * U1[1] * P.s, p[0] - 290 * U2[0] * P.s, p[1] + 290 * U2[1] * P.s, ...p); }
    else if (e === 'be' || e === 'de') {
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1, side = e === 'be' ? -1 : 1;
      let nx = -dy / len, ny = dx / len;
      if (Math.sign(nx) !== side) { nx = -nx; ny = -ny; }
      ctx.moveTo(...p); ctx.quadraticCurveTo(mx + nx * 64 * P.s, my + ny * 64 * P.s, ...q);
    } else { ctx.moveTo(...p); ctx.lineTo(...q); }
  }

  // --- una zona: unione di dischi sui nodi e di barre sugli archi interni, a tinta uniforme e con un bordo
  const layers = [];
  function zone(ctx, W, H, nodes, edges, P, rb, fill, line, n) {
    const cw = ctx.canvas.width, ch = ctx.canvas.height, sc = cw / W;
    const paint = (c, grow) => {
      c.beginPath();
      for (const v of nodes) { c.moveTo(P[v][0] + rb + grow, P[v][1]); c.arc(P[v][0], P[v][1], rb + grow, 0, 2 * Math.PI); }
      c.fill();
      c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = rb * 0.56 + 2 * grow;
      for (const e of edges) { trace(c, e, P); c.stroke(); }
    };
    const get = k => {
      const c = layers[k] || (layers[k] = document.createElement('canvas'));
      if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
      const x = c.getContext('2d');
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, cw, ch);
      x.setTransform(sc, 0, 0, sc, 0, 0);
      return [c, x];
    };
    const [cf, xf] = get(2 * n);
    xf.fillStyle = fill; xf.strokeStyle = fill; paint(xf, 0);
    const [cl, xl] = get(2 * n + 1);
    xl.fillStyle = line; xl.strokeStyle = line; paint(xl, 1.6);
    xl.globalCompositeOperation = 'destination-out';
    paint(xl, 0);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(cf, 0, 0); ctx.drawImage(cl, 0, 0);
    ctx.restore();
  }

  function node(ctx, n, p, r, alpha = 1, ghost = false) {
    const [x, y] = p, colour = n === 'x' ? BLUE : n === 'y' ? RED : INK;
    ctx.save();
    if (ghost) {
      ctx.strokeStyle = ORANGE; ctx.lineWidth = 1.8; ctx.setLineDash([4, 3]); ctx.fillStyle = '#fff8ee';
      ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
      drawRich(ctx, `$${n}$`, x, y - 0.5, { align: 'center', mid: true, msize: Math.max(12.5, r * 0.98), color: '#8a4b00' });
    } else {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r + Math.max(1.6, r * 0.09), 0, 2 * Math.PI); ctx.fill();
      ctx.globalAlpha = alpha; ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
      ctx.globalAlpha = 1;
      drawRich(ctx, `$${n}$`, x, y - 0.5, { align: 'center', mid: true, msize: Math.max(12.5, r * 0.98), color: '#fff' });
    }
    ctx.restore();
  }

  function box(ctx, text, cx, cy, colour) {
    const w = measureRich(ctx, text, { size: 12.5, msize: 14 }) + 14;
    ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.strokeStyle = colour; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - 11, w, 22, 5); ctx.fill(); ctx.stroke();
    drawRich(ctx, text, cx, cy, { align: 'center', mid: true, size: 12.5, msize: 14, color: colour });
  }

  function arrow(ctx, a, lines, ok, lab) {
    ctx.save();
    ctx.strokeStyle = ok ? '#000' : '#9e9e9e'; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    const ang = Math.atan2(a.y2 - a.y1, a.x2 - a.x1), h = 6.5;
    ctx.beginPath(); ctx.moveTo(a.x1, a.y1); ctx.lineTo(a.x2, a.y2);
    ctx.moveTo(a.x2 - h * Math.cos(ang - 0.5), a.y2 - h * Math.sin(ang - 0.5)); ctx.lineTo(a.x2, a.y2); ctx.lineTo(a.x2 - h * Math.cos(ang + 0.5), a.y2 - h * Math.sin(ang + 0.5));
    ctx.stroke();
    if (!ok) {
      const mx = (a.x1 + a.x2) / 2, my = (a.y1 + a.y2) / 2;
      ctx.strokeStyle = CROSS; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(mx - 5, my - 5); ctx.lineTo(mx + 5, my + 5); ctx.moveTo(mx + 5, my - 5); ctx.lineTo(mx - 5, my + 5); ctx.stroke();
    }
    ctx.restore();
    if (!lab) return;
    const o = { size: 12, msize: 13.5, color: ok ? GREY : '#9e9e9e', italic: true, mid: true };
    if (a.vertical) drawRich(ctx, lines.join(' '), a.lx - 52, a.ly + 7, { ...o, align: 'left' });
    else lines.forEach((t, i) => drawRich(ctx, t, a.lx, a.ly + i * 15, { ...o, align: 'center' }));
  }

  function wrapRich(ctx, text, maxW, o) {
    const words = text.split(' '), lines = [''];
    for (const w of words) {
      const t = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + w : w;
      if (measureRich(ctx, t, o) > maxW && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = t;
    }
    return lines;
  }

  function draw(ctx, W, V, measureOnly) {
    const d = info(V), lab = !!V.lab, LG = { size: 12.5, msize: 14, color: '#222' };
    if (fusedIn(d)) shown = d.cls;
    const both = M.SCENES.every(sc => M.scene(sc).every(e => d.g.edges.includes([...e].sort().join(''))));
    const legend = tr(T.legend) + (both ? tr(T.legend2) : '');
    const legLines = wrapRich(ctx, legend, W - 70, LG);
    const L = layoutOf(W, lab, legLines.length), s = L.s, r = Math.max(10.5, R * s);
    if (measureOnly) return L;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, L.H);
    const names = d.g.names, f = ease(Math.min(1, Math.max(0, V.f)));
    const at = (k, home) => { const P = { s }; for (const n of M.NAMES) P[n] = [L.panels[k].cx + home[n][0] * s, L.panels[k].cy + home[n][1] * s]; return P; };
    // terzo pannello: le tracce di una stessa classe si avvicinano fino a fondersi
    const merged = { ...M.POS };
    for (const c of shown || []) if (c.length > 1) {
      const cx0 = c.reduce((a, n) => a + M.POS[n][0], 0) / c.length, cy0 = c.reduce((a, n) => a + M.POS[n][1], 0) / c.length;
      c.forEach((n, i) => {
        const t = c.join('') === 'xy' ? M.FUSED[n] : [cx0 + (i - (c.length - 1) / 2) * 51.5, cy0];
        merged[n] = [M.POS[n][0] + (t[0] - M.POS[n][0]) * f, M.POS[n][1] + (t[1] - M.POS[n][1]) * f];
      });
    }
    const PP = [at(0, M.POS), at(1, M.POS), at(2, merged)];
    geom = { pos: PP[0], r, ghost: !!pend && !names.includes(M.NEW) };

    // --- secondo pannello: l'intorno minimo aperto di x, e quello di y quando sono separabili
    {
      const P = PP[1], pn = L.panels[1];
      const inner = U => d.g.edges.filter(e => U.includes(e[0]) && U.includes(e[1]));
      if (d.whole) {
        ctx.fillStyle = UFILL; ctx.strokeStyle = ULINE; ctx.lineWidth = Math.max(1.5, 5 * s);
        ctx.beginPath(); ctx.arc(pn.cx, pn.cy, UR * s, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
      } else {
        zone(ctx, W, L.H, d.Ux, inner(d.Ux), P, r * 1.7, UFILL, ULINE, 0);
        if (d.sep) zone(ctx, W, L.H, d.Uy, inner(d.Uy), P, r * 1.7, '#fbe9e9', RED, 1);
      }
    }

    // --- archi e nodi dei tre pannelli
    ctx.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      const P = PP[k];
      for (const pass of [0, 1]) for (const e of d.g.edges) {
        const light = CTX.has(e);
        if (light !== (pass === 0)) continue;                         // prima gli archi chiari, sotto gli altri
        ctx.strokeStyle = light ? LIGHT : EDGE; ctx.lineWidth = Math.max(1.5, (light ? 4.6 : 5.4) * s);
        trace(ctx, e, P); ctx.stroke();
      }
      const order = [...names].sort((a, b) => (a === 'y') - (b === 'y') || (a === 'x') - (b === 'x'));   // x e y per ultime, y sopra x
      for (const n of order) node(ctx, n, P[n], r, k === 2 && n === 'y' && f > 0.02 ? 0.93 : 1);
    }
    // la traccia scelta, e la traccia nuova che si può iscrivere
    if (pend && names.includes(pend)) { const [x, y] = PP[0][pend]; ctx.strokeStyle = ORANGE; ctx.lineWidth = 2.2; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(x, y, r + 6.5, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]); }
    if (geom.ghost) node(ctx, M.NEW, PP[0][M.NEW], r, 1, true);

    // --- le frecce fra i pannelli
    arrow(ctx, L.arrows[0], tr(T.arrow1), !d.sep, lab);
    arrow(ctx, L.arrows[1], tr(T.arrow2), d.cond, lab);

    if (lab) {
      const head = { align: 'center', mid: true, size: L.headSize, msize: L.headSize + 1.5, weight: 700, color: '#000' };
      const sub = { align: 'center', mid: true, size: 12.5, msize: 14, italic: true, color: GREY };
      // primo pannello: i due vicinati, e che cosa sono le due tracce
      const p1 = L.panels[0], mh = { align: 'center', mid: true, size: L.headSize, msize: L.headSize + 1.5, color: '#000' };
      if (d.same) drawRich(ctx, `$N(x) = N(y) =$ ${setOf(d.Nx)}`, p1.cx, p1.yHead, mh);
      else { drawRich(ctx, `$N(x) =$ ${setOf(d.Nx)}`, p1.cx, p1.yHead - 8, mh); drawRich(ctx, `$≠ N(y) =$ ${setOf(d.Ny)}`, p1.cx, p1.yHead + 9, mh); }
      tr(T.sub1[d.why]).forEach((t, i) => drawRich(ctx, t, p1.cx, p1.ySub + i * 17, sub));
      // secondo pannello
      const p2 = L.panels[1], P = PP[1];
      drawRich(ctx, tr(d.sep ? T.head2.yes : T.head2.no), p2.cx, p2.yHead, head);
      if (d.whole) box(ctx, '$U ∋ x$', p2.cx - 231 * s, p2.cy - 387 * s, TBLUE);
      else {
        const topOf = U => U.reduce((a, n) => (P[n][1] < P[a][1] - 1 || (Math.abs(P[n][1] - P[a][1]) <= 1 && P[n][0] < P[a][0]) ? n : a), U[0]);
        const tx = topOf(d.Ux); box(ctx, '$U ∋ x$', P[tx][0], P[tx][1] - r * 1.7 - 15, TBLUE);
        if (d.sep) { const ty = topOf(d.Uy); box(ctx, '$V ∋ y$', P[ty][0], P[ty][1] - r * 1.7 - 15, RED); }
      }
      const formula = d.sep ? '$U ∩ V = ∅$:   $x ∈ U$,  $y ∈ V$'
        : d.contig ? '$x ∈ U$,  $x ∼ y$  $⟹$  $y ∈ U$'
        : d.common ? `$x ∈ U ⟹ N(x) ⊆ U$;   $${d.common} ∈ U$,  $${d.common} ∼ y$  $⟹$  $y ∈ U$` : tr(T.chain);
      let fs = 13;
      while (fs > 10 && measureRich(ctx, formula, { size: fs, msize: fs + 1 }) > (L.wide ? W / 3 + 26 : W - 12)) fs -= 0.5;
      drawRich(ctx, formula, p2.cx, p2.ySub, { align: 'center', mid: true, size: fs, msize: fs + 1, color: TBLUE });
      // terzo pannello
      const p3 = L.panels[2];
      drawRich(ctx, tr(d.cond ? T.head3.yes : T.head3.no), p3.cx, p3.yHead, head);
      tr(T.sub3[d.why]).forEach((t, i) => drawRich(ctx, t, p3.cx, p3.ySub + i * 17, sub));
      // legenda
      const lw = Math.max(...legLines.map(t => measureRich(ctx, t, LG))), x0 = Math.max(8, (W - (lw + 46)) / 2);
      ctx.strokeStyle = LIGHT; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(x0, L.yLeg); ctx.lineTo(x0 + 34, L.yLeg); ctx.stroke();
      legLines.forEach((t, i) => drawRich(ctx, t, x0 + 46, L.yLeg + i * 17, { ...LG, mid: true }));
    }
    return L;
  }

  function redraw() {
    const W = cv.clientWidth || g.clientWidth || 700, V = m.vals;
    if (pend && V.edges !== pendKey) pend = null;                    // il grafo è cambiato per altra via: la scelta cade
    const probe = document.createElement('canvas').getContext('2d');
    const L = draw(probe, W, V, true);
    draw(sizeCanvas(cv, W, L.H), W, V);
    const d = info(V), names = [...d.g.names, ...(geom.ghost ? [M.NEW] : [])];
    cv.dataset.edges = V.edges; cv.dataset.why = d.why; cv.dataset.cond = d.cond ? '1' : '0'; cv.dataset.sep = d.sep ? '1' : '0';
    cv.dataset.classes = d.cls.map(c => c.join('')).join(' '); cv.dataset.pend = pend || ''; cv.dataset.f = String(Math.round(m.vals.f * 1000) / 1000);
    cv.dataset.ghost = geom.ghost ? '1' : '0';
    cv.dataset.pos = JSON.stringify(Object.fromEntries(names.map(n => [n, geom.pos[n].map(Math.round)])));       // per le prove
    hintT();
  }

  function exportImage() {
    const W = cv.clientWidth || 700, V = m.vals, c = document.createElement('canvas');
    const keep = pend; pend = null;
    const L = draw(document.createElement('canvas').getContext('2d'), W, V, true);
    draw(sizeCanvas(c, W, L.H, 3), W, V);
    pend = keep; redraw();
    return c;
  }

  // --- il clic sul primo pannello: due tracce, e una co-percezione nuova le lega
  function hit(e) {
    if (!geom) return null;
    const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, reach = Math.max(geom.r + 8, 22);
    const names = [...info(m.vals).g.names, ...(geom.ghost ? [M.NEW] : [])];
    let best = reach, out = null;
    for (const n of names) { const dd = Math.hypot(x - geom.pos[n][0], y - geom.pos[n][1]); if (dd < best) { best = dd; out = n; } }
    return out;
  }
  cv.addEventListener('pointerdown', e => {
    const V = m.vals, n = hit(e);
    already = null;
    if (!n) { if (pend) { pend = null; redraw(); } return; }
    if (!pend) { pend = n; pendKey = V.edges; redraw(); return; }
    const a = pend; pend = null;
    if (a === n) { redraw(); return; }
    if (M.parse(V.edges).includes([a, n].sort().join(''))) { already = [a, n]; redraw(); return; }
    const k = M.add(V.edges, a, n);
    m.userSet({ edges: k });
    m.animateTo({ f: fusedIn(M.describe(k)) ? 1 : 0 }, 520);
  });
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') cv.style.cursor = hit(e) ? 'pointer' : 'default'; });

  redraw();
  return { m, cv, setVariant() {} };
}
