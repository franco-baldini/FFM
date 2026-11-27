// Figura dinamica «valli-secondarie» — libro: Figura 16 (§8.3); l'equazione del moto al §8.5.3, eq. (13); la relazione
// fra investimento e tensione al §8.5.2, eq. (12); il piacere al §4.2, eq. (2); l'energia meccanica al §9.2, eq. (17) e (18).
// Due pannelli, come a stampa. In alto il paesaggio della tensione in una sezione piana, con il pozzo dell'oggetto,
// le quattro valli secondarie e la linea rossa che le attraversa; in basso la tensione lungo quella linea.
// Il punto rappresentativo parte in quiete dal capo destro e segue la (13): a ogni discesa la (2) dà un pulso di piacere.
import { Manipulate, tr, fmt, fmtSig, onLang } from '../../assets/ffm-ui.js';
import { View3D } from '../../assets/ffm-3d.js';
import { Plot2D, drawRich, measureRich, sizeCanvas } from '../../assets/ffm-2d.js';
import { CMAPS, MMA, BOOK } from '../../assets/ffm-colors.js';
import { PAL, LBL } from '../comune/quadro-piacere.js';
import EQ from './equations.js';
import * as M from './model.js';

const X = M.DOMAIN.x, Y = M.DOMAIN.y, Z = [0, 1.05];
const VIEW = [0.118, -0.898, 0.423];        // il punto di vista della figura a stampa: azimut −82,5°, elevazione 25°
const BOX = [1, 0.564, 0.28];               // le proporzioni della superficie a stampa
const SURF_A = [0.98, 0.8, 0.56];
const RED = '#c22b2b', POINT = '#1b1b1b', ENERGY = BOOK.slate, GREYT = '#6d6d6d';
const YTOP = 1.2;                           // la cima dell'asse della tensione nel pannello in basso, come a stampa
const PLAY = 9;                             // secondi di animazione per l'intero moto
const P_SCALE = 1 / 20;                     // «in scala»: il piacere è disegnato diviso per venti, e l'Endlust sta nel riquadro
const CUR = { A: { a: '#1f5fa8', g: MMA[4], t: '#444' }, C: { a: '#1f5fa8', g: BOOK.violet, t: '#444' } };
CUR.B = CUR.A;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const GREY = s => `<span style="color:#666">${s}</span>`;
const XOBJ = '<i>x</i><sub>obj</sub>';
const Vn = k => `<i>V</i><sub>${k}</sub>`;
// il fattore con cui il piacere è disegnato: il più grande della serie 1, 2, 5 (e dei loro decimi) che tiene il valore entro lo spazio dato
function scaleFor(value, room) {
  if (!(value > 0)) return 1;
  let best = 1e-6;
  for (let e = -6; e <= 6; e++) for (const m of [1, 2, 5]) { const k = m * 10 ** e; if (k * value <= room && k > best) best = k; }
  return best;
}
const factorLabel = k => (Math.abs(k - 1) < 1e-9 ? '$p$' : k > 1 ? `${Math.round(k)} × $p$` : `$p$ / ${Math.round(1 / k)}`);

const T = {
  title: { it: 'Il paesaggio metrico e le valli secondarie lungo la geodetica', en: 'The metric landscape and the secondary valleys along the geodesic' },
  ref: {
    it: 'Nel libro: Figura 16 (§8.3); l’equazione del moto al §8.5.3, eq. (13); il piacere al §4.2, eq. (2); l’energia meccanica al §9.2, eq. (17) e (18)',
    en: 'In the book: §8.3; the equation of motion in §8.5.3, eq. (13); pleasure in §4.2, eq. (2); mechanical energy in §9.2, eqs. (17) and (18)'
  },
  intro: {
    it: 'Premi ▶ per seguire il punto rappresentativo lungo la geodetica, oppure muovi i cursori o scegli uno stato notevole.',
    en: 'Press ▶ to follow the representative point along the geodesic, or move the sliders or pick a notable state.'
  },
  caption: {
    it: `<p>La superficie rappresenta il potenziale di tensione <i>τ</i>(<i>x</i>) nello spazio (<i>R</i><sub>0</sub>, <i>d</i><sub><i>Q</i></sub>). Il pozzo profondo a sinistra è ${XOBJ}, la traccia dell’oggetto soddisfacente. Le valli secondarie ${Vn(1)}, ${Vn(2)}, ${Vn(3)}, ${Vn(4)}, progressivamente più profonde man mano che ci si avvicina – graduazione che, come mostra §A1.2, è appresa e non data – a ${XOBJ}, sono le rappresentazioni anticipatorie: punti intermedi della traiettoria del flusso pulsionale che, per la loro piccola distanza di grafo da ${XOBJ} e per l’investimento che vi transita, producono approfondimenti locali e temporanei del pozzo metrico. Ciascuna valle genera una caduta locale di <i>τ</i>, dunque un picco di piacere istantaneo: è il <i>Vorlust</i>. La linea rossa è questa traiettoria – geodetica di <i>g̃</i> a energia fissata (§8.5.3). Il termine <i>α</i> sin(<i>ω</i><sub>F</sub> <i>t</i>) del modello scalare (§4.3) è il corrispettivo unidimensionale di questa successione di valli. [La rappresentazione è necessariamente ridotta a tre dimensioni; lo spazio <i>R</i><sub>0</sub> è quadridimensionale e la struttura reale del paesaggio non è interamente visualizzabile.]</p><p>Sotto la superficie, come nella stampa, la tensione lungo la geodetica. Il punto scuro è il punto rappresentativo <i>x</i>(<i>t</i>), la rappresentazione occupata all’istante <i>t</i>: parte in quiete dal capo destro della linea e segue la (13), con la viscosità <i>γ</i> del cursore; il forzamento è nelle valli, come dice la didascalia, e non è aggiunto come termine a parte. In verde il piacere <i>p</i> che la (2) legge lungo il moto, segnato nel luogo in cui è provato: un pulso a ogni discesa della tensione, nulla a ogni risalita. La linea orizzontale scura è l’energia meccanica della (17), che la viscosità consuma secondo la (18): il punto supera un dosso soltanto finché essa gli sta sopra.</p>`,
    en: `<p>The surface represents the tension potential <i>τ</i>(<i>x</i>) in the space (<i>R</i><sub>0</sub>, <i>d</i><sub><i>Q</i></sub>). The deep well on the left is ${XOBJ}, the trace of the satisfying object. The secondary valleys ${Vn(1)}, ${Vn(2)}, ${Vn(3)}, ${Vn(4)}, progressively deeper as one approaches ${XOBJ} – a gradation which, as §A1.2 shows, is learned and not given – are the anticipatory representations: intermediate points of the trajectory of the drive flow which, because of their small graph distance from ${XOBJ} and of the investment that passes through them, produce local and temporary deepenings of the metric well. Each valley generates a local fall of <i>τ</i>, hence an instantaneous peak of pleasure: this is the <i>Vorlust</i>. The red line is this trajectory – a geodesic of <i>g̃</i> at fixed energy (§8.5.3). The term <i>α</i> sin(<i>ω</i><sub>F</sub> <i>t</i>) of the scalar model (§4.3) is the one-dimensional counterpart of this succession of valleys. [The representation is necessarily reduced to three dimensions; the space <i>R</i><sub>0</sub> is four-dimensional and the real structure of the landscape cannot be entirely visualised.]</p><p>Below the surface, as in the printed figure, the tension along the geodesic. The dark dot is the representative point <i>x</i>(<i>t</i>), the representation occupied at the instant <i>t</i>: it starts at rest from the right end of the line and follows eq. (13), with the viscosity <i>γ</i> of the slider; the forcing is in the valleys, as the caption says, and is not added as a separate term. In green the pleasure <i>p</i> that eq. (2) reads along the motion, marked at the place where it is felt: a pulse at every descent of the tension, nothing at every climb. The dark horizontal line is the mechanical energy of eq. (17), which viscosity consumes according to eq. (18): the point passes a hump only as long as that line lies above it.</p>`
  },
  obsT: { it: 'Che cosa osservare', en: 'What to look for' },
  obs: [
    { it: `Premi ▶, o muovi il cursore del tempo. Il punto lascia lentamente il plateau, dove la pendenza è minima, e scende nelle valli una dopo l’altra. A ogni discesa <i>τ</i> cade e <i>p</i> ha un pulso: è il <i>Vorlust</i>. I pulsi crescono verso l’oggetto; l’ultimo, alla caduta nel pozzo di ${XOBJ}, è di gran lunga il maggiore: è l’<i>Endlust</i>. «Ingrandito» lo taglia, «in scala» lo mostra per intero.`,
      en: `Press ▶, or move the time slider. The point slowly leaves the plateau, where the slope is least, and descends into the valleys one after the other. At every descent <i>τ</i> falls and <i>p</i> has a pulse: this is the <i>Vorlust</i>. The pulses grow towards the object; the last one, at the fall into the well of ${XOBJ}, is by far the largest: it is the <i>Endlust</i>. “Magnified” cuts it off, “to scale” shows it whole.` },
    { it: 'All’apertura la viscosità è piccola, 0,1: è il valore basale, costituzionale, che non è mai nullo (§6.1.1). La linea scura dell’energia meccanica scende di poco: il punto trova ogni dosso ancora sotto di essa, e passa fino all’oggetto. Porta il cursore a zero: l’energia si conserva e la linea resta alla quota da cui il punto è partito. È il caso limite del settore conservativo, in cui la traiettoria è una geodetica della metrica del cammino <i>g̃</i> (§8.5.3).',
      en: 'At opening the viscosity is small, 0.1: it is the basal, constitutional value, which is never null (§6.1.1). The dark line of the mechanical energy sinks a little: the point finds each hump still below it, and goes on to the object. Take the slider to zero: the energy is conserved and the line stays at the level from which the point started. This is the limiting case of the conservative sector, in which the trajectory is a geodesic of the metric of the path <i>g̃</i> (§8.5.3).' },
    { it: 'Alza la viscosità: l’energia meccanica scende più in fretta. Finché il punto trova ogni dosso ancora sotto quella linea, arriva all’oggetto, più tardi e con pulsi più piccoli. Oltre la tacca «arresto» la linea scende sotto un dosso prima che il punto lo abbia superato: il punto resta in una valle secondaria, vi oscilla e si ferma. È l’arresto su una meta parziale (§8.2). Con le valli della stampa la tacca sta a 0,61.',
      en: 'Raise the viscosity: the mechanical energy sinks faster. As long as the point finds each hump still below that line, it reaches the object, later and with smaller pulses. Beyond the “arrest” mark the line sinks below a hump before the point has passed it: the point remains in a secondary valley, oscillates there and stops. This is the arrest on a partial aim (§8.2). With the valleys of the printed figure the mark lies at 0.61.' },
    { it: 'Oltre la tacca 2<i>ω</i><sub>0</sub>, lo smorzamento critico della prima valle, il punto vi striscia dentro senza oscillare: è il regime sovrasmorzato, in cui la (13) degenera in un flusso di gradiente. Il gradiente è una grandezza locale e la profondità delle valli non gli è nota: il punto si stabilisce nella valle vicina e non raggiunge mai l’altra.',
      en: 'Beyond the mark 2<i>ω</i><sub>0</sub>, the critical damping of the first valley, the point creeps into it without oscillating: this is the overdamped regime, in which eq. (13) degenerates into a gradient flow. The gradient is a local quantity and the depth of the valleys is unknown to it: the point settles in the nearby valley and never reaches the other.' },
    { it: 'Abbassa la profondità delle valli: la tacca «arresto» scende con essa, e una viscosità che prima lasciava passare il punto ora lo ferma. A zero il plateau è piatto: il gradiente è nullo e il punto non parte. La graduazione delle valli non è un dato del paesaggio ma un esito dell’apprendimento: dove il soddisfacimento reale non sopravviene, nessuna catena si costituisce (§8.3, §A1.2).',
      en: 'Lower the depth of the valleys: the “arrest” mark goes down with it, and a viscosity that used to let the point through now stops it. At zero the plateau is flat: the gradient is null and the point does not start. The gradation of the valleys is not a datum of the landscape but an outcome of learning: where real satisfaction does not occur, no chain is constituted (§8.3, §A1.2).' },
    { it: 'Le valli accorciano il cammino: la sua lunghezza nella metrica conforme, ∫d<i>s</i> = ∫d<i>s</i><sub>0</sub>/<i>Q</i>, vale 0,79 con le valli della stampa e 0,88 senza.',
      en: 'The valleys shorten the path: its length in the conformal metric, ∫d<i>s</i> = ∫d<i>s</i><sub>0</sub>/<i>Q</i>, is 0.79 with the valleys of the printed figure and 0.88 without.' }
  ],
  valid: {
    it: `Dal libro vengono le equazioni (2), (12), (13), (17) e (18), il valore <i>ε</i> = 10<sup>−3</sup>, la tensione che non supera l’unità e il profilo della figura a stampa, misurato sull’immagine: il fondo del pozzo a un decimo del plateau, cioè <i>Q</i>(${XOBJ}) = 9,9, e quattro valli profonde 0,08, 0,13, 0,20 e 0,28, la più vicina all’oggetto ridotta a una spalla. Sono scelte di questa figura: la forma a campana del pozzo e delle valli, rotonde nella sezione; lo zero della tensione sull’asse orizzontale della stampa, che non porta numeri; l’ascissa presa come coordinata lungo la linea nella sezione piana, con la lunghezza della linea per unità; la partenza in quiete dal capo destro; la viscosità uniforme, e il suo valore all’apertura, 0,1, un sesto della soglia dell’arresto; il forzamento reso dalle sole valli, senza il termine <i>α</i><sup><i>μ</i></sup> sin(<i>ω</i><sub>F</sub> <i>t</i>) aggiunto a parte, perché le cadute di tensione stanno già nel paesaggio, tenuto fermo durante il moto, e con il termine in più sarebbero contate due volte; i coefficienti della (2), che sono quelli illustrativi delle Figure 4 e 5 (<i>k</i><sub>3</sub> = 0,76 e <i>k</i><sub>4</sub> = 0,145) in un’altra unità di tensione; il cursore della profondità, che moltiplica insieme le quattro valli e ne conserva la graduazione. Il moto finisce al primo arrivo in ${XOBJ}: l’incontro con l’oggetto non viene dalla (13), è posto come evento, come la <i>Befriedigung</i> delle Figure 4 e 5. Nel disegno il pozzo e le valli sono allineati, e per simmetria la linea rossa è geodetica tanto della metrica del paesaggio <i>g</i> quanto della metrica del cammino <i>g̃</i>, e il moto non la lascia: in un paesaggio qualunque le due non coincidono (§5.3, §8.5.3). Con la viscosità l’energia cala lungo il moto, e la traiettoria è a ogni istante tangente alla geodetica della metrica del cammino calcolata con l’energia di quell’istante (§9.2). La viscosità uniforme è il valore basale <i>γ</i><sub>0</sub>, costituzionale: non è mai nullo e, finché resta omogeneo, non piega il moto (§6.1.1). Lo zero del cursore è il caso limite, il settore conservativo (§8.5.3). La vista è quella della stampa, nella resa di Mathematica; dove la parete del pozzo nasconde la linea, questa resta visibile in trasparenza.`,
    en: `From the book come equations (2), (12), (13), (17) and (18), the value <i>ε</i> = 10<sup>−3</sup>, the tension that does not exceed one, and the profile of the printed figure, measured on the image: the bottom of the well at one tenth of the plateau, that is <i>Q</i>(${XOBJ}) = 9.9, and four valleys 0.08, 0.13, 0.20 and 0.28 deep, the one nearest the object reduced to a shoulder. Choices of this figure are: the bell shape of the well and of the valleys, round in the section; the zero of the tension on the horizontal axis of the printed figure, which carries no numbers; the abscissa taken as the coordinate along the line in the plane section, with the length of the line as unit; the start at rest from the right end; the uniform viscosity, and its value at opening, 0.1, one sixth of the arrest threshold; the forcing rendered by the valleys alone, without the term <i>α</i><sup><i>μ</i></sup> sin(<i>ω</i><sub>F</sub> <i>t</i>) added separately, because the falls of tension already lie in the landscape, kept still during the motion, and with the extra term they would be counted twice; the coefficients of eq. (2), which are the illustrative ones of the book’s two figures on pleasure (<i>k</i><sub>3</sub> = 0.76 and <i>k</i><sub>4</sub> = 0.145) in another unit of tension; the depth slider, which multiplies the four valleys together and keeps their gradation. The motion ends at the first arrival at ${XOBJ}: the encounter with the object does not come from eq. (13), it is posited as an event, like the <i>Befriedigung</i> of those two figures. In the drawing the well and the valleys are aligned, and by symmetry the red line is a geodesic both of the metric of the landscape <i>g</i> and of the metric of the path <i>g̃</i>, and the motion does not leave it: in a generic landscape the two do not coincide (§5.3, §8.5.3). With viscosity the energy decreases along the motion, and the trajectory is at every instant tangent to the geodesic of the metric of the path computed with the energy of that instant (§9.2). The uniform viscosity is the basal value <i>γ</i><sub>0</sub>, constitutional: it is never null and, as long as it stays homogeneous, it does not bend the motion (§6.1.1). The zero of the slider is the limiting case, the conservative sector (§8.5.3). The view is that of the printed figure, in the Mathematica rendering; where the wall of the well hides the line, the line remains visible in transparency.`
  },
  hint: { it: 'Trascina per ruotare; rotella o due dita per avvicinare; doppio clic per la vista iniziale.', en: 'Drag to rotate; scroll or pinch to zoom; double-click for the initial view.' },
  top: { it: 'Vista dall’alto', en: 'Top view' },
  rot: { it: 'Rotazione automatica', en: 'Auto-rotate' },
  play: { it: 'Avvia o ferma il moto', en: 'Start or stop the motion' },
  // --- le scritte dei due pannelli: quelle della figura a stampa
  geo: { it: 'geodetica', en: 'geodesic' },
  plateau: { it: 'plateau di alta tensione', en: 'plateau of high tension' },
  xlab: { it: 'ascissa curvilinea lungo la geodetica', en: 'curvilinear abscissa along the geodesic' },
  xlab2: { it: '(profilo = corrispettivo del termine $\\alpha$ sin($\\omega_F t$) del modello scalare, §4.3)', en: '(profile = counterpart of the term $\\alpha$ sin($\\omega_F t$) of the scalar model, §4.3)' },
  xlab2s: { it: '(profilo = corrispettivo di $\\alpha$ sin($\\omega_F t$), §4.3)', en: '(profile = counterpart of $\\alpha$ sin($\\omega_F t$), §4.3)' },
  // --- le letture
  reach: { it: `raggiunge ${XOBJ} a`, en: `reaches ${XOBJ} at` },
  stops: { it: 'si ferma in', en: 'stops in' },
  stillAt: { it: 'è fermo a', en: 'at rest at' },
  flat: { it: 'non parte: sul plateau il gradiente è nullo', en: 'does not start: on the plateau the gradient is null' },
  moving: { it: 'è ancora in cammino a', en: 'is still on its way at' },
  upTo: { it: 'fino a', en: 'up to' },
  none: { it: 'nessun pulso', en: 'no pulse' },
  lost: { it: 'dissipata', en: 'dissipated' },
  kept: { it: 'conservata', en: 'conserved' },
  noVal: { it: 'senza valli', en: 'without valleys' }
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
  let view = null, built = '', mKey = '', MO = null, playBtn = null;
  const thr = new Map(), crit = new Map(), costs = new Map();
  // il moto per i valori correnti dei cursori
  const mo = V => { const k = `${V.a}|${V.g}`; if (k !== mKey) { mKey = k; MO = M.motion({ a: V.a, g: V.g }); } return MO; };
  const memo = (map, fn) => a => { const k = Math.round(a * 1e4); if (!map.has(k)) map.set(k, fn({ a })); return map.get(k); };
  const threshold = memo(thr, M.threshold), critical = memo(crit, M.critical), cost = memo(costs, M.cost);
  const run = mm => mm.play('t', { speed: mo(mm.vals).T / PLAY });
  const BOOK_SET = { ...M.BOOK, pm: 'scala' };

  const ST = {
    book: { label: { it: 'Figura del libro', en: 'The book’s figure' }, set: { ...BOOK_SET },
      note: { it: 'La linea rossa è la traiettoria del flusso pulsionale, lungo la quale stanno le rappresentazioni anticipatorie. Il punto scuro, al capo destro, è il punto rappresentativo in quiete: premi ▶.',
        en: 'The red line is the trajectory of the drive flow, along which the anticipatory representations lie. The dark dot, at the right end, is the representative point at rest: press ▶.' } },
    go: { label: { it: 'Verso l’oggetto', en: 'Towards the object' }, set: { ...BOOK_SET }, duration: 600, after: run,
      note: { it: `Con la viscosità basale. Ogni valle dà una caduta di <i>τ</i> e un pulso di piacere, il <i>Vorlust</i>; i pulsi crescono verso ${XOBJ}, e l’ultimo è l’<i>Endlust</i>. L’energia meccanica scende di poco lungo il moto, secondo la (18), e il punto trova ogni dosso ancora sotto di essa.`,
        en: `With the basal viscosity. Each valley gives a fall of <i>τ</i> and a pulse of pleasure, the <i>Vorlust</i>; the pulses grow towards ${XOBJ}, and the last one is the <i>Endlust</i>. The mechanical energy sinks a little along the motion, according to eq. (18), and the point finds each hump still below it.` } },
    cons: { label: { it: 'Senza viscosità', en: 'Without viscosity' }, set: { ...BOOK_SET, g: 0 }, duration: 600, after: run,
      note: { it: 'Il caso limite. A viscosità nulla l’energia meccanica si conserva: è il settore conservativo, in cui la traiettoria è una geodetica della metrica del cammino <i>g̃</i> (§8.5.3). Il valore basale della viscosità non è mai nullo (§6.1.1).',
        en: 'The limiting case. At null viscosity the mechanical energy is conserved: this is the conservative sector, in which the trajectory is a geodesic of the metric of the path <i>g̃</i> (§8.5.3). The basal value of viscosity is never null (§6.1.1).' } },
    stop: { label: { it: 'Arresto su una meta parziale', en: 'Arrest on a partial aim' }, set: { ...BOOK_SET, g: 15, pm: 'mag' }, duration: 600, after: run,
      note: { it: 'Regime sovrasmorzato: la (13) degenera in un flusso di gradiente. Il gradiente è locale e non conosce la profondità delle valli: il punto si stabilisce nella prima e non raggiunge mai l’oggetto (§8.2).',
        en: 'Overdamped regime: eq. (13) degenerates into a gradient flow. The gradient is local and does not know the depth of the valleys: the point settles in the first one and never reaches the object (§8.2).' } },
    none: { label: { it: 'Senza valli', en: 'No valleys' }, set: { ...BOOK_SET, a: 0 },
      note: { it: 'Senza le valli secondarie il plateau è piatto: il gradiente è nullo, e il punto non parte. Dove il soddisfacimento reale non sopravviene, nessuna catena si costituisce (§8.3).',
        en: 'Without the secondary valleys the plateau is flat: the gradient is null, and the point does not start. Where real satisfaction does not occur, no chain is constituted (§8.3).' } }
  };

  const m = new Manipulate(host.querySelector('.ffm-mount'), {
    id: 'valli',
    eq: EQ,
    intro: T.intro,
    params: [
      { id: 'a', sym: '', name: { it: 'profondità delle valli secondarie', en: 'depth of the secondary valleys' }, min: 0, max: M.A_MAX, step: 0.01, value: M.BOOK.a, color: CUR[variant].a,
        marks: [{ v: 1, label: { it: 'stampa', en: 'print' }, color: '#555' }] },
      { id: 'g', sym: 'γ', name: { it: 'viscosità', en: 'viscosity' }, min: M.G_MIN, max: M.G_MAX, value: M.BOOK.g, scale: 'log', zeroAtMin: true, sig: 3, color: CUR[variant].g,
        marks: [{ v: V => threshold(V.a), label: { it: 'arresto', en: 'arrest' }, color: RED }, { v: V => critical(V.a), label: '2ω<sub>0</sub>', color: '#555' }] },
      { id: 't', sym: 't', name: { it: 'tempo', en: 'time' }, min: 0, max: M.motion(M.BOOK).T, maxOf: V => mo(V).T, once: true, view: true, value: M.BOOK.t, color: CUR[variant].t }
    ],
    setters: [
      { id: 'pm', label: { it: 'piacere', en: 'pleasure' }, value: 'scala', view: true,
        options: [{ v: 'scala', label: { it: 'in scala', en: 'to scale' } }, { v: 'mag', label: { it: 'ingrandito', en: 'magnified' } }] }
    ],
    checks: [
      { id: 'en', label: { it: 'energia meccanica', en: 'mechanical energy' }, value: true, view: true },
      { id: 'lab', label: LBL.labels, value: true, view: true }
    ],
    states: [ST.book, ST.go, ST.cons, ST.stop, ST.none],
    equations: [
      { key: 'moto', cls: 'yellow', tag: { it: '(13); il forzamento è nelle valli', en: '(13); the forcing is in the valleys' } },
      { key: 'piacere', cls: 'blue', tag: { it: '(2), con <i>k</i><sub>3</sub> = 0,76 e <i>k</i><sub>4</sub> = 0,145', en: '(2), with <i>k</i><sub>3</sub> = 0.76 and <i>k</i><sub>4</sub> = 0.145' } },
      { key: 'inv', tag: { it: '(12), con <i>ε</i> = 10<sup>−3</sup>, e la metrica conforme', en: '(12), with <i>ε</i> = 10<sup>−3</sup>, and the conformal metric' } },
      { key: 'energia', cls: 'violet', tag: { it: '(17) e (18)', en: '(17) and (18)' } },
      { key: 'maup', tag: { it: 'settore conservativo: la traiettoria è una geodetica di <i>g̃</i> (§8.5.3)', en: 'conservative sector: the trajectory is a geodesic of <i>g̃</i> (§8.5.3)' }, when: V => V.g === 0 }
    ],
    readouts: [
      { id: 'out', label: { it: 'il punto rappresentativo', en: 'the representative point' } },
      { id: 'tau', eq: 'ro_tau' },
      { id: 'p', eq: 'ro_p' },
      { id: 'E', eq: 'ro_E', cls: 'violet' },
      { id: 'cost', label: { it: 'il costo del cammino', en: 'the cost of the path' }, eq: 'ro_cost', cls: '' }
    ],
    tools: [
      { icon: 'play', title: T.play, toggle: true, onClick: mm => { if (mm.anims.t) { mm.stop('t'); return false; } run(mm); return true; } },
      { icon: 'top', title: T.top, onClick: () => { view.viewTop(); return false; } },
      { icon: 'rotate', title: T.rot, toggle: true, onClick: () => { view.auto = !view.auto; return view.auto; } }
    ],
    save: () => exportImage(),
    file: 'valli-secondarie.png',
    onChange: V => update(V),
    onReset: () => view.viewDefault(700)
  });
  playBtn = m.ui.tools.find(([t]) => t.icon === 'play')[1];

  const g = m.graphics;
  const g3 = document.createElement('div');
  const cv = document.createElement('canvas');
  cv.className = 'ffm-2dc';
  const hint = document.createElement('div');
  hint.className = 'ffm-hint';
  g.append(g3, cv, hint);
  const phone = window.innerWidth < 640;
  g3.style.height = phone ? 'clamp(230px, 64vw, 310px)' : 'clamp(290px, 39vw, 440px)';
  view = new View3D(g3, {
    range: { x: X, y: Y, z: Z }, box: BOX, viewPoint: VIEW, fit: phone ? 0.8 : 0.6,
    axes: { x: '$x_1$', y: '$x_2$', z: '$\\tau$' }, lighting: variant === 'A' ? 'mathematica' : 'neutral'
  });
  view.renderer.domElement.addEventListener('dblclick', () => view.viewDefault());
  const hintT = () => { hint.textContent = tr(T.hint); };
  onLang(() => { hintT(); view.dirty = true; drawPanel(); });
  hintT();
  new ResizeObserver(() => drawPanel()).observe(g);

  // colore della superficie: A tinta unita, B gradiente di Mathematica, C l'azzurro della figura a stampa
  const colourOf = () => (variant === 'C' ? t => CMAPS.blues(0.125 + 0.775 * clamp((1 - t) / 0.9))
    : variant === 'B' ? t => CMAPS.mma(clamp((t - 0.1) / 0.9)) : null);

  function update(V) {
    if (!view) return;
    const P = { a: V.a }, mot = mo(V), st = mot.at(V.t);
    const key = `${V.a}|${variant}`;
    if (key !== built) {
      built = key;
      const light = variant === 'A' ? 'mathematica' : 'neutral';
      if (view.lighting !== light) view.setLighting(light);
      view.gridSurface('surf', { x: X, y: Y, nx: 180, ny: 96, f: (x, y) => M.tau2(P, x, y), meshX: 30, meshY: 16, color: SURF_A, colorBy: colourOf() });
      const line = [];
      for (let i = 0; i <= 240; i++) { const s = M.START * i / 240; line.push([s, 0, M.tau(P, s)]); }
      view.path('geo', line, { r: 0.0085, color: RED, lift: 0.006, flat: true, ghost: 0.42 });
      // i punti rossi della stampa: le quattro valli e l'oggetto; senza valli i quattro punti si spengono
      const on = clamp(V.a / 0.12);
      M.VALLEYS.forEach((v, k) => view.sphere('v' + k, [v.c, 0, M.tau(P, v.c)], { r: 0.03, color: RED, glow: 0.3, opacity: on, ghost: 0.4 }));
      view.sphere('obj', [0, 0, M.tau(P, 0)], { r: 0.037, color: RED, glow: 0.3, ghost: 0.45 });
    }
    view.sphere('pt', [st.s, 0, st.tau], { r: 0.043, color: POINT, glow: 0.12, ghost: 0.6, ghostOrder: 22 });
    const lab = !!V.lab, vOn = V.a > 0.06;
    view.labels = !lab ? [] : [
      ...(vOn ? M.VALLEYS.map((v, k) => ({ p: [v.c, 0, M.tau(P, v.c)], text: `$V_${k + 1}$`, dx: 0, dy: -25, align: 'center', color: RED, size: view.w < 520 ? 13 : 15 })) : []),
      { p: [0, 0, M.tau(P, 0)], text: '$x_{\\rm obj}$', dx: -4, dy: 21, align: 'center', color: RED, size: view.w < 520 ? 14 : 16 },
      { p: [0.93, 0, 1], text: T.geo, dx: 0, dy: view.w < 520 ? -30 : -44, align: 'center', color: RED, italic: true, size: view.w < 520 ? 13 : 15 },
      // «τ(x)» sopra il bordo lontano della superficie, come nella stampa
      { p: [0.66, Y[1], 1], text: '$\\tau(x)$', dx: 0, dy: view.w < 520 ? -13 : -17, align: 'center', color: '#333', size: view.w < 520 ? 13 : 15 }
    ];
    view.dirty = true;
    drawPanel();

    // --- le letture
    const d2 = I => fmt(I, 2), d3 = I => fmt(I, 3);
    const where = mot.kind === 'valley' ? Vn(mot.name.slice(1)) : '';
    m.readout('out', mot.kind === 'object' ? `${tr(T.reach)} <i>t</i> = ${d2(mot.T)}`
      : mot.kind === 'valley' ? `${tr(T.stops)} ${where} &nbsp; ${GREY(`${tr(T.stillAt)} <i>t</i> = ${fmtSig(mot.T, 3)}`)}`
      : mot.kind === 'plateau' ? tr(T.flat) : `${tr(T.moving)} <i>t</i> = ${fmtSig(mot.T, 3)}`);
    m.readout('tau', `${d3(st.tau)} &nbsp; ${GREY(`<i>Q</i> = ${fmtSig(st.Q, 3)}`)}`);
    const vor = mot.pulses.filter(q => !q.end).length;
    m.readout('p', `${st.p < 5e-4 ? '0' : fmtSig(st.p, 3)} &nbsp; ${GREY(mot.pulses.length === 0 ? tr(T.none)
      : `${vor ? `<i>Vorlust</i> ${tr(T.upTo)} ${fmtSig(mot.vorMax, 3)}` : ''}${vor && mot.endlust ? ' · ' : ''}${mot.endlust ? `<i>Endlust</i> ${fmtSig(mot.endlust.pMax, 3)}` : ''}`)}`);
    const lost = mot.E[0] - st.E;
    m.readout('E', `${d3(st.E)} &nbsp; ${GREY(V.g === 0 ? tr(T.kept) : `${tr(T.lost)} ${d3(Math.max(0, lost))}`)}`);
    m.readout('cost', `${d3(cost(V.a))} &nbsp; ${GREY(`${tr(T.noVal)} ${d3(cost(0))}`)}`);
    playBtn.setAttribute('aria-pressed', String(!!m.anims.t));
    // per le prove automatiche
    Object.assign(cv.dataset, { t: V.t.toFixed(4), dur: mot.T.toFixed(4), s: st.s.toFixed(5), tau: st.tau.toFixed(5), p: st.p.toFixed(5), energy: st.E.toFixed(6), kind: mot.kind, name: mot.name || '',
      pulses: String(mot.pulses.length), vor: mot.vorMax.toFixed(4), end: mot.endlust ? mot.endlust.pMax.toFixed(3) : '', playing: String(!!m.anims.t) });
  }

  // --- il pannello in basso: la tensione lungo la geodetica, il piacere, l'energia meccanica
  const panelH = W => Math.round(W < 520 ? Math.max(250, W * 0.74) : Math.min(350, Math.max(260, W * 0.31)));
  function panel(ctx, W, H, clean) {
    const V = m.vals, P = { a: V.a }, mot = mo(V), st = mot.at(V.t), pal = PAL[variant] || PAL.A, small = W < 520, lab = !!V.lab;
    const L = small ? 44 : 62, R = small ? 12 : 24, Tm = 30, B = lab ? (small ? 62 : 66) : 30;      // sopra il riquadro, la riga della legenda
    const rect = { x: L, y: Tm, w: W - L - R, h: H - Tm - B };
    const plot = new Plot2D({ rect, x: [0, 1], y: [0, YTOP], style: variant === 'B' ? 'axes' : 'frame', grid: variant !== 'A', nx: small ? 5 : 10, ny: 6, yLabel: '$\\tau$', yLabelGap: small ? 32 : 42 });
    plot.frame(ctx);
    if (lab) {
      drawRich(ctx, tr(T.xlab), rect.x + rect.w / 2, rect.y + rect.h + 36, { align: 'center', size: small ? 12 : 13.5, color: '#222' });
      drawRich(ctx, tr(small ? T.xlab2s : T.xlab2), rect.x + rect.w / 2, rect.y + rect.h + 54, { align: 'center', size: small ? 11 : 12.5, color: '#444' });
    }
    // il plateau
    plot.hline(ctx, 1, { color: '#8a8a8a', width: 1.2, dash: [6, 4] });
    if (lab) drawRich(ctx, tr(T.plateau), plot.X(small ? 0.1 : 0.085), plot.Y(1) - 8, { size: small ? 11.5 : 13, color: GREYT });

    // il piacere, segnato nel luogo in cui è provato, fino all'istante corrente
    const top = YTOP, fsP = small ? 11 : 12.5;
    const k = V.pm === 'mag' && mot.vorMax > 0 ? scaleFor(mot.vorMax, 0.45 * top) : P_SCALE;
    const moving = V.t > 1e-9 && mot.kind !== 'plateau';
    if (moving) {
      const n = st.i + 1, xs = [], ys = [];
      for (let i = 0; i < n; i++) { xs.push(mot.s[i]); ys.push(k * mot.p[i]); }
      xs.push(st.s); ys.push(k * st.p);
      plot.clip(ctx);
      ctx.beginPath();
      ctx.moveTo(plot.X(xs[0]), plot.Y(0));
      for (let i = 0; i < xs.length; i++) ctx.lineTo(plot.X(xs[i]), plot.Y(ys[i]));
      ctx.lineTo(plot.X(xs[xs.length - 1]), plot.Y(0));
      ctx.closePath();
      ctx.fillStyle = pal.p;
      ctx.globalAlpha = 0.2;
      ctx.fill();
      ctx.restore();
      plot.line(ctx, xs, ys, { color: pal.p, width: 1.8 });
      // il valore di ciascun pulso, al primo passaggio (nelle oscillazioni dentro una valle i pulsi si ripetono, più piccoli);
      // un pulso che esce dal riquadro porta una freccia
      let left = Infinity;
      const fsV = small ? 13 : 15, vBoxes = lab && V.a > 0.06 ? M.VALLEYS.map(v => { const x = plot.X(v.c), y = plot.Y(M.tau(P, v.c)) + (small ? 22 : 27); return [x - 13, y - fsV, x + 13, y + 5]; }) : [];
      for (const q of mot.pulses) {
        if (q.tMax > V.t) break;
        const first = q.sMax < left - 0.02;
        left = Math.min(left, q.sMax);
        const Xp = plot.X(q.sMax), out = k * q.pMax > top;
        if (out) {
          ctx.save();
          ctx.fillStyle = pal.pInk;
          ctx.beginPath();
          ctx.moveTo(Xp, rect.y + 3); ctx.lineTo(Xp - 5.5, rect.y + 13); ctx.lineTo(Xp + 5.5, rect.y + 13);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        // il valore dell'Endlust sta accanto alla sua scritta
        if (lab && first && !q.end && k * q.pMax * rect.h / top > 1.2) {
          if (out) drawRich(ctx, fmtSig(q.pMax, 3), Xp + 10, rect.y + 17, { size: fsP, color: pal.pInk, halo: 4 });
          else {
            // il valore sta sopra la cima del pulso; se lì c'è la scritta di una valle, le si mette accanto
            const txt = fmtSig(q.pMax, 3), w = measureRich(ctx, txt, { size: fsP }), yb = plot.Y(k * q.pMax) - 6;
            let x0 = Xp - w / 2;
            for (const [bx0, by0, bx1, by1] of vBoxes) if (x0 < bx1 && x0 + w > bx0 && yb - fsP < by1 && yb + 3 > by0) x0 = bx1 + 3;
            drawRich(ctx, txt, x0, yb, { size: fsP, color: pal.pInk, halo: 4 });
          }
        }
      }
    }

    // la tensione lungo la linea
    const xs = [], ys = [];
    for (let i = 0; i <= 400; i++) { const s = i / 400; xs.push(s); ys.push(M.tau(P, s)); }
    plot.line(ctx, xs, ys, { color: RED, width: 3 });

    // le scritte della stampa: le valli e l'oggetto
    if (lab) {
      const fs = small ? 13 : 15;
      if (V.a > 0.06) M.VALLEYS.forEach((v, i) => drawRich(ctx, `$V_${i + 1}$`, plot.X(v.c), plot.Y(M.tau(P, v.c)) + (small ? 22 : 27), { align: 'center', size: fs, color: RED, halo: 3 }));
      drawRich(ctx, '$x_{\\rm obj}$', plot.X(0) + 12, plot.Y(M.tau(P, 0)) + 15, { size: small ? 12 : 13.5, color: RED, halo: 3 });
    }

    // l'energia meccanica: la quota sotto la quale il punto non sale
    if (V.en && moving) {
      const Ye = plot.Y(st.E);
      plot.clip(ctx);
      ctx.strokeStyle = ENERGY;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(rect.x, Ye); ctx.lineTo(rect.x + rect.w, Ye);
      // l'energia cinetica: il tratto fra la tensione e l'energia meccanica
      ctx.moveTo(plot.X(st.s), plot.Y(st.tau)); ctx.lineTo(plot.X(st.s), Ye);
      ctx.stroke();
      ctx.restore();
    }

    // le parole del §4.2, quando i pulsi sono passati
    if (lab && moving) {
      const done = mot.pulses.filter(q => q.t1 <= V.t + 1e-9), vor = done.filter(q => !q.end), fs = small ? 11.5 : 13;
      // «Vorlust» sta fra il secondo e il terzo pulso, dove la tensione risale e il piacere è nullo; sul telefono, sopra i pulsi
      if (vor.length >= 3 && mot.kind === 'object') {
        const xm = plot.X((vor[1].sMax + vor[2].sMax) / 2 + 0.012);
        drawRich(ctx, 'Vorlust', xm, small ? plot.Y(Math.min(0.5 * top, k * vor[2].pMax) + 0.2) : plot.Y(0) - 9, { align: 'center', size: fs, italic: true, color: pal.pInk, halo: 4 });
      }
      const e = done.find(q => q.end);
      if (e) {
        const x0 = plot.X(e.sMax) + (small ? 15 : 44), y0 = plot.Y(Math.min(small ? 0.76 * top : 0.72 * top, (small ? 0.96 : 0.82) * k * e.pMax));
        const w = drawRich(ctx, 'Endlust', x0, y0, { size: fs, italic: true, color: pal.pInk, halo: 4 });
        if (small) drawRich(ctx, fmtSig(e.pMax, 3), x0, y0 + 15, { size: fsP, color: pal.pInk, halo: 4 });
        else drawRich(ctx, fmtSig(e.pMax, 3), x0 + w + 6, y0, { size: fsP, color: pal.pInk, halo: 4 });
      }
    }

    // il punto rappresentativo
    plot.dot(ctx, st.s, st.tau, { color: POINT, r: small ? 5 : 6, ring: '#fff' });

    // la legenda, sopra il riquadro, quando il moto è cominciato
    if (moving) {
      const items = [['$\\tau$', RED, 3], [factorLabel(k), pal.p, 1.8]];
      if (V.en) items.push(['$E_{\\rm mech}$', ENERGY, 1.3]);
      let lx = rect.x + 2;
      const fs = small ? 12.5 : 13.5, y = rect.y - 15;
      for (const [txt, col, wd] of items) {
        ctx.save();
        ctx.strokeStyle = col;
        ctx.lineWidth = wd;
        ctx.beginPath();
        ctx.moveTo(lx, y); ctx.lineTo(lx + 24, y);
        ctx.stroke();
        ctx.restore();
        lx += 31 + drawRich(ctx, txt, lx + 31, y, { size: fs, mid: true, color: '#222' }) + (small ? 14 : 22);
      }
    }
    cv.dataset.scale = String(k);
    return plot;
  }
  function drawPanel() {
    const W = cv.clientWidth || g.clientWidth || 700, H = panelH(W);
    panel(sizeCanvas(cv, W, H), W, H);
  }

  // l'immagine da salvare: la vista e, sotto, il pannello della tensione, come nella figura a stampa
  function exportImage() {
    const s = 3, a = view.exportPNG(s), W = cv.clientWidth, H = panelH(W);
    const out = document.createElement('canvas');
    out.width = a.width;
    out.height = a.height + Math.round(H * s);
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(a, 0, 0);
    const b = document.createElement('canvas');
    panel(sizeCanvas(b, W, H, s), W, H, true);
    ctx.drawImage(b, 0, a.height);
    return out;
  }

  return {
    m, view, cv,
    setVariant(v) {
      variant = v;
      built = '';
      m.setColors(CUR[v] || CUR.A);
      m.queue();
    }
  };
}
