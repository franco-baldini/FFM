// Figura dinamica «sombrero» — libro: §10.1, Figura 23.
import { Manipulate, tr, fmt, onLang, I18N } from '../../assets/ffm-ui.js';
import { View3D } from '../../assets/ffm-3d.js';
import { Plot2D, drawRich, sizeCanvas } from '../../assets/ffm-2d.js';
import { CMAPS, MMA, BOOK, rgba } from '../../assets/ffm-colors.js';
import EQ from './equations.js';
import * as M from './model.js';

const DEG = Math.PI / 180;
const RANGE = { x: [-1.6, 1.6], y: [-1.6, 1.6], z: [-1.9, 0.6] };
const ZTOP = 0.5, RDOM = 1.6, STRIP_H = 184;
const SURF_A = [0.98, 0.8, 0.56];
const GOLD = '#c99700', VALLEY = '#e08a00';
const Pv = V => ({ mu: V.mu, la: V.la, ep: V.ep });
const BASINS = [{ it: 'orale', en: 'oral' }, { it: 'anale', en: 'anal' }, { it: 'fallico', en: 'phallic' }, { it: 'genitale', en: 'genital' }];

const T = {
  title: { it: 'Il potenziale a sombrero e la rottura di simmetria per selezione di vuoto', en: 'The sombrero potential and symmetry breaking by vacuum selection' },
  ref: { it: 'Nel libro: §10.1, Figura 23', en: 'In the book: §10.1' },
  intro: { it: 'Scegli uno stato notevole, oppure trascina lo stato sulla piastra.', en: 'Pick a notable state, or drag the state on the pad.' },
  caption: {
    it: 'Il potenziale <i>V</i>(<i>φ</i>) = −<i>μ</i><sup>2</sup>|<i>φ</i>|<sup>2</sup> + <i>λ</i>|<i>φ</i>|<sup>4</sup>. Il cocuzzolo centrale è il falso vuoto, un massimo instabile; la valle circolare contiene tutti i minimi; le pareti esterne risalgono. Le leggi sono simmetriche per rotazione attorno all’asse verticale: nessuna direzione angolare è privilegiata. La sfera rossa è lo stato selezionato, un punto della valle che rompe la simmetria. Lo spostamento lungo la valle (freccia dorata) è il modo di Goldstone, a costo energetico nullo; lo spostamento radiale (freccia scura) costa energia. Sul fondo, la stessa superficie come mappa di livelli; sotto, la valle srotolata.',
    en: 'The potential <i>V</i>(<i>φ</i>) = −<i>μ</i><sup>2</sup>|<i>φ</i>|<sup>2</sup> + <i>λ</i>|<i>φ</i>|<sup>4</sup>. The central peak is the false vacuum, an unstable maximum; the circular valley contains all the minima; the outer walls rise again. The laws are symmetric under rotation about the vertical axis: no angular direction is privileged. The red sphere is the selected state, a point of the valley that breaks the symmetry. Displacement along the valley (golden arrow) is the Goldstone mode, at zero energy cost; radial displacement (dark arrow) costs energy. On the floor, the same surface as a contour map; below, the valley unrolled.'
  },
  obsT: { it: 'Che cosa osservare', en: 'What to look for' },
  obs: [
    { it: 'Fai scorrere lo stato lungo la valle con il pulsante ▶ della piastra: Δ<i>V</i> resta zero. Trascinalo verso l’esterno: Δ<i>V</i> cresce.', en: 'Run the state along the valley with the pad’s ▶ button: Δ<i>V</i> stays at zero. Drag it outwards: Δ<i>V</i> grows.' },
    { it: 'Muovi <i>μ</i> e <i>λ</i>: la valle si allarga o si stringe, si abbassa o si alza, ma resta un cerchio di minimi equivalenti.', en: 'Move <i>μ</i> and <i>λ</i>: the valley widens or narrows, sinks or rises, but remains a circle of equivalent minima.' },
    { it: 'Alza <i>ε</i>: la valle si spezza in quattro bacini separati da una soglia bassa; le pulsioni non dominanti restano accessibili.', en: 'Raise <i>ε</i>: the valley breaks into four basins separated by a low barrier; the non-dominant drives remain accessible.' }
  ],
  valid: {
    it: 'Il potenziale vale per ogni <i>μ</i> > 0 e <i>λ</i> > 0; i cursori coprono l’intervallo che il riquadro mostra per intero. Il termine in <i>ε</i> non è nel libro: rende dinamico il pannello (c), dove la rottura discreta di <i>S</i><sub>K</sub> è descritta qualitativamente.',
    en: 'The potential holds for every <i>μ</i> > 0 and <i>λ</i> > 0; the sliders cover the range the box shows in full. The <i>ε</i> term is not in the book: it animates panel (c), where the discrete breaking of <i>S</i><sub>K</sub> is described qualitatively.'
  },
  hint: { it: 'Trascina per ruotare; rotella o due dita per avvicinare; doppio clic per la vista iniziale.', en: 'Drag to rotate; scroll or pinch to zoom; double-click for the initial view.' },
  lTop: { it: 'cocuzzolo (falso vuoto)', en: 'peak (false vacuum)' },
  lValley: { it: 'valle circolare', en: 'circular valley' },
  lState: { it: 'stato selezionato', en: 'selected state' },
  lGold: { it: 'modo di Goldstone', en: 'Goldstone mode' },
  lMass: { it: 'modo massivo', en: 'massive mode' },
  yStrip: { it: '$V$ sulla valle', en: '$V$ on the valley' },
  xStrip: { it: 'angolo lungo la valle', en: 'angle along the valley' },
  legCont: { it: 'valle continua: modo di Goldstone', en: 'continuous valley: Goldstone mode' },
  legDisc: { it: 'valle discreta $S_K$: quattro bacini', en: 'discrete valley $S_K$: four basins' },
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

  let variant = opt.variant || 'A';
  let view = null, built = '';
  const rT = new Float64Array(361);
  const deg = a => ((Math.round(a) % 360) + 360) % 360;
  const st0 = V => { const r = V.sr * M.vRad(Pv(V)); return [r * Math.cos(V.sth * DEG), r * Math.sin(V.sth * DEG)]; };
  const z0 = V => { const [x, y] = st0(V); return M.V(x, y, Pv(V)); };
  const maxSr = V => M.rTop(V.sth * DEG, Pv(V), ZTOP, RDOM) / M.vRad(Pv(V)) * 0.97;

  const HIGH = [0.35, -0.65, 2.75];
  let high = false;
  const lowView = () => { if (high && view) { view.viewDefault(900); high = false; } };
  const highView = () => { if (!high && view) { view.flyTo(HIGH, 1100); high = true; } };
  const pad = {
    id: 'state', th: 'sth', extent: RDOM, speed: 40,
    label: { it: 'stato <span class="ffm-math">φ</span><sub>0</sub>', en: 'state <span class="ffm-math">φ</span><sub>0</sub>' },
    playLabel: { it: 'lungo la valle', en: 'along the valley' },
    stopLabel: { it: 'ferma', en: 'stop' },
    toXY: st0,
    fromXY: (x, y, V) => {
      const P = Pv(V), th = ((Math.atan2(y, x) / DEG) + 360) % 360;
      const rmax = M.rTop(th * DEG, P, ZTOP, RDOM) * 0.97;
      return { sr: Math.min(Math.hypot(x, y), rmax) / M.vRad(P), sth: th };
    },
    ringR: V => M.vRad(Pv(V)),
    show: V => { const [x, y] = st0(V); return `(${fmt(x)}${I18N.lang === 'it' ? '; ' : ', '}${fmt(y)})`; }
  };

  const m = new Manipulate(host.querySelector('.ffm-mount'), {
    id: 'sombrero',
    eq: EQ,
    intro: T.intro,
    params: [
      { id: 'mu', sym: 'μ', name: { it: 'profondità', en: 'depth' }, min: 0.9, max: 1.55, step: 0.01, value: Math.SQRT2, color: MMA[0] },
      { id: 'la', sym: 'λ', name: { it: 'rigidità quartica', en: 'quartic stiffness' }, min: 0.8, max: 1.5, step: 0.01, value: 1, color: MMA[1] },
      { id: 'ep', sym: 'ε', name: { it: 'rottura discreta <i>S</i><sub>K</sub>', en: 'discrete breaking <i>S</i><sub>K</sub>' }, min: 0, max: 0.5, step: 0.01, value: 0, color: BOOK.violet },
      { id: 'sr', hidden: true, min: 0, max: 1.6, value: 1, color: BOOK.red },
      { id: 'sth', hidden: true, min: 0, max: 360, value: 150, wrap: true, color: BOOK.red }
    ],
    pads: [pad],
    checks: [
      { id: 'arrows', label: { it: 'frecce dei modi', en: 'mode arrows' }, value: true },
      { id: 'labels', label: { it: 'etichette', en: 'labels' }, value: true }
    ],
    states: [
      { label: { it: 'Falso vuoto', en: 'False vacuum' }, set: V => { lowView(); return { sr: 0 }; },
        note: { it: 'Lo stato sta sul cocuzzolo: simmetrico come le leggi, ma è un massimo instabile, il falso vuoto.', en: 'The state sits on the peak: as symmetric as the laws, but an unstable maximum, the false vacuum.' } },
      { label: { it: 'Selezione di vuoto', en: 'Vacuum selection' }, set: V => { lowView(); return { sr: 1, sth: 150, ep: 0 }; },
        note: { it: 'Lo stato scende nella valle e si ferma in un punto: le leggi restano simmetriche, lo stato no. È la rottura per selezione di vuoto.', en: 'The state falls into the valley and stops at one point: the laws stay symmetric, the state does not. This is breaking by vacuum selection.' } },
      { label: { it: 'Modo di Goldstone', en: 'Goldstone mode' }, set: V => { lowView(); return { sr: 1, ep: 0 }; }, after: mm => mm.play('sth', { speed: 40 }),
        note: { it: 'Lungo la valle il potenziale non cambia: Δ<i>V</i> resta zero. È il modo di Goldstone, a costo energetico nullo; nel modello, il flusso della coscienza.', en: 'Along the valley the potential does not change: Δ<i>V</i> stays at zero. This is the Goldstone mode, at zero energy cost; in the model, the flow of consciousness.' } },
      { label: { it: 'Modo massivo', en: 'Massive mode' }, set: V => { lowView(); return { sr: Math.min(1.32, maxSr(V)), ep: 0 }; },
        note: { it: 'In direzione radiale lo stato risale la parete e Δ<i>V</i> cresce: il modo massivo costa energia.', en: 'In the radial direction the state climbs the wall and Δ<i>V</i> grows: the massive mode costs energy.' } },
      { label: { it: 'Bacini discreti (<i>S</i><sub>K</sub>)', en: 'Discrete basins (<i>S</i><sub>K</sub>)' }, set: V => { highView(); return { ep: 0.3, sr: 1, sth: 45 }; }, duration: 1300,
        note: { it: 'Per la rottura di <i>S</i><sub>K</sub> la valle si spezza in quattro bacini a soglia bassa: le fasi orale, anale, fallica e genitale.', en: 'With the breaking of <i>S</i><sub>K</sub> the valley breaks into four low-barrier basins: the oral, anal, phallic and genital phases.' } },
      { label: { it: 'Primato genitale', en: 'Genital primacy' }, set: V => { highView(); return { ep: Math.max(V.ep, 0.3), sr: 1, sth: V.sth <= 315 ? 315 : 675 }; }, duration: 3400,
        note: { it: 'La migrazione seriale fra i bacini, che nel libro governa il parametro somatico, fino alla stabilizzazione nel primato genitale; le pulsioni non dominanti restano accessibili a bassa soglia.', en: 'Serial migration between the basins, governed in the book by the somatic parameter, up to stabilisation in genital primacy; the non-dominant drives remain accessible at a low threshold.' } }
    ],
    equations: [
      { key: 'V', cls: 'yellow' },
      { key: 'valley', cls: 'blue' },
      { key: 'SK', cls: 'violet', tag: { it: 'illustra il pannello (c) della figura', en: 'illustrates panel (c) of the figure' }, when: V => V.ep > 0.001 }
    ],
    readouts: [
      { id: 'v', eq: 'ro_v', value: V => fmt(M.vRad(Pv(V))) },
      { id: 'V0', eq: 'ro_V', value: V => fmt(z0(V), 3) },
      { id: 'dV', eq: 'ro_dV', value: V => fmt(z0(V) - M.Vmin(Pv(V)), 3) },
      { id: 'b', label: { it: 'soglia fra i bacini', en: 'barrier between basins' }, eq: 'ro_b', value: V => fmt(V.ep), when: V => V.ep > 0.001, cls: 'violet' }
    ],
    tools: [
      { icon: 'top', title: T.top, onClick: () => { view.viewTop(); return false; } },
      { icon: 'rotate', title: T.rot, toggle: true, onClick: () => { view.auto = !view.auto; return view.auto; } }
    ],
    save: () => exportImage(),
    file: 'sombrero.png',
    onChange: V => update(V),
    onReset: () => { high = false; view.viewDefault(700); }
  });

  const g = m.graphics;
  const g3 = document.createElement('div');
  const cv = document.createElement('canvas');
  cv.className = 'ffm-2dc';
  const hint = document.createElement('div');
  hint.className = 'ffm-hint';
  g.append(g3, cv, hint);
  view = new View3D(g3, { range: RANGE, box: [1, 1, 0.62], axes: { x: '$\\varphi_1$', y: '$\\varphi_2$', z: '$V$' }, lighting: variant === 'A' ? 'mathematica' : 'neutral' });
  view.renderer.domElement.addEventListener('dblclick', () => view.viewDefault());
  const hintT = () => { hint.textContent = tr(T.hint); };
  onLang(() => { hintT(); view.dirty = true; drawStrip(); });
  hintT();
  new ResizeObserver(() => drawStrip()).observe(g);

  function update(V) {
    if (!view) return;
    const P = Pv(V), v = M.vRad(P), vmin = M.Vmin(P);
    const key = [P.mu, P.la, P.ep, variant].map(x => (typeof x === 'number' ? x.toFixed(4) : x)).join('|');
    if (key !== built) {
      built = key;
      for (let k = 0; k <= 360; k++) rT[k] = M.rTop(k * DEG, P, ZTOP, RDOM);
      const f = (x, y) => M.V(x, y, P);
      const lo = vmin, hi = ZTOP;
      const cmap = variant === 'C' ? CMAPS.book : CMAPS.mma;
      if (view.lighting !== (variant === 'A' ? 'mathematica' : 'neutral')) view.setLighting(variant === 'A' ? 'mathematica' : 'neutral');
      view.polarSurface('surf', {
        f, rOf: th => rT[deg(th / DEG)], nr: 64, nt: 180, rings: 11, spokes: 24,
        color: SURF_A, colorBy: variant === 'A' ? null : z => cmap((z - lo) / (hi - lo))
      });
      view.floorMap('floor', { f, inside: (x, y) => Math.hypot(x, y) <= rT[deg(Math.atan2(y, x) / DEG)], cmap, lo, hi, bands: 15 });
      const vp = [];
      for (let k = 0; k <= 120; k++) { const th = k * 3 * DEG; vp.push([v * Math.cos(th), v * Math.sin(th), M.valleyV(th, P)]); }
      view.path('valley', vp, { r: 0.0075, color: VALLEY, lift: 0.006, glow: 0.45 });
      view.sphere('top', [0, 0, M.V(0, 0, P)], { r: 0.024, color: '#151515', glow: 0.05 });
    }
    const [x0, y0] = st0(V), zz = M.V(x0, y0, P), r0 = Math.hypot(x0, y0), th0 = V.sth * DEG;
    view.sphere('state', [x0, y0, zz], { r: 0.05, color: BOOK.red });
    const showA = V.arrows && r0 > 0.2 * v && P.ep <= 0.001;
    let ge = null, re = null;
    if (showA) {
      const gp = [];
      for (let k = 0; k <= 24; k++) { const th = th0 + k / 24 * 48 * DEG, x = r0 * Math.cos(th), y = r0 * Math.sin(th); gp.push([x, y, M.V(x, y, P)]); }
      view.path('gold', gp, { r: 0.013, color: GOLD, head: 0.085, lift: 0.04, glow: 0.4 });
      const r1 = Math.min(r0 + 0.42 * v, rT[deg(V.sth)] * 0.98);
      const rp = [];
      for (let k = 0; k <= 16; k++) { const r = r0 + (r1 - r0) * k / 16, x = r * Math.cos(th0), y = r * Math.sin(th0); rp.push([x, y, M.V(x, y, P)]); }
      view.path('rad', rp, { r: 0.013, color: BOOK.slate, head: 0.085, lift: 0.04, glow: 0.25 });
      ge = gp[gp.length - 1];
      re = rp[rp.length - 1];
    }
    view.show('gold', showA);
    view.show('rad', showA);
    const valleyAt = vw => { const th = vw.camAz() + Math.PI + 58 * DEG * (Math.sin(vw.camAz() + Math.PI - th0) > 0 ? 1 : -1); return [v * Math.cos(th), v * Math.sin(th), M.valleyV(th, P)]; };
    const hub = [0, 0, M.V(0, 0, P)];
    view.labels = !V.labels ? [] : [
      { p: hub, text: T.lTop, dx: 10, dy: -14, color: '#333' },
      ...(P.ep <= 0.001 ? [{ p: valleyAt, text: T.lValley, away: hub, dist: 14, color: '#a05a00' }] : []),
      ...(V.sr > 0.05 ? [{ p: [x0, y0, zz], text: T.lState, away: hub, dist: 18, color: BOOK.red, weight: 700 }] : []),
      ...(showA ? [
        { p: ge, text: T.lGold, away: [x0, y0, zz], dist: 14, color: '#7d5f00' },
        { p: re, text: T.lMass, away: hub, dist: 14, color: BOOK.slate }
      ] : []),
      ...(P.ep > 0.001 ? BASINS.map((b, i) => {
        const a = 45 + 90 * i, th = a * DEG, x = v * Math.cos(th), y = v * Math.sin(th);
        const here = V.sr > 0.6 && Math.abs(((V.sth - a + 540) % 360) - 180) < 16;
        return { p: [x, y, M.V(x, y, P)], text: b, away: hub, dist: 26, color: BOOK.violet, italic: true, show: !here };
      }) : [])
    ];
    view.dirty = true;
    drawStrip();
  }

  function stripDraw(ctx, W, H) {
    const V = m.vals, P = Pv(V), vmin = M.Vmin(P), S = Math.max(0.6, P.ep + 0.32);
    const p = new Plot2D({
      rect: { x: 66, y: 30, w: W - 66 - 16, h: H - 30 - 44 }, x: [0, 360], y: [vmin - 0.3 * S, vmin + S],
      style: variant === 'B' ? 'axes' : 'frame', grid: variant === 'B', ny: 3,
      xTicks: { vals: [0, 90, 180, 270, 360], step: 90, minor: 3, d: 0 }, xFmt: u => `${u}°`,
      yLabel: tr(T.yStrip), yLabelGap: 48, xLabel: tr(T.xStrip)
    });
    p.frame(ctx);
    const xs = [], ys = [];
    for (let k = 0; k <= 360; k += 1) { xs.push(k); ys.push(M.valleyV(k * DEG, P)); }
    if (P.ep > 0.001) {
      p.fillTo(ctx, xs, ys, vmin, { color: rgba(BOOK.violet, 0.09), above: true });
      p.line(ctx, xs, ys, { color: BOOK.violet, width: 2.4 });
    }
    p.line(ctx, [0, 360], [vmin, vmin], { color: '#dba600', width: 3.2 });
    if (P.ep > 0.001) BASINS.forEach((b, i) => drawRich(ctx, tr(b), p.X(45 + 90 * i), p.Y(vmin) + 15, { align: 'center', size: 12.5, italic: true, color: BOOK.violet }));
    if (V.sr > 0.05) {
      const th = ((V.sth % 360) + 360) % 360, zz = z0(V);
      p.dot(ctx, th, Math.min(p.o.y[1], Math.max(p.o.y[0], zz)), { color: BOOK.red, r: 5.5 });
    }
    // legenda sopra il riquadro
    let x = p.X(0);
    const leg = (txt, col, w) => {
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x, 15);
      ctx.lineTo(x + 18, 15);
      ctx.stroke();
      ctx.restore();
      x += 24 + drawRich(ctx, tr(txt), x + 24, 15, { mid: true, size: 12.5, color: '#333' }) + 20;
    };
    leg(T.legCont, '#dba600', 3.2);
    if (P.ep > 0.001) leg(T.legDisc, BOOK.violet, 2.4);
  }

  function drawStrip() {
    const W = cv.clientWidth || g.clientWidth || 600;
    stripDraw(sizeCanvas(cv, W, STRIP_H), W, STRIP_H);
  }

  function exportImage() {
    const s = 3, a = view.exportPNG(s), W = cv.clientWidth;
    const out = document.createElement('canvas');
    out.width = a.width;
    out.height = a.height + Math.round(STRIP_H * s);
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(a, 0, 0);
    const b = document.createElement('canvas');
    stripDraw(sizeCanvas(b, W, STRIP_H, s), W, STRIP_H);
    ctx.drawImage(b, 0, a.height);
    return out;
  }

  return {
    m, view,
    setVariant(v) { variant = v; built = ''; m.queue(); }
  };
}
