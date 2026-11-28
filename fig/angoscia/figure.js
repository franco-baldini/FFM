// Figura dinamica «angoscia» — libro: §4.5, Figura 7.
import { Manipulate, tr, fmt, onLang } from '../../assets/ffm-ui.js';
import { Plot2D, drawRich, sizeCanvas, niceTicks } from '../../assets/ffm-2d.js';
import { MMA, BOOK, rgba } from '../../assets/ffm-colors.js';
import EQ from './equations.js';
import * as M from './model.js';

const PAL = {
  A: { Q: MMA[0], T: '#5D9EC7', tau: MMA[1], v: MMA[2], g: MMA[4], thr: MMA[3], fill: rgba(MMA[3], 0.2), hi: '#c0392b', lo: '#5d7d10' },
  C: { Q: BOOK.grey, T: '#7a7a7a', tau: BOOK.red, v: BOOK.fibre, g: BOOK.violet, thr: '#8a8a8a', fill: rgba('#e57373', 0.32), hi: BOOK.red, lo: BOOK.fibre }
};
PAL.B = PAL.A;
const DOT = '<i class="ffm-dot">τ</i>';

const T = {
  title: { it: 'L’angoscia automatica e il segnale d’angoscia nel modello scalare', en: 'Automatic anxiety and the anxiety signal in the scalar model' },
  ref: { it: 'Nel libro: §4.5, Figura 7', en: 'In the book: §4.5' },
  intro: { it: 'Scegli uno stato notevole, oppure muovi i cursori.', en: 'Pick a notable state, or move the sliders.' },
  caption: {
    it: `Il modello scalare del §4.5: la (3) con l’afflusso <i>Q</i>(<i>t</i>) al posto dell’eccitazione costante e senza forzamento. Nel regime sovrasmorzato la viscosità porta la velocità della tensione al valore limite <i>Q</i>/<i>γ</i> finché dura l’afflusso. A decidere dell’angoscia non è la quantità immessa ma il tempo in cui lo è, purché la quantità basti: la stessa quantità in un tempo breve porta la derivata sopra la soglia ${DOT}<sub>A</sub> (angoscia automatica), in un tempo lungo la lascia sotto (semplice eccitazione); ma accorciando il tempo la derivata non cresce senza fine, perché sotto il tempo di legame 1/<i>γ</i> l’immissione le aggiunge la quantità stessa e non di più. A tensione ferma una quantità minore della soglia non basta in nessun tempo; dove la tensione sta già salendo ne basta meno: al limite, quanto alla derivata manca per toccare la soglia. Il segnale d’angoscia è la copia: l’Io immette una piccola quantità di eccitazione nel più breve tempo possibile e la derivata supera la soglia per un istante.`,
    en: `The scalar model of §4.5: eq. (3) with the inflow <i>Q</i>(<i>t</i>) in place of the constant excitation and without forcing. In the overdamped regime viscosity brings the rate of tension to the limit value <i>Q</i>/<i>γ</i> as long as the inflow lasts. What decides anxiety is not the quantity let in but the time in which it is let in, provided the quantity is enough: the same quantity in a short time pushes the derivative above the threshold ${DOT}<sub>A</sub> (automatic anxiety), in a long time it leaves it below (simple excitation); but shortening the time does not make the derivative grow without end, because below the binding time 1/<i>γ</i> the injection adds to it the quantity itself and no more. With the tension at rest a quantity smaller than the threshold is not enough in any time; where the tension is already rising less is enough: at the limit, what the derivative lacks to reach the threshold. The anxiety signal is the copy: the ego lets in a small quantity of excitation in the shortest possible time and the derivative exceeds the threshold for an instant.`
  },
  obsT: { it: 'Che cosa osservare', en: 'What to look for' },
  obs: [
    { it: `Allunga la durata <i>T</i> a quantità fissa: il picco di ${DOT} scende come <i>q</i>/(<i>Tγ</i>) e a un certo punto passa sotto la soglia.`, en: `Lengthen the duration <i>T</i> at fixed quantity: the peak of ${DOT} falls as <i>q</i>/(<i>Tγ</i>) and at some point drops below the threshold.` },
    { it: `Accorcia la durata fino al minimo: il picco di ${DOT} cresce, ma non senza fine. Sotto il tempo di legame 1/<i>γ</i> l’immissione aggiunge alla derivata la quantità <i>q</i> e non di più. Porta poi <i>q</i> sotto la soglia: a tensione ferma, per quanto breve sia la durata, la derivata non la supera. È la condizione doppia di Freud: un incremento forte e un lasso di tempo breve.`, en: `Shorten the duration to its minimum: the peak of ${DOT} grows, but not without end. Below the binding time 1/<i>γ</i> the injection adds to the derivative the quantity <i>q</i> and no more. Then bring <i>q</i> below the threshold: with the tension at rest, however short the duration, the derivative does not exceed it. This is Freud’s double condition: a strong increase and a short lapse of time.` },
    { it: `Con la quantità ancora sotto la soglia passa all’afflusso dall’Io: l’impulso arriva mentre la tensione sta già salendo – con la viscosità a 3 la derivata è a 0,17 – e la porta oltre la soglia. Dove la tensione sale ne basta meno: al limite, quanto alla derivata manca per toccare la soglia.`, en: `With the quantity still below the threshold switch to the inflow from the ego: the impulse arrives while the tension is already rising – with the viscosity at 3 the derivative is at 0.17 – and takes it over the threshold. Where the tension is rising less is enough: at the limit, what the derivative lacks to reach the threshold.` },
    { it: 'Alza la viscosità <i>γ</i>: lo stesso afflusso produce una derivata minore. È la preparazione del 1920, che agisce sulla curva e non sulla soglia.', en: 'Raise the viscosity <i>γ</i>: the same inflow produces a smaller derivative. This is the preparation of 1920, which acts on the curve, not on the threshold.' },
    { it: 'Scegli «Segnale d’angoscia» e abbassa <i>γ</i>: il tempo sopra soglia si allunga. Con la sola viscosità costituzionale un impulso non si spegne in un lampo ma si prolunga in un trauma: per questo il lattante non può ancora produrre il segnale, e la sua angoscia è angoscia automatica.', en: 'Pick “Anxiety signal” and lower <i>γ</i>: the time above threshold lengthens. With the constitutional viscosity alone an impulse does not die out in a flash but stretches into a trauma: this is why the infant cannot yet produce the signal, and its anxiety is automatic anxiety.' }
  ],
  valid: {
    it: 'Il valore limite <i>Q</i>/<i>γ</i> esiste soltanto nel regime sovrasmorzato: il cursore della viscosità parte dallo smorzamento critico, <i>γ</i> = 2<i>ω</i><sub>0</sub> = 0,8. Sotto lo smorzamento critico la derivata non supera mai il rapporto fra l’afflusso e la frequenza naturale, e la soglia sull’afflusso ha per pavimento il prodotto della frequenza naturale per il valore critico (§4.5). La frequenza naturale <i>ω</i><sub>0</sub> = 0,4 è fissa; i valori sono illustrativi, come nel libro.',
    en: 'The limit value <i>Q</i>/<i>γ</i> exists only in the overdamped regime: the viscosity slider starts at critical damping, <i>γ</i> = 2<i>ω</i><sub>0</sub> = 0.8. Below critical damping the derivative never exceeds the ratio of the inflow to the natural frequency, and the inflow threshold has as its floor the product of the natural frequency and the critical value (§4.5). The natural frequency <i>ω</i><sub>0</sub> = 0.4 is fixed; the values are illustrative, as in the book.'
  },
  yQ: { it: 'afflusso $Q(t)$', en: 'inflow $Q(t)$' },
  yT: { it: 'tensione $\\tau(t)$', en: 'tension $\\tau(t)$' },
  yV: { it: 'derivata $\\dot{\\tau}(t)$', en: 'derivative $\\dot{\\tau}(t)$' },
  xL: { it: 'tempo $t$', en: 'time $t$' },
  thr: { it: 'soglia $\\dot{\\tau}_A$', en: 'threshold $\\dot{\\tau}_A$' },
  hi: { it: 'regime angoscioso', en: 'anxious regime' },
  lo: { it: 'semplice eccitazione', en: 'simple excitation' },
  imp: { it: 'impulso dell’Io', en: 'impulse from the ego' },
  play: { it: 'Riproduci il decorso nel tempo', en: 'Replay the time course' },
  times: { it: 'soglia', en: 'threshold' }
};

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

  let variant = opt.variant || 'A', pal = PAL[variant];
  let tNow = null, playBtn = null, simKey = '', sim = null;
  const cv = document.createElement('canvas');
  cv.className = 'ffm-2dc';

  const m = new Manipulate(host.querySelector('.ffm-mount'), {
    id: 'angoscia',
    eq: EQ,
    intro: T.intro,
    params: [
      { id: 'q', sym: 'q', name: { it: 'quantità', en: 'quantity' }, min: 0.4, max: 8, step: 0.1, value: 5.4, digits: 1, color: pal.Q },
      { id: 'T', sym: 'T', name: { it: 'durata dell’afflusso', en: 'inflow duration' }, min: 0.2, max: 12, step: 0.05, value: 0.9, color: pal.T, disabled: V => V.src === 'ego' },
      { id: 'g', sym: 'γ', name: { it: 'viscosità', en: 'viscosity' }, min: 0.8, max: 15, step: 0.05, value: 3, color: pal.g },
      { id: 'th', sym: `${DOT}<sub>A</sub>`, name: { it: 'soglia', en: 'threshold' }, min: 0.2, max: 1.2, step: 0.01, value: 0.5, color: pal.thr }
    ],
    setters: [
      { id: 'src', label: { it: 'afflusso', en: 'inflow' }, value: 'exc', options: [{ v: 'exc', label: { it: 'dall’eccitazione', en: 'from excitation' } }, { v: 'ego', label: { it: 'dall’Io (segnale)', en: 'from the ego (signal)' } }] },
      { id: 'prof', label: { it: 'profilo', en: 'profile' }, value: 'rect', when: V => V.src === 'exc', options: [{ v: 'rect', label: { it: 'costante', en: 'constant' } }, { v: 'ramp', label: { it: 'crescente', en: 'rising' } }] }
    ],
    states: [
      { label: { it: 'Angoscia automatica', en: 'Automatic anxiety' }, set: { src: 'exc', prof: 'rect', q: 5.4, T: 0.9, g: 3, th: 0.5 },
        note: { it: 'La stessa quantità in un tempo breve: la curva fa un angolo, la derivata salta sopra la soglia e vi resta finché dura l’afflusso; poi ricade nel tempo 1/<i>γ</i>.', en: 'The same quantity in a short time: the curve makes a corner, the derivative jumps above the threshold and stays there while the inflow lasts; then it falls back in the time 1/<i>γ</i>.' } },
      { label: { it: 'Stessa quantità, tempo lungo', en: 'Same quantity, long time' }, set: { src: 'exc', prof: 'ramp', q: 5.4, T: 12, g: 3, th: 0.5 },
        note: { it: 'Un bisogno che cresce di continuo: la derivata resta sotto la soglia per tutta la salita. Spiacevole, anche molto, ma non angoscioso.', en: 'A need that keeps growing: the derivative stays below the threshold throughout the rise. Unpleasant, even very, but not anxious.' } },
      { label: { it: 'Segnale d’angoscia', en: 'Anxiety signal' }, set: { src: 'ego', q: 1.2, g: 3, th: 0.5 },
        note: { it: 'L’Io immette una piccola quantità di eccitazione nel più breve tempo possibile: un lampo sopra la soglia che si spegne da sé nel tempo 1/<i>γ</i>, mentre la tensione sale di poco.', en: 'The ego lets in a small quantity of excitation in the shortest possible time: a flash above the threshold that dies out by itself in the time 1/<i>γ</i>, while tension rises only a little.' } },
      { label: { it: 'Io preparato (1920)', en: 'Prepared ego (1920)' }, set: { src: 'exc', prof: 'rect', q: 5.4, T: 0.9, g: 13, th: 0.5 },
        note: { it: 'Il sovrainvestimento dei sistemi recettori accresce la viscosità, non la soglia: lo stesso afflusso produce una derivata minore e rientra nel derivabile.', en: 'Hypercathexis of the receptive systems increases viscosity, not the threshold: the same inflow produces a smaller derivative and falls back within the differentiable.' } },
      { label: { it: 'Il lattante', en: 'The infant' }, set: { src: 'exc', prof: 'ramp', q: 5.4, T: 12, g: 0.8, th: 0.3 },
        note: { it: 'Il lattante dispone della sola viscosità costituzionale <i>γ</i><sub>0</sub> e ha una soglia più bassa: anche un bisogno che cresce lentamente porta la derivata oltre la soglia.', en: 'The infant has only the constitutional viscosity <i>γ</i><sub>0</sub> and a lower threshold: even a slowly growing need pushes the derivative over the threshold.' } }
    ],
    equations: [
      { key: 'eom', cls: 'yellow', tag: { it: 'la (3), con <i>Q</i>(<i>t</i>) al posto di <i>Q</i><sub>fonte</sub>, senza forzamento; <i>ω</i><sub>0</sub> = 0,4', en: 'eq. (3), with <i>Q</i>(<i>t</i>) in place of <i>Q</i><sub>source</sub>, no forcing; <i>ω</i><sub>0</sub> = 0.4' } },
      { key: 'Qrect', cls: 'blue', tag: { it: '<i>t</i><sub>0</sub> = 1', en: '<i>t</i><sub>0</sub> = 1' }, when: V => V.src === 'exc' && V.prof === 'rect' },
      { key: 'Qramp', cls: 'blue', tag: { it: '<i>t</i><sub>0</sub> = 1', en: '<i>t</i><sub>0</sub> = 1' }, when: V => V.src === 'exc' && V.prof === 'ramp' },
      { key: 'Qego', cls: 'blue', tag: { it: '<i>Q</i><sub>0</sub> = 0,6; <i>t</i><sub>1</sub> = 4', en: '<i>Q</i><sub>0</sub> = 0.6; <i>t</i><sub>1</sub> = 4' }, when: V => V.src === 'ego' },
      { key: 'lim', cls: 'violet' }
    ],
    readouts: [
      { id: 'peak', label: { it: 'picco', en: 'peak' }, eq: 'ro_peak' },
      { id: 'above', label: { it: 'sopra soglia per', en: 'above threshold for' } },
      { id: 'lim', label: { it: 'valore limite', en: 'limit value' }, eq: 'ro_lim' },
      { id: 'aff', label: { it: 'soglia sull’afflusso', en: 'inflow threshold' }, eq: 'ro_aff' }
    ],
    tools: [{ icon: 'play', title: T.play, toggle: true, onClick: (mm, b) => { playBtn = b; return togglePlay(); } }],
    save: () => exportImage(),
    file: 'angoscia.png',
    onChange: () => redraw()
  });
  m.graphics.appendChild(cv);
  new ResizeObserver(() => redraw()).observe(m.graphics);
  onLang(() => redraw());

  const heightFor = W => Math.round(Math.min(560, Math.max(440, W * 0.6)));

  function getSim(V) {
    const tEnd = V.src === 'ego' ? 8 : 14;
    const p = { src: V.src, prof: V.prof, q: V.q, T: V.T, g: V.g };
    const key = JSON.stringify([p, tEnd]);
    if (key !== simKey) { simKey = key; sim = M.simulate(p, tEnd); sim.p = p; sim.tEnd = tEnd; }
    return sim;
  }
  const niceTop = v => { const t = niceTicks(0, v, 4), last = t.vals[t.vals.length - 1]; return last >= v - 1e-9 ? last : last + t.step; };

  function draw(ctx, W, H) {
    const V = m.vals, s = getSim(V), met = M.metrics(s, V.th), thr = V.th, tEnd = s.tEnd;
    const n = tNow == null ? s.t.length : s.t.findIndex(t => t > tNow) === -1 ? s.t.length : s.t.findIndex(t => t > tNow);
    const L = 74, R = 18, Tm = 10, B = 50, gap = 16;
    const avail = H - Tm - B - 2 * gap, h1 = Math.round(avail * 0.24), h2 = Math.round(avail * 0.33), h3 = avail - h1 - h2;
    const style = variant === 'B' ? 'axes' : 'frame', grid = variant === 'B';
    const xTicks = niceTicks(0, tEnd, tEnd > 10 ? 7 : 8);
    const Qs = s.t.map(t => M.Qof(s.p, t));
    const Qmax = V.src === 'ego' ? M.Q0 : Math.max(...Qs);
    const tauMax = Math.max(0.5, ...s.x);
    const vMin = Math.min(...s.v), vMax = Math.max(...s.v);
    const base = { x: [0, tEnd], style, grid, xTicks, nx: 7, yLabelGap: 52 };
    const p1 = new Plot2D({ ...base, rect: { x: L, y: Tm, w: W - L - R, h: h1 }, y: [0, niceTop(Math.max(1, V.src === 'ego' ? 2 : 1.12 * Qmax))], xLabels: false, ny: 3, yLabel: tr(T.yQ) });
    const p2 = new Plot2D({ ...base, rect: { x: L, y: Tm + h1 + gap, w: W - L - R, h: h2 }, y: [0, niceTop(1.12 * tauMax)], xLabels: false, ny: 3, yLabel: tr(T.yT) });
    const p3 = new Plot2D({ ...base, rect: { x: L, y: Tm + h1 + h2 + 2 * gap, w: W - L - R, h: h3 }, y: [Math.min(-0.1, vMin * 1.1), niceTop(Math.max(1, 1.12 * vMax, 1.45 * thr))], ny: 4, yLabel: tr(T.yV), xLabel: tr(T.xL) });
    for (const p of [p1, p2, p3]) p.frame(ctx);
    // afflusso
    p1.line(ctx, s.t, Qs, { color: pal.Q, n });
    if (V.src === 'ego' && (tNow == null || tNow >= M.T1)) {
      p1.arrowUp(ctx, M.T1, M.Q0, p1.o.y[1] * 0.98, { color: pal.Q });
      drawRich(ctx, `${tr(T.imp)}: $q$ = ${fmt(V.q, 1)}`, p1.X(M.T1) + 8, p1.o.rect.y + 16, { size: 12.5, color: '#333' });
    }
    // tensione
    p2.line(ctx, s.t, s.x, { color: pal.tau, n });
    // derivata
    p3.fillTo(ctx, s.t, s.v, thr, { color: pal.fill, above: true, n });
    p3.hline(ctx, thr, { color: pal.thr, width: 1.3, dash: [6, 4] });
    p3.line(ctx, s.t, s.v, { color: pal.v, n });
    const r3 = p3.o.rect;
    drawRich(ctx, tr(T.thr), r3.x + r3.w - 6, p3.Y(thr) - 9, { align: 'right', size: 12.5, color: '#444', halo: 3 });
    drawRich(ctx, tr(T.hi), r3.x + r3.w - 6, r3.y + 15, { align: 'right', size: 12.5, italic: true, color: pal.hi, halo: 3 });
    drawRich(ctx, tr(T.lo), r3.x + r3.w - 6, r3.y + r3.h - 8, { align: 'right', size: 12.5, italic: true, color: pal.lo, halo: 3 });
    if (tNow != null) {
      const i = Math.max(0, n - 1);
      p1.dot(ctx, s.t[i], Qs[i], { color: pal.Q, r: 4 });
      p2.dot(ctx, s.t[i], s.x[i], { color: pal.tau, r: 4 });
      p3.dot(ctx, s.t[i], s.v[i], { color: pal.v, r: 4 });
    }
    return met;
  }

  function redraw() {
    const W = cv.clientWidth || m.graphics.clientWidth || 700, H = heightFor(W);
    const met = draw(sizeCanvas(cv, W, H), W, H);
    const V = m.vals;
    const lim = V.src === 'ego' ? M.Q0 / V.g : (V.prof === 'ramp' ? 2 * V.q / V.T : V.q / V.T) / V.g;
    m.readout('peak', `${fmt(met.peak)} <span style="color:#666">= ${fmt(met.peak / V.th, 1)} × ${tr(T.times)}</span>`);
    m.readout('above', fmt(met.above));
    m.readout('lim', fmt(lim));
    m.readout('aff', fmt(V.g * V.th));
  }

  function togglePlay() {
    if (tNow != null) { tNow = null; redraw(); return false; }
    const t0 = performance.now(), dur = 6000;
    const step = now => {
      if (tNow == null) return;
      const s = getSim(m.vals);
      tNow = Math.min(s.tEnd, (now - t0) / dur * s.tEnd);
      redraw();
      if (tNow < s.tEnd) requestAnimationFrame(step);
      else { tNow = null; redraw(); playBtn?.setAttribute('aria-pressed', 'false'); }
    };
    tNow = 0;
    requestAnimationFrame(step);
    return true;
  }

  function exportImage() {
    const W = cv.clientWidth, H = heightFor(W), c = document.createElement('canvas');
    const ctx = sizeCanvas(c, W, H, 3);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);
    draw(ctx, W, H);
    return c;
  }

  return {
    m,
    setVariant(v) {
      variant = v;
      pal = PAL[v];
      m.setColors({ q: pal.Q, T: pal.T, g: pal.g, th: pal.thr });
      redraw();
    }
  };
}
