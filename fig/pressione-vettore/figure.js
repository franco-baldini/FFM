// Figura dinamica «pressione-vettore» — libro: Figura 15 (§8.1); il campo ai §8.2 e §8.5.1, eq. (11); la norma al
// §8.4, eq. (10); la relazione fra investimento e tensione al §8.5.2, eq. (12); la rottura di O(4) al §10.2.2.
// Due pannelli, come a stampa. A sinistra l'Es: la tensione dipende dalla sola distanza dal centro e il campo è radiale.
// A destra il cursore fissa l'investimento di x_obj: vi si scava una valle, le stesse sedici frecce si piegano verso di
// essa e nel centro compare un vettore. x_obj si trascina attorno al contenitore: è la rotazione, il mutamento d'oggetto.
import { Manipulate, tr, onLang, fmt } from '../../assets/ffm-ui.js';
import { drawRich, measureRich, sizeCanvas } from '../../assets/ffm-2d.js';
import EQ from './equations.js';
import * as M from './model.js';

const VIOLET = [94, 53, 177], GREEN = [46, 125, 50], FILL = [236, 231, 245], WHITE = [255, 255, 255];
const LILAC = '#8c6bc8', RED = '#c62828', GREY = '#434343', PALE = '#9a9a9a', DARK = '#444', LEVEL = '#78909c';
const css = c => `rgb(${c.map(Math.round).join(',')})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const rad = d => d * Math.PI / 180;
// --- misure della figura a stampa, in pixel dell'immagine (2592 × 1599)
const PR = { R: 280.4, cL: 658.7, cR: 1678.6, x0: 300, x1: 2400, mid: [970, 1365], midL: 1167.5, botR: 1756, border: 6.7, dot: 16.1, star: 26, shaft: 9 };
const UP = s => `<span style="font-style:normal">${s}</span>`;
const QOBJ = `Q${UP('(')}x<sub style="font-style:normal">obj</sub>${UP(')')}<wbr>`;
const XOBJ = '<i>x</i><sub>obj</sub>';

const T = {
  title: { it: 'Dalla pressione isotropa al vettore direzionato', en: 'From isotropic pressure to the directed vector' },
  ref: {
    it: 'Nel libro: Figura 15 (§8.1); il campo e la sua norma ai §8.2, §8.4 e §8.5, eq. (10)–(12); la rottura di <i>O</i>(4) al §10.2.2',
    en: 'In the book: Figure 15 (§8.1); the field and its norm in §8.2, §8.4 and §8.5, eqs. (10)–(12); the breaking of <i>O</i>(4) in §10.2.2'
  },
  intro: {
    it: `Muovi il cursore dell’investimento, trascina ${XOBJ} attorno al contenitore oppure scegli uno stato notevole.`,
    en: `Move the investment slider, drag ${XOBJ} around the container, or pick a notable state.`
  },
  caption: {
    it: `<p>A sinistra l’Es: la pulsione è pressione – il <i>Drang</i> preme uniformemente in tutte le direzioni, come un gas sotto pressione in un contenitore integro. A destra il <i>Real-Ich</i> definitivo dopo il reperimento dell’oggetto come separato: la rottura di <i>O</i>(4) ha aperto un foro, e il gas fluisce in una direzione specifica verso ${XOBJ}. La pressione uniforme è diventata un vettore con punto di applicazione, modulo, direzione e verso definiti.</p><p>Le frecce viola sono tratti di linea del campo <b>F</b> = −∇<sub><i>g</i></sub><i>τ</i> della (11), in una sezione piana. A sinistra la tensione dipende dalla sola distanza dal centro, cosicché il campo è radiale. A destra il cursore fissa l’investimento di ${XOBJ}: per la (12) vi si scava una valle, e le stesse sedici frecce si piegano verso di essa. La freccia rossa, disegnata all’uscita del foro come nella stampa, è il valore del campo nel centro <i>x</i><sub>0</sub>, il punto in cui lo si valuta: la sua lunghezza è il modulo ‖<b>F</b>(<i>x</i><sub>0</sub>)‖<sub><i>g</i></sub> della (10), e punta verso l’oggetto.</p>`,
    en: `<p>On the left the id: the drive is pressure – the <i>Drang</i> presses uniformly in all directions, like a gas under pressure in an intact container. On the right the definitive <i>Real-Ich</i> after the finding of the object as separate: the breaking of <i>O</i>(4) has opened a hole, and the gas flows in a specific direction towards ${XOBJ}. The uniform pressure has become a vector with a definite point of application, magnitude, direction and sense.</p><p>The violet arrows are stretches of field line of <b>F</b> = −∇<sub><i>g</i></sub><i>τ</i>, eq. (11), in a plane section. On the left the tension depends only on the distance from the centre, so that the field is radial. On the right the slider sets the investment of ${XOBJ}: by eq. (12) a valley is dug there, and the same sixteen arrows bend towards it. The red arrow, drawn at the mouth of the hole as in the printed figure, is the value of the field at the centre <i>x</i><sub>0</sub>, the point where it is evaluated: its length is the magnitude ‖<b>F</b>(<i>x</i><sub>0</sub>)‖<sub><i>g</i></sub> of eq. (10), and it points towards the object.</p>`
  },
  obsT: { it: 'Che cosa osservare', en: 'What to look for' },
  obs: [
    { it: `Porta il cursore al minimo: ${XOBJ} è investito come il fondo, la valle non c’è e il pannello destro è uguale al sinistro. Nel centro il campo è nullo: la spinta c’è tutt’attorno, ma nessuna direzione è privilegiata.`,
      en: `Bring the slider to its minimum: ${XOBJ} is invested like the background, there is no valley and the right panel is the same as the left one. At the centre the field is null: the thrust is there all around, but no direction is privileged.` },
    { it: `Alza il cursore: l’investimento si concentra in ${XOBJ} e la tensione vi scende, secondo la (12). Le frecce si piegano verso la valle, il foro si apre e nel centro compare un vettore: la spinta c’era già, la valle la direziona.`,
      en: `Raise the slider: the investment concentrates at ${XOBJ} and the tension falls there, according to eq. (12). The arrows bend towards the valley, the hole opens and a vector appears at the centre: the thrust was already there, the valley gives it a direction.` },
    { it: `Trascina ${XOBJ} attorno al contenitore, o avvia l’animazione della direzione con il pulsante + del suo cursore: l’intera configurazione ruota con l’oggetto e il modulo non cambia. È la rotazione del §8.1, il mutamento d’oggetto: la direzione cambia mentre modulo e verso restano identici.`,
      en: `Drag ${XOBJ} around the container, or start the animation of the direction with the + button of its slider: the whole configuration rotates with the object and the magnitude does not change. This is the rotation of §8.1, the change of object: the direction changes while magnitude and sense remain identical.` },
    { it: `Con l’oggetto reperito la figura resta uguale a sé stessa se si scambiano i due lati dell’asse che va dal centro a ${XOBJ}: è ciò che nella sezione piana resta di <i>G</i><sub>obj</sub>. La riflessione lungo l’asse non la lascia uguale: l’investimento è addensato da un lato, e «verso l’oggetto» è diventato diverso da «via dall’oggetto». Accendi «livelli di <i>τ</i>» per vedere la valle.`,
      en: `With the object found the figure stays the same if the two sides of the axis running from the centre to ${XOBJ} are exchanged: this is what remains of <i>G</i><sub>obj</sub> in the plane section. The reflection along the axis does not leave it the same: the investment is denser on one side, and “towards the object” has become different from “away from the object”. Turn on “levels of <i>τ</i>” to see the valley.` },
    { it: 'Alzando ancora il cursore il pozzo si approfondisce senza spostarsi, e il vettore cresce senza cambiare direzione né verso; abbassandolo il pozzo si appiattisce, fino al vettore nullo. Sono, per la forma, la moltiplicazione per uno scalare e la sottrazione del §8.1.',
      en: 'Raising the slider further the well deepens without moving, and the vector grows without changing direction or sense; lowering it the well flattens, down to the null vector. In their form these are the multiplication by a scalar and the subtraction of §8.1.' }
  ],
  valid: {
    it: `Dal libro vengono le equazioni (10), (11) e (12), il valore <i>ε</i> = 10<sup>−3</sup>, la condizione che la tensione non superi l’unità e le misure della figura a stampa: le sedici frecce, il foro, la freccia rossa, la distanza di ${XOBJ}. La forma del rilievo non è nel libro: l’addensamento del bisogno, che qui occupa il contenitore, e la valle dell’oggetto hanno un profilo a campana, e le loro misure sono scelte di questa figura, come il valore 10 dell’investimento all’apertura e il centro del contenitore preso per <i>x</i><sub>0</sub>. La sezione è piana: delle rotazioni <i>O</i>(4) attorno al centro vi restano quelle del piano. Le frecce viola mostrano soltanto la direzione del campo: la loro lunghezza è quella che hanno nella stampa, 0,60 raggi nell’Es e 0,16 con l’oggetto reperito, e passa dall’una all’altra man mano che il vettore cresce, come l’ampiezza del foro; il modulo lo porta la freccia rossa. Le freccette che la stampa disegna a mano nel pannello destro sono qui le stesse sedici del sinistro, ciascuna a cavallo del proprio punto di mezzo.`,
    en: `From the book come equations (10), (11) and (12), the value <i>ε</i> = 10<sup>−3</sup>, the condition that the tension does not exceed one, and the measures of the printed figure: the sixteen arrows, the hole, the red arrow, the distance of ${XOBJ}. The shape of the relief is not in the book: the densification of the need, which here fills the container, and the valley of the object have a bell-shaped profile, and their measures are choices of this figure, like the value 10 of the investment at opening and the centre of the container taken as <i>x</i><sub>0</sub>. The section is a plane: of the rotations <i>O</i>(4) about the centre those of the plane remain. The violet arrows show only the direction of the field: their length is the one they have in the printed figure, 0.60 radii in the id and 0.16 with the object found, and it passes from the one to the other as the vector grows, like the width of the hole; the magnitude is carried by the red arrow. The small arrows that the printed figure draws by hand in the right panel are here the same sixteen as on the left, each astride its own midpoint.`
  },
  hint: { it: 'Trascina la stella rossa attorno al contenitore: la direzione verso l’oggetto cambia, il modulo no.', en: 'Drag the red star around the container: the direction towards the object changes, the magnitude does not.' },
  handle: { it: 'x_obj: trascina attorno al contenitore', en: 'x_obj: drag around the container' },
  // --- le scritte dei due pannelli: quelle della figura a stampa
  es: {
    title: { it: 'Es: pressione isotropa', en: 'Id: isotropic pressure' },
    sub: { it: 'simmetria $O(4)$ intatta', en: 'symmetry $O(4)$ intact' },
    b1: { it: 'Drang uniforme', en: 'Uniform Drang' },
    b2: { it: 'in tutte le direzioni', en: 'in all directions' },
    b3: { it: ['(“gas sotto pressione', 'in un contenitore integro”)'], en: ['(“gas under pressure', 'in an intact container”)'] }
  },
  real: {
    title: { it: 'Real-Ich definitivo: vettore direzionato', en: 'Definitive Real-Ich: directed vector' },
    sub: { it: '$O(4)$ rotto $→$ flusso verso $x_{\\rm obj}$', en: '$O(4)$ broken $→$ flow towards $x_{\\rm obj}$' },
    b1: { it: 'Rottura di $O(4)$: il contenitore si apre,', en: 'Breaking of $O(4)$: the container opens,' },
    b2: { it: 'il flusso acquista una direzione', en: 'the flow acquires a direction' },
    b3: { it: ['(pressione isotropa $→$ vettore con', 'punto di applicazione, modulo, direzione, verso)'], en: ['(isotropic pressure $→$ vector with', 'point of application, magnitude, direction, sense)'] }
  },
  mid: { it: ['reperimento', 'dell’oggetto'], en: ['finding', 'of the object'] },
  midRed: { it: '(rottura $O(4)$)', en: '(breaking of $O(4)$)' },
  hole: { it: 'foro', en: 'hole' },
  levels: { it: 'curve di livello della tensione $τ$: una ogni 0,02, più scure ogni 0,1', en: 'level curves of the tension $τ$: one every 0.02, darker every 0.1' },
  intact: { it: '<i>O</i>(4) intatta', en: '<i>O</i>(4) intact' },
  broken: { it: 'rotta:&ensp;<i>O</i>(4) → <i>G</i><sub>obj</sub>,&ensp;dim <i>G</i><sub>obj</sub> = 3', en: 'broken:&ensp;<i>O</i>(4) → <i>G</i><sub>obj</sub>,&ensp;dim <i>G</i><sub>obj</sub> = 3' },
  flat: { it: ':&ensp;come il fondo, nessuna valle', en: ':&ensp;like the background, no valley' },
  towards: { it: `verso ${XOBJ}, a`, en: `towards ${XOBJ}, at` },
  nodir: { it: 'nessuna: in <i>x</i><sub>0</sub> il campo è nullo', en: 'none: at <i>x</i><sub>0</sub> the field is null' }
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

  let iKey = null, INFO = null, geom = null, drag = false;
  const info = V => { const k = `${V.q}|${V.th}`; if (k !== iKey) { iKey = k; INFO = M.describe(V); } return INFO; };
  const turn = (to, from) => from + ((((to - from + 180) % 360) + 360) % 360) - 180;        // la via più breve fra due direzioni
  const ST = {
    book: { label: { it: 'Figura del libro', en: 'The book’s figure' }, set: { q: M.BOOK.q, th: M.BOOK.th },
      note: { it: `L’oggetto è reperito come separato: l’investimento di ${XOBJ} fissa un asse, <i>O</i>(4) si rompe in <i>G</i><sub>obj</sub> e la pressione isotropa si converte in vettore direzionale (§10.2.2).`,
        en: `The object is found as separate: the investment of ${XOBJ} fixes an axis, <i>O</i>(4) breaks into <i>G</i><sub>obj</sub> and the isotropic pressure is converted into a directional vector (§10.2.2).` } },
    es: { label: { it: 'Es: pressione isotropa', en: 'Id: isotropic pressure' }, set: { q: M.Q_MIN },
      note: { it: 'La tensione dipende dalla sola distanza dal centro, cosicché il campo è radiale: nessuna direzione è privilegiata, mentre il centro lo è (§10.2.1). I due pannelli coincidono.',
        en: 'The tension depends only on the distance from the centre, so that the field is radial: no direction is privileged, whereas the centre is (§10.2.1). The two panels coincide.' } },
    rot: { label: { it: 'Mutamento d’oggetto', en: 'Change of object' }, set: V => ({ q: M.BOOK.q, th: turn(135, V.th) }), duration: 1700,
      note: { it: 'La rotazione è il mutamento d’oggetto: la direzione cambia mentre modulo e verso restano identici (§8.1). L’asse ruota senza dislivello: l’orbita della direzione sotto <i>O</i>(4) è la valle dei minimi lungo la quale l’oggetto può cambiare a basso costo (§10.2.2).',
        en: 'Rotation is the change of object: the direction changes while magnitude and sense remain identical (§8.1). The axis rotates without any difference in level: the orbit of the direction under <i>O</i>(4) is the valley of minima along which the object can change at low cost (§10.2.2).' } },
    deep: { label: { it: 'Il pozzo si approfondisce', en: 'The well deepens' }, set: { q: M.Q_MAX },
      note: { it: `<i>Q</i> aumenta nello stesso punto: il pozzo si approfondisce senza spostarsi, e il vettore cresce senza cambiare direzione né verso. È, per la forma, la moltiplicazione per uno scalare del §8.1. Il vettore cresce poco: la tensione nell’oggetto era già vicina a zero, e sotto zero non scende.`,
        en: `<i>Q</i> increases at the same point: the well deepens without moving, and the vector grows without changing direction or sense. In its form this is the multiplication by a scalar of §8.1. The vector grows little: the tension at the object was already close to zero, and it does not go below zero.` } }
  };

  const m = new Manipulate(host.querySelector('.ffm-mount'), {
    id: 'pressione',
    eq: EQ,
    intro: T.intro,
    params: [
      { id: 'q', sym: QOBJ, name: { it: 'investimento dell’oggetto', en: 'investment of the object' }, min: M.Q_MIN, max: M.Q_MAX, value: M.BOOK.q, scale: 'inv', sig: 3, color: RED },
      { id: 'th', sym: '', name: { it: 'direzione dell’oggetto, in gradi', en: 'direction of the object, in degrees' }, min: -180, max: 180, step: 1, digits: 0, value: M.BOOK.th, wrap: true, color: '#555' }
    ],
    checks: [
      { id: 'lev', label: { it: 'livelli di <i>τ</i>', en: 'levels of <i>τ</i>' }, value: false, view: true },
      { id: 'lab', label: { it: 'scritte', en: 'labels' }, value: true, view: true }
    ],
    states: [ST.book, ST.es, ST.rot, ST.deep],
    equations: [
      { key: 'field', cls: 'yellow', tag: { it: '(11)', en: '(11)' } },
      { key: 'const', cls: 'blue', tag: { it: '(12), con la costante uguale a uno e <i>ε</i> = 10<sup>−3</sup>', en: '(12), with the constant equal to one and <i>ε</i> = 10<sup>−3</sup>' } },
      { key: 'norm', tag: { it: '(10)', en: '(10)' } }
    ],
    readouts: [
      { id: 'sym', label: { it: 'la simmetria attorno al centro', en: 'the symmetry about the centre' }, value: V => tr(info(V).found ? T.broken : T.intact) },
      { id: 'obj', label: { it: 'la valle', en: 'the valley' }, eq: 'ro_obj', value: V => { const d = info(V); return fmt(d.tauObj, 3) + (d.found ? '' : tr(T.flat)); } },
      { id: 'mod', label: { it: 'il modulo', en: 'the magnitude' }, eq: 'ro_mod', value: V => { const v = info(V).vector; return `${fmt(v.q, 3)} × ${fmt(v.n0, 3)} = ${fmt(v.norm, 3)}`; } },
      { id: 'dir', label: { it: 'la direzione di <b>F</b>(<i>x</i><sub>0</sub>)', en: 'the direction of <b>F</b>(<i>x</i><sub>0</sub>)' },
        value: V => { const v = info(V).vector; return v.angle === null ? tr(T.nodir) : `${tr(T.towards)} ${fmt(v.angle, 0)}°`; } }
    ],
    save: () => exportImage(),
    file: 'pressione-vettore.png',
    onChange: () => redraw()
  });

  const g = m.graphics;
  g.style.position = 'relative';
  const cv = document.createElement('canvas');
  cv.className = 'ffm-2dc';
  cv.style.touchAction = 'manipulation';
  // la maniglia di x_obj: un elemento a parte, perché sul telefono il resto della figura deve lasciar scorrere la pagina
  const grip = document.createElement('div');
  Object.assign(grip.style, { position: 'absolute', width: '46px', height: '46px', margin: '-23px 0 0 -23px', borderRadius: '50%', touchAction: 'none', cursor: 'grab', left: '0', top: '0' });
  grip.className = 'ffm-grip';
  grip.setAttribute('aria-hidden', 'true');                             // per la tastiera c'è il cursore della direzione
  const hint = document.createElement('div');
  hint.className = 'ffm-hint';
  g.append(cv, grip, hint);
  const hintT = () => { hint.textContent = tr(T.hint); grip.title = tr(T.handle); };
  onLang(() => redraw());
  new ResizeObserver(() => redraw()).observe(g);

  // --- disposizione: su schermo largo i due pannelli affiancati, come a stampa; su telefono uno sotto l'altro.
  // Attorno al contenitore di destra resta libero il cerchio lungo cui x_obj gira.
  function layoutOf(W) {
    const wide = W >= 760;
    if (wide) {
      const s = Math.min(0.43, W / (PR.x1 - PR.x0)), R = PR.R * s, off = (W - (PR.x1 - PR.x0) * s) / 2 - PR.x0 * s, X = x => off + x * s;
      const star = Math.max(9, PR.star * s), orbit = M.D_OBJ * R, cy = Math.round(8 + orbit + star), yB = cy + R + 34;
      return { wide, R, star, cL: [X(PR.cL), cy], cR: [X(PR.cR), cy],
        tL: { x: X(PR.cL), yT: 20, yS: 44, yB }, tR: { x: X(PR.cR), xB: X(PR.botR), yT: 20, yS: 44, yB },
        mid: { x1: X(PR.mid[0]), y1: cy, x2: X(PR.mid[1]), y2: cy, lx: X(PR.midL), vertical: false },
        H: Math.round(Math.max(yB + 22 + 22 + 15 + 14, cy + orbit + star + 30)) };
    }
    const R = Math.min(90, (W / 2 - 14) / (M.D_OBJ + 0.1)), star = Math.max(9, 0.093 * R), orbit = M.D_OBJ * R, x = W / 2;
    const cyL = 38 + 20 + R, yBL = cyL + R + 28, endL = yBL + 62, y1 = endL + 4, y2 = y1 + 44;
    const yT = y2 + 28, cyR = yT + 20 + 16 + orbit + star, yB = cyR + R + 28;
    return { wide, R, star, cL: [x, cyL], cR: [x, cyR],
      tL: { x, yT: 18, yS: 38, yB: yBL }, tR: { x, xB: x, yT, yS: yT + 20, yB },
      mid: { x1: x - 78, y1, x2: x - 78, y2, lx: x - 62, vertical: true },
      H: Math.round(Math.max(yB + 62 + 8, cyR + orbit + star + 30)) };
  }

  // --- una freccia lungo una linea del campo: l'asta segue i punti, la punta è piena come a stampa
  function streamArrow(ctx, pts, c, R, lw, hl) {
    if (pts.length < 2) return;
    const P = pts.map(([x, y]) => [c[0] + x * R, c[1] - y * R]);
    let len = 0;
    for (let i = 1; i < P.length; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    if (len < 3) return;
    const h = Math.min(hl, len * 0.6), tip = P[P.length - 1];
    let j = P.length - 2;
    while (j > 0 && Math.hypot(tip[0] - P[j][0], tip[1] - P[j][1]) < h) j--;
    const n = Math.hypot(tip[0] - P[j][0], tip[1] - P[j][1]) || 1, dx = (tip[0] - P[j][0]) / n, dy = (tip[1] - P[j][1]) / n;
    ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]);
    for (let i = 1; i <= j; i++) ctx.lineTo(P[i][0], P[i][1]);
    ctx.lineTo(tip[0] - dx * h * 0.8, tip[1] - dy * h * 0.8);
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tip[0], tip[1]);
    ctx.lineTo(tip[0] - dx * h - dy * h * 0.4, tip[1] - dy * h + dx * h * 0.4);
    ctx.lineTo(tip[0] - dx * h + dy * h * 0.4, tip[1] - dy * h - dx * h * 0.4);
    ctx.closePath(); ctx.fill();
  }
  function straightArrow(ctx, x1, y1, x2, y2, lw, hl, colour) {
    const n = Math.hypot(x2 - x1, y2 - y1);
    if (n < 1.2) return;
    const dx = (x2 - x1) / n, dy = (y2 - y1) / n, h = Math.min(hl, n * 0.92), w = h * 0.52;
    ctx.save();
    ctx.strokeStyle = colour; ctx.fillStyle = colour; ctx.lineWidth = Math.min(lw, Math.max(1, n * 0.5)); ctx.lineCap = 'round';
    if (n > h) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - dx * h * 0.9, y2 - dy * h * 0.9); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - dx * h - dy * w, y2 - dy * h + dx * w); ctx.lineTo(x2 - dx * h + dy * w, y2 - dy * h - dx * w); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function starShape(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.4 : r;
      ctx[i ? 'lineTo' : 'moveTo'](x + rr * Math.cos(a), y + rr * Math.sin(a));
    }
    ctx.closePath(); ctx.fill();
  }

  // --- le curve di livello della tensione attorno a un contenitore (quadrati in marcia): piene fino a `full` raggi dal
  // centro, poi sfumano fino a sparire a `reach`; attorno al punto `avoid`, se c'è, si spengono (è l'altro contenitore)
  const layers = [];
  function levelCurves(ctx, P, c, R, full, reach, n, avoid, step = 0.02) {
    const N = Math.max(40, Math.min(150, Math.round(2 * reach * R / 4.5))), h = 2 * reach / N, v = new Float64Array((N + 1) * (N + 1));
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) v[j * (N + 1) + i] = M.tau(P, -reach + i * h, -reach + j * h);
    const X = x => c[0] + x * R, Y = y => c[1] - y * R, thin = new Path2D(), thick = new Path2D();
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = v[j * (N + 1) + i], b = v[j * (N + 1) + i + 1], d = v[(j + 1) * (N + 1) + i], e = v[(j + 1) * (N + 1) + i + 1];
      const lo = Math.min(a, b, d, e), hi = Math.max(a, b, d, e);
      for (let k = Math.floor(lo / step) + 1; k * step < hi; k++) {
        const L = k * step, x0 = -reach + i * h, y0 = -reach + j * h, pts = [];
        if ((a < L) !== (b < L)) pts.push([x0 + h * (L - a) / (b - a), y0]);
        if ((d < L) !== (e < L)) pts.push([x0 + h * (L - d) / (e - d), y0 + h]);
        if ((a < L) !== (d < L)) pts.push([x0, y0 + h * (L - a) / (d - a)]);
        if ((b < L) !== (e < L)) pts.push([x0 + h, y0 + h * (L - b) / (e - b)]);
        const path = k % 5 === 0 ? thick : thin;
        for (let q = 0; q + 1 < pts.length; q += 2) { path.moveTo(X(pts[q][0]), Y(pts[q][1])); path.lineTo(X(pts[q + 1][0]), Y(pts[q + 1][1])); }
      }
    }
    const cw = ctx.canvas.width, ch = ctx.canvas.height, sc = ctx.getTransform().a;
    const off = layers[n] || (layers[n] = document.createElement('canvas'));
    if (off.width !== cw || off.height !== ch) { off.width = cw; off.height = ch; }
    const x = off.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, cw, ch);
    x.setTransform(sc, 0, 0, sc, 0, 0);
    x.strokeStyle = LEVEL; x.lineCap = 'round';
    x.globalAlpha = 0.5; x.lineWidth = 0.8; x.stroke(thin);
    x.globalAlpha = 0.85; x.lineWidth = 1.1; x.stroke(thick);
    x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in';
    const gr = x.createRadialGradient(c[0], c[1], full * R, c[0], c[1], reach * R);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, cw / sc, ch / sc);
    if (avoid) {
      x.globalCompositeOperation = 'destination-out';
      const ga = x.createRadialGradient(avoid[0], avoid[1], 1.08 * R, avoid[0], avoid[1], 1.6 * R);
      ga.addColorStop(0, 'rgba(0,0,0,1)'); ga.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = ga; x.fillRect(0, 0, cw / sc, ch / sc);
    }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(off, 0, 0); ctx.restore();
  }

  // --- un contenitore con le sue frecce. t: 0 = l'Es (bordo viola, pieno), 1 = il Real-Ich definitivo (bordo verde, vuoto)
  function panel(ctx, P, c, R, d, lev) {
    const t = clamp(d.strength), a = rad(M.HOLE) * d.opening, th = rad(P.th), bw = Math.max(2.2, PR.border / PR.R * R);
    const fill = mix(WHITE, FILL, 1 - t), line = mix(VIOLET, GREEN, t);
    ctx.fillStyle = css(fill); ctx.beginPath(); ctx.arc(c[0], c[1], R, 0, 2 * Math.PI); ctx.fill();
    if (lev) levelCurves(ctx, P, c, R, lev[0], lev[1], lev[2], lev[3]);
    ctx.strokeStyle = css(line); ctx.lineWidth = bw; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.arc(c[0], c[1], R, -(th - a), -(th + a) + 2 * Math.PI); ctx.stroke();
    if (d.opening > 0.04) {                                              // i due labbri del foro
      ctx.save(); ctx.globalAlpha = 0.55; ctx.lineWidth = bw * 0.8; ctx.lineCap = 'round';
      for (const sgn of [1, -1]) {
        const e = th + sgn * a, o = th + sgn * a * 0.6, x = c[0] + R * Math.cos(e), y = c[1] - R * Math.sin(e), l = 0.075 * R * d.opening;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l * Math.cos(o), y - l * Math.sin(o)); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.strokeStyle = LILAC; ctx.fillStyle = LILAC;
    const dirs = [];
    for (let k = 0; k < M.ARROWS; k++) {
      const s = M.streamlet(P, k), n = s.length;
      streamArrow(ctx, s, c, R, Math.max(1.3, 0.0125 * R), Math.max(6.5, 0.05 * R));
      dirs.push(n > 1 ? Math.round(Math.atan2(s[n - 1][1] - s[n - 2][1], s[n - 1][0] - s[n - 2][0]) * 180 / Math.PI) : null);
    }
    const rd = Math.max(4, PR.dot / PR.R * R);                           // il centro x₀
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(c[0], c[1], rd * 1.3, 0, 2 * Math.PI); ctx.fill();
    ctx.fillStyle = css(VIOLET); ctx.beginPath(); ctx.arc(c[0], c[1], rd, 0, 2 * Math.PI); ctx.fill();
    return dirs;
  }

  function draw(ctx, W, V) {
    const L = layoutOf(W), d = info(V), dEs = M.describe(M.ES), lab = !!V.lab, R = L.R, th = rad(V.th);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, L.H);
    const u = [Math.cos(th), -Math.sin(th)], sx = L.cR[0] + M.D_OBJ * R * u[0], sy = L.cR[1] + M.D_OBJ * R * u[1];
    const t = clamp(d.strength / 0.06);                                  // quanto del pannello destro è già «Real-Ich definitivo»
    // ciò che la stella e la freccia rossa coprono: le scritte che vi si trovano sotto si attenuano
    const r1 = M.RED[0] * R, r2 = r1 + (M.RED[1] - M.RED[0]) * R * d.strength, hazard = [[sx, sy, L.star + 2], [sx, sy + L.star + 12, 16]];
    for (let r = r1; r <= r2; r += 5) hazard.push([L.cR[0] + r * u[0], L.cR[1] + r * u[1], 6]);
    const clear = (x0, y0, x1, y1) => {
      let best = 1;
      for (const [hx, hy, hr] of hazard) {
        const dd = Math.hypot(Math.max(x0 - hx, 0, hx - x1), Math.max(y0 - hy, 0, hy - y1)) - hr;
        best = Math.min(best, clamp((dd - 3) / 16, 0.1, 1));
      }
      return best;
    };
    const text = (s, x, y, o, alpha = 1) => {
      if (alpha <= 0.01) return;
      const w = measureRich(ctx, s, o), hh = (o.size || 13) * 0.75;
      ctx.save(); ctx.globalAlpha = alpha * clear(x - w / 2, y - hh, x + w / 2, y + hh);
      drawRich(ctx, s, x, y, { align: 'center', mid: true, ...(V.lev ? { halo: 3.5 } : {}), ...o });
      ctx.restore();
    };

    // --- i due contenitori
    panel(ctx, M.ES, L.cL, R, dEs, V.lev ? [1.02, 1.2, 0, null] : null);
    const dirs = panel(ctx, V, L.cR, R, d, V.lev ? [M.D_OBJ + 0.55, M.D_OBJ + 1.25, 1, L.cL] : null);        // fino a oltre x_obj, ma non sul contenitore di sinistra

    // --- la freccia fra i pannelli
    {
      const a = L.mid, al = clear(Math.min(a.x1, a.x2) - 4, Math.min(a.y1, a.y2) - 6, Math.max(a.x1, a.x2) + 4, Math.max(a.y1, a.y2) + 6);
      ctx.save(); ctx.globalAlpha = al;
      straightArrow(ctx, a.x1, a.y1, a.x2, a.y2, 2.3, 11, DARK);
      ctx.restore();
      if (lab) {
        const o = { size: 12.5, msize: 14, italic: true, color: GREY };
        if (a.vertical) {
          const s1 = tr(T.mid).join(' '), w1 = measureRich(ctx, s1, o), w2 = measureRich(ctx, tr(T.midRed), o);
          text(s1, a.lx + w1 / 2, a.y1 + 12, o); text(tr(T.midRed), a.lx + w2 / 2, a.y1 + 30, { ...o, color: RED });
        } else {
          tr(T.mid).forEach((s, i) => text(s, a.lx, a.y1 - 36 + i * 17, o));
          text(tr(T.midRed), a.lx, a.y1 + 22, { ...o, color: RED });
        }
      }
    }

    // --- il vettore: la freccia rossa, dal foro verso x_obj, lunga quanto il modulo; e x_obj, la stella
    straightArrow(ctx, L.cR[0] + r1 * u[0], L.cR[1] + r1 * u[1], L.cR[0] + r2 * u[0], L.cR[1] + r2 * u[1], Math.max(3, PR.shaft / PR.R * R), Math.max(10, 0.115 * R), RED);
    ctx.save(); ctx.globalAlpha = 0.32 + 0.68 * t; ctx.fillStyle = RED;
    starShape(ctx, sx, sy, L.star);
    if (lab) drawRich(ctx, '$x_{\\rm obj}$', sx, sy + L.star + 12, { align: 'center', mid: true, msize: 15.5, color: RED, ...(V.lev ? { halo: 3.5 } : {}) });
    ctx.restore();

    if (lab) {
      // il foro
      if (d.opening > 0.3) {
        const al = clamp((d.opening - 0.3) / 0.4), a1 = th + rad(18.5), bx = L.cR[0] + 1.122 * R * Math.cos(a1), by = L.cR[1] - 1.122 * R * Math.sin(a1);
        const a2 = th + rad(9.5), tx = L.cR[0] + 1.03 * R * Math.cos(a2), ty = L.cR[1] - 1.03 * R * Math.sin(a2);
        const s = tr(T.hole), w = measureRich(ctx, s, { size: 12.5, italic: true }) + 10, G = css(GREEN);
        ctx.save(); ctx.globalAlpha = al;
        const n = Math.hypot(tx - bx, ty - by) || 1, ux = (tx - bx) / n, uy = (ty - by) / n, x0 = bx + ux * 11, y0 = by + uy * 11;
        ctx.strokeStyle = G; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
        if (n > 16) {
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(tx, ty);
          ctx.moveTo(tx - ux * 5 - uy * 3.2, ty - uy * 5 + ux * 3.2); ctx.lineTo(tx, ty); ctx.lineTo(tx - ux * 5 + uy * 3.2, ty - uy * 5 - ux * 3.2); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,255,255,.96)'; ctx.beginPath(); ctx.roundRect(bx - w / 2, by - 10, w, 20, 4); ctx.fill(); ctx.stroke();
        drawRich(ctx, s, bx, by, { align: 'center', mid: true, size: 12.5, italic: true, color: G });
        ctx.restore();
      }
      // le scritte dei due pannelli
      const head = (c, big) => ({ size: big ? 13.5 : 13, msize: big ? 15 : 14.5, weight: 700, color: c });
      const it = { size: 12.5, msize: 14, italic: true, color: GREY }, small = { size: 11.5, msize: 13, italic: true, color: PALE };
      const block = (K, p, x, xB, colour, alpha) => {
        if (alpha <= 0.01) return;
        text(tr(K.title), x, p.yT, head(colour, true), alpha);
        text(tr(K.sub), x, p.yS, it, alpha);
        text(tr(K.b1), xB, p.yB, head(colour, false), alpha);
        text(tr(K.b2), xB, p.yB + 21, it, alpha);
        tr(K.b3).forEach((s, i) => text(s, xB, p.yB + 42 + i * 14.5, small, alpha));
      };
      block(T.es, L.tL, L.tL.x, L.tL.x, css(VIOLET), 1);
      block(T.es, L.tR, L.tR.x, L.tR.x, css(VIOLET), 1 - t);
      block(T.real, L.tR, L.tR.x, L.tR.xB, css(GREEN), t);
      if (V.lev) drawRich(ctx, tr(T.levels), 10, L.H - 9, { size: 11, msize: 12.5, color: '#607d8b', mid: true });
    }
    geom = { L, star: [sx, sy], dirs, title: t > 0.5 ? 'real' : 'es' };
    return L;
  }

  function redraw() {
    const W = cv.clientWidth || g.clientWidth || 700, V = m.vals, L = layoutOf(W);
    draw(sizeCanvas(cv, W, L.H), W, V);
    const d = info(V), r = v => Math.round(v * 1e4) / 1e4;
    grip.style.left = `${geom.star[0]}px`; grip.style.top = `${geom.star[1]}px`;
    cv.dataset.q = String(r(V.q)); cv.dataset.th = String(r(V.th)); cv.dataset.found = d.found ? '1' : '0';
    cv.dataset.strength = String(r(d.strength)); cv.dataset.opening = String(r(d.opening)); cv.dataset.norm = String(r(d.vector.norm));
    cv.dataset.dirs = JSON.stringify(geom.dirs); cv.dataset.title = geom.title; cv.dataset.wide = L.wide ? '1' : '0';
    cv.dataset.pos = JSON.stringify({ star: geom.star.map(Math.round), cL: L.cL.map(Math.round), cR: L.cR.map(Math.round), R: Math.round(L.R) });   // per le prove
    hintT();
  }

  function exportImage() {
    const W = cv.clientWidth || 700, c = document.createElement('canvas'), L = layoutOf(W);
    draw(sizeCanvas(c, W, L.H, 3), W, m.vals);
    redraw();
    return c;
  }

  // --- x_obj si trascina attorno al contenitore
  const aim = e => {
    const b = cv.getBoundingClientRect(), x = e.clientX - b.left - geom.L.cR[0], y = e.clientY - b.top - geom.L.cR[1];
    if (Math.hypot(x, y) < 14) return;
    m.stop('th');
    m.userSet({ th: Math.round(Math.atan2(-y, x) * 1800 / Math.PI) / 10 });
  };
  grip.addEventListener('pointerdown', e => { drag = true; grip.setPointerCapture(e.pointerId); grip.style.cursor = 'grabbing'; e.preventDefault(); });
  grip.addEventListener('pointermove', e => { if (drag) aim(e); });
  const drop = () => { drag = false; grip.style.cursor = 'grab'; };
  grip.addEventListener('pointerup', drop);
  grip.addEventListener('pointercancel', drop);

  redraw();
  return { m, cv, setVariant() {} };
}
