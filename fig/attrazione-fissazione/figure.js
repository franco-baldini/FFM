// Figura dinamica «attrazione-fissazione» — libro: Figura 17 (§8.4); la norma della forza al §8.4, eq. (10); la relazione
// fra investimento e tensione al §8.5.2, eq. (12); l'equazione del moto al §8.5.3, eq. (13); la viscosità al §9.2, eq. (22);
// la piega del settore legato al §A1.1; il polo e la soglia sull'esponente del deposito viscoso al §A1.4.
// Il paesaggio della tensione nella sezione piana della stampa: la valle bassa e aperta dell'oggetto, l'imbuto stretto del
// polo di fissazione con l'anello rosso. Nove punti rappresentativi partono in quiete a monte del polo e seguono la (13):
// quelli che entrano nell'anello vi restano, gli altri raggiungono la valle dell'oggetto e vi oscillano. Nella seconda
// prova due punti fermi sui fondi ricevono la stessa spinta: quello dell'oggetto esce dalla valle, quello del polo no.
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
const PLAY_PUSH = 10;                       // e per la prova della spinta, che dura due unità di tempo
const TAIL = 1.2;                           // il tratto di traccia disegnato scuro, in unità di tempo
const SURF_A = [0.98, 0.8, 0.56];           // il colore delle superfici nelle altre figure tridimensionali
const RED = BOOK.red, BLUE = '#1f77b4', GREEN = '#2e7d32', REST = '#1b1b1b', VIOLET = BOOK.violet, NAVY = '#1c4a7c', MESH = '#3b5d8f';
const CUR = { A: { r: MMA[4], n: MMA[3], d: MMA[0], t: '#444' }, C: { r: VIOLET, n: RED, d: '#1f5fa8', t: '#444' } };
CUR.B = CUR.A;
const DEG = Math.PI / 180;
const NPT = 9;                              // i punti disegnati: nove nella discesa, due nella prova della spinta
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
    it: 'Nel libro: Figura 17 (§8.4); la norma della forza al §8.4, eq. (10); l’equazione del moto al §8.5.3, eq. (13); le condizioni della fissazione al §10.5; la piega del settore legato al §A1.1; il polo e la soglia sull’esponente al §A1.4',
    en: 'In the book: §8.4; the norm of the force in §8.4, eq. (10); the equation of motion in §8.5.3, eq. (13); the conditions of fixation in §10.5; the fold of the bound sector in §A1.1; the pole and the threshold on the exponent in §A1.4'
  },
  intro: {
    it: 'Premi ▶ per lasciare andare i punti, oppure muovi i cursori o scegli uno stato notevole.',
    en: 'Press ▶ to release the points, or move the sliders or pick a notable state.'
  },
  // l'inciso sul colore delle regioni piatte segue la resa: nella stampa, e nella variante C, sono azzurro chiaro
  caption: v => ({
    it: `<p>La superficie è il paesaggio della tensione <i>τ</i>(<i>x</i>); le regioni piatte${FLAT[v].it} sono ad alta tensione. L’oggetto soddisfacente ${XOBJ} è una valle bassa e aperta: la prossimità al soddisfacimento (<i>τ</i> piccolo) attrae l’investimento, che può fluire in entrata e in uscita (frecce blu e verde) – è la dinamica normale del processo primario. Il polo di fissazione ${XF} non è più basso di ${XOBJ}: è più stretto. La sua depressione di <i>τ</i> è modesta, ma la contrazione metrica (mesh addensata: <i>Q</i> enorme) amplifica secondo la (10), ‖<b>F</b>‖<sub><i>g</i></sub> = <i>Q</i> ‖∇<sub>0</sub><i>τ</i>‖<sub>0</sub>, la forza di ogni moto che vi transita sotto un gradiente esterno – al polo stesso la tensione è piatta, e nessuna forza propria vi attrae (§A1.4) –, e la viscosità sigilla l’uscita (anello rosso: <i>γ</i> → ∞): l’investimento entra e non esce. La distinzione tra attrazione normale e fissazione non è dunque una differenza di profondità nella tensione, ma l’attraversamento della piega che spezza la relazione costitutiva (§A1.1), con la contrazione conforme e il blocco viscoso che ne seguono: la fissazione è stretta senza essere bassa (§8.2). L’amplificazione va però intesa dove essa ha luogo: sotto la relazione costitutiva la norma della forza dipende dal contrasto dell’investimento e non dal suo livello, ed è rigorosamente invariante quando l’investimento è moltiplicato per una costante su tutto lo spazio (§8.4); al polo di fissazione quella relazione è rotta, ed è là, e non ovunque, che il livello torna a contare; e ciò che vi conta è la forza di transito, non un richiamo, perché al polo il gradiente della tensione è nullo (§A1.4): l’attrazione che si osserva è la risultante del trattenere. La figura disegna ciò che le due modalità della fissazione hanno in comune – oltre la piega è il mezzo a trattenere (§10.5) – e non la barriera del controinvestimento, che nella modalità causata sta al bordo dell’intorno del polo e sbarra la traduzione senza tenere il punto (§10.6.1): quella è il bordo rialzato della Figura 25. E attorno al punto di fissazione dà alla tensione un profilo regolare, che è il caso del polo di ordine finito: dove la fissazione è una singolarità essenziale, la tensione non vi ha un comportamento regolare a nessuna scala (§18.2.2), e quel caso la figura non lo disegna. [La rappresentazione è necessariamente ridotta a tre dimensioni; lo spazio <i>R</i><sub>0</sub> è quadridimensionale e la struttura reale del paesaggio non è interamente visualizzabile. La figura mostra una sezione bidimensionale dello spazio con la tensione in terza dimensione.]</p><p>I nove punti scuri sono punti rappresentativi lasciati in quiete sul plateau, a monte del polo e a pari distanza da ${XOBJ}: seguono la (13), senza forzamento, sotto la pendenza della valle dell’oggetto, che per il polo è un gradiente esterno. Un punto è blu finché scende e verde quando risale: è il codice delle frecce, flusso in entrata e flusso in uscita. Gli anelli sottili attorno a ${XF} sono la mesh addensata: sono tanto più fitti quanto più alto è l’investimento. L’anello rosso c’è finché il deposito viscoso frena il transito: sbiadisce verso la soglia <i>n</i>* e sotto di essa scompare. Il terzo cursore è il profilo che la ritenzione imprime all’intorno del polo (§10.6.1): a zero la tensione vi è piatta, al valore della stampa l’intorno scende verso ${XF}. Nello stato «Una spinta uguale» i punti sono due: partono dai fondi di ${XOBJ} e di ${XF} con la stessa energia cinetica.</p>`,
    en: `<p>The surface is the landscape of the tension <i>τ</i>(<i>x</i>); the flat regions${FLAT[v].en} are at high tension. The satisfying object ${XOBJ} is a low and open valley: the proximity to satisfaction (small <i>τ</i>) attracts the investment, which can flow in and out (blue and green arrows) – this is the normal dynamics of the primary process. The pole of fixation ${XF} is not lower than ${XOBJ}: it is narrower. Its depression of <i>τ</i> is modest, but the metric contraction (denser mesh: enormous <i>Q</i>) amplifies according to eq. (10), ‖<b>F</b>‖<sub><i>g</i></sub> = <i>Q</i> ‖∇<sub>0</sub><i>τ</i>‖<sub>0</sub>, the force of every motion that passes through it under an external gradient – at the pole itself the tension is flat, and no force of its own attracts there (§A1.4) –, and viscosity seals the exit (red ring: <i>γ</i> → ∞): the investment enters and does not leave. The distinction between normal attraction and fixation is therefore not a difference of depth in the tension, but the crossing of the fold that breaks the constitutive relation (§A1.1), with the conformal contraction and the viscous block that follow from it: fixation is narrow without being low (§8.2). The amplification must however be understood where it takes place: under the constitutive relation the norm of the force depends on the contrast of the investment and not on its level, and is rigorously invariant when the investment is multiplied by a constant over the whole space (§8.4); at the pole of fixation that relation is broken, and it is there, and not everywhere, that the level counts again; and what counts there is the force of transit, not a pull, because at the pole the gradient of the tension is null (§A1.4): the attraction that is observed is the resultant of the retention. The figure draws what the two modalities of fixation have in common – beyond the fold it is the medium that retains (§10.5) – and not the barrier of the counter-investment, which in the caused modality stands at the edge of the neighbourhood of the pole and bars the translation without holding the point (§10.6.1): that is the raised rim of the book’s figure comparing primary and secondary repression. And around the point of fixation it gives the tension a regular profile, which is the case of the pole of finite order: where fixation is an essential singularity, the tension has no regular behaviour there at any scale (§18.2.2), and that case the figure does not draw. [The representation is necessarily reduced to three dimensions; the space <i>R</i><sub>0</sub> is four-dimensional and the real structure of the landscape cannot be entirely visualised. The figure shows a two-dimensional section of the space with the tension as third dimension.]</p><p>The nine dark dots are representative points released at rest on the plateau, upstream of the pole and at the same distance from ${XOBJ}: they follow eq. (13), without forcing, under the slope of the valley of the object, which for the pole is an external gradient. A point is blue as long as it descends and green when it climbs: it is the code of the arrows, inflow and outflow. The thin rings around ${XF} are the denser mesh: the higher the investment, the closer they lie. The red ring is there as long as the viscous deposit slows the transit: it fades towards the threshold <i>n</i>* and disappears below it. The third slider is the profile that retention imprints on the surroundings of the pole (§10.6.1): at zero the tension is flat there, at the value of the printed figure the surroundings slope towards ${XF}. In the state “The same push” the points are two: they start from the bottoms of ${XOBJ} and of ${XF} with the same kinetic energy.</p>`
  }),
  obsT: { it: 'Che cosa osservare', en: 'What to look for' },
  obs: [
    { it: `Premi ▶, o muovi il cursore del tempo. I cinque punti più vicini al polo scivolano nell’imbuto, entrano nell’anello rosso e vi si fermano: l’investimento entra e non esce. Gli altri quattro scendono nella valle di ${XOBJ} e vi oscillano, sempre meno, finché la viscosità basale non li posa sul fondo. Il fondo di ${XOBJ} sta a un decimo della tensione del plateau, quello di ${XF} a sei decimi: a trattenere non è la profondità.`,
      en: `Press ▶, or move the time slider. The five points nearest the pole slide into the funnel, enter the red ring and stop there: the investment enters and does not leave. The other four descend into the valley of ${XOBJ} and oscillate there, less and less, until the basal viscosity lays them on the bottom. The bottom of ${XOBJ} lies at one tenth of the tension of the plateau, that of ${XF} at six tenths: it is not depth that retains.` },
    { it: `Scegli «Una spinta uguale». Dei nove punti nessuno torna fuori dalla valle in cui è sceso, e per quelli di ${XOBJ} la ragione è soltanto che la viscosità consuma l’energia e non la restituisce (§9.2, eq. 18). Qui due punti fermi sui fondi ricevono la stessa energia cinetica, pari alla tensione del plateau. Quello di ${XOBJ} ha davanti una salita di 0,84 e la supera: esce dalla valle lungo la freccia verde e lascia la sezione. Quello di ${XF}, spinto verso l’oggetto, ne ha davanti una di 0,20 e non la supera: si allontana di 0,10, il deposito viscoso ne consuma lo slancio e la pendenza dell’imbuto lo riporta sul fondo. Porta l’esponente sotto la soglia, oppure il contrasto a uno, ed esce anche lui.`,
      en: `Pick “The same push”. None of the nine points comes back out of the valley it has gone down into, and for those of ${XOBJ} the only reason is that viscosity consumes energy and does not give it back (§9.2, eq. 18). Here two points at rest on the bottoms receive the same kinetic energy, equal to the tension of the plateau. The one of ${XOBJ} has a climb of 0.84 ahead and makes it: it leaves the valley along the green arrow and goes out of the section. The one of ${XF}, pushed towards the object, has a climb of 0.20 ahead and does not make it: it moves 0.10 away, the viscous deposit consumes its momentum and the slope of the funnel takes it back to the bottom. Take the exponent below the threshold, or the contrast to one, and it leaves too.` },
    { it: `Porta a zero l’abbassamento dell’intorno. Ora al polo la tensione è piatta e nessuna forza propria vi attrae: i punti non gli scorrono più incontro, e quelli che gli passano accanto ne sono deviati verso l’esterno, perché una metrica contratta devia le traiettorie in senso repulsivo (§A1.4). Il polo non attrae: trattiene ciò che lo attraversa, se il deposito viscoso basta a spegnerne lo slancio – con l’esponente 3 il punto centrale lo attraversa, con 5 vi resta. L’attrazione che si osserva con i valori della stampa è la risultante del trattenere, cioè il profilo che la ritenzione imprime all’intorno (§10.6.1).`,
      en: `Take the lowering of the surroundings to zero. Now at the pole the tension is flat and no force of its own attracts there: the points no longer flow towards it, and those that pass beside it are deflected outwards, because a contracted metric deflects trajectories repulsively (§A1.4). The pole does not attract: it retains what passes through it, if the viscous deposit is enough to quench its momentum – with the exponent 3 the central point goes through, with 5 it stays. The attraction observed with the values of the printed figure is the resultant of the retention, that is, the profile that retention imprints on the surroundings (§10.6.1).` },
    { it: `Riporta l’abbassamento al valore della stampa e scendi con l’esponente a 1,5, sotto la tacca <i>n</i>*. Il rapporto fra le velocità di transito, <i>Q</i><sup>2</sup>/<i>γ</i> al polo su <i>Q</i><sup>2</sup>/<i>γ</i> sul fondo, supera l’unità e l’anello rosso scompare: i punti attraversano l’imbuto di slancio e proseguono verso ${XOBJ}. Sotto la soglia il polo accelera il passaggio invece di trattenerlo: «l’oggetto respingerebbe la pulsione» (§A1.4). Con il contrasto a dieci la soglia vale 2,299, come nel libro.`,
      en: `Bring the lowering back to the value of the printed figure and take the exponent down to 1.5, below the mark <i>n</i>*. The ratio of the transit speeds, <i>Q</i><sup>2</sup>/<i>γ</i> at the pole over <i>Q</i><sup>2</sup>/<i>γ</i> on the background, exceeds one and the red ring disappears: the points shoot through the funnel and go on towards ${XOBJ}. Below the threshold the pole speeds up the passage instead of retaining it: “the object would repel the drive” (§A1.4). With the contrast at ten the threshold is 2.299, as in the book.` },
    { it: `Porta il contrasto a uno: l’investimento legato non ha attraversato la piega, ed è ovunque quello che la (12) prescrive. L’imbuto è rimasto lo stesso, ma ora è una valle qualunque, come ${XOBJ} in piccolo: i punti vi entrano, ne escono e proseguono. Fra attrazione normale e fissazione la differenza non è di profondità.`,
      en: `Take the contrast to one: the bound investment has not crossed the fold, and it is everywhere what eq. (12) prescribes. The funnel has stayed the same, but now it is an ordinary valley, like ${XOBJ} in miniature: the points go in, come out and go on. Between normal attraction and fixation the difference is not one of depth.` },
    { it: `Leggi la (10) al polo. Il gradiente è quello della valle dell’oggetto, lo stesso con la piega e senza; l’investimento no: con la piega la norma della forza di transito è <i>r</i> volte quella che la (12) darebbe, 4,84 invece di 0,447 con i valori della stampa.`,
      en: `Read eq. (10) at the pole. The gradient is that of the valley of the object, the same with and without the fold; the investment is not: with the fold the norm of the force of transit is <i>r</i> times what eq. (12) would give, 4.84 instead of 0.447 with the values of the printed figure.` },
    { it: `Muovi il contrasto e guarda gli anelli sottili: a uno sono equidistanti, e si addensano al centro man mano che l’investimento al polo cresce. È la contrazione metrica, <i>g</i> = <i>Q</i><sup>−2</sup> <i>g</i><sub>0</sub>.`,
      en: `Move the contrast and watch the thin rings: at one they are equally spaced, and they crowd towards the centre as the investment at the pole grows. This is the metric contraction, <i>g</i> = <i>Q</i><sup>−2</sup> <i>g</i><sub>0</sub>.` }
  ],
  notT: { it: 'Che cosa la figura non disegna', en: 'What the figure does not draw' },
  not: [
    { it: `La parola polo ha nel libro tre sensi (Appendice matematica 2, voce Polo). Questa figura disegna il polo dinamico del §10.5, quello che l’Appendice matematica 1 chiama ramo alto della piega, e lo calcola con il contrasto finito che il §A1.4 misura sul grafo: quasi undici volte il fondo. Le scritte <i>γ</i> → ∞ della stampa indicano il limite ideale di quel ramo (§8.5.2, §9.2); qui la viscosità al polo vale 254. Nell’idealizzazione continua l’investimento diverge, e alle due condizioni che la figura calcola – la piega e l’esponente sopra la soglia – si aggiunge la terza, la non integrabilità della viscosità lungo il cammino (§10.5): il punto è allora «irraggiungibile e inabbandonabile» (§21.5), avvicinato in tempo infinito e mai occupato. Qui i punti arrivano sul fondo dell’imbuto e vi si posano.`,
      en: `The word pole has three senses in the book (Mathematical Appendix 2, entry Pole). This figure draws the dynamic pole of §10.5, the one that Mathematical Appendix 1 calls the upper branch of the fold, and computes it with the finite contrast that §A1.4 measures on the graph: almost eleven times the background. The labels <i>γ</i> → ∞ of the printed figure indicate the ideal limit of that branch (§8.5.2, §9.2); here the viscosity at the pole is 254. In the continuous idealisation the investment diverges, and to the two conditions that the figure computes – the fold and the exponent above the threshold – a third is added, the non-integrability of the viscosity along the path (§10.5): the point is then “unreachable and unleavable” (§21.5), approached in infinite time and never occupied. Here the points arrive at the bottom of the funnel and settle there.` },
    { it: `La fissazione può essere un polo di ordine finito oppure, alle due precocità, assoluta e relativa, una singolarità essenziale (§18.2.2). La distinzione appartiene alla funzione <i>W</i> del capitolo 18 e si legge sulla sua parte principale, che ha un numero finito di termini nel primo caso e infiniti nel secondo. Attorno a ${XF} la figura disegna una tensione dal profilo regolare, ed è ciò che il §18.2.2 dice del polo: «Attorno a ${XF} la funzione <i>τ</i>(<i>x</i>) ha un comportamento regolare». Della singolarità essenziale dice che la tensione «non ha un comportamento regolare a nessuna scala»: quel caso la figura non lo disegna. La definizione – l’investimento legato rimasto oltre la piega – e le condizioni del trattenere valgono invece in entrambe le modalità della fissazione (§A1.1, §21.5).`,
      en: `Fixation can be a pole of finite order or, at the two precocities, absolute and relative, an essential singularity (§18.2.2). The distinction belongs to the function <i>W</i> of chapter 18 and is read on its principal part, which has a finite number of terms in the first case and infinitely many in the second. Around ${XF} the figure draws a tension with a regular profile, which is what §18.2.2 says of the pole: “Around ${XF} the function <i>τ</i>(<i>x</i>) has a regular behaviour”. Of the essential singularity it says that the tension “has no regular behaviour at any scale”: that case the figure does not draw. The definition – the bound investment left beyond the fold – and the conditions of retention hold instead in both modalities of fixation (§A1.1, §21.5).` },
    { it: `L’anello rosso è il blocco viscoso: una proprietà del mezzo, che al sistema non costa nulla (§8.4, §10.6.1). Non è la barriera del controinvestimento, che nella modalità causata sta al bordo dell’intorno del polo come una cresta di tensione (§10.6.1; nella Figura 25 è il bordo rialzato) e che questa figura non disegna: quella barriera causa l’attraversamento della piega e sbarra la traduzione, «ma non tiene il punto» (§A1.4). Oltre la piega a trattenere è il mezzo, nella modalità causata come nel ramo paranoide della spontanea (§10.5); nel ramo schizofrenico il mezzo non trattiene affatto e nessun polo si forma.`,
      en: `The red ring is the viscous block: a property of the medium, which costs the system nothing (§8.4, §10.6.1). It is not the barrier of the counter-investment, which in the caused modality stands at the edge of the neighbourhood of the pole as a crest of tension (§10.6.1; in the book’s figure comparing primary and secondary repression it is the raised rim) and which this figure does not draw: that barrier causes the crossing of the fold and bars the translation, “but does not hold the point” (§A1.4). Beyond the fold it is the medium that retains, in the caused modality as in the paranoid branch of the spontaneous one (§10.5); in the schizophrenic branch the medium does not retain at all and no pole forms.` },
    { it: `«L’investimento entra e non esce» va inteso di questa sezione e del sigillo viscoso: l’investimento già depositato non può spostarsi (§8.4), e per la dinamica spontanea la fissazione è irreversibile, perché per uscirne il legato «dovrebbe risalire la piega» (§9.2, §A1.1). Le vie che il libro descrive passano altrove. Nella fissazione psicotica è la scarica regrediente: l’investimento «entra dal versante interno ed esce da quello esterno», presentandosi come percezione, mentre il pozzo resta carico (§14.5.1). Nella nevrosi sono la pressione verso la traduzione lungo la fibra sbarrata (§10.6.5), il ritorno del rimosso per un cammino che aggira il polo (§10.6.3, §18.2.3) e la ripetizione nel transfert, che lascia invariato il deposito (§16.3).`,
      en: `“The investment enters and does not leave” is to be understood of this section and of the viscous seal: the investment already deposited cannot move (§8.4), and for the spontaneous dynamics fixation is irreversible, because to get out the bound investment “would have to climb back over the fold” (§9.2, §A1.1). The ways that the book describes pass elsewhere. In psychotic fixation it is the regredient discharge: the investment “enters from the internal side and leaves from the external one”, presenting itself as perception, while the well stays loaded (§14.5.1). In neurosis they are the pressure towards translation along the barred fibre (§10.6.5), the return of the repressed by a path that goes round the pole (§10.6.3, §18.2.3) and repetition in the transference, which leaves the deposit unchanged (§16.3).` },
    { it: `Portare il contrasto a uno toglie il deposito. Nel libro il deposito di una fissazione si scioglie con il lavoro analitico, in due atti – togliere il controinvestimento e costruire le vie di deflusso (§19.3.5) –, e quando la singolarità è un polo: la parte principale si esaurisce in un numero finito di passi e il punto torna regolare (§18.7). Quando è essenziale il deposito resta intero, e la guarigione consiste nell’aggirarla: nessuna geodetica accessibile entra più nella palla attorno al punto (§18.7.4, eq. 57). Del nucleo psicotico, quiescente, il libro dice che «nulla può uscirne» (§19.3.5).`,
      en: `Taking the contrast to one removes the deposit. In the book the deposit of a fixation is dissolved by analytic work, in two acts – removing the counter-investment and building the outflow paths (§19.3.5) –, and when the singularity is a pole: the principal part is exhausted in a finite number of steps and the point becomes regular again (§18.7). When it is essential the deposit stays whole, and healing consists in going round it: no accessible geodesic enters the ball around the point any more (§18.7.4, eq. 57). Of the psychotic nucleus, which is quiescent, the book says that “nothing can come out of it” (§19.3.5).` },
    { it: `In questa figura ${XOBJ} è calcolato sul ramo normale, dove la (12) vale: è l’«attrazione normale» della didascalia. Il primo oggetto, che l’Appendice matematica 1 costituisce facendo attraversare la piega all’investimento legato, sta invece sul ramo del polo: «il primo oggetto e il polo di fissazione sono formalmente lo stesso ramo» (§A1.2).`,
      en: `In this figure ${XOBJ} is computed on the normal branch, where eq. (12) holds: it is the “normal attraction” of the caption. The first object, which Mathematical Appendix 1 constitutes by making the bound investment cross the fold, stands instead on the branch of the pole: “the first object and the pole of fixation are formally the same branch” (§A1.2).` }
  ],
  valid: {
    it: `Dal libro vengono le equazioni (10), (12), (13) e (22), il valore <i>ε</i> = 10<sup>−3</sup>, la piega del §A1.1 con la sua taratura – alla tensione 2,601 le radici 0,232, 1,336 e 2,511, cioè un contrasto di 10,82 fra polo e fondo –, il deposito viscoso come potenza dell’investimento legato, la soglia <i>n</i>* e l’esponente 3 della corsa della Figura 73 (§A1.7). Dalla figura a stampa, misurati sull’immagine, vengono il punto di vista, la posizione e la larghezza della valle e dell’imbuto, il raggio dell’anello rosso e la profondità dell’imbuto, 0,33, poco più di un terzo di quella della valle. Sono scelte di questa figura: la forma a campana della valle e del polo; il fondo di ${XOBJ} a un decimo del plateau, come nella Figura 16; una sola campana per il polo, su cui stanno insieme l’investimento oltre la piega e l’abbassamento della tensione; la viscosità costituzionale <i>γ</i><sub>0</sub> = 0,2, piccola perché il moto abbia inerzia – un fondo molto viscoso «fissa con facilità ma differenzia male» (§A1.4), e ogni depressione vi tratterrebbe, con la piega o senza –, e il deposito sul fondo preso uguale a essa, come nella taratura con cui il §A1.4 calcola la soglia; le nove partenze in quiete, su un arco a distanza uno da ${XOBJ}, a passi di sei gradi e mezzo; nella prova della spinta, l’energia cinetica data ai due punti, quella della (17) al §9.2, uguale alla tensione del plateau, e le direzioni – quello di ${XOBJ} verso la punta della freccia verde della stampa, quello di ${XF} verso l’oggetto, dove la pendenza della valle lo aiuterebbe a uscire –; il moto senza il termine di forzamento della (13); la regola degli anelli sottili, fitti in proporzione all’investimento (nella stampa sono equidistanti); l’anello rosso che sbiadisce verso la soglia; il colore dei punti. L’abbassamento dell’intorno è posto a mano dal terzo cursore e non dedotto: nel libro è il profilo che la ritenzione imprime all’intorno propagandosi nel grafo di contiguità (§10.6.1, §A1.3). La soglia <i>n</i>* confronta le velocità di regime al polo e sul fondo, e vale per il transito sovrasmorzato; qui la viscosità basale è piccola e i punti hanno inerzia, sicché per fermarli il deposito deve anche spegnerne lo slancio: con la tensione piatta il punto centrale resta al polo soltanto da <i>n</i> = 3,87; con l’imbuto della stampa vi resta già da <i>n</i> = 1,87, sotto la soglia, perché a trattenerlo, spento lo slancio, basta la pendenza dell’imbuto. La spinta della seconda prova è una condizione iniziale, come le perturbazioni del §9.2, e non un termine della (13); non è la spinta del rimosso verso la coscienza, che corre lungo la fibra sopra ${XF} e in questa sezione della base non si vede (§10.6.1). Con il contrasto finito il trattenere ha una misura: per lasciare la sezione al punto di ${XOBJ} serve una spinta di 0,94, poco più della salita; a quello di ${XF} ne serve una di 1,39 con l’esponente 3, quasi sette volte la salita, di 7,1 con 3,5 e di 52 con 4. Il riquadro porta, come nella stampa, la riga della (10) e la chiusa della didascalia; con la scritta di ${XOBJ} è spostato per far posto agli assi. La vista è quella della stampa, nella resa di Mathematica, con la superficie del colore delle altre figure tridimensionali; nella stampa le regioni piatte sono azzurro chiaro, e la didascalia del libro lo dice. Le tracce dei punti restano visibili anche dove la superficie le nasconderebbe.`,
    en: `From the book come equations (10), (12), (13) and (22), the value <i>ε</i> = 10<sup>−3</sup>, the fold of §A1.1 with its calibration – at the tension 2.601 the roots 0.232, 1.336 and 2.511, that is a contrast of 10.82 between pole and background –, the viscous deposit as a power of the bound investment, the threshold <i>n</i>* and the exponent 3 of the run of the book’s figure on the full dynamics (§A1.7). From the printed figure, measured on the image, come the viewpoint, the position and the width of the valley and of the funnel, the radius of the red ring and the depth of the funnel, 0.33, a little more than a third of that of the valley. Choices of this figure are: the bell shape of the valley and of the pole; the bottom of ${XOBJ} at one tenth of the plateau, as in the figure of the secondary valleys; a single bell for the pole, carrying both the investment beyond the fold and the lowering of the tension; the constitutional viscosity <i>γ</i><sub>0</sub> = 0.2, small so that the motion has inertia – a very viscous background “fixes easily but differentiates poorly” (§A1.4), and every depression would retain there, with or without the fold –, and the deposit on the background taken equal to it, as in the calibration with which §A1.4 computes the threshold; the nine starts at rest, on an arc at distance one from ${XOBJ}, six and a half degrees apart; in the push test, the kinetic energy given to the two points, that of eq. (17) in §9.2, equal to the tension of the plateau, and the directions – the one of ${XOBJ} towards the tip of the green arrow of the printed figure, the one of ${XF} towards the object, where the slope of the valley would help it out –; the motion without the forcing term of eq. (13); the rule of the thin rings, dense in proportion to the investment (in the printed figure they are equally spaced); the red ring fading towards the threshold; the colour of the points. The lowering of the surroundings is set by hand with the third slider and not derived: in the book it is the profile that retention imprints on the surroundings as it propagates through the contiguity graph (§10.6.1, §A1.3). The threshold <i>n</i>* compares the steady transit speeds at the pole and on the background, and holds for the overdamped transit; here the basal viscosity is small and the points have inertia, so that to stop them the deposit must also quench their momentum: with flat tension the central point stays at the pole only from <i>n</i> = 3.87; with the funnel of the printed figure it stays already from <i>n</i> = 1.87, below the threshold, because once its momentum is quenched the slope of the funnel is enough to hold it. The push of the second test is an initial condition, like the perturbations of §9.2, and not a term of eq. (13); it is not the push of the repressed towards consciousness, which runs along the fibre above ${XF} and cannot be seen in this section of the base (§10.6.1). With a finite contrast retention has a measure: to leave the section the point of ${XOBJ} needs a push of 0.94, a little more than the climb; the one of ${XF} needs 1.39 with the exponent 3, almost seven times the climb, 7.1 with 3.5 and 52 with 4. The box carries, as in the printed figure, the line of eq. (10) and the closing words of the caption; together with the label of ${XOBJ} it is moved to make room for the axes. The view is that of the printed figure, in the Mathematica rendering, with the surface in the colour of the other three-dimensional figures; in the printed figure the flat regions are light blue, and the book’s caption says so. The tracks of the points remain visible even where the surface would hide them.`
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
  two: { it: 'i due punti', en: 'the two points' },
  dist: { it: 'dal fondo', en: 'from the bottom' },
  at: { it: 'a', en: 'at' },
  gone: { it: 'è uscito dalla sezione', en: 'has left the section' },
  most: { it: ', al più', en: ', at most' },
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
      <h3 data-k="notT"></h3>
      <ul data-k="not"></ul>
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

  let view = null, built = '', builtRings = '', mKey = '', MO = null, tracks = [], playBtn = null, seal = 1, fadeA = 1, lastPr = 'discesa';
  const F = new Float64Array(8);
  // il moto per i valori correnti dei cursori, e le tracce dei punti per il disegno. Le prove sono due: i nove punti
  // lasciati in quiete a monte del polo, e i due punti spinti dai fondi con la stessa energia cinetica
  const pushing = V => V.pr === 'spinta';
  const mo = V => {
    const k = `${V.pr}|${V.r}|${V.n}|${V.d}`;
    if (k !== mKey) {
      mKey = k;
      const P = { r: V.r, n: V.n, d: V.d };
      if (pushing(V)) {
        const q = M.pushed(P);
        MO = { push: true, T: q.T, N: 2, at: (i, t) => q.at(i, t), q };
      } else {
        const q = M.motion(P);
        MO = { push: false, T: q.T, N: 2 * q.K + 1, K: q.K, at: (i, t) => q.at(i - q.K, t), q };
      }
      tracks = [];
      for (let j = 0; j < MO.N; j++) {
        const pts = [], m = 1200;
        let lx = 9, ly = 9;
        for (let i = 0; i <= m; i++) {
          const t = MO.T * i / m, s = MO.at(j, t);
          if (Math.hypot(s.x - lx, s.y - ly) > 0.004 || i === m) { pts.push(t, s.x, s.y, s.tau); lx = s.x; ly = s.y; }
          if (s.gone) break;
        }
        tracks.push(pts);
      }
    }
    return MO;
  };
  const tMax = V => (pushing(V) ? M.T_PUSH : M.T_END);
  const run = mm => mm.play('t', { speed: pushing(mm.vals) ? M.T_PUSH / PLAY_PUSH : M.T_END / PLAY });
  const BOOK_SET = { ...M.BOOK, pr: 'discesa' };

  const ST = {
    book: { label: { it: 'Figura del libro', en: 'The book’s figure' }, set: { ...BOOK_SET },
      note: { it: `I nove punti scuri, a monte del polo, sono in quiete: premi ▶. Le frecce sono quelle della stampa: in blu il flusso in entrata, in verde il flusso in uscita, possibile soltanto per ${XOBJ}.`,
        en: `The nine dark dots, upstream of the pole, are at rest: press ▶. The arrows are those of the printed figure: in blue the inflow, in green the outflow, possible only for ${XOBJ}.` } },
    hold: { label: { it: 'Entra e non esce', en: 'In and never out' }, set: { ...BOOK_SET }, duration: 600, after: run,
      note: { it: `Con i valori del libro. I cinque punti che entrano nell’anello rosso vi restano: li ferma il deposito viscoso dell’investimento rimasto oltre la piega. Gli altri scendono nella valle di ${XOBJ} e vi oscillano fino a posarsi.`,
        en: `With the book’s values. The five points that enter the red ring stay there: they are stopped by the viscous deposit of the investment left beyond the fold. The others go down into the valley of ${XOBJ} and oscillate there until they settle.` } },
    flat: { label: { it: 'Polo piatto', en: 'Flat pole' }, set: { ...BOOK_SET, n: 5, d: 0 }, duration: 600, after: run,
      note: { it: 'Senza l’abbassamento dell’intorno, e con l’esponente a 5. Al polo la tensione è piatta e nessuna forza propria vi attrae (§A1.4): vi resta soltanto ciò che lo attraversa, e i punti che lo sfiorano sono deviati verso l’esterno.',
        en: 'Without the lowering of the surroundings, and with the exponent at 5. At the pole the tension is flat and no force of its own attracts there (§A1.4): only what passes through it stays, and the points that graze it are deflected outwards.' } },
    below: { label: { it: 'Sotto la soglia', en: 'Below the threshold' }, set: { ...BOOK_SET, n: 1.5 }, duration: 600, after: run,
      note: { it: `Con l’esponente a 1,5, sotto <i>n</i>*. Al polo <i>Q</i><sup>2</sup>/<i>γ</i> è più alto che sul fondo: il polo accelera il transito invece di trattenerlo, e l’anello rosso non c’è. I punti attraversano l’imbuto di slancio e proseguono verso ${XOBJ} (§A1.4).`,
        en: `With the exponent at 1.5, below <i>n</i>*. At the pole <i>Q</i><sup>2</sup>/<i>γ</i> is higher than on the background: the pole speeds up the transit instead of retaining it, and there is no red ring. The points shoot through the funnel and go on towards ${XOBJ} (§A1.4).` } },
    nofold: { label: { it: 'Senza piega', en: 'Without the fold' }, set: { ...BOOK_SET, r: 1 }, duration: 600, after: run,
      note: { it: 'Con il contrasto a uno: l’investimento legato non ha attraversato la piega. Lo stesso imbuto è allora una valle qualunque: i punti vi entrano, ne escono e proseguono. La differenza fra attrazione normale e fissazione non è di profondità (§A1.1).',
        en: 'With the contrast at one: the bound investment has not crossed the fold. The same funnel is then an ordinary valley: the points go in, come out and go on. The difference between normal attraction and fixation is not one of depth (§A1.1).' } },
    push: { label: { it: 'Una spinta uguale', en: 'The same push' }, set: { ...BOOK_SET, pr: 'spinta' }, duration: 600, after: run,
      note: { it: `Due punti fermi sui fondi di ${XOBJ} e di ${XF} ricevono la stessa energia cinetica, pari alla tensione del plateau. Quello di ${XOBJ} esce dalla valle lungo la freccia verde e lascia la sezione; quello di ${XF}, spinto verso l’oggetto, si allontana di 0,10 e torna sul fondo: lo trattiene il deposito viscoso, non la profondità (§8.4).`,
        en: `Two points at rest on the bottoms of ${XOBJ} and of ${XF} receive the same kinetic energy, equal to the tension of the plateau. The one of ${XOBJ} leaves the valley along the green arrow and goes out of the section; the one of ${XF}, pushed towards the object, moves 0.10 away and returns to the bottom: what holds it is the viscous deposit, not the depth (§8.4).` } }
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
      { id: 't', sym: 't', name: { it: 'tempo', en: 'time' }, min: 0, max: M.T_END, maxOf: tMax, once: true, view: true, value: M.BOOK.t, color: CUR[variant].t }
    ],
    setters: [
      { id: 'pr', label: { it: 'prova', en: 'test' }, value: 'discesa',
        options: [{ v: 'discesa', label: { it: 'nove punti in quiete', en: 'nine points at rest' } }, { v: 'spinta', label: { it: 'due punti spinti', en: 'two points pushed' } }] }
    ],
    checks: [
      { id: 'trk', label: { it: 'tracce', en: 'tracks' }, value: true, view: true },
      { id: 'lab', label: LBL.labels, value: true, view: true }
    ],
    states: [ST.book, ST.hold, ST.push, ST.flat, ST.below, ST.nofold],
    equations: [
      { key: 'norma', cls: 'yellow', tag: '(10)' },
      { key: 'inv', tag: { it: '(12); al polo è rotta del fattore <i>r</i> (§A1.1, §A1.4)', en: '(12); at the pole it is broken by the factor <i>r</i> (§A1.1, §A1.4)' } },
      { key: 'visc', cls: 'violet', tag: { it: '(22), con il deposito del §A1.4', en: '(22), with the deposit of §A1.4' } },
      { key: 'moto', cls: 'blue', tag: { it: '(13), senza forzamento', en: '(13), without forcing' } },
      { key: 'soglia', tag: { it: 'il transito al polo rispetto al fondo (pedice 0) e la soglia sull’esponente (§A1.4); <i>a</i> è il deposito sul fondo', en: 'the transit at the pole relative to the background (subscript 0) and the threshold on the exponent (§A1.4); <i>a</i> is the deposit on the background' } }
    ],
    readouts: [
      { id: 'cnt', label: T.pts },
      { id: 'two', label: T.two },
      { id: 'Q', eq: 'ro_Q' },
      { id: 'g', eq: 'ro_g', cls: 'violet' },
      { id: 'F', eq: 'ro_F', cls: 'yellow' },
      { id: 'ratio', eq: 'ro_ratio', cls: '' }
    ],
    tools: [
      { icon: 'play', title: T.play, toggle: true, onClick: mm => { if (mm.anims.t) { mm.stop('t'); return false; } if (mm.vals.t >= tMax(mm.vals) - 1e-9) mm.viewSet({ t: 0 }); run(mm); return true; } },
      { icon: 'top', title: T.top, onClick: () => { view.viewTop(); return false; } },
      { icon: 'rotate', title: T.rot, toggle: true, onClick: () => { view.auto = !view.auto; return view.auto; } }
    ],
    save: () => view.exportPNG(3),
    file: 'attrazione-fissazione.png',
    onChange: V => update(V),
    onReset: () => view.viewDefault(700)
  });
  playBtn = m.ui.tools.find(([t]) => t.icon === 'play')[1];
  const roBox = id => m.roEls.find(x => x.r.id === id).b;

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
    // cambiata la prova a mano, il moto riparte da capo (uno stato notevole porta già il tempo a zero)
    if (V.pr !== lastPr) { lastPr = V.pr; if (!m.tw) { delete m.anims.t; V.t = 0; m.queue(); } }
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
    // --- i punti: scuri in quiete, blu in discesa, verdi in risalita; un punto uscito dalla sezione non si disegna più
    const now = [];
    for (let i = 0; i < NPT; i++) {
      const s = i < mot.N ? mot.at(i, V.t) : null;
      if (s) now.push(s);
      if (!s || s.gone) { view.show('pt' + i, false); continue; }
      view.sphere('pt' + i, [s.x, s.y, s.tau], { r: small ? 0.027 : 0.021, color: !(V.t > 0) || s.speed < 0.012 ? REST : s.dtau < 0 ? BLUE : GREEN, glow: 0.3, ghost: 0.45, ghostOrder: 22 });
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
    const a = M.atPole(P), ratio = M.transitRatio(V.r, V.n), ns = M.nStar(V.r), c = mot.push ? null : mot.q.count(V.t);
    roBox('cnt').style.display = mot.push ? 'none' : '';
    roBox('two').style.display = mot.push ? '' : 'none';
    if (mot.push) {
      const one = (name, i) => (now[i].gone ? `${name} ${GREY(tr(T.gone))}`
        : `${name} ${GREY(tr(T.at))} ${fmt(now[i].dist, 2)} ${GREY(tr(T.dist))}${mot.q.exit[i] === null ? `${GREY(tr(T.most))} ${fmt(mot.q.far[i].d, 2)}` : ''}`);
      m.readout('two', `${one(XOBJ, 0)} &nbsp;·&nbsp; ${one(XF, 1)}`);
    } else m.readout('cnt', `${c.ring} ${GREY(tr(T.inRing))} &nbsp;·&nbsp; ${c.valley} ${GREY(tr(T.inValley))}`);
    m.readout('Q', `${fmtSig(a.Q, 3)} &nbsp; ${GREY(`${tr(T.would)} ${fmtSig(a.Q12, 3)}`)}`);
    m.readout('g', `${fmtSig(a.gamma, 3)} &nbsp; ${GREY(`${tr(T.onBg)} ${fmt(M.G0 + M.A_DEP, 1)}`)}`);
    m.readout('F', `${fmtSig(a.force, 3)} &nbsp; ${GREY(`${tr(T.noFold)} ${fmtSig(a.force12, 3)}`)}`);
    m.readout('ratio', `${fmtSig(ratio, 3)} &nbsp; ${GREY(`${tr(T.thr)} ${fmt(ns, 3)}`)}`);
    playBtn.setAttribute('aria-pressed', String(!!m.anims.t));
    // per le prove automatiche
    Object.assign(g3.dataset, { t: V.t.toFixed(4), pr: V.pr, seal: seal.toFixed(3), nstar: ns.toFixed(4), ratio: ratio.toPrecision(5),
      q: a.Q.toPrecision(6), gamma: a.gamma.toPrecision(6), force: a.force.toPrecision(6), arrows: fadeA.toFixed(2), playing: String(!!m.anims.t), steps: mot.q.steps.join(',') });
    for (const k of mot.push ? ['ring', 'valley', 'x0', 'y0', 'x4', 'y4'] : ['d0', 'd1', 'gone0', 'gone1', 'far0', 'far1', 'exit0', 'exit1']) delete g3.dataset[k];
    if (mot.push) {
      Object.assign(g3.dataset, { d0: now[0].dist.toFixed(4), d1: now[1].dist.toFixed(4), gone0: String(now[0].gone), gone1: String(now[1].gone),
        far0: mot.q.far[0].d.toFixed(4), far1: mot.q.far[1].d.toFixed(4), exit0: String(mot.q.exit[0]), exit1: String(mot.q.exit[1]) });
    } else {
      const s0 = now[mot.K], s4 = now[2 * mot.K];
      Object.assign(g3.dataset, { ring: String(c.ring), valley: String(c.valley), x0: s0.x.toFixed(5), y0: s0.y.toFixed(5), x4: s4.x.toFixed(5), y4: s4.y.toFixed(5) });
    }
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
    // l'intero cammino in tinta tenue, e l'ultimo tratto più scuro; di un punto uscito dalla sezione resta scuro tutto
    tracks.forEach((pts, i) => {
      const s = MO.at(i, V.t), end = P3(s.x, s.y, s.tau), old = [], recent = [], t1 = s.gone ? -1 : V.t - TAIL;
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
      // un punto uscito dalla sezione lascia sul bordo una punta di freccia, nel verso in cui se n'è andato
      if (s.gone) {
        const back = P3(s.x - 0.05 * s.vx / Math.hypot(s.vx, s.vy), s.y - 0.05 * s.vy / Math.hypot(s.vx, s.vy), s.tau), a = Math.atan2(end[1] - back[1], end[0] - back[0]), L = view.w < 520 ? 9 : 12;
        ctx.fillStyle = GREEN;
        ctx.beginPath();
        ctx.moveTo(end[0] + 0.45 * L * Math.cos(a), end[1] + 0.45 * L * Math.sin(a));
        ctx.lineTo(end[0] - L * Math.cos(a - 0.42), end[1] - L * Math.sin(a - 0.42));
        ctx.lineTo(end[0] - L * Math.cos(a + 0.42), end[1] - L * Math.sin(a + 0.42));
        ctx.closePath();
        ctx.fill();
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
