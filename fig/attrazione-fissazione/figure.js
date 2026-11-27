// Figura dinamica «attrazione-fissazione» — libro: Figura 17 (§8.4); la norma della forza al §8.4, eq. (10); la relazione
// fra investimento e tensione al §8.5.2, eq. (12); l'equazione del moto al §8.5.3, eq. (13); la viscosità al §9.2, eq. (22);
// la piega del settore legato al §A1.1; il polo e la soglia sull'esponente del deposito viscoso al §A1.4.
// Il paesaggio della tensione nella sezione piana della stampa: la valle bassa e aperta dell'oggetto, l'imbuto stretto del
// polo di fissazione con l'anello rosso. Nove punti rappresentativi partono in quiete a monte del polo e seguono la (13):
// quelli che entrano nell'anello vi restano, gli altri raggiungono la valle dell'oggetto e vi oscillano.
import { Manipulate, tr, fmt, fmtSig, onLang } from '../../assets/ffm-ui.js';
import { View3D } from '../../assets/ffm-3d.js';
import { drawRich, measureRich } from '../../assets/ffm-2d.js';
import { CMAPS, MMA, BOOK } from '../../assets/ffm-colors.js';
import { LBL } from '../comune/quadro-piacere.js';
import EQ from './equations.js';
import * as M from './model.js';

const X = M.DOMAIN.x, Y = M.DOMAIN.y, Z = [0, 1.05];
const VIEW = [0.405, -0.793, 0.456];        // il punto di vista della figura a stampa: azimut −62,9°, elevazione 27,1°
const BOX = [1, 0.8, 0.192];                // le proporzioni della superficie a stampa
const DIST = 10.76;                         // nella stampa l'osservatore sta a 10,76 raggi del riquadro: la prospettiva è debole
const PLAY = 15;                            // secondi di animazione per l'intero moto
const TAIL = 1.2;                           // il tratto di traccia disegnato scuro, in unità di tempo
const SURF_A = [0.98, 0.8, 0.56];           // il colore delle superfici nelle altre figure tridimensionali
const RED = BOOK.red, BLUE = '#1f77b4', GREEN = '#2e7d32', REST = '#1b1b1b', VIOLET = BOOK.violet, NAVY = '#1c4a7c', MESH = '#3b5d8f';
const CUR = { A: { r: MMA[4], n: MMA[3], d: MMA[0], t: '#444' }, C: { r: VIOLET, n: RED, d: '#1f5fa8', t: '#444' } };
CUR.B = CUR.A;
const DEG = Math.PI / 180;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const GREY = s => `<span style="color:#666">${s}</span>`;
const XOBJ = '<i>x</i><sub>obj</sub>', XF = '<i>x</i><sub>f</sub>';
// il colore delle regioni piatte, dove il colore della superficie dice la quota: A è in tinta unita
const FLAT = { A: { it: '', en: '' }, B: { it: ' (giallo chiaro)', en: ' (pale yellow)' }, C: { it: ' (azzurro chiaro)', en: ' (light blue)' } };
// le frecce della stampa, misurate sull'immagine: verso un centro (azimut, raggio di partenza e d'arrivo) o fra due punti
const ARROWS = [
  { c: M.POLE, az: 157, r0: 0.414, r1: 0.26, w: 0.0065, head: 0.05, color: BLUE },
  { c: M.POLE, az: 64, r0: 0.393, r1: 0.241, w: 0.0065, head: 0.05, color: BLUE },
  { c: M.POLE, az: -115, r0: 0.361, r1: 0.235, w: 0.0065, head: 0.05, color: BLUE },
  { c: M.OBJ, az: 126, r0: 0.537, r1: 0.12, w: 0.0085, head: 0.07, color: BLUE },
  { c: M.OBJ, az: 33, r0: 0.526, r1: 0.216, w: 0.0085, head: 0.07, color: BLUE },
  { c: M.OBJ, az: -150, r0: 0.5, r1: 0.202, w: 0.0085, head: 0.07, color: BLUE },
  { from: [0.515, -0.268], to: [0.758, -0.262], w: 0.0085, head: 0.07, color: GREEN }
];

const T = {
  title: { it: 'Il paesaggio della tensione <i>τ</i>(<i>x</i>) nello spazio delle rappresentazioni', en: 'The landscape of the tension <i>τ</i>(<i>x</i>) in the space of representations' },
  ref: {
    it: 'Nel libro: Figura 17 (§8.4); la norma della forza al §8.4, eq. (10); l’equazione del moto al §8.5.3, eq. (13); la piega del settore legato al §A1.1; il polo e la soglia sull’esponente al §A1.4',
    en: 'In the book: §8.4; the norm of the force in §8.4, eq. (10); the equation of motion in §8.5.3, eq. (13); the fold of the bound sector in §A1.1; the pole and the threshold on the exponent in §A1.4'
  },
  intro: {
    it: 'Premi ▶ per lasciare andare i nove punti, oppure muovi i cursori o scegli uno stato notevole.',
    en: 'Press ▶ to release the nine points, or move the sliders or pick a notable state.'
  },
  // l'inciso sul colore delle regioni piatte segue la resa: nella stampa, e nella variante C, sono azzurro chiaro
  caption: v => ({
    it: `<p>La superficie è il paesaggio della tensione <i>τ</i>(<i>x</i>); le regioni piatte${FLAT[v].it} sono ad alta tensione. L’oggetto soddisfacente ${XOBJ} è una valle bassa e aperta: la prossimità al soddisfacimento (<i>τ</i> piccolo) attrae l’investimento, che può fluire in entrata e in uscita (frecce blu e verde) – è la dinamica normale del processo primario. Il polo di fissazione ${XF} non è più basso di ${XOBJ}: è più stretto. La sua depressione di <i>τ</i> è modesta, ma la contrazione metrica (mesh addensata: <i>Q</i> enorme) amplifica secondo la (10), ‖<b>F</b>‖<sub><i>g</i></sub> = <i>Q</i> ‖∇<sub>0</sub><i>τ</i>‖<sub>0</sub>, la forza di ogni moto che vi transita sotto un gradiente esterno – al polo stesso la tensione è piatta, e nessuna forza propria vi attrae (§A1.4) –, e la viscosità sigilla l’uscita (anello rosso: <i>γ</i> → ∞): l’investimento entra e non esce. La distinzione tra attrazione normale e fissazione non è dunque una differenza di profondità nella tensione, ma l’attraversamento della piega che spezza la relazione costitutiva (§A1.1), con la contrazione conforme e il blocco viscoso che ne seguono: la fissazione è stretta senza essere bassa (§8.2). L’amplificazione va però intesa dove essa ha luogo: sotto la relazione costitutiva la norma della forza dipende dal contrasto dell’investimento e non dal suo livello, ed è rigorosamente invariante quando l’investimento è moltiplicato per una costante su tutto lo spazio (§8.4); al polo di fissazione quella relazione è rotta, ed è là, e non ovunque, che il livello torna a contare; e ciò che vi conta è la forza di transito, non un richiamo, perché al polo il gradiente della tensione è nullo (§A1.4): l’attrazione che si osserva è la risultante del trattenere. [La rappresentazione è necessariamente ridotta a tre dimensioni; lo spazio <i>R</i><sub>0</sub> è quadridimensionale e la struttura reale del paesaggio non è interamente visualizzabile. La figura mostra una sezione bidimensionale dello spazio con la tensione in terza dimensione.]</p><p>I nove punti scuri sono punti rappresentativi lasciati in quiete sul plateau, a monte del polo e a pari distanza da ${XOBJ}: seguono la (13), senza forzamento, sotto la pendenza della valle dell’oggetto, che per il polo è un gradiente esterno. Un punto è blu finché scende e verde quando risale: è il codice delle frecce, flusso in entrata e flusso in uscita. Gli anelli sottili attorno a ${XF} sono la mesh addensata: sono tanto più fitti quanto più alto è l’investimento. L’anello rosso c’è finché il deposito viscoso frena il transito: sbiadisce verso la soglia <i>n</i>* e sotto di essa scompare. Il terzo cursore è il profilo che la ritenzione imprime all’intorno del polo (§10.6.1): a zero la tensione vi è piatta, al valore della stampa l’intorno scende verso ${XF}.</p>`,
    en: `<p>The surface is the landscape of the tension <i>τ</i>(<i>x</i>); the flat regions${FLAT[v].en} are at high tension. The satisfying object ${XOBJ} is a low and open valley: the proximity to satisfaction (small <i>τ</i>) attracts the investment, which can flow in and out (blue and green arrows) – this is the normal dynamics of the primary process. The pole of fixation ${XF} is not lower than ${XOBJ}: it is narrower. Its depression of <i>τ</i> is modest, but the metric contraction (denser mesh: enormous <i>Q</i>) amplifies according to eq. (10), ‖<b>F</b>‖<sub><i>g</i></sub> = <i>Q</i> ‖∇<sub>0</sub><i>τ</i>‖<sub>0</sub>, the force of every motion that passes through it under an external gradient – at the pole itself the tension is flat, and no force of its own attracts there (§A1.4) –, and viscosity seals the exit (red ring: <i>γ</i> → ∞): the investment enters and does not leave. The distinction between normal attraction and fixation is therefore not a difference of depth in the tension, but the crossing of the fold that breaks the constitutive relation (§A1.1), with the conformal contraction and the viscous block that follow from it: fixation is narrow without being low (§8.2). The amplification must however be understood where it takes place: under the constitutive relation the norm of the force depends on the contrast of the investment and not on its level, and is rigorously invariant when the investment is multiplied by a constant over the whole space (§8.4); at the pole of fixation that relation is broken, and it is there, and not everywhere, that the level counts again; and what counts there is the force of transit, not a pull, because at the pole the gradient of the tension is null (§A1.4): the attraction that is observed is the resultant of the retention. [The representation is necessarily reduced to three dimensions; the space <i>R</i><sub>0</sub> is four-dimensional and the real structure of the landscape cannot be entirely visualised. The figure shows a two-dimensional section of the space with the tension as third dimension.]</p><p>The nine dark dots are representative points released at rest on the plateau, upstream of the pole and at the same distance from ${XOBJ}: they follow eq. (13), without forcing, under the slope of the valley of the object, which for the pole is an external gradient. A point is blue as long as it descends and green when it climbs: it is the code of the arrows, inflow and outflow. The thin rings around ${XF} are the denser mesh: the higher the investment, the closer they lie. The red ring is there as long as the viscous deposit slows the transit: it fades towards the threshold <i>n</i>* and disappears below it. The third slider is the profile that retention imprints on the surroundings of the pole (§10.6.1): at zero the tension is flat there, at the value of the printed figure the surroundings slope towards ${XF}.</p>`
  }),
  obsT: { it: 'Che cosa osservare', en: 'What to look for' },
  obs: [
    { it: `Premi ▶, o muovi il cursore del tempo. I cinque punti più vicini al polo scivolano nell’imbuto, entrano nell’anello rosso e vi si fermano: l’investimento entra e non esce. Gli altri quattro scendono nella valle di ${XOBJ} e vi oscillano: entrano ed escono, finché la viscosità basale non li posa. Il fondo di ${XOBJ} sta a un decimo della tensione del plateau, quello di ${XF} a sei decimi: a trattenere non è la profondità.`,
      en: `Press ▶, or move the time slider. The five points nearest the pole slide into the funnel, enter the red ring and stop there: the investment enters and does not leave. The other four descend into the valley of ${XOBJ} and oscillate there: they go in and out, until the basal viscosity lays them down. The bottom of ${XOBJ} lies at one tenth of the tension of the plateau, that of ${XF} at six tenths: it is not depth that retains.` },
    { it: `Porta a zero l’abbassamento dell’intorno. Ora al polo la tensione è piatta e nessuna forza propria vi attrae: i punti non gli scorrono più incontro, e quelli che gli passano accanto ne sono deviati verso l’esterno, perché una metrica contratta devia le traiettorie in senso repulsivo (§A1.4). Il polo non attrae: trattiene ciò che lo attraversa, se il deposito viscoso basta a spegnerne lo slancio – con l’esponente 3 il punto centrale lo attraversa, con 5 vi resta. L’attrazione che si osserva con i valori della stampa è la risultante del trattenere, cioè il profilo che la ritenzione imprime all’intorno (§10.6.1).`,
      en: `Take the lowering of the surroundings to zero. Now at the pole the tension is flat and no force of its own attracts there: the points no longer flow towards it, and those that pass beside it are deflected outwards, because a contracted metric deflects trajectories repulsively (§A1.4). The pole does not attract: it retains what passes through it, if the viscous deposit is enough to quench its momentum – with the exponent 3 the central point goes through, with 5 it stays. The attraction observed with the values of the printed figure is the resultant of the retention, that is, the profile that retention imprints on the surroundings (§10.6.1).` },
    { it: `Riporta l’abbassamento al valore della stampa e scendi con l’esponente a 1,5, sotto la tacca <i>n</i>*. Il rapporto fra le velocità di transito, <i>Q</i><sup>2</sup>/<i>γ</i> al polo su <i>Q</i><sup>2</sup>/<i>γ</i> sul fondo, supera l’unità e l’anello rosso scompare: i punti attraversano l’imbuto di slancio e proseguono verso ${XOBJ}. Sotto la soglia il polo accelera il passaggio invece di trattenerlo: «l’oggetto respingerebbe la pulsione» (§A1.4). Con il contrasto a dieci la soglia vale 2,299, come nel libro.`,
      en: `Bring the lowering back to the value of the printed figure and take the exponent down to 1.5, below the mark <i>n</i>*. The ratio of the transit speeds, <i>Q</i><sup>2</sup>/<i>γ</i> at the pole over <i>Q</i><sup>2</sup>/<i>γ</i> on the background, exceeds one and the red ring disappears: the points shoot through the funnel and go on towards ${XOBJ}. Below the threshold the pole speeds up the passage instead of retaining it: “the object would repel the drive” (§A1.4). With the contrast at ten the threshold is 2.299, as in the book.` },
    { it: `Porta il contrasto a uno: la piega non c’è, e l’investimento è ovunque quello che la (12) prescrive. L’imbuto è rimasto lo stesso, ma ora è una valle qualunque, come ${XOBJ} in piccolo: i punti vi entrano, ne escono e proseguono. Fra attrazione normale e fissazione la differenza non è di profondità.`,
      en: `Take the contrast to one: there is no fold, and the investment is everywhere what eq. (12) prescribes. The funnel has stayed the same, but now it is an ordinary valley, like ${XOBJ} in miniature: the points go in, come out and go on. Between normal attraction and fixation the difference is not one of depth.` },
    { it: `Leggi la (10) al polo. Il gradiente è quello della valle dell’oggetto, lo stesso con la piega e senza; l’investimento no: con la piega la norma della forza di transito è <i>r</i> volte quella che la (12) darebbe, 4,84 invece di 0,447 con i valori della stampa.`,
      en: `Read eq. (10) at the pole. The gradient is that of the valley of the object, the same with and without the fold; the investment is not: with the fold the norm of the force of transit is <i>r</i> times what eq. (12) would give, 4.84 instead of 0.447 with the values of the printed figure.` },
    { it: `Muovi il contrasto e guarda gli anelli sottili: a uno sono equidistanti, e si addensano al centro man mano che l’investimento al polo cresce. È la contrazione metrica, <i>g</i> = <i>Q</i><sup>−2</sup> <i>g</i><sub>0</sub>.`,
      en: `Move the contrast and watch the thin rings: at one they are equally spaced, and they crowd towards the centre as the investment at the pole grows. This is the metric contraction, <i>g</i> = <i>Q</i><sup>−2</sup> <i>g</i><sub>0</sub>.` }
  ],
  valid: {
    it: `Dal libro vengono le equazioni (10), (12), (13) e (22), il valore <i>ε</i> = 10<sup>−3</sup>, la piega del §A1.1 con la sua taratura – alla tensione 2,601 le radici 0,232, 1,336 e 2,511, cioè un contrasto di 10,82 fra polo e fondo –, il deposito viscoso come potenza dell’investimento legato, la soglia <i>n</i>* e l’esponente 3 della corsa della Figura 73 (§A1.7). Dalla figura a stampa, misurati sull’immagine, vengono il punto di vista, la posizione e la larghezza della valle e dell’imbuto, il raggio dell’anello rosso e la profondità dell’imbuto, 0,33, poco più di un terzo di quella della valle. Sono scelte di questa figura: la forma a campana della valle e del polo; il fondo di ${XOBJ} a un decimo del plateau, come nella Figura 16; una sola campana per il polo, su cui stanno insieme l’investimento oltre la piega e l’abbassamento della tensione; la viscosità costituzionale <i>γ</i><sub>0</sub> = 0,2, piccola perché il moto abbia inerzia – un fondo molto viscoso «fissa con facilità ma differenzia male» (§A1.4), e ogni depressione vi tratterrebbe, con la piega o senza –, e il deposito sul fondo preso uguale a essa, come nella taratura con cui il §A1.4 calcola la soglia; le nove partenze in quiete, su un arco a distanza uno da ${XOBJ}, a passi di sei gradi e mezzo; il moto senza il termine di forzamento della (13); la regola degli anelli sottili, fitti in proporzione all’investimento (nella stampa sono equidistanti); l’anello rosso che sbiadisce verso la soglia; il colore dei punti. L’abbassamento dell’intorno è posto a mano dal terzo cursore e non dedotto: nel libro è il profilo che la ritenzione imprime all’intorno propagandosi nel grafo di contiguità (§10.6.1, §A1.3). La soglia <i>n</i>* confronta le velocità di regime al polo e sul fondo, e vale per il transito sovrasmorzato; qui la viscosità basale è piccola e i punti hanno inerzia, sicché per fermarli il deposito deve anche spegnerne lo slancio: con la tensione piatta il punto centrale resta al polo soltanto da <i>n</i> = 3,87; con l’imbuto della stampa vi resta già da <i>n</i> = 1,87, sotto la soglia, perché a trattenerlo, spento lo slancio, basta la pendenza dell’imbuto. La spinta del rimosso verso la coscienza corre lungo la fibra sopra ${XF}, e in questa sezione della base non si vede (§10.6.1). Il riquadro della stampa dice che l’attrazione è amplificata da <i>Q</i>; qui porta la chiusa della didascalia, e con la scritta di ${XOBJ} è spostato per far posto agli assi. La vista è quella della stampa, nella resa di Mathematica, con la superficie del colore delle altre figure tridimensionali; nella stampa le regioni piatte sono azzurro chiaro, e la didascalia del libro lo dice. Le tracce dei punti restano visibili anche dove la superficie le nasconderebbe.`,
    en: `From the book come equations (10), (12), (13) and (22), the value <i>ε</i> = 10<sup>−3</sup>, the fold of §A1.1 with its calibration – at the tension 2.601 the roots 0.232, 1.336 and 2.511, that is a contrast of 10.82 between pole and background –, the viscous deposit as a power of the bound investment, the threshold <i>n</i>* and the exponent 3 of the run of the book’s figure on the full dynamics (§A1.7). From the printed figure, measured on the image, come the viewpoint, the position and the width of the valley and of the funnel, the radius of the red ring and the depth of the funnel, 0.33, a little more than a third of that of the valley. Choices of this figure are: the bell shape of the valley and of the pole; the bottom of ${XOBJ} at one tenth of the plateau, as in the figure of the secondary valleys; a single bell for the pole, carrying both the investment beyond the fold and the lowering of the tension; the constitutional viscosity <i>γ</i><sub>0</sub> = 0.2, small so that the motion has inertia – a very viscous background “fixes easily but differentiates poorly” (§A1.4), and every depression would retain there, with or without the fold –, and the deposit on the background taken equal to it, as in the calibration with which §A1.4 computes the threshold; the nine starts at rest, on an arc at distance one from ${XOBJ}, six and a half degrees apart; the motion without the forcing term of eq. (13); the rule of the thin rings, dense in proportion to the investment (in the printed figure they are equally spaced); the red ring fading towards the threshold; the colour of the points. The lowering of the surroundings is set by hand with the third slider and not derived: in the book it is the profile that retention imprints on the surroundings as it propagates through the contiguity graph (§10.6.1, §A1.3). The threshold <i>n</i>* compares the steady transit speeds at the pole and on the background, and holds for the overdamped transit; here the basal viscosity is small and the points have inertia, so that to stop them the deposit must also quench their momentum: with flat tension the central point stays at the pole only from <i>n</i> = 3.87; with the funnel of the printed figure it stays already from <i>n</i> = 1.87, below the threshold, because once its momentum is quenched the slope of the funnel is enough to hold it. The push of the repressed towards consciousness runs along the fibre above ${XF}, and in this section of the base it cannot be seen (§10.6.1). The box of the printed figure says that the attraction is amplified by <i>Q</i>; here it carries the closing words of the caption, and together with the label of ${XOBJ} it is moved to make room for the axes. The view is that of the printed figure, in the Mathematica rendering, with the surface in the colour of the other three-dimensional figures; in the printed figure the flat regions are light blue, and the book’s caption says so. The tracks of the points remain visible even where the surface would hide them.`
  },
  hint: { it: 'Trascina per ruotare; rotella o due dita per avvicinare; doppio clic per la vista iniziale.', en: 'Drag to rotate; scroll or pinch to zoom; double-click for the initial view.' },
  top: { it: 'Vista dall’alto', en: 'Top view' },
  rot: { it: 'Rotazione automatica', en: 'Auto-rotate' },
  play: { it: 'Avvia o ferma il moto', en: 'Start or stop the motion' },
  // --- le scritte della figura a stampa
  head: { it: 'Il paesaggio della tensione: attrazione normale ($x_{\\rm obj}$) vs fissazione ($x_f$)', en: 'The landscape of tension: normal attraction ($x_{\\rm obj}$) vs fixation ($x_f$)' },
  head1: { it: 'Il paesaggio della tensione:', en: 'The landscape of tension:' },
  head2: { it: 'attrazione normale ($x_{\\rm obj}$) vs fissazione ($x_f$)', en: 'normal attraction ($x_{\\rm obj}$) vs fixation ($x_f$)' },
  fix1: { it: 'fissazione: stretta e sigillata,', en: 'fixation: narrow and sealed,' },
  fix2: { it: 'non più bassa  ($\\gamma$ → ∞)', en: 'not lower  ($\\gamma$ → ∞)' },
  norm1: { it: 'attrazione normale:', en: 'normal attraction:' },
  norm2: { it: 'bassa e aperta', en: 'low and open' },
  box0: { it: '$‖{\\bf F}‖_g = Q ‖∇_0\\tau‖_0$  (eq. 10)', en: '$‖{\\bf F}‖_g = Q ‖∇_0\\tau‖_0$  (eq. 10)' },
  box1: { it: 'l’attrazione che si osserva', en: 'the attraction that is observed' },
  box2: { it: 'è la risultante del trattenere', en: 'is the resultant of the retention' },
  legIn: { it: 'flusso in entrata', en: 'inflow' },
  legOut: { it: 'flusso in uscita (possibile per $x_{\\rm obj}$)', en: 'outflow (possible for $x_{\\rm obj}$)' },
  legBlock: { it: 'blocco viscoso ($\\gamma$ → ∞)', en: 'viscous block ($\\gamma$ → ∞)' },
  // --- le letture
  pts: { it: 'i nove punti', en: 'the nine points' },
  inRing: { it: 'entro l’anello rosso', en: 'inside the red ring' },
  inValley: { it: `nella valle di ${XOBJ}`, en: `in the valley of ${XOBJ}` },
  would: { it: 'la (12) darebbe', en: 'eq. (12) would give' },
  onBg: { it: 'sul fondo', en: 'on the background' },
  noFold: { it: 'senza piega', en: 'without the fold' },
  thr: { it: 'soglia <i>n</i>* =', en: 'threshold <i>n</i>* =' }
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
  let variant = opt.variant || 'A';
  const texts = () => host.querySelectorAll('[data-k]').forEach(e => {
    let v = T[e.dataset.k];
    if (typeof v === 'function') v = v(variant);
    e.innerHTML = Array.isArray(v) ? v.map(x => `<li>${tr(x)}</li>`).join('') : tr(v);
  });
  onLang(texts);
  texts();

  let view = null, built = '', builtRings = '', mKey = '', MO = null, tracks = [], playBtn = null, seal = 1, fadeA = 1;
  const F = new Float64Array(8);
  // il moto per i valori correnti dei cursori, e le tracce dei punti per il disegno
  const mo = V => {
    const k = `${V.r}|${V.n}|${V.d}`;
    if (k !== mKey) {
      mKey = k;
      MO = M.motion({ r: V.r, n: V.n, d: V.d });
      tracks = [];
      for (let j = -MO.K; j <= MO.K; j++) {
        const pts = [], m = 1200;
        let lx = 9, ly = 9;
        for (let i = 0; i <= m; i++) {
          const t = MO.T * i / m, s = MO.at(j, t);
          if (Math.hypot(s.x - lx, s.y - ly) > 0.004 || i === m) { pts.push(t, s.x, s.y, s.tau); lx = s.x; ly = s.y; }
        }
        tracks.push(pts);
      }
    }
    return MO;
  };
  const run = mm => mm.play('t', { speed: M.T_END / PLAY });
  const BOOK_SET = { ...M.BOOK };

  const ST = {
    book: { label: { it: 'Figura del libro', en: 'The book’s figure' }, set: { ...BOOK_SET },
      note: { it: `I nove punti scuri, a monte del polo, sono in quiete: premi ▶. Le frecce sono quelle della stampa: in blu il flusso in entrata, in verde il flusso in uscita, possibile soltanto per ${XOBJ}.`,
        en: `The nine dark dots, upstream of the pole, are at rest: press ▶. The arrows are those of the printed figure: in blue the inflow, in green the outflow, possible only for ${XOBJ}.` } },
    hold: { label: { it: 'Entra e non esce', en: 'In and never out' }, set: { ...BOOK_SET }, duration: 600, after: run,
      note: { it: `Con i valori del libro. I cinque punti che entrano nell’anello rosso vi restano: li ferma il deposito viscoso dell’investimento rimasto oltre la piega. Gli altri raggiungono ${XOBJ}, dove entrano ed escono.`,
        en: `With the book’s values. The five points that enter the red ring stay there: they are stopped by the viscous deposit of the investment left beyond the fold. The others reach ${XOBJ}, where they go in and out.` } },
    flat: { label: { it: 'Polo piatto', en: 'Flat pole' }, set: { ...BOOK_SET, n: 5, d: 0 }, duration: 600, after: run,
      note: { it: 'Senza l’abbassamento dell’intorno, e con l’esponente a 5. Al polo la tensione è piatta e nessuna forza propria vi attrae (§A1.4): vi resta soltanto ciò che lo attraversa, e i punti che lo sfiorano sono deviati verso l’esterno.',
        en: 'Without the lowering of the surroundings, and with the exponent at 5. At the pole the tension is flat and no force of its own attracts there (§A1.4): only what passes through it stays, and the points that graze it are deflected outwards.' } },
    below: { label: { it: 'Sotto la soglia', en: 'Below the threshold' }, set: { ...BOOK_SET, n: 1.5 }, duration: 600, after: run,
      note: { it: `Con l’esponente a 1,5, sotto <i>n</i>*. Al polo <i>Q</i><sup>2</sup>/<i>γ</i> è più alto che sul fondo: il polo accelera il transito invece di trattenerlo, e l’anello rosso non c’è. I punti attraversano l’imbuto di slancio e proseguono verso ${XOBJ} (§A1.4).`,
        en: `With the exponent at 1.5, below <i>n</i>*. At the pole <i>Q</i><sup>2</sup>/<i>γ</i> is higher than on the background: the pole speeds up the transit instead of retaining it, and there is no red ring. The points shoot through the funnel and go on towards ${XOBJ} (§A1.4).` } },
    nofold: { label: { it: 'Senza piega', en: 'Without the fold' }, set: { ...BOOK_SET, r: 1 }, duration: 600, after: run,
      note: { it: 'Con il contrasto a uno. Lo stesso imbuto, senza la piega, è una valle qualunque: i punti vi entrano, ne escono e proseguono. La differenza fra attrazione normale e fissazione non è di profondità (§A1.1).',
        en: 'With the contrast at one. The same funnel, without the fold, is an ordinary valley: the points go in, come out and go on. The difference between normal attraction and fixation is not one of depth (§A1.1).' } }
  };

  const m = new Manipulate(host.querySelector('.ffm-mount'), {
    id: 'attr',
    eq: EQ,
    intro: T.intro,
    params: [
      { id: 'r', sym: 'r', name: { it: 'contrasto del polo sul fondo', en: 'contrast of the pole over the background' }, min: 1, max: M.R_MAX, step: 0.01, value: M.BOOK.r, color: CUR[variant].r,
        marks: [{ v: M.R_BOOK, label: { it: 'libro', en: 'book' }, color: '#555' }] },
      { id: 'n', sym: 'n', name: { it: 'esponente del deposito viscoso', en: 'exponent of the viscous deposit' }, min: 0, max: M.N_MAX, step: 0.05, value: M.BOOK.n, color: CUR[variant].n,
        marks: [{ v: V => M.nStar(V.r), label: '<i>n</i>*', color: RED }] },
      { id: 'd', sym: '', name: { it: 'abbassamento attorno al polo', en: 'lowering around the pole' }, min: 0, max: M.D_MAX, step: 0.01, value: M.BOOK.d, color: CUR[variant].d,
        marks: [{ v: M.D_PRINT, label: { it: 'stampa', en: 'print' }, color: '#555' }] },
      { id: 't', sym: 't', name: { it: 'tempo', en: 'time' }, min: 0, max: M.T_END, once: true, view: true, value: M.BOOK.t, color: CUR[variant].t }
    ],
    checks: [
      { id: 'trk', label: { it: 'tracce', en: 'tracks' }, value: true, view: true },
      { id: 'lab', label: LBL.labels, value: true, view: true }
    ],
    states: [ST.book, ST.hold, ST.flat, ST.below, ST.nofold],
    equations: [
      { key: 'norma', cls: 'yellow', tag: '(10)' },
      { key: 'inv', tag: { it: '(12); al polo è rotta del fattore <i>r</i> (§A1.1, §A1.4)', en: '(12); at the pole it is broken by the factor <i>r</i> (§A1.1, §A1.4)' } },
      { key: 'visc', cls: 'violet', tag: { it: '(22), con il deposito del §A1.4', en: '(22), with the deposit of §A1.4' } },
      { key: 'moto', cls: 'blue', tag: { it: '(13), senza forzamento', en: '(13), without forcing' } },
      { key: 'soglia', tag: { it: 'il transito al polo rispetto al fondo (pedice 0) e la soglia sull’esponente (§A1.4); <i>a</i> è il deposito sul fondo', en: 'the transit at the pole relative to the background (subscript 0) and the threshold on the exponent (§A1.4); <i>a</i> is the deposit on the background' } }
    ],
    readouts: [
      { id: 'cnt', label: T.pts },
      { id: 'Q', eq: 'ro_Q' },
      { id: 'g', eq: 'ro_g', cls: 'violet' },
      { id: 'F', eq: 'ro_F', cls: 'yellow' },
      { id: 'ratio', eq: 'ro_ratio', cls: '' }
    ],
    tools: [
      { icon: 'play', title: T.play, toggle: true, onClick: mm => { if (mm.anims.t) { mm.stop('t'); return false; } if (mm.vals.t >= M.T_END - 1e-9) mm.viewSet({ t: 0 }); run(mm); return true; } },
      { icon: 'top', title: T.top, onClick: () => { view.viewTop(); return false; } },
      { icon: 'rotate', title: T.rot, toggle: true, onClick: () => { view.auto = !view.auto; return view.auto; } }
    ],
    save: () => view.exportPNG(3),
    file: 'attrazione-fissazione.png',
    onChange: V => update(V),
    onReset: () => view.viewDefault(700)
  });
  playBtn = m.ui.tools.find(([t]) => t.icon === 'play')[1];

  const g = m.graphics;
  const g3 = document.createElement('div');
  const hint = document.createElement('div');
  hint.className = 'ffm-hint';
  g.append(g3, hint);
  const phone = window.innerWidth < 640;
  g3.style.height = phone ? 'clamp(370px, 106vw, 450px)' : 'clamp(380px, 52vw, 580px)';
  // sul telefono la superficie sta un poco più in alto, per lasciare sotto il posto alle scritte e alla legenda;
  // il campo visivo è scelto in modo che l'osservatore stia alla distanza della stampa
  const FIT = phone ? 0.95 : 0.76;
  view = new View3D(g3, {
    range: { x: X, y: Y, z: Z }, box: BOX, viewPoint: VIEW, fov: 2 * Math.asin(FIT / DIST) / DEG, fit: FIT, center: phone ? [0, 0, -0.42] : [0, 0, -0.06],
    axes: { x: '$x_1$', y: '$x_2$', z: '$\\tau$' }, lighting: variant === 'A' ? 'mathematica' : 'neutral'
  });
  view.renderer.domElement.addEventListener('dblclick', () => view.viewDefault());
  const hintT = () => { hint.textContent = tr(T.hint); };
  onLang(() => { hintT(); view.dirty = true; });
  hintT();
  let lastW = 0;
  new ResizeObserver(() => { if (Math.abs(view.w - lastW) > 40) { lastW = view.w; builtRings = ''; m.queue(); } }).observe(g3);

  // colore della superficie, come nelle altre figure tridimensionali: A tinta unita, B gradiente di Mathematica,
  // C l'azzurro della figura a stampa, chiaro dov'è alta la tensione
  const colourOf = () => (variant === 'C' ? t => CMAPS.blues(0.3 + 0.7 * clamp((1 - t) / 0.9))
    : variant === 'B' ? t => CMAPS.mma(clamp((t - 0.1) / 0.9)) : null);
  const P3 = (x, y, z) => view.project(view.W(x, y, z));

  function update(V) {
    if (!view) return;
    const P = { r: V.r, n: V.n, d: V.d }, mot = mo(V), small = view.w < 520;
    const tauF = (x, y) => M.fields(P, x, y, F)[0];
    // --- la superficie: dipende soltanto dall'abbassamento attorno al polo
    const key = `${V.d}|${variant}`;
    if (key !== built) {
      built = key;
      builtRings = '';
      const light = variant === 'A' ? 'mathematica' : 'neutral';
      if (view.lighting !== light) view.setLighting(light);
      const fine = variant === 'C';
      view.gridSurface('surf', { x: X, y: Y, nx: 200, ny: 160, f: tauF, meshX: fine ? 100 : 40, meshY: fine ? 80 : 32, color: SURF_A, colorBy: colourOf(),
        lineColor: fine ? 0xffffff : 0x262626, lineOpacity: fine ? 0.5 : 0.42 });
      // le frecce della stampa, adagiate sulla superficie
      ARROWS.forEach((a, i) => {
        const pts = [], az = (a.az || 0) * DEG;
        const p0 = a.from || [a.c.x + a.r0 * Math.cos(az), a.c.y + a.r0 * Math.sin(az)], p1 = a.to || [a.c.x + a.r1 * Math.cos(az), a.c.y + a.r1 * Math.sin(az)];
        for (let j = 0; j <= 14; j++) { const x = p0[0] + (p1[0] - p0[0]) * j / 14, y = p0[1] + (p1[1] - p0[1]) * j / 14; pts.push([x, y, tauF(x, y)]); }
        view.path('arr' + i, pts, { r: a.w, color: a.color, head: a.head, lift: 0.014, flat: true, opacity: fadeA });
      });
    }
    // --- gli anelli attorno al polo: la mesh addensata e l'anello rosso
    seal = clamp((1 - M.transitRatio(V.r, V.n)) / 0.8);
    const pole = clamp(Math.max((V.r - 1) / 2, V.d / 0.08));
    const rk = `${V.r}|${V.n}|${V.d}|${variant}`;
    if (rk !== builtRings) {
      builtRings = rk;
      const circle = R => { const pts = []; for (let j = 0; j <= 96; j++) { const a = 2 * Math.PI * j / 96, x = M.POLE.x + R * Math.cos(a), y = M.POLE.y + R * Math.sin(a); pts.push([x, y, tauF(x, y)]); } return pts; };
      const thin = 0.0022 / clamp(view.w / 860, 0.5, 1.3);
      M.meshRings(P).forEach((R, j) => view.path('mr' + j, circle(R), { r: thin, color: variant === 'C' ? MESH : '#3a3a3a', lift: 0.003, flat: true, opacity: 0.9 * pole }));
      view.path('ring', circle(M.POLE.ring), { r: 0.0105, color: RED, lift: 0.006, flat: true, opacity: seal });
    }
    // --- le frecce si spengono quando il moto comincia
    const fa = 1 - clamp(V.t / 0.6);
    if (fa !== fadeA) { fadeA = fa; ARROWS.forEach((a, i) => view.fade('arr' + i, fa)); }
    // --- i punti: scuri in quiete, blu in discesa, verdi in risalita
    const now = [];
    for (let k = -mot.K; k <= mot.K; k++) {
      const s = mot.at(k, V.t);
      now.push(s);
      view.sphere('pt' + (k + mot.K), [s.x, s.y, s.tau], { r: small ? 0.027 : 0.021, color: s.speed < 0.012 ? REST : s.dtau < 0 ? BLUE : GREEN, glow: 0.3, ghost: 0.45, ghostOrder: 22 });
    }
    // --- le scritte della stampa
    const lab = !!V.lab, fs = small ? 11.5 : 13.5, fsx = small ? 15 : 18;
    const LO = small ? { p: [0.97, -1.1, 1], dx: 66, x: 30, a: 47, b: 62 } : { p: [0.89, -1.15, 1], dx: 0, x: 62, a: 81, b: 98.5 };      // «x_obj» sta sotto i numeri dell'asse
    const redA = `rgba(198,40,40,${(0.35 + 0.65 * seal).toFixed(2)})`;
    view.labels = !lab ? [] : [
      { p: [-0.95, 0.58, 1], text: '$x_f$', align: 'center', dx: small ? -14 : 0, dy: small ? 7 : 0, color: RED, size: fsx },
      { p: [-0.464, 1.146, 1], text: T.fix1, align: 'center', dy: -fs * 0.72, color: redA, italic: true, size: fs, show: seal > 0.02 },
      { p: [-0.464, 1.146, 1], text: T.fix2, align: 'center', dy: fs * 0.72, color: redA, italic: true, size: fs, show: seal > 0.02 },
      { p: [0.794, 0.807, 1], text: '$\\tau(x)$', align: 'center', color: '#333', size: small ? 14 : 16 },
      { p: LO.p, text: '$x_{\\rm obj}$', align: 'center', dx: LO.dx, dy: LO.x, color: NAVY, size: fsx },
      { p: LO.p, text: T.norm1, align: 'center', dx: LO.dx, dy: LO.a, color: NAVY, italic: true, size: fs },
      { p: LO.p, text: T.norm2, align: 'center', dx: LO.dx, dy: LO.b, color: NAVY, italic: true, size: fs }
    ];
    view.dirty = true;

    // --- le letture
    const c = mot.count(V.t), a = M.atPole(P), ratio = M.transitRatio(V.r, V.n), ns = M.nStar(V.r);
    m.readout('cnt', `${c.ring} ${GREY(tr(T.inRing))} &nbsp;·&nbsp; ${c.valley} ${GREY(tr(T.inValley))}`);
    m.readout('Q', `${fmtSig(a.Q, 3)} &nbsp; ${GREY(`${tr(T.would)} ${fmtSig(a.Q12, 3)}`)}`);
    m.readout('g', `${fmtSig(a.gamma, 3)} &nbsp; ${GREY(`${tr(T.onBg)} ${fmt(M.G0 + M.A_DEP, 1)}`)}`);
    m.readout('F', `${fmtSig(a.force, 3)} &nbsp; ${GREY(`${tr(T.noFold)} ${fmtSig(a.force12, 3)}`)}`);
    m.readout('ratio', `${fmtSig(ratio, 3)} &nbsp; ${GREY(`${tr(T.thr)} ${fmt(ns, 3)}`)}`);
    playBtn.setAttribute('aria-pressed', String(!!m.anims.t));
    // per le prove automatiche
    const s0 = now[mot.K], s4 = now[2 * mot.K];
    Object.assign(g3.dataset, { t: V.t.toFixed(4), ring: String(c.ring), valley: String(c.valley), seal: seal.toFixed(3), nstar: ns.toFixed(4), ratio: ratio.toPrecision(5),
      q: a.Q.toPrecision(6), gamma: a.gamma.toPrecision(6), force: a.force.toPrecision(6), x0: s0.x.toFixed(5), y0: s0.y.toFixed(5), x4: s4.x.toFixed(5), y4: s4.y.toFixed(5),
      arrows: fadeA.toFixed(2), playing: String(!!m.anims.t), steps: mot.steps.join(',') });
  }

  // --- sotto le scritte: le tracce dei punti fino all'istante corrente
  view.under = ctx => {
    const V = m.vals;
    if (!MO) return;
    // per le prove automatiche: dove cadono sullo schermo i vertici della superficie, il fondo della valle e l'anello rosso
    const Pm = { r: V.r, n: V.n, d: V.d }, on = (x, y) => P3(x, y, M.tau(Pm, x, y)).slice(0, 2).map(v => +v.toFixed(2));
    g3.dataset.land = JSON.stringify({ corners: [[X[0], Y[0]], [X[0], Y[1]], [X[1], Y[1]], [X[1], Y[0]]].map(([x, y]) => on(x, y)), bottom: on(M.OBJ.x, M.OBJ.y),
      ring: Array.from({ length: 48 }, (_, j) => on(M.POLE.x + M.POLE.ring * Math.cos(j * Math.PI / 24), M.POLE.y + M.POLE.ring * Math.sin(j * Math.PI / 24))), size: [view.w, view.h] });
    if (!V.trk || !(V.t > 0)) return;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = view.w < 520 ? 1.1 : 1.4;
    // l'intero cammino in tinta tenue, e l'ultimo tratto più scuro
    const t1 = V.t - TAIL;
    tracks.forEach((pts, i) => {
      const s = MO.at(i - MO.K, V.t), end = P3(s.x, s.y, s.tau), old = [], recent = [];
      for (let j = 0; j < pts.length && pts[j] <= V.t; j += 4) {
        const q = P3(pts[j + 1], pts[j + 2], pts[j + 3]);
        if (pts[j] <= t1) old.push(q); else { if (!recent.length && old.length) recent.push(old[old.length - 1]); recent.push(q); }
      }
      recent.push(end);
      if (old.length && recent.length) old.push(recent[0]);
      for (const [line, col] of [[old, 'rgba(28,40,58,0.17)'], [recent, 'rgba(28,40,58,0.62)']]) {
        if (line.length < 2) continue;
        ctx.strokeStyle = col;
        ctx.beginPath();
        ctx.moveTo(line[0][0], line[0][1]);
        for (let j = 1; j < line.length; j++) ctx.lineTo(line[j][0], line[j][1]);
        ctx.stroke();
      }
    });
    ctx.restore();
  };

  // --- sopra le scritte: il titolo, il riquadro e la legenda della figura a stampa
  view.over = ctx => {
    const V = m.vals;
    if (!V.lab) return;
    const W = view.w, H = view.h, small = W < 520;
    // il titolo
    if (small) {
      drawRich(ctx, tr(T.head1), W / 2, 15, { align: 'center', size: 12.5, weight: 700, color: '#111' });
      drawRich(ctx, tr(T.head2), W / 2, 32, { align: 'center', size: 12.5, weight: 700, color: '#111' });
    } else drawRich(ctx, tr(T.head), W / 2, 22, { align: 'center', size: W < 760 ? 14 : 16, weight: 700, color: '#111' });
    // la legenda: in fila, o su più righe quando non c'è posto
    const lf = small ? 11.5 : 13.5, items = [[BLUE, 'tri', tr(T.legIn)], [GREEN, 'tri', tr(T.legOut)], [RED, 'ring', tr(T.legBlock)]];
    const ws = items.map(it => 18 + measureRich(ctx, it[2], { size: lf })), gap = small ? 18 : 44;
    const rows = [[]];
    let roww = 0;
    items.forEach((it, i) => {
      if (rows[rows.length - 1].length && roww + gap + ws[i] > W - 16) { rows.push([]); roww = 0; }
      roww += (rows[rows.length - 1].length ? gap : 0) + ws[i];
      rows[rows.length - 1].push(i);
    });
    rows.forEach((row, ri) => {
      const tot = row.reduce((s, i) => s + ws[i], 0) + gap * (row.length - 1);
      let x = (W - tot) / 2;
      const y = H - 9 - (rows.length - 1 - ri) * (lf + 6);
      for (const i of row) {
        const [col, kind, txt] = items[i];
        ctx.save();
        ctx.fillStyle = col;
        ctx.strokeStyle = col;
        if (kind === 'tri') { ctx.beginPath(); ctx.moveTo(x, y - lf * 0.72); ctx.lineTo(x + 10, y - lf * 0.33); ctx.lineTo(x, y + lf * 0.06); ctx.closePath(); ctx.fill(); }
        else { ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x + 5, y - lf * 0.33, 4.6, 0, 2 * Math.PI); ctx.stroke(); }
        ctx.restore();
        drawRich(ctx, txt, x + 18, y, { size: lf, color: col });
        x += ws[i] + gap;
      }
    });
    // il riquadro viola
    const fs = small ? 11 : 13, lh = fs * 1.5, lines = [tr(T.box0), tr(T.box1), tr(T.box2)];
    const bw = Math.max(...lines.map(s => measureRich(ctx, s, { size: fs }))) + 20, bh = lines.length * lh + 12;
    // sta nell'angolo in basso a sinistra, dove non copre né la superficie né gli assi; sul telefono, sopra la legenda
    const bx = small ? 6 : Math.max(8, W * 0.155 - bw / 2), by = small ? H - rows.length * (lf + 6) - bh - 12 : H * 0.79 - bh / 2;
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 6); else ctx.rect(bx, by, bw, bh);
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = VIOLET;
    ctx.stroke();
    ctx.restore();
    lines.forEach((s, i) => drawRich(ctx, s, bx + bw / 2, by + 6 + lh * (i + 0.72), { align: 'center', size: fs, color: VIOLET }));
  };

  return {
    m, view, g3,
    setVariant(v) {
      variant = v;
      texts();
      built = '';
      m.setColors(CUR[v] || CUR.A);
      m.queue();
    }
  };
}
