// Figura dinamica «sombrero» — libro: Figura 23 (§10.1), §13.3.2–13.3.3, Figura 37 B (§13.5).
// Il sombrero dà la struttura: una valle di minimi equivalenti, una direzione piatta, una che costa.
// Nel modello il modo di Goldstone è il flusso della coscienza: la selezione scorre per passi discreti,
// con l'intervallo della (37); sotto la soglia nessun istante è selezionato.
import { Manipulate, tr, fmt, onLang, I18N } from '../../assets/ffm-ui.js';
import { View3D } from '../../assets/ffm-3d.js';
import { Plot2D, drawRich, sizeCanvas } from '../../assets/ffm-2d.js';
import { CMAPS, MMA, BOOK, rgba } from '../../assets/ffm-colors.js';
import EQ from './equations.js';
import * as M from './model.js';

const DEG = Math.PI / 180;
const RANGE = { x: [-1.6, 1.6], y: [-1.6, 1.6], z: [-1.9, 0.6] };
const ZTOP = 0.5, RDOM = 1.6;
const SURF_A = [0.98, 0.8, 0.56];
const GOLD = '#c99700', GOLDL = '#dba600', VALLEY = '#e08a00', EQC = '#a85a00', BLUE = '#1565c0';
const STEP_DEG = 360 / M.NOTCH;
const U = 0.16;         // secondi di animazione per unità di tempo del modello
const TWIN = 64;        // finestra temporale della striscia
const SPAN = 48;        // passi visibili sull'asse dello scorrimento
const TFALL = 56;       // durata della discesa di riferimento
const HOLD = 7;         // sosta sulla soglia, a campionamento fermo, prima del salto nel sonno
const WAKE_JUMP = 7;    // al risveglio la selezione cade su un altro punto della valle
const KREL = 0.6;       // prontezza con cui lo stato, fuori dalla valle, torna giù
const HIGH = [0.45, -0.84, 2.25];   // vista alta: tutta la valle resta in vista mentre la selezione scorre
const Pv = V => ({ mu: V.mu, la: V.la });
const ease = u => (u < 0.5 ? 2 * u * u : 1 - ((-2 * u + 2) ** 2) / 2);
const wrap = a => ((a % 360) + 360) % 360;

const T = {
  title: { it: 'Il potenziale a sombrero e il modo di Goldstone: il flusso della coscienza', en: 'The sombrero potential and the Goldstone mode: the flow of consciousness' },
  ref: { it: 'Nel libro: Figura 23 (§10.1) e Figura 37 B (§13.5); il campionamento ai §13.3.2 e §13.3.3', en: 'In the book: §10.1, §13.3.2–13.3.3 and §13.5' },
  intro: { it: 'Premi «scorre», oppure scegli uno stato notevole. Lo stato si può trascinare sulla mappa.', en: 'Press “running”, or pick a notable state. The state can be dragged on the map.' },
  caption: {
    it: '<p>Il potenziale <i>V</i>(<i>φ</i>) = −<i>μ</i><sup>2</sup>|<i>φ</i>|<sup>2</sup> + <i>λ</i>|<i>φ</i>|<sup>4</sup>. Il cocuzzolo centrale è il falso vuoto, un massimo instabile; la valle circolare contiene tutti i minimi; le pareti esterne risalgono. Le leggi sono simmetriche per rotazione attorno all’asse verticale: nessuna direzione angolare è privilegiata. La sfera rossa è lo stato selezionato, un punto della valle che rompe la simmetria. Lo spostamento lungo la valle (freccia dorata) è il modo di Goldstone: il potenziale non cambia, e nessuna forza di richiamo si oppone. Lo spostamento radiale (freccia scura) costa energia: il potenziale sale, il sistema resiste.</p><p>Nel modello la traslazione temporale rotta per selezione di vuoto ha questa struttura, con una differenza: l’adesso è selezionato tra infiniti istanti equivalenti, ma l’oggetto che rompe la simmetria è la storia delle selezioni, e la famiglia delle configurazioni equivalenti è la retta delle storie traslate, non una valle circolare. Il cerchio è esatto a passo costante soltanto: è l’idealizzazione. Il flusso della coscienza è il modo di Goldstone: lo scorrimento della selezione lungo quella retta, per passi discreti scanditi dal campionamento, con l’intervallo che la (37) lega all’investimento della coscienza. Nullo è il dislivello e non la spesa: ogni passo paga il suo lavoro contro la viscosità, ed è la vigilanza del §13.3.3. Sotto la soglia <i>Q</i><sub>critico</sub> il campionamento non ha luogo: la selezione si disperde, tutti gli istanti tornano equivalenti e il modo è assente.</p><p>Sotto la superficie, a sinistra, lo scorrimento <i>θ</i> della selezione nel tempo fisico <i>t</i>, con gli istanti di campionamento; a destra <i>V</i>(<i>θ</i>), che è costante. Qui <i>V</i> è il funzionale sulle storie del §13.5, non la tensione.</p>',
    en: '<p>The potential <i>V</i>(<i>φ</i>) = −<i>μ</i><sup>2</sup>|<i>φ</i>|<sup>2</sup> + <i>λ</i>|<i>φ</i>|<sup>4</sup>. The central peak is the false vacuum, an unstable maximum; the circular valley contains all the minima; the outer walls rise again. The laws are symmetric under rotation about the vertical axis: no angular direction is privileged. The red sphere is the selected state, a point of the valley that breaks the symmetry. Displacement along the valley (golden arrow) is the Goldstone mode: the potential does not change, and no restoring force opposes it. Radial displacement (dark arrow) costs energy: the potential rises, the system resists.</p><p>In the model, time translation broken by vacuum selection has this structure, with one difference: the now is selected among infinitely many equivalent instants, but the object that breaks the symmetry is the history of the selections, and the family of equivalent configurations is the line of translated histories, not a circular valley. The circle is exact at constant step only: it is the idealisation. The flow of consciousness is the Goldstone mode: the sliding of the selection along that line, in discrete steps paced by the sampling, with the interval that eq. (37) ties to the investment of consciousness. What vanishes is the difference in level, not the expense: each step pays its work against viscosity, which is the vigilance of §13.3.3. Below the threshold <i>Q</i><sub>critico</sub> no sampling takes place: the selection disperses, all instants are equivalent again and the mode is absent.</p><p>Below the surface, on the left, the sliding <i>θ</i> of the selection in physical time <i>t</i>, with the sampling instants; on the right <i>V</i>(<i>θ</i>), which is constant. Here <i>V</i> is the functional on histories of §13.5, not the tension.</p>'
  },
  obsT: { it: 'Che cosa osservare', en: 'What to look for' },
  obs: [
    { it: 'Premi «scorre». Lo stato avanza lungo la valle a scatti, ciascuno di ampiezza e durata fisse; a ogni passo Δ<i>V</i> resta zero, e il lavoro viscoso pagato cresce di <i>w</i>, il lavoro di un passo.', en: 'Press “running”. The state advances along the valley in jumps, each of fixed amplitude and duration; at every step Δ<i>V</i> stays at zero, and the viscous work paid grows by <i>w</i>, the work of one step.' },
    { it: 'Abbassa <i>Q</i><sub>Cs</sub> verso la soglia: i passi si diradano, e alla soglia non ne viene più nessuno. Nessun dislivello ferma il flusso: a fermarlo è soltanto il venir meno dell’investimento.', en: 'Lower <i>Q</i><sub>Cs</sub> towards the threshold: the steps thin out, and at the threshold none follows. No difference in level stops the flow: only the failing of the investment does.' },
    { it: 'Confronta «Addormentamento» e «Risveglio». L’ultimo intervallo prima del sonno diverge; il primo della veglia è finito, perché il risveglio è un salto che atterra lontano dalla soglia.', en: 'Compare “Falling asleep” and “Waking”. The last interval before sleep diverges; the first of waking is finite, because waking is a jump that lands far from the threshold.' },
    { it: 'Durante «Addormentamento» guarda le due letture viola: i campionamenti che restano sono 1/(2<i>δ</i>), dove <i>δ</i> è la deriva del passo; quando l’intervallo è raddoppiato, tre quarti della discesa sono già alle spalle (§13.3.2).', en: 'During “Falling asleep” watch the two violet readouts: the samplings left are 1/(2<i>δ</i>), where <i>δ</i> is the drift of the step; when the interval has doubled, three quarters of the descent are already behind (§13.3.2).' },
    { it: 'Trascina lo stato sulla mappa. Lungo la valle resta dove lo lasci: ogni punto vale l’altro. Verso l’esterno Δ<i>V</i> cresce, e rilasciato torna nella valle.', en: 'Drag the state on the map. Along the valley it stays where you leave it: every point is as good as another. Outwards Δ<i>V</i> grows, and once released it returns to the valley.' },
    { it: 'Muovi <i>μ</i> e <i>λ</i>: la valle cambia raggio e profondità, ma resta un cerchio di minimi equivalenti.', en: 'Move <i>μ</i> and <i>λ</i>: the valley changes radius and depth, but remains a circle of equivalent minima.' }
  ],
  valid: {
    it: 'La (37) è una proporzionalità, e vale sopra la soglia soltanto: qui <i>Q</i><sub>Cs</sub> è misurato in unità di <i>Q</i><sub>critico</sub>, l’intervallo è l’inverso dell’eccedenza e la scala dei tempi è arbitraria. Il valore a cui il risveglio atterra (1,67) e quello del sonno (0,25) sono le proporzioni schematiche della Figura 63: il libro ne fissa il verso, non la misura (§13.3.3, §22). «Addormentamento» segue la forma di riferimento del §13.3.2, l’eccedenza che cala linearmente nel tempo. Che ogni passo sia un salto di ampiezza e durata fisse, e che paghi il lavoro viscoso che il libro chiama vigilanza, sono posizioni del modello (§13.3.3, §21.5). Il cerchio è lo schema a passo costante, con venti punti equivalenti come nella Figura 42. Sotto la soglia la figura mostra la valle con tutti i suoi punti equivalenti e nessuno selezionato; come cambi il potenziale effettivo al variare dell’investimento il libro non lo specifica (§22), e la superficie è lasciata com’è. <i>φ</i>, <i>μ</i> e <i>λ</i> sono quelli dell’analogia del §10.1: <i>φ</i> è il parametro d’ordine del sombrero e non il campo conforme, <i>μ</i> e <i>λ</i> non sono il potenziale del trasporto né i parametri della singolarità; i loro cursori coprono l’intervallo che il riquadro mostra per intero. Il pannello (c) della figura a stampa, sulla rottura discreta di <i>S</i><sub>K</sub>, qui non è reso: lì si tratta di un analogo discreto, non di un modo di Goldstone (§10.2.3).',
    en: 'Eq. (37) is a proportionality, and holds above the threshold only: here <i>Q</i><sub>Cs</sub> is measured in units of <i>Q</i><sub>critico</sub>, the interval is the inverse of the excess and the time scale is arbitrary. The value at which waking lands (1.67) and that of sleep (0.25) are the schematic proportions of the book’s figure of the sleep–wake cycle: the book fixes their direction, not their size (§13.3.3, §22). “Falling asleep” follows the reference form of §13.3.2, an excess that declines linearly in time. That each step is a jump of fixed amplitude and duration, and that it pays the viscous work the book calls vigilance, are positions of the model (§13.3.3, §21.5). The circle is the constant-step scheme, with twenty equivalent points as in the book’s figure of the two kinds of breaking. Below the threshold the figure shows the valley with all its points equivalent and none selected; how the effective potential changes with the investment the book does not specify (§22), and the surface is left as it is. <i>φ</i>, <i>μ</i> and <i>λ</i> are those of the analogy of §10.1: <i>φ</i> is the order parameter of the sombrero and not the conformal field, <i>μ</i> and <i>λ</i> are neither the transport potential nor the parameters of the singularity; their sliders cover the range the box shows in full. Panel (c) of the printed figure, on the discrete breaking of <i>S</i><sub>K</sub>, is not rendered here: that is a discrete analogue, not a Goldstone mode (§10.2.3).'
  },
  hint: { it: 'Trascina per ruotare; rotella o due dita per avvicinare; doppio clic per la vista iniziale.', en: 'Drag to rotate; scroll or pinch to zoom; double-click for the initial view.' },
  lTop: { it: 'cocuzzolo (falso vuoto)', en: 'peak (false vacuum)' },
  lValley: { it: 'valle circolare', en: 'circular valley' },
  lEquiv: { it: 'tutti gli istanti equivalenti', en: 'all instants equivalent' },
  lState: { it: 'stato selezionato', en: 'selected state' },
  lGold: { it: 'modo di Goldstone', en: 'Goldstone mode' },
  lRad: { it: 'spostamento radiale', en: 'radial displacement' },
  xT: { it: '$t$ (tempo fisico)', en: '$t$ (physical time)' },
  yTh: { it: '$\\theta$ (passi)', en: '$\\theta$ (steps)' },
  xV: { it: '$\\theta$ (spostamento della selezione)', en: '$\\theta$ (displacement of the selection)' },
  yV: { it: '$V$ (funzionale sulle storie)', en: '$V$ (functional on histories)' },
  legSlide: { it: 'scorrimento della selezione', en: 'sliding of the selection' },
  legSlideS: { it: 'scorrimento', en: 'sliding' },
  legSamp: { it: 'campionamenti', en: 'samplings' },
  sleep: { it: 'sonno', en: 'sleep' },
  vConst: { it: '$V(\\theta)$ costante', en: '$V(\\theta)$ constant' },
  vContrast: { it: 'se la direzione non fosse piatta', en: 'if the direction were not flat' },
  noSel: { it: 'sonno: nessuna selezione da far scorrere', en: 'sleep: no selection to slide' },
  top: { it: 'Vista dall’alto', en: 'Top view' },
  rot: { it: 'Rotazione automatica', en: 'Auto-rotate' }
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
  let view = null, built = '', arrowKey = '', high = false, wasRun = false;
  const lowView = () => { if (high && view) { view.viewDefault(900); high = false; } };
  const highView = () => { if (!high && view) { view.flyTo(HIGH, 1000); high = true; } };
  const cmapOf = () => (variant === 'C' ? CMAPS.book : CMAPS.mma);
  const st0 = V => { const r = V.sr * M.vRad(Pv(V)); return [r * Math.cos(V.sth * DEG), r * Math.sin(V.sth * DEG)]; };
  const z0 = V => M.Vr(V.sr * M.vRad(Pv(V)), Pv(V));
  const maxSr = V => M.rTop(Pv(V), ZTOP, RDOM) / M.vRad(Pv(V)) * 0.97;

  // --- lo stato del flusso: il tempo fisico, il campionatore, la posizione della selezione lungo la retta
  const flow = { smp: new M.Sampler() };
  function resetFlow() {
    Object.assign(flow, {
      t: 0,            // tempo fisico, il parametro delle equazioni
      k: 0,            // posizione della selezione lungo la retta delle storie, in passi
      n: 0,            // passi compiuti nella veglia in corso: altrettante unità di lavoro viscoso
      hop: null,       // salto in corso: {t0, a0}
      ev: [{ t: 0, k: 0, type: 'sel' }],   // la storia: 'sel' un adesso è selezionato, 'step' un passo, 'off' la selezione si disperde
      sel: 1,          // quanto la selezione è disegnata (1 selezionata, 0 dispersa)
      pulse: 0,        // lampo all'arrivo di un passo
      yv: 0,           // bordo inferiore dell'asse dello scorrimento nella striscia
      awake: true,
      hold: false,     // lo stato è tenuto sulla piastra
      relax: false,    // lo stato, lasciato fuori dalla valle, sta tornando giù
      fall: null       // discesa di riferimento in corso: {t0, e0}
    });
    flow.smp.reset(0);
  }
  resetFlow();
  const khead = () => (flow.hop ? flow.k - 1 + ease(Math.min(1, (flow.t - flow.hop.t0) / M.TS)) : flow.k);

  const pad = {
    id: 'state', th: 'sth', extent: RDOM, size: 118,
    label: { it: 'stato <span class="ffm-math">φ</span><sub>0</sub> sulla mappa', en: 'state <span class="ffm-math">φ</span><sub>0</sub> on the map' },
    toXY: st0,
    fromXY: (x, y, V) => {
      const P = Pv(V), rmax = M.rTop(P, ZTOP, RDOM) * 0.97;
      return { sr: Math.min(Math.hypot(x, y), rmax) / M.vRad(P), sth: wrap(Math.atan2(y, x) / DEG) };
    },
    disabled: V => !M.selected(V.q),
    onGrab: () => { flow.hold = true; flow.hop = null; flow.relax = false; },
    onRelease: () => { flow.hold = false; flow.relax = true; },
    show: V => { if (!M.selected(V.q)) return '—'; const [x, y] = st0(V); return `(${fmt(x)}${I18N.lang === 'it' ? '; ' : ', '}${fmt(y)})`; },
    paintKey: V => `${V.mu.toFixed(3)}|${V.la.toFixed(3)}|${variant}`,
    paint: (ctx, S, V) => {
      const P = Pv(V), vmin = M.Vmin(P), rt = M.rTop(P, ZTOP, RDOM), cmap = cmapOf(), N = Math.round(S * 2), B = 15;
      const off = document.createElement('canvas');
      off.width = off.height = N;
      const o = off.getContext('2d'), img = o.createImageData(N, N), d = img.data;
      for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
        const x = ((px + 0.5) / N * 2 - 1) * RDOM, y = (1 - (py + 0.5) / N * 2) * RDOM, r = Math.hypot(x, y), i = 4 * (py * N + px);
        if (r > rt) { d[i + 3] = 0; continue; }
        const band = b => Math.max(0, Math.min(B - 1, Math.floor((M.Vr(b, P) - vmin) / (ZTOP - vmin) * B)));
        const c = cmap((band(r) + 0.5) / B), edge = band(r) !== band(r + 2 * RDOM / N) ? 0.76 : 1;
        d[i] = c[0] * 255 * edge; d[i + 1] = c[1] * 255 * edge; d[i + 2] = c[2] * 255 * edge; d[i + 3] = 255;
      }
      o.putImageData(img, 0, 0);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(off, 0, 0, S, S);
      ctx.strokeStyle = VALLEY;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(S / 2, S / 2, M.vRad(P) / RDOM * S / 2, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = '#151515';
      ctx.beginPath();
      ctx.arc(S / 2, S / 2, 2.2, 0, 2 * Math.PI);
      ctx.fill();
    }
  };

  // --- gli stati notevoli
  let wasAwake = true;
  const jumpIfAsleep = V => (M.selected(V.q) ? 1100 : 0);   // dal sonno si esce con un salto, non con una risalita
  const ST = {
    focus: {
      label: { it: 'Veglia attenta', en: 'Focused waking' }, set: () => ({ q: 2.3, sr: 1, run: true }), duration: jumpIfAsleep,
      note: { it: 'Investimento alto: il campionamento è fitto, e il flusso appare continuo e serrato. A ogni passo il dislivello è nullo; la spesa no, e a questo ritmo cresce in fretta.', en: 'High investment: the sampling is dense, and the flow appears continuous and tight. At every step the difference in level is zero; the expense is not, and at this pace it grows fast.' }
    },
    diffuse: {
      label: { it: 'Attenzione diffusa', en: 'Diffuse attention' }, set: () => ({ q: 1.1, sr: 1, run: true }), duration: jumpIfAsleep,
      note: { it: 'Investimento di poco sopra la soglia: l’intervallo è lungo, e la discretezza si fa notare. Non come intervallo, perché in quell’intervallo il percipiente non c’è: come tempo che «salta».', en: 'Investment just above the threshold: the interval is long, and the discreteness shows. Not as an interval, because in that interval there is no perceiver: as time that “jumps”.' }
    },
    fall: {
      label: { it: 'Addormentamento', en: 'Falling asleep' }, set: V => ({ q: V.q > M.QC + 0.25 ? V.q : M.QW, sr: 1, run: true }), duration: 0,
      after: () => { flow.fall = { t0: flow.t, e0: m.vals.q - M.QC }; },
      note: { it: 'L’investimento cala verso la soglia, qui linearmente: l’intervallo cresce, e l’ultimo prima del sonno diverge. Di là la variabile rapida salta sul ramo del sonno, e la selezione si disperde.', en: 'The investment declines towards the threshold, here linearly: the interval grows, and the last one before sleep diverges. From there the fast variable jumps to the sleep branch, and the selection disperses.' }
    },
    sleep: {
      label: { it: 'Sonno', en: 'Sleep' }, set: () => ({ q: M.QS, sr: 1, run: true }), duration: 900,
      note: { it: 'Sotto la soglia il campionamento non ha luogo. Nessun istante è privilegiato: la simmetria è restaurata, e il modo di Goldstone è assente. Il tempo fisico continua; lo scorrimento no.', en: 'Below the threshold no sampling takes place. No instant is privileged: the symmetry is restored, and the Goldstone mode is absent. Physical time goes on; the sliding does not.' }
    },
    wake: {
      label: { it: 'Risveglio', en: 'Waking' },
      set: V => { wasAwake = M.selected(V.q); return wasAwake ? { q: M.QS, sr: 1, run: true } : { sr: 1, run: true }; }, duration: 0,
      after: mm => setTimeout(() => { if (mm.active === ST.wake) { mm.vals.q = M.QW; mm.queue(); } }, wasAwake ? 1400 : 300),
      note: { it: 'Il risveglio non è l’addormentamento percorso a rovescio. La variabile rapida salta, e atterra lontano dalla soglia: un adesso è selezionato di nuovo, il primo intervallo è finito e il campionamento riprende fitto.', en: 'Waking is not falling asleep run backwards. The fast variable jumps, and lands far from the threshold: a now is selected again, the first interval is finite and the sampling resumes dense.' }
    },
    radial: {
      label: { it: 'Spostamento radiale', en: 'Radial displacement' },
      set: V => { flow.relax = false; lowView(); return { q: M.selected(V.q) ? V.q : M.QW, sr: Math.min(1.32, maxSr(V)), run: false }; }, duration: 800,
      after: () => setTimeout(() => { flow.relax = true; }, 1000),
      note: { it: 'In direzione radiale lo stato risale la parete: il potenziale sale, il sistema resiste. Rilasciato, torna nella valle. Lungo la valle nulla lo richiama.', en: 'In the radial direction the state climbs the wall: the potential rises, the system resists. Once released, it returns to the valley. Along the valley nothing calls it back.' }
    }
  };

  const m = new Manipulate(host.querySelector('.ffm-mount'), {
    id: 'sombrero',
    eq: EQ,
    intro: T.intro,
    params: [
      { id: 'q', sym: 'Q<sub style="font-style:normal">Cs</sub>', name: { it: 'investimento della coscienza', en: 'investment of consciousness' }, min: 0, max: 2.5, step: 0.01, value: M.QW, color: BOOK.red,
        marks: [{ v: M.QC, label: '<i>Q</i><sub>critico</sub>', color: BLUE }] },
      { id: 'mu', sym: 'μ', name: { it: 'profondità', en: 'depth' }, min: 0.9, max: 1.55, step: 0.01, value: Math.SQRT2, color: MMA[0] },
      { id: 'la', sym: 'λ', name: { it: 'rigidità quartica', en: 'quartic stiffness' }, min: 0.8, max: 1.5, step: 0.01, value: 1, color: MMA[1] },
      { id: 'sr', hidden: true, min: 0, max: 1.6, value: 1, color: BOOK.red },
      { id: 'sth', hidden: true, min: 0, max: 360, value: 144, wrap: true, color: BOOK.red }
    ],
    pads: [pad],
    setters: [{
      id: 'run', label: { it: 'flusso', en: 'flow' }, value: false,
      options: [{ v: true, label: { it: '▶ scorre', en: '▶ running' } }, { v: false, label: { it: '❚❚ fermo', en: '❚❚ paused' } }]
    }],
    checks: [
      { id: 'arrows', label: { it: 'frecce', en: 'arrows' }, value: true },
      { id: 'labels', label: { it: 'etichette', en: 'labels' }, value: true }
    ],
    states: [ST.focus, ST.diffuse, ST.fall, ST.sleep, ST.wake, ST.radial],
    equations: [
      { key: 'V', cls: 'yellow', tag: { it: 'Figura 23', en: '§10.1' } },
      { key: 'slide', cls: 'blue', tag: { it: 'eq. (42)', en: 'eq. (42)' } },
      { key: 'dt', cls: 'violet', tag: { it: 'eq. (37)', en: 'eq. (37)' } },
      { key: 'wake', tag: { it: 'veglia: simmetria rotta, modo di Goldstone attivo', en: 'waking: symmetry broken, Goldstone mode active' }, when: V => M.selected(V.q) },
      { key: 'sleep', tag: { it: 'sonno: simmetria restaurata, modo di Goldstone assente', en: 'sleep: symmetry restored, Goldstone mode absent' }, when: V => !M.selected(V.q) }
    ],
    readouts: [
      { id: 'e', eq: 'ro_e', value: V => fmt(M.excess(V.q)) },
      { id: 'dt', eq: 'ro_dt', value: V => (V.q > M.QC + 1e-9 ? fmt(M.interval(V.q)) : M.selected(V.q) ? '∞' : '—') },
      { id: 'dV', eq: 'ro_dV', value: V => (M.selected(V.q) ? fmt(z0(V) - M.Vmin(Pv(V)), 3) : '—') },
      { id: 'w', label: { it: 'lavoro viscoso pagato (vigilanza):', en: 'viscous work paid (vigilance):' }, value: V => (M.selected(V.q) ? `${flow.n} <i>w</i>` : '—') },
      { id: 'd', label: { it: 'deriva del passo', en: 'drift of the step' }, eq: 'ro_d', cls: 'violet', when: () => fallE() > 0,
        value: () => (fallE() > 0 ? fmt(M.fallDrift(fallE(), flow.fall.e0, TFALL), 3) : '') },
      { id: 'left', label: { it: 'campionamenti che restano, 1/(2<i>δ</i>) =', en: 'samplings left, 1/(2<i>δ</i>) =' }, cls: 'violet', when: () => fallE() > 0,
        value: () => (fallE() > 0 ? fmt(M.fallLeft(fallE(), flow.fall.e0, TFALL), 1) : '') }
    ],
    tools: [
      { icon: 'top', title: T.top, onClick: () => { view.viewTop(); return false; } },
      { icon: 'rotate', title: T.rot, toggle: true, onClick: () => { view.auto = !view.auto; return view.auto; } }
    ],
    save: () => exportImage(),
    file: 'sombrero.png',
    onChange: V => update(V),
    onReset: () => { resetFlow(); high = false; wasRun = false; view.viewDefault(700); m.queue(); }
  });
  // eccedenza corrente della discesa di riferimento (zero se non è in corso)
  function fallE() { return flow.fall ? M.fallExcess(flow.t - flow.fall.t0, flow.fall.e0, TFALL) : 0; }

  const g = m.graphics;
  const g3 = document.createElement('div');
  const cv = document.createElement('canvas');
  cv.className = 'ffm-2dc';
  const hint = document.createElement('div');
  hint.className = 'ffm-hint';
  g.append(g3, cv, hint);
  view = new View3D(g3, { range: RANGE, box: [1, 1, 0.62], fit: window.innerWidth < 640 ? 1 : 0.9, axes: { x: '$\\varphi_1$', y: '$\\varphi_2$', z: '$V$' }, lighting: variant === 'A' ? 'mathematica' : 'neutral' });
  view.renderer.domElement.addEventListener('dblclick', () => view.viewDefault());
  const hintT = () => { hint.textContent = tr(T.hint); };
  onLang(() => { hintT(); view.dirty = true; drawStrip(); });
  hintT();
  new ResizeObserver(() => drawStrip()).observe(g);

  // --- il passo del tempo: campionamento, salti, veglia e sonno, forza di richiamo
  function tickFlow(dt) {
    const V = m.vals;
    let vals = false, anim = false;
    if (flow.fall && m.active !== ST.fall) flow.fall = null;
    const running = V.run && !flow.hold;
    const dtm = running ? dt / U : 0;
    // quando il flusso parte la vista sale, perché la parete vicina non nasconda la valle
    if (V.run && !wasRun) highView();
    wasRun = V.run;

    // la discesa di riferimento: l'eccedenza cala linearmente fino alla soglia; di là, dopo una sosta, il salto nel sonno
    if (flow.fall && running) {
      const s = flow.t + dtm - flow.fall.t0;
      const q = s < TFALL + HOLD ? M.QC + M.fallExcess(s, flow.fall.e0, TFALL) : M.QS;
      if (s >= TFALL + HOLD) flow.fall = null;
      if (q !== V.q) { V.q = q; vals = true; }
    }

    // veglia e sonno seguono l'investimento
    const selNow = M.selected(V.q);
    if (selNow !== flow.awake) {
      flow.awake = selNow;
      flow.smp.phase = 0;
      if (selNow) {
        // un adesso è selezionato di nuovo, fra istanti equivalenti: un altro punto della valle
        V.sth = wrap(V.sth + WAKE_JUMP * STEP_DEG);
        flow.k += WAKE_JUMP;
        flow.n = 0;
        flow.ev.push({ t: flow.t, k: flow.k, type: 'sel' });
        flow.pulse = 1;
      } else {
        if (flow.hop) { V.sth = wrap(flow.hop.a0 + STEP_DEG); flow.hop = null; }
        flow.ev.push({ t: flow.t, k: flow.k, type: 'off' });
      }
      vals = true;
    }

    // il tempo fisico avanza sempre; sopra la soglia la coscienza campiona
    if (running) {
      const ts = flow.smp.step(dtm, selNow ? V.q : 0);
      flow.t = flow.smp.t;
      for (const t of ts) {
        if (flow.hop) V.sth = wrap(flow.hop.a0 + STEP_DEG);
        flow.k += 1;
        flow.n += 1;
        flow.ev.push({ t, k: flow.k, type: 'step' });
        flow.hop = { t0: t, a0: V.sth };
      }
      anim = true;
    }

    // il salto: ampiezza fissa, tempo fisso
    if (flow.hop) {
      const u = Math.min(1, (flow.t - flow.hop.t0) / M.TS);
      V.sth = wrap(flow.hop.a0 + STEP_DEG * ease(u));
      vals = true;
      if (u >= 1) { flow.hop = null; flow.pulse = 1; }
    }

    // la forza di richiamo: fuori dalla valle lo stato scende lungo la pendenza radiale
    if (flow.relax && !flow.hold && selNow && !m.tw) {
      const P = Pv(V), v = M.vRad(P), rmax = M.rTop(P, ZTOP, RDOM) * 0.97;
      let r = V.sr * v;
      if (Math.abs(M.dVr(r, P)) < 1e-9 || Math.abs(V.sr - 1) < 0.002) {
        if (Math.abs(V.sr - 1) < 0.002 && V.sr !== 1) { V.sr = 1; vals = true; }
        flow.relax = false;
      } else {
        for (let i = 0; i < 4; i++) r = Math.min(rmax, Math.max(0, r - KREL * M.dVr(r, P) * dt / 4));
        V.sr = r / v;
        vals = true;
      }
    }

    // le transizioni disegnate: la selezione che compare o si disperde, il lampo dell'arrivo, l'asse che segue
    const target = selNow ? 1 : 0;
    if (flow.sel !== target) { flow.sel = target > flow.sel ? Math.min(1, flow.sel + dt / 0.5) : Math.max(0, flow.sel - dt / 0.8); anim = true; }
    if (flow.pulse > 0) { flow.pulse = Math.max(0, flow.pulse - dt / 0.3); anim = true; }
    const yt = Math.max(0, khead() - 0.82 * SPAN);
    if (Math.abs(yt - flow.yv) > 1e-3) { flow.yv += (yt - flow.yv) * Math.min(1, dt * 6); anim = true; }

    // la storia non cresce senza limite: i tratti usciti dalla striscia si riassumono nel punto da cui si riparte
    if (flow.ev.length > 3000) {
      const cut = flow.t - 2 * TWIN, i0 = flow.ev.findIndex(e => e.t >= cut);
      if (i0 > 1) {
        const prev = flow.ev[i0 - 1];
        flow.ev = [{ t: prev.t, k: prev.k, type: prev.type === 'off' ? 'off' : 'sel' }, ...flow.ev.slice(i0)];
      }
    }
    return { vals, anim };
  }
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (!view) return;
    const r = tickFlow(dt);
    if (r.vals) m.queue();
    else if (r.anim) { draw3D(); drawStrip(); }
  }
  requestAnimationFrame(frame);

  function update(V) {
    if (!view) return;
    const P = Pv(V), v = M.vRad(P), vmin = M.Vmin(P);
    const key = [P.mu.toFixed(4), P.la.toFixed(4), variant].join('|');
    if (key !== built) {
      built = key;
      arrowKey = '';
      const rt = M.rTop(P, ZTOP, RDOM), f = (x, y) => M.V(x, y, P), cmap = cmapOf(), lo = vmin, hi = ZTOP;
      if (view.lighting !== (variant === 'A' ? 'mathematica' : 'neutral')) view.setLighting(variant === 'A' ? 'mathematica' : 'neutral');
      view.polarSurface('surf', {
        f, rOf: () => rt, nr: 64, nt: 180, rings: 11, spokes: M.NOTCH,
        color: SURF_A, colorBy: variant === 'A' ? null : z => cmap((z - lo) / (hi - lo))
      });
      view.floorMap('floor', { f, inside: (x, y) => Math.hypot(x, y) <= rt, cmap, lo, hi, bands: 15 });
      const vp = [];
      for (let k = 0; k <= 120; k++) { const th = k * 3 * DEG; vp.push([v * Math.cos(th), v * Math.sin(th), vmin]); }
      view.path('valley', vp, { r: 0.0075, color: VALLEY, lift: 0.006, glow: 0.45 });
      view.sphere('top', [0, 0, 0], { r: 0.024, color: '#151515', glow: 0.05 });
    }
    draw3D();
    drawStrip();
  }

  function draw3D() {
    if (!view || !built) return;
    const V = m.vals, P = Pv(V), v = M.vRad(P), vmin = M.Vmin(P);
    const th0 = V.sth * DEG, r0 = V.sr * v, x0 = r0 * Math.cos(th0), y0 = r0 * Math.sin(th0), zz = M.Vr(r0, P), sel = flow.sel;
    // i punti equivalenti della valle: lo schema a passo costante
    const base = (flow.hop ? flow.hop.a0 : V.sth) * DEG, pts = [];
    for (let j = 0; j < M.NOTCH; j++) { const a = base + j * M.STEP; pts.push([v * Math.cos(a), v * Math.sin(a), vmin]); }
    view.dots('eq', pts, { r: 0.02, color: EQC, opacity: 0.95, glow: 0.2 });
    // lo stato selezionato: presente sopra la soglia, disperso sotto
    view.sphere('state', [x0, y0, zz], { r: 0.05 * (0.5 + 0.5 * sel) * (1 + 0.3 * flow.pulse), color: BOOK.red, glow: 0.35 + 0.45 * flow.pulse, opacity: sel, ghost: 0.3 });
    // le due direzioni: lungo la valle e radiale
    const showA = V.arrows && sel > 0.99 && r0 > 0.2 * v;
    const rmax = M.rTop(P, ZTOP, RDOM) * 0.98, r1 = Math.min(r0 + 0.42 * v, rmax);
    if (showA) {
      const ak = [built, V.sr.toFixed(3)].join('|');
      if (ak !== arrowKey) {
        arrowKey = ak;
        const gp = [], rp = [];
        for (let k = 0; k <= 24; k++) { const th = k / 24 * 48 * DEG; gp.push([r0 * Math.cos(th), r0 * Math.sin(th), zz]); }
        for (let k = 0; k <= 16; k++) { const r = r0 + (r1 - r0) * k / 16; rp.push([r, 0, M.Vr(r, P)]); }
        view.path('gold', gp, { r: 0.013, color: GOLD, head: 0.085, lift: 0.04, glow: 0.4 });
        view.path('rad', rp, { r: 0.013, color: BOOK.slate, head: 0.085, lift: 0.04, glow: 0.25 });
      }
      view.spin('gold', th0);
      view.spin('rad', th0);
    }
    view.show('gold', showA);
    view.show('rad', showA && !V.run);
    // le etichette: quelle legate allo stato tacciono mentre il flusso scorre
    const hub = [0, 0, 0], still = !V.run;
    // l'etichetta della valle sta sul lato lontano, scostata dallo stato; nella vista alta quasi di fronte, sopra il cocuzzolo
    const valleyAt = vw => {
      const side = Math.sin(vw.camAz() + Math.PI - th0) > 0 ? 1 : -1;
      const th = vw.camAz() + Math.PI + (high ? 20 : 58) * DEG * side;
      return [v * Math.cos(th), v * Math.sin(th), vmin];
    };
    const ge = [r0 * Math.cos(th0 + 48 * DEG), r0 * Math.sin(th0 + 48 * DEG), zz], re = [r1 * Math.cos(th0), r1 * Math.sin(th0), M.Vr(r1, P)];
    view.labels = !V.labels ? [] : [
      { p: hub, text: T.lTop, dx: 10, dy: -14, color: '#333' },
      { p: valleyAt, text: sel > 0.5 ? T.lValley : T.lEquiv, away: hub, dist: high ? 18 : 14, color: '#8a4a00' },
      ...(sel > 0.99 && V.sr > 0.05 && still ? [{ p: [x0, y0, zz], text: T.lState, away: hub, dist: 18, color: BOOK.red, weight: 700 }] : []),
      ...(showA && still && view.w >= 520 ? [
        { p: ge, text: T.lGold, away: [x0, y0, zz], dist: 14, color: '#7d5f00' },
        { p: re, text: T.lRad, away: hub, dist: 14, color: BOOK.slate }
      ] : [])
    ];
    view.dirty = true;
  }

  // --- la striscia: a sinistra lo scorrimento nel tempo fisico, a destra V(θ), come nel pannello B della Figura 37
  const stripH = W => (W < 620 ? 384 : 212);
  function stripDraw(ctx, W) {
    const narrow = W < 620, sel = flow.sel > 0.5, style = variant === 'B' ? 'axes' : 'frame', kh = khead();
    const split = narrow ? W : Math.round(W * 0.6);
    const L = { x: 56, y: 30, w: split - 56 - (narrow ? 14 : 22), h: 212 - 30 - 46 };
    const R = narrow ? { x: 56, y: 212 + 14, w: W - 56 - 14, h: 384 - 226 - 46 } : { x: split + 36, y: 30, w: W - split - 36 - 16, h: 212 - 30 - 46 };

    // sinistra: θ(t)
    const x0 = Math.max(0, flow.t - 0.86 * TWIN);
    const p = new Plot2D({ rect: L, x: [x0, x0 + TWIN], y: [flow.yv, flow.yv + SPAN], style, grid: variant === 'B', nx: narrow ? 4 : 6, ny: 4, xLabel: tr(T.xT), yLabel: tr(T.yTh), yLabelGap: 42 });
    // il sonno: il tempo fisico passa, la selezione non c'è
    const ev = flow.ev;
    ev.forEach((e, i) => {
      if (e.type !== 'off') return;
      const nx = ev.slice(i + 1).find(z => z.type === 'sel'), a = Math.max(e.t, x0), b = Math.min(nx ? nx.t : flow.t, x0 + TWIN);
      if (b <= a) return;
      ctx.fillStyle = 'rgba(40,60,90,.085)';
      ctx.fillRect(p.X(a), L.y + 1, p.X(b) - p.X(a), L.h - 1);
      if (p.X(b) - p.X(a) > 46) drawRich(ctx, tr(T.sleep), (p.X(a) + p.X(b)) / 2, L.y + 16, { align: 'center', size: 12, italic: true, color: '#56677d' });
    });
    p.frame(ctx);
    // la scala: alzate uguali, una rappresentazione; pedate lunghe quanto l'intervallo
    let xs = null, ys = null, pen = 0;
    const flush = () => { if (xs && xs.length > 1) p.line(ctx, xs, ys, { color: GOLDL, width: 2.4 }); xs = ys = null; };
    for (const e of ev) {
      if (e.type === 'sel') { flush(); xs = [e.t]; ys = [e.k]; pen = e.k; }
      else if (e.type === 'step' && xs) {
        xs.push(e.t); ys.push(pen);
        const te = Math.min(e.t + M.TS, flow.t), kk = e.k - 1 + ease(Math.min(1, (te - e.t) / M.TS));
        for (let s = 1; s <= 4; s++) { const u = s / 4, tt = e.t + (te - e.t) * u; xs.push(tt); ys.push(e.k - 1 + ease(Math.min(1, (tt - e.t) / M.TS))); }
        pen = kk;
      } else if (e.type === 'off' && xs) { xs.push(e.t); ys.push(pen); flush(); }
    }
    if (xs) { xs.push(flow.t); ys.push(pen); flush(); }
    // gli istanti di campionamento
    ctx.save();
    ctx.strokeStyle = BOOK.red;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (const e of ev) {
      if (e.type === 'off' || e.t < x0 || e.t > x0 + TWIN) continue;
      const X = Math.round(p.X(e.t)) + 0.5;
      ctx.moveTo(X, L.y + L.h - 1);
      ctx.lineTo(X, L.y + L.h - 10);
    }
    ctx.stroke();
    ctx.restore();
    if (sel) p.dot(ctx, flow.t, Math.min(flow.yv + SPAN, Math.max(flow.yv, kh)), { color: BOOK.red, r: 4.8 });
    // legenda sopra il riquadro
    let lx = L.x;
    const leg = (draw, txt) => { draw(lx); lx += 24 + drawRich(ctx, tr(txt), lx + 24, 15, { mid: true, size: 12.5, color: '#333' }) + 18; };
    leg(x => { ctx.save(); ctx.strokeStyle = GOLDL; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(x, 15); ctx.lineTo(x + 18, 15); ctx.stroke(); ctx.restore(); }, narrow ? T.legSlideS : T.legSlide);
    leg(x => { ctx.save(); ctx.strokeStyle = BOOK.red; ctx.lineWidth = 1.4; ctx.beginPath(); for (const d of [4, 9, 14]) { ctx.moveTo(x + d + 0.5, 10); ctx.lineTo(x + d + 0.5, 20); } ctx.stroke(); ctx.restore(); }, T.legSamp);

    // destra: V(θ) lungo la retta delle storie
    const xr = [kh - 4.6, kh + 2.4], ints = [];
    for (let i = Math.ceil(xr[0]); i <= Math.floor(xr[1]); i++) ints.push(i);
    const q = new Plot2D({ rect: R, x: xr, y: [0, 1], style, grid: false, xTicks: { vals: ints, step: 1, minor: 1, d: 0 }, yTicks: { vals: [], step: 1, minor: 1, d: 0 }, yLabels: false, xLabel: tr(T.xV), yLabel: tr(T.yV), yLabelGap: 18 });
    q.frame(ctx);
    const yF = 0.36, Yf = q.Y(yF);
    if (sel) {
      // per contrasto: il profilo che V avrebbe se allo spostamento si opponesse una forza di richiamo
      const cx = [], cy = [];
      for (let i = 0; i <= 40; i++) { const x = kh - 4.6 * (1 - i / 40); cx.push(x); cy.push(yF + 0.05 * (x - kh) ** 2); }
      q.line(ctx, cx, cy, { color: '#7a7a7a', width: 1.4, dash: [5, 4] });
      if (R.w > 230) drawRich(ctx, tr(T.vContrast), R.x + R.w * 0.3, R.y + 16, { size: 11.5, italic: true, color: '#6a6a6a' });
    }
    q.line(ctx, xr, [yF, yF], { color: sel ? GOLDL : rgba(GOLDL, 0.45), width: 3.4 });
    for (const i of ints) q.dot(ctx, i, yF, { color: sel ? EQC : rgba(EQC, 0.6), r: 3, ring: '#fff' });
    if (sel) {
      const nxt = flow.hop ? flow.k : flow.k + 1, a = q.X(kh) + 8, b = q.X(nxt) - 8;
      ctx.save();
      ctx.strokeStyle = ctx.fillStyle = GOLD;
      ctx.lineWidth = 2.2;
      if (b - a > 10) {
        ctx.beginPath(); ctx.moveTo(a, Yf); ctx.lineTo(b - 7, Yf); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(b, Yf); ctx.lineTo(b - 9, Yf - 4.5); ctx.lineTo(b - 9, Yf + 4.5); ctx.closePath(); ctx.fill();
      }
      ctx.lineWidth = 2;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(q.X(nxt), Yf, 5.2, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
      ctx.restore();
      q.dot(ctx, kh, yF, { color: BOOK.red, r: 6 });
      drawRich(ctx, tr(T.vConst), R.x + R.w - 8, Yf - 16, { align: 'right', size: 12.5, color: '#7d5f00' });
      drawRich(ctx, '$\\partial V/\\partial\\theta{} = 0$', R.x + R.w - 8, Yf + 26, { align: 'right', size: 12.5, color: '#7d5f00' });
    } else drawRich(ctx, tr(T.noSel), R.x + R.w / 2, Yf - 18, { align: 'center', size: 12.5, italic: true, color: '#56677d' });
  }

  function drawStrip() {
    const W = cv.clientWidth || g.clientWidth || 600, H = stripH(W);
    stripDraw(sizeCanvas(cv, W, H), W);
  }

  function exportImage() {
    const s = 3, a = view.exportPNG(s), W = cv.clientWidth, H = stripH(W);
    const out = document.createElement('canvas');
    out.width = a.width;
    out.height = a.height + Math.round(H * s);
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(a, 0, 0);
    const b = document.createElement('canvas');
    stripDraw(sizeCanvas(b, W, H, s), W);
    ctx.drawImage(b, 0, a.height);
    return out;
  }

  return {
    m, view, flow,
    setVariant(v) { variant = v; built = ''; m.queue(); }
  };
}
