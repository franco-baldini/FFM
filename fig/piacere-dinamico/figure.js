// Figura dinamica «piacere-dinamico» — libro: §4.3, Figura 5.
import { Manipulate, tr, fmtSig, onLang } from '../../assets/ffm-ui.js';
import { drawRich } from '../../assets/ffm-2d.js';
import { MMA, BOOK as BK } from '../../assets/ffm-colors.js';
import { createPanel, LBL, fitFactor, magnify } from '../comune/quadro-piacere.js';
import EQ from './equations.js';
import * as M from './model.js';

// colori dei cursori: le due frequenze in toni caldi, la viscosità viola e l'eccitazione blu come nella figura dell'angoscia
const CUR = {
  A: { w0: MMA[1], g: MMA[4], Q: MMA[0], a: MMA[8], wF: MMA[5] },
  C: { w0: '#5d4037', g: BK.violet, Q: BK.grey, a: '#00695c', wF: '#8d6e63' }
};
CUR.B = CUR.A;
const SUB = t => `<sub style="font-style:normal">${t}</sub>`;
const QF = { it: `Q${SUB('fonte')}`, en: `Q${SUB('source')}` };
const GREY = s => `<span style="color:#666">${s}</span>`;

const T = {
  title: { it: 'Il modello dinamico del piacere', en: 'The dynamic model of pleasure' },
  ref: { it: 'Nel libro: §4.3, Figura 5', en: 'In the book: §4.3' },
  intro: { it: 'Scegli uno stato notevole, oppure muovi i cursori.', en: 'Pick a notable state, or move the sliders.' },
  caption: {
    it: 'La tensione <i>τ</i> (rossa) è la soluzione della (3) a partire dalla quiete: inviluppo concavo con ondulazioni sovrapposte, picco, crollo brusco al soddisfacimento (<i>Befriedigung</i>). Il piacere <i>p</i> (verde), letto dalla (2), esiste solo quando <i>τ</i> scende: i picchi crescenti nella salita sono il <i>Vorlust</i>, il grande picco alla scarica è l’<i>Endlust</i>. La forma non è prescritta ma emerge dalla dinamica; la <i>Befriedigung</i> è imposta come evento esterno. All’apertura il disegno sta nel regime sovrasmorzato, a viscosità grande: la salita è lenta e lunga, e le cadute – con esse i pulsi del <i>Vorlust</i> – sono molte. A viscosità piccola la salita è ripida e breve, e non ne ha. La figura mostra un solo ciclo: dopo il crollo la tensione è lasciata a zero, là dove l’eccitazione somatica, che non cessa, la farebbe risalire (§4.1).',
    en: 'The tension <i>τ</i> (red) is the solution of eq. (3) starting from rest: a concave envelope with superposed undulations, a peak, a sharp collapse at satisfaction (<i>Befriedigung</i>). The pleasure <i>p</i> (green), read by eq. (2), exists only when <i>τ</i> falls: the growing peaks during the climb are the <i>Vorlust</i>, the large peak at discharge is the <i>Endlust</i>. The shape is not prescribed but emerges from the dynamics; the <i>Befriedigung</i> is imposed as an external event. At opening the drawing lies in the overdamped regime, at large viscosity: the climb is slow and long, and the falls – with them the pulses of the <i>Vorlust</i> – are many. At small viscosity the climb is steep and short, and has none. The figure shows a single cycle: after the collapse the tension is left at zero, whereas the somatic excitation, which does not cease, would make it rise again (§4.1).'
  },
  obsT: { it: 'Che cosa osservare', en: 'What to look for' },
  obs: [
    { it: 'Abbassa la viscosità <i>γ</i>: la salita si fa ripida e breve e le cadute si diradano fino a scomparire. Alzala: la salita è lenta e lunga, le cadute sono molte ma sempre più piccole, perché la viscosità smorza anche le ondulazioni. Le due tacche sul cursore segnano lo smorzamento critico 2<i>ω</i><sub>0</sub> e la frequenza del forzamento <i>ω</i><sub>F</sub>, fra i quali la metapsicologia vuole la viscosità.',
      en: 'Lower the viscosity <i>γ</i>: the climb becomes steep and short and the falls thin out until they disappear. Raise it: the climb is slow and long, the falls are many but smaller and smaller, because viscosity damps the undulations too. The two marks on the slider show the critical damping 2<i>ω</i><sub>0</sub> and the forcing frequency <i>ω</i><sub>F</sub>, between which metapsychology requires the viscosity to lie.' },
    { it: 'Le cadute compaiono solo dove la salita si è fatta abbastanza lenta: dove la velocità con cui le ondulazioni oscillano supera la pendenza su cui si appoggiano. Con il puntatore sul grafico leggi la velocità della tensione: c’è piacere soltanto dove è negativa.',
      en: 'The falls appear only where the climb has become slow enough: where the rate at which the undulations oscillate exceeds the slope they rest on. With the pointer on the graph read the rate of tension: there is pleasure only where it is negative.' },
    { it: 'Quante cadute si contino dipende da dove si fa finire la salita: sposta la fine dal 95 al 90 o al 99 per cento dell’asintoto.',
      en: 'How many falls are counted depends on where the climb is made to end: move the end from 95 to 90 or 99 per cent of the asymptote.' },
    { it: 'Porta a zero l’ampiezza <i>α</i> del forzamento: restano l’inviluppo e l’<i>Endlust</i>. Con inviluppo, asintoto e flesso in vista si vede che la salita comincia convessa e diventa concava oltre il flesso.',
      en: 'Bring the forcing amplitude <i>α</i> to zero: the envelope and the <i>Endlust</i> remain. With envelope, asymptote and inflection shown, one sees that the climb begins convex and becomes concave beyond the inflection.' }
  ],
  valid: {
    it: 'I parametri hanno valori illustrativi. All’apertura sono quelli che la didascalia della Figura 5 dichiara per il disegno: <i>ω</i><sub>0</sub> = 0,05; <i>γ</i> = 0,2; <i>Q</i><sub>fonte</sub> = 0,065; <i>α</i> = 0,065, pari a <i>Q</i><sub>fonte</sub>; <i>ω</i><sub>F</sub> = 2π/13,7 ≈ 0,459; per il piacere, <i>k</i><sub>3</sub> = 0,76 e <i>k</i><sub>4</sub> = 0,145, come nella Figura 4. La metapsicologia impone <i>ω</i><sub>0</sub> ≪ <i>ω</i><sub>F</sub> e una viscosità compresa fra lo smorzamento critico 2<i>ω</i><sub>0</sub> e la frequenza del forzamento <i>ω</i><sub>F</sub>: i cursori vanno oltre questi confini per mostrare che cosa accade fuori, e le tacche li segnano. La tacca sul cursore di <i>α</i> segna il valore di <i>Q</i><sub>fonte</sub>: oltre, in certi istanti la forza complessiva diventa negativa. La <i>Befriedigung</i> non viene dalla (3): è imposta nell’istante in cui la tensione raggiunge la quota scelta dell’asintoto, con un crollo che dura 0,6/<i>ω</i><sub>0</sub> (all’apertura il 95 per cento dell’asintoto e 12 unità di tempo, come dichiara la didascalia). L’asse <i>t</i> è in unità di tempo del modello.',
    en: 'The parameters have illustrative values. At opening they are those the caption of Figure 5 states for the drawing: <i>ω</i><sub>0</sub> = 0.05; <i>γ</i> = 0.2; <i>Q</i><sub>source</sub> = 0.065; <i>α</i> = 0.065, equal to <i>Q</i><sub>source</sub>; <i>ω</i><sub>F</sub> = 2π/13.7 ≈ 0.459; for pleasure, <i>k</i><sub>3</sub> = 0.76 and <i>k</i><sub>4</sub> = 0.145, as in Figure 4. Metapsychology requires <i>ω</i><sub>0</sub> ≪ <i>ω</i><sub>F</sub> and a viscosity lying between the critical damping 2<i>ω</i><sub>0</sub> and the forcing frequency <i>ω</i><sub>F</sub>: the sliders go beyond these bounds to show what happens outside, and the marks show them. The mark on the <i>α</i> slider shows the value of <i>Q</i><sub>source</sub>: beyond it, at certain instants the total force becomes negative. The <i>Befriedigung</i> does not come from eq. (3): it is imposed at the instant the tension reaches the chosen share of the asymptote, with a collapse lasting 0.6/<i>ω</i><sub>0</sub> (at opening 95 per cent of the asymptote and 12 time units, as the caption states). The <i>t</i> axis is in the model’s time units.'
  },
  over: { it: 'sovrasmorzato', en: 'overdamped' },
  under: { it: 'sottosmorzato', en: 'underdamped' },
  crit: { it: 'smorzamento critico', en: 'critical damping' },
  none: { it: 'nessuna', en: 'none' },
  first: { it: 'la prima a', en: 'the first at' },
  upTo: { it: 'fino a', en: 'up to' },
  nil: { it: 'nullo', en: 'none' },
  neg: { it: 'la tensione scende sotto lo zero, fino a', en: 'the tension goes below zero, down to' },
  negEnd: { it: ': è fuori dagli stati possibili', en: ': outside the possible states' },
  infl: { it: 'flesso', en: 'inflection' }
};

const BOOK_SET = { ...M.BOOK, end: '95', pm: 'scala', env: false };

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
  let cKey = '', C = null, eKey = '', E = null;
  const log = (id, sym, name, min, max, value, extra = {}) => ({ id, sym, name, min, max, value, scale: 'log', sig: 3, color: CUR[variant][id], ...extra });

  const m = new Manipulate(host.querySelector('.ffm-mount'), {
    id: 'piacere-dinamico',
    eq: EQ,
    intro: T.intro,
    params: [
      log('w0', 'ω<sub>0</sub>', { it: 'frequenza naturale', en: 'natural frequency' }, 0.02, 0.5, M.BOOK.w0),
      log('g', 'γ', { it: 'viscosità', en: 'viscosity' }, 0.005, 10, M.BOOK.g, { marks: [
        { v: V => 2 * V.w0, label: '2ω<sub>0</sub>', color: '#555' },
        { v: V => V.wF, label: 'ω<sub>F</sub>', color: '#555' }] }),
      log('Q', QF, { it: 'eccitazione somatica', en: 'somatic excitation' }, 0.01, 2, M.BOOK.Q),
      log('a', 'α', { it: 'ampiezza del forzamento', en: 'forcing amplitude' }, 0.005, 2, M.BOOK.a, { zeroAtMin: true, marks: [{ v: V => V.Q, label: QF, color: '#555' }] }),
      log('wF', 'ω<sub>F</sub>', { it: 'frequenza del forzamento', en: 'forcing frequency' }, 0.02, 5, M.BOOK.wF, { marks: [{ v: V => V.w0, label: 'ω<sub>0</sub>', color: '#555' }] })
    ],
    setters: [
      { id: 'end', label: { it: 'fine della salita (quota dell’asintoto)', en: 'end of the climb (share of the asymptote)' }, value: '95',
        options: ['90', '95', '99'].map(v => ({ v, label: `${v}%` })) },
      { id: 'pm', label: { it: 'piacere', en: 'pleasure' }, value: 'scala', view: true,
        options: [{ v: 'scala', label: { it: 'in scala', en: 'to scale' } }, { v: 'mag', label: { it: 'ingrandito', en: 'magnified' } }] }
    ],
    checks: [
      { id: 'env', label: { it: 'inviluppo, asintoto e flesso', en: 'envelope, asymptote and inflection' }, value: false, view: true },
      { id: 'lab', label: LBL.labels, value: true, view: true }
    ],
    states: [
      { label: { it: 'Disegno del libro', en: 'The book’s drawing' }, set: { ...BOOK_SET },
        note: { it: 'Regime sovrasmorzato, a viscosità grande: la salita è lenta e lunga, e le cadute – con esse i pulsi del <i>Vorlust</i> – sono molte.', en: 'Overdamped regime, at large viscosity: the climb is slow and long, and the falls – with them the pulses of the <i>Vorlust</i> – are many.' } },
      { label: { it: 'Viscosità piccola', en: 'Small viscosity' }, set: { ...BOOK_SET, g: 0.02 },
        note: { it: 'Con la viscosità a un quinto dello smorzamento critico la salita è ripida e breve e non ha cadute: nessun <i>Vorlust</i>, soltanto l’<i>Endlust</i>.', en: 'With the viscosity at a fifth of the critical damping the climb is steep and short and has no falls: no <i>Vorlust</i>, only the <i>Endlust</i>.' } },
      { label: { it: 'Troppo viscoso', en: 'Too viscous' }, set: { ...BOOK_SET, g: 2.3 },
        note: { it: 'Con la viscosità a cinque volte la frequenza del forzamento la salita è lenta e lunga e le cadute si moltiplicano, ma ciascuna dà sempre meno piacere, perché la viscosità smorza anche le ondulazioni. Per vederle, ingrandisci il piacere.', en: 'With the viscosity at five times the forcing frequency the climb is slow and long and the falls multiply, but each gives less and less pleasure, because viscosity damps the undulations too. To see them, magnify the pleasure.' } },
      { label: { it: 'Senza forzamento', en: 'No forcing' }, set: { ...BOOK_SET, a: 0, env: true },
        note: { it: 'Senza le rappresentazioni anticipatorie resta l’inviluppo: la tensione sale liscia verso l’asintoto, comincia convessa e diventa concava oltre il flesso. Nessuna caduta, nessun <i>Vorlust</i>.', en: 'Without the anticipatory representations the envelope remains: the tension climbs smoothly towards the asymptote, begins convex and becomes concave beyond the inflection. No falls, no <i>Vorlust</i>.' } },
      { label: { it: 'Esempio del §4.3', en: 'Example of §4.3' }, set: { w0: 0.4, g: 3, Q: 1, a: 1, wF: 2, end: '95', pm: 'scala', env: false },
        note: { it: 'I valori dell’esempio dato in nota: frequenza naturale 0,4, frequenza del forzamento 2, eccitazione somatica e ampiezza pari a 1. Con la viscosità a 3 le cadute sono quattordici; a 0,5 non ce n’è nessuna, a 10 sono cinquantasei.', en: 'The values of the example given in the note: natural frequency 0.4, forcing frequency 2, somatic excitation and amplitude equal to 1. With the viscosity at 3 the falls are fourteen; at 0.5 there are none, at 10 they are fifty-six.' } }
    ],
    equations: [
      { key: 'eom', cls: 'yellow', tag: { it: '(3)', en: '(3)' } },
      { key: 'p', cls: 'blue', tag: { it: '(2), con <i>k</i><sub>3</sub> = 0,76 e <i>k</i><sub>4</sub> = 0,145', en: '(2), with <i>k</i><sub>3</sub> = 0.76 and <i>k</i><sub>4</sub> = 0.145' } }
    ],
    readouts: [
      { id: 'asym', label: { it: 'asintoto', en: 'asymptote' }, eq: 'ro_asym' },
      { id: 'damp', label: { it: 'smorzamento', en: 'damping' }, eq: 'ro_damp' },
      { id: 'falls', label: { it: 'cadute durante la salita', en: 'falls during the climb' } },
      { id: 'tB', label: { it: 'incontro con l’oggetto', en: 'encounter with the object' } },
      { id: 'pl', label: { it: 'piacere', en: 'pleasure' } },
      { id: 'neg', cls: 'violet', when: () => !!C && C.tauMin < -1e-6 * C.S.tinf }
    ],
    tools: [{ icon: 'play', title: LBL.replay, toggle: true, onClick: (mm, b) => panel.toggleReplay(b) }],
    save: () => panel.exportImage(),
    file: 'piacere-dinamico.png',
    onChange: () => refresh()
  });

  function compute() {
    const V = m.vals;
    const P = { w0: V.w0, g: V.g, Q: V.Q, a: V.a, wF: V.wF }, f = parseFloat(V.end) / 100;
    const key = JSON.stringify([P, f]);
    if (key !== cKey) { cKey = key; C = M.course(P, f); }
    let top = M.YTOP * C.tauMax;
    let env = null;
    if (V.env) {
      const k2 = JSON.stringify([P.w0, P.g, P.Q, f, C.tB]);
      if (k2 !== eKey) {
        eKey = k2;
        const et = M.envelopeTimes(P, f), n = 400, ts = [], ys = [];
        for (let i = 0; i <= n; i++) { const x = C.tB * i / n; ts.push(x); ys.push(et.S.envelope(x)); }
        E = { ...et, ts, ys };
      }
      env = E;
      top = Math.max(top, 1.045 * C.S.tinf);
    }
    const k = V.pm === 'mag' && C.vorMax > 0 ? magnify(C.vorMax, top, 0.3) : 1;
    // la scritta del Vorlust indica il pulso più vicino ai tre quarti della salita, come nel disegno
    let pick = null;
    for (const fl of C.falls) if (!pick || Math.abs(fl.tMax - 0.75 * C.tB) < Math.abs(pick.tMax - 0.75 * C.tB)) pick = fl;
    return {
      t: C.t, tau: C.tau, p: C.p, x: [0, C.xmax], y: [Math.min(0, 1.15 * C.tauMin), top], ny: 5,
      pScale: k > 1 ? k : fitFactor(C.endlust.p, top),
      marks: {
        vorlust: pick && { t: pick.tMax, v: pick.pMax },
        endlust: { t: C.tB, v: 0.77 * C.endlust.p },
        befr: { t: C.tB + 0.55 * C.dur, v: 0.45 * C.tauB }
      },
      probe: t => C.at(t),
      under: env && ((ctx, plot, pal, tEnd) => {
        // asintoto, inviluppo (la (3) senza forzamento) e flesso
        const r = plot.o.rect, n = env.ts.findIndex(x => x > tEnd);
        plot.hline(ctx, C.S.tinf, { color: pal.aux, width: 1, dash: [5, 4] });
        drawRich(ctx, `$\\tau_{\\infty}$ = ${fmtSig(C.S.tinf, 3)}`, r.x + 8, plot.Y(C.S.tinf) - 6, { size: 12.5, color: '#555', halo: 3 });
        plot.line(ctx, env.ts, env.ys, { color: pal.aux, width: 1.5, dash: [7, 4], n: n < 0 ? env.ts.length : n });
      }),
      over: env && env.tInfl != null && ((ctx, plot, pal, tEnd) => {
        if (env.tInfl > tEnd || env.tInfl > C.tB) return;
        const y = env.S.envelope(env.tInfl), X = plot.X(env.tInfl), Y = plot.Y(y);
        ctx.save();
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#444';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(X, Y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        drawRich(ctx, tr(T.infl), X + 9, Y + 14, { size: 12.5, italic: true, color: '#444', halo: 3 });
      })
    };
  }

  panel = createPanel(m, { compute, variant: () => variant, labels: () => !!m.vals.lab });

  function refresh() {
    panel.redraw();
    const S = C.S, z = S.zeta, n = C.falls.length;
    m.readout('asym', fmtSig(S.tinf, 3));
    m.readout('damp', `${fmtSig(z, 3)} &nbsp; ${GREY(tr(Math.abs(z - 1) < 0.005 ? T.crit : z > 1 ? T.over : T.under))}`);
    m.readout('falls', n === 0 ? tr(T.none) : `${n} &nbsp; ${GREY(`${tr(T.first)} <i>t</i> = ${fmtSig(C.falls[0].t0, 3)}`)}`);
    m.readout('tB', `<i>t</i> = ${fmtSig(C.tB, 3)}`);
    m.readout('pl', `<i>Vorlust</i> ${n === 0 ? tr(T.nil) : `${tr(T.upTo)} ${fmtSig(C.vorMax, 3)}`} &nbsp; <i>Endlust</i> ${fmtSig(C.endlust.p, 3)}`);
    m.readout('neg', `${tr(T.neg)} ${fmtSig(C.tauMin, 2)}${tr(T.negEnd)}`);
    // l'avviso compare nello stesso fotogramma in cui la tensione scende sotto lo zero
    const neg = m.roEls?.find(x => x.r.id === 'neg');
    if (neg) neg.b.style.display = C.tauMin < -1e-6 * S.tinf ? '' : 'none';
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
