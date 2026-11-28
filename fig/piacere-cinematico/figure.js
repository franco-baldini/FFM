// Figura dinamica «piacere-cinematico» — libro: §4.2, Figura 4.
import { Manipulate, tr, fmt, onLang } from '../../assets/ffm-ui.js';
import { MMA } from '../../assets/ffm-colors.js';
import { createPanel, PAL, LBL, fitFactor } from '../comune/quadro-piacere.js';
import EQ from './equations.js';
import * as M from './model.js';

// colori dei cursori: i due coefficienti della (2) e le due grandezze che danno forma alla tensione
const CUR = {
  A: { k3: MMA[0], k4: MMA[4], a: PAL.A.tau, per: PAL.A.tau },
  C: { k3: '#424242', k4: '#7a7a7a', a: PAL.C.tau, per: PAL.C.tau }
};
CUR.B = CUR.A;

const T = {
  title: { it: 'Il modello cinematico del piacere', en: 'The kinematic model of pleasure' },
  ref: { it: 'Nel libro: §4.2, Figura 4', en: 'In the book: §4.2' },
  intro: { it: 'Scegli uno stato notevole, oppure muovi i cursori.', en: 'Pick a notable state, or move the sliders.' },
  caption: {
    it: 'La curva rossa è la tensione <i>τ</i>(<i>t</i>), qui prescritta: inviluppo concavo e denti di sega periodici (le rappresentazioni anticipatorie del soddisfacimento), seguiti dal crollo imposto della <i>Befriedigung</i>. La verde è il piacere <i>p</i>(<i>t</i>) che la (2) vi legge: i pulsi corrispondono alle cadute di <i>τ</i> e crescono perché il fattore (1 + <i>k</i><sub>4</sub><i>τ</i>) amplifica il piacere a tensione più alta; tra un pulso e l’altro <i>p</i> è nullo. La successione crescente dei pulsi è il crescendo del <i>Vorlust</i>; il pulso maggiore, alla <i>Befriedigung</i>, è l’<i>Endlust</i>. La forma di <i>τ</i> è prescritta, non derivata: il modello dinamico del §4.3 mostra che la stessa struttura emerge dalle equazioni del moto. La figura mostra un solo ciclo: dopo il crollo la tensione è lasciata a zero, là dove l’eccitazione somatica, che non cessa, la farebbe risalire (§4.1).',
    en: 'The red curve is the tension <i>τ</i>(<i>t</i>), here prescribed: a concave envelope with periodic sawteeth (the anticipatory representations of satisfaction), followed by the imposed collapse of the <i>Befriedigung</i>. The green one is the pleasure <i>p</i>(<i>t</i>) that eq. (2) reads off it: the pulses correspond to the falls of <i>τ</i> and grow because the factor (1 + <i>k</i><sub>4</sub><i>τ</i>) amplifies pleasure at higher tension; between one pulse and the next <i>p</i> is zero. The growing succession of pulses is the crescendo of the <i>Vorlust</i>; the largest pulse, at the <i>Befriedigung</i>, is the <i>Endlust</i>. The shape of <i>τ</i> is prescribed, not derived: the dynamic model of §4.3 shows that the same structure emerges from the equations of motion. The figure shows a single cycle: after the collapse the tension is left at zero, whereas the somatic excitation, which does not cease, would make it rise again (§4.1).'
  },
  obsT: { it: 'Che cosa osservare', en: 'What to look for' },
  obs: [
    { it: 'Porta a zero l’ampiezza delle ondulazioni: su una salita liscia il piacere è nullo, per quanto alta sia la salita. Resta il solo pulso della <i>Befriedigung</i>.', en: 'Bring the amplitude of the undulations to zero: on a smooth climb pleasure is zero, however high the climb. Only the pulse of the <i>Befriedigung</i> remains.' },
    { it: 'Porta a zero <i>k</i><sub>4</sub>: il livello non amplifica più il piacere e i pulsi diventano quasi uguali.', en: 'Bring <i>k</i><sub>4</sub> to zero: the level no longer amplifies pleasure and the pulses become almost equal.' },
    { it: 'Accorcia il periodo lasciando ferma l’ampiezza: ogni caduta si fa più rapida e il suo pulso più alto. Il piacere è tanto più intenso quanto più rapidamente la tensione scende.', en: 'Shorten the period while keeping the amplitude fixed: each fall becomes faster and its pulse higher. Pleasure is the more intense the faster the tension falls.' },
    { it: 'Passa dai denti di sega alle ondulazioni lisce: dove la velocità della tensione è continua anche <i>p</i> è continua; con i denti di sega ogni spigolo produce un gradino.', en: 'Switch from the sawteeth to the smooth undulations: where the rate of tension is continuous, <i>p</i> is continuous too; with the sawteeth every corner produces a step.' }
  ],
  valid: {
    it: 'I coefficienti hanno valori illustrativi: il modello ne fissa il segno (<i>k</i><sub>3</sub> maggiore di zero, <i>k</i><sub>4</sub> non negativo) e la dimensione, non il valore. All’apertura valgono <i>k</i><sub>3</sub> = 0,76 e <i>k</i><sub>4</sub> = 0,145, i valori che il libro dichiara nella didascalia della Figura 5; la tensione prescritta è letta dal disegno: un inviluppo che sale verso 21 con tempo caratteristico 110, denti di ampiezza 1 e periodo 5 che cadono in un decimo del periodo, <i>Befriedigung</i> a <i>t</i> = 200 con un crollo che dura 5. L’asse <i>t</i> è in unità di tempo del modello.',
    en: 'The coefficients have illustrative values: the model fixes their sign (<i>k</i><sub>3</sub> greater than zero, <i>k</i><sub>4</sub> non-negative) and their dimension, not their value. At opening <i>k</i><sub>3</sub> = 0.76 and <i>k</i><sub>4</sub> = 0.145, the values the book states in the caption of Figure 5; the prescribed tension is read off the drawing: an envelope rising towards 21 with characteristic time 110, teeth of amplitude 1 and period 5 that fall in a tenth of the period, <i>Befriedigung</i> at <i>t</i> = 200 with a collapse lasting 5. The <i>t</i> axis is in the model’s time units.'
  },
  none: { it: 'nessuno', en: 'none' },
  from: { it: 'da', en: 'from' },
  to: { it: 'a', en: 'to' }
};

const BOOK_SET = { form: 'saw', ...M.BOOK };

export function mount(host, opt = {}) {
  host.classList.add('ffm-fig');
  host.innerHTML = `
    <h2 class="ffm-title" data-k="title"></h2>
    <p class="ffm-ref" data-k="ref"></p>
    <div class="ffm-mount"></div>
    <section class="ffm-text">
      <p class="ffm-cap" data-k="caption"></p>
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

  let variant = opt.variant || 'A', panel = null;
  let sKey = '', smp = null, rKey = '', rd = null;

  const m = new Manipulate(host.querySelector('.ffm-mount'), {
    id: 'piacere-cinematico',
    eq: EQ,
    intro: T.intro,
    params: [
      { id: 'k3', sym: 'k<sub>3</sub>', name: { it: 'peso della velocità di caduta', en: 'weight of the rate of fall' }, min: 0.1, max: 1.5, step: 0.01, value: M.BOOK.k3, color: CUR[variant].k3 },
      { id: 'k4', sym: 'k<sub>4</sub>', name: { it: 'peso del livello', en: 'weight of the level' }, min: 0, max: 0.3, step: 0.005, value: M.BOOK.k4, digits: 3, color: CUR[variant].k4 },
      { id: 'a', sym: '', name: { it: 'ampiezza delle ondulazioni', en: 'amplitude of the undulations' }, min: 0, max: 3, step: 0.05, value: M.BOOK.a, color: CUR[variant].a },
      { id: 'per', sym: '', name: { it: 'periodo delle ondulazioni', en: 'period of the undulations' }, min: 2, max: 20, step: 0.5, value: M.BOOK.per, digits: 1, color: CUR[variant].per }
    ],
    setters: [
      { id: 'form', label: { it: 'ondulazioni', en: 'undulations' }, value: 'saw', options: [{ v: 'saw', label: { it: 'a denti di sega', en: 'sawtooth' } }, { v: 'smooth', label: { it: 'lisce', en: 'smooth' } }] }
    ],
    checks: [{ id: 'lab', label: LBL.labels, value: true, view: true }],
    states: [
      { label: { it: 'Denti di sega', en: 'Sawteeth' }, set: { ...BOOK_SET },
        note: { it: 'La figura del libro. Ogni caduta dà il suo pulso, e i pulsi crescono con il livello da cui la tensione scende.', en: 'The book’s figure. Each fall gives its pulse, and the pulses grow with the level from which the tension falls.' } },
      { label: { it: 'Salita liscia', en: 'Smooth climb' }, set: { ...BOOK_SET, a: 0 },
        note: { it: 'Su una salita liscia il piacere è nullo, per quanto alta sia la salita: resta il solo pulso della <i>Befriedigung</i>.', en: 'On a smooth climb pleasure is zero, however high the climb: only the pulse of the <i>Befriedigung</i> remains.' } },
      { label: { it: 'Senza amplificazione', en: 'No amplification' }, set: { ...BOOK_SET, k4: 0 },
        note: { it: 'Con <i>k</i><sub>4</sub> = 0 il livello della tensione non conta più: i pulsi sono quasi uguali, e il poco che ancora crescono viene dalla salita che rallenta.', en: 'With <i>k</i><sub>4</sub> = 0 the level of tension no longer counts: the pulses are almost equal, and the little they still grow comes from the slowing of the climb.' } },
      { label: { it: 'Ondulazioni lisce', en: 'Smooth undulations' }, set: { ...BOOK_SET, form: 'smooth' },
        note: { it: 'Dove la velocità della tensione è continua anche <i>p</i> è continua: i pulsi non hanno più il gradino che ogni spigolo dei denti di sega produce.', en: 'Where the rate of tension is continuous, <i>p</i> is continuous too: the pulses no longer have the step that each corner of the sawteeth produces.' } }
    ],
    equations: [{ key: 'p', cls: 'yellow', tag: { it: '(2)', en: '(2)' } }],
    readouts: [
      { id: 'vor', label: { it: 'pulsi del <i>Vorlust</i>', en: '<i>Vorlust</i> pulses' } },
      { id: 'end', label: { it: '<i>Endlust</i>', en: '<i>Endlust</i>' } }
    ],
    tools: [{ icon: 'play', title: LBL.replay, toggle: true, onClick: (mm, b) => panel.toggleReplay(b) }],
    save: () => panel.exportImage(),
    file: 'piacere-cinematico.png',
    onChange: () => refresh()
  });

  function compute() {
    const V = m.vals;
    const S = { form: V.a > 0 ? V.form : 'none', a: V.a, per: V.per };
    const k1 = JSON.stringify(S);
    if (k1 !== sKey) { sKey = k1; smp = M.sample(S); rKey = ''; }
    const k2 = `${V.k3}|${V.k4}`;
    if (k2 !== rKey) { rKey = k2; rd = M.read(smp, V.k3, V.k4); }
    const top = M.YTOP * smp.tauMax;
    // la scritta del Vorlust indica il pulso più vicino ai tre quarti della salita, come nel disegno
    let pick = null;
    for (const f of rd.pulses) if (!pick || Math.abs(f.tMax - 0.75 * M.T_B) < Math.abs(pick.tMax - 0.75 * M.T_B)) pick = f;
    return {
      t: smp.t, tau: smp.tau, p: rd.p, x: [0, M.T_END], y: [0, top], ny: 8, pScale: fitFactor(rd.pMax, top),
      marks: {
        vorlust: pick && { t: pick.tMax, v: pick.pMax },
        endlust: { t: M.T_B, v: 0.87 * rd.endlust.p },
        befr: { t: M.T_B + 0.45 * M.T_FALL, v: 0.55 * smp.tauB }
      },
      probe: t => M.at(smp, t, V.k3, V.k4)
    };
  }

  panel = createPanel(m, {
    compute,
    variant: () => variant,
    labels: () => !!m.vals.lab
  });

  function refresh() {
    panel.redraw();
    const n = rd.pulses.length;
    m.readout('vor', n === 0 ? tr(T.none)
      : n === 1 ? `1 &nbsp; ${fmt(rd.pulses[0].pMax)}`
      : `${n} &nbsp; ${tr(T.from)} ${fmt(rd.pulses[0].pMax)} ${tr(T.to)} ${fmt(rd.pulses[n - 1].pMax)}`);
    m.readout('end', fmt(rd.endlust.p));
  }

  return {
    m,
    setVariant(v) {
      variant = v;
      m.setColors(CUR[v] || CUR.A);
      refresh();
    }
  };
}
