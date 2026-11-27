// ffm-ui.js — il pannello alla Manipulate delle figure dinamiche di FFM:
// lingua, cursori, piastra 2D, pulsanti degli stati notevoli, animazioni,
// equazioni con le variabili colorate, letture, esportazione dell'immagine.

export const I18N = { lang: 'it', subs: new Set() };
export const tr = o => (o == null ? '' : typeof o === 'string' ? o : (o[I18N.lang] ?? o.it ?? ''));

export function fmt(v, d = 2) {
  if (!Number.isFinite(v)) return '—';
  let s = (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d);
  if (s.startsWith('-')) s = '−' + s.slice(1);
  return I18N.lang === 'it' ? s.replace('.', ',') : s;
}

// cifre significative, senza zeri in coda: per le grandezze che spaziano su più ordini
export function fmtSig(v, sig = 3) {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  const d = Math.max(0, Math.min(6, sig - 1 - Math.floor(Math.log10(Math.abs(v)) + 1e-12)));
  let s = (+v.toPrecision(sig)).toFixed(d);
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  if (s.startsWith('-')) s = '−' + s.slice(1);
  return I18N.lang === 'it' ? s.replace('.', ',') : s;
}

// Cursori a scala non lineare: la posizione sul binario va da 0 a 1.
//   scale: 'log' – logaritmica; zeroAtMin: all'estremo sinistro il valore è zero esatto;
//   scale: 'inv' – lineare nel reciproco del valore; ai due estremi il valore è quello esatto di min e di max.
// sig: cifre a cui il valore è arrotondato.
// Cursori a scala lineare, in più:
//   maxOf(valori): l'estremo destro dipende dagli altri valori (per esempio la durata di un moto), e segue i loro cambiamenti;
//   once: true – l'animazione va da dove si trova fino all'estremo destro e lì si ferma, invece di tornare indietro;
//   view: true – muoverlo non fa uscire dallo stato notevole (per esempio il tempo lungo un moto già fissato dagli altri valori).
const isInv = p => p.scale === 'inv';
const isLog = p => p.scale === 'log' || isInv(p);
const pos01 = (p, v) => (isInv(p)
  ? (v <= p.min ? 0 : Math.min(1, (1 / p.min - 1 / v) / (1 / p.min - 1 / p.max)))
  : isLog(p)
    ? (v <= p.min ? 0 : Math.min(1, Math.log(v / p.min) / Math.log(p.max / p.min)))
    : (v - p.min) / (p.max - p.min));
const val01 = (p, x) => {
  if (isInv(p)) {
    if (x <= 0) return p.min;
    if (x >= 1) return p.max;
    return Math.min(p.max, Math.max(p.min, +(1 / (1 / p.min - x * (1 / p.min - 1 / p.max))).toPrecision(p.sig ?? 3)));
  }
  return isLog(p)
    ? (x <= 0 && p.zeroAtMin ? 0 : +(p.min * (p.max / p.min) ** Math.min(1, Math.max(0, x))).toPrecision(p.sig ?? 3))
    : p.min + x * (p.max - p.min);
};
const show = (p, v) => (isLog(p) ? fmtSig(v, p.sig ?? 3) : fmt(v, p.digits ?? 2));

export function initLang() {
  let l = null;
  try { l = localStorage.getItem('ffm-lang'); } catch (e) { l = null; }
  if (l !== 'it' && l !== 'en') l = (navigator.language || 'it').toLowerCase().startsWith('it') ? 'it' : 'en';
  I18N.lang = l;
  document.documentElement.lang = l;
}
export function setLang(l) {
  I18N.lang = l;
  document.documentElement.lang = l;
  try { localStorage.setItem('ffm-lang', l); } catch (e) { /* senza memoria locale va bene lo stesso */ }
  I18N.subs.forEach(f => f());
}
export const onLang = f => I18N.subs.add(f);

export function mountLangSwitch(host) {
  host.classList.add('ffm-lang');
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', 'Lingua / Language');
  const bs = ['it', 'en'].map(l => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = l.toUpperCase();
    b.addEventListener('click', () => setLang(l));
    host.appendChild(b);
    return [l, b];
  });
  const sync = () => bs.forEach(([l, b]) => b.setAttribute('aria-pressed', String(I18N.lang === l)));
  onLang(sync);
  sync();
}

export function applyI18n(root, dict) {
  const run = () => {
    root.querySelectorAll('[data-i18n]').forEach(e => {
      const v = dict[e.dataset.i18n];
      if (v != null) e.innerHTML = tr(v);
    });
  };
  onLang(run);
  run();
}

const ICONS = {
  reset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.2v4.6h4.6"/></svg>',
  save: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v10.5"/><path d="M7.3 10l4.7 4.7 4.7-4.7"/><path d="M5 19.2h14"/></svg>',
  rotate: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.6 12a7.6 7.6 0 0 1-13.6 4.7"/><path d="M4.4 12a7.6 7.6 0 0 1 13.6-4.7"/><path d="M18.4 3.6v3.6h-3.6"/><path d="M5.6 20.4v-3.6h3.6"/></svg>',
  top: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="4.5" width="15" height="15" rx="1.5"/><circle cx="12" cy="12" r="3.4"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L18.6 12z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.5v13M15.5 5.5v13"/></svg>'
};

const UI = {
  states: { it: 'Stati notevoli', en: 'Notable states' },
  plus: { it: 'Valore e animazione', en: 'Value and animation' },
  value: { it: 'valore', en: 'value' },
  speed: { it: 'velocità', en: 'speed' },
  slow: { it: 'lenta', en: 'slow' },
  normal: { it: 'normale', en: 'normal' },
  fast: { it: 'veloce', en: 'fast' },
  play: { it: 'Avvia', en: 'Play' },
  pause: { it: 'Ferma', en: 'Pause' },
  stepDown: { it: 'Un passo indietro', en: 'Step back' },
  stepUp: { it: 'Un passo avanti', en: 'Step forward' },
  reset: { it: 'Torna alla figura del libro', en: 'Back to the book figure' },
  save: { it: 'Salva l’immagine ad alta risoluzione', en: 'Save a high-resolution image' },
  saveTitle: { it: 'Immagine della vista corrente', en: 'Image of the current view' },
  saveHint: { it: 'Se il pulsante non scarica il file (per esempio dentro claude.ai), fai clic destro sull’immagine e scegli «Salva immagine».', en: 'If the button does not download the file (for instance inside claude.ai), right-click the image and choose “Save image”.' },
  download: { it: 'Scarica PNG', en: 'Download PNG' },
  close: { it: 'Chiudi', en: 'Close' }
};

const ease = u => (u < 0.5 ? 4 * u * u * u : 1 - ((-2 * u + 2) ** 3) / 2);
const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
};

export function showImage(canvas, name) {
  let m = document.querySelector('.ffm-modal');
  if (!m) {
    m = el('div', 'ffm-modal');
    m.innerHTML = '<div class="ffm-modal-box" role="dialog" aria-modal="true"><div class="bar"><strong class="t"></strong><span><a class="ffm-btn dl"></a> <button type="button" class="ffm-btn x"></button></span></div><img alt=""><p class="h"></p></div>';
    document.body.appendChild(m);
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('.x')) m.hidden = true; });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') m.hidden = true; });
  }
  const url = canvas.toDataURL('image/png');
  m.querySelector('.t').textContent = tr(UI.saveTitle) + ` (${canvas.width} × ${canvas.height} px)`;
  const a = m.querySelector('.dl');
  a.href = url;
  a.download = name;
  a.textContent = tr(UI.download);
  m.querySelector('.x').textContent = tr(UI.close);
  m.querySelector('img').src = url;
  m.querySelector('.h').textContent = tr(UI.saveHint);
  m.hidden = false;
}

export class Manipulate {
  constructor(root, spec) {
    this.root = root;
    this.spec = spec;
    this.id = spec.id;
    this.vals = {};
    this.P = {};
    this.anims = {};
    this.tw = null;
    this.ui = {};
    this.active = null;
    for (const p of spec.params) { this.P[p.id] = p; this.vals[p.id] = p.value; }
    for (const s of spec.setters || []) this.vals[s.id] = s.value;
    for (const c of spec.checks || []) this.vals[c.id] = c.value;
    this.book = { ...this.vals };
    this.limits();
    this.build();
    onLang(() => this.relabel());
    this.relabel();
    this.loop = this.loop.bind(this);
    this.last = performance.now();
    this.pending = true;
    requestAnimationFrame(this.loop);
  }

  build() {
    const s = this.spec;
    const box = el('div', 'ffm-manip');
    this.root.appendChild(box);
    this.box = box;
    const ctr = el('div', 'ffm-controls');
    box.appendChild(ctr);
    for (const p of s.params) if (!p.hidden) ctr.appendChild(this.slider(p));
    for (const pd of s.pads || []) ctr.appendChild(this.pad(pd));
    for (const st of s.setters || []) ctr.appendChild(this.setter(st));
    if (s.checks?.length) {
      const w = el('div', 'ffm-setctl');
      for (const c of s.checks) w.appendChild(this.check(c));
      ctr.appendChild(w);
    }
    const row = el('div', 'ffm-row ffm-states');
    box.appendChild(row);
    if (s.states?.length) {
      this.ui.statesL = el('span', 'ffm-row-l');
      row.appendChild(this.ui.statesL);
      this.ui.states = s.states.map(st => {
        const b = el('button', 'ffm-btn');
        b.type = 'button';
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', () => this.goState(st));
        row.appendChild(b);
        return b;
      });
    }
    const tools = el('div', 'ffm-tools');
    row.appendChild(tools);
    this.ui.tools = [];
    const addTool = t => {
      const b = el('button', '', ICONS[t.icon] || '');
      b.type = 'button';
      if (t.toggle) b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        const r = t.onClick(this, b);
        if (t.toggle) b.setAttribute('aria-pressed', String(!!r));
      });
      tools.appendChild(b);
      this.ui.tools.push([t, b]);
    };
    addTool({ icon: 'reset', title: UI.reset, onClick: () => this.reset() });
    for (const t of s.tools || []) addTool(t);
    if (s.save) addTool({ icon: 'save', title: UI.save, onClick: () => showImage(s.save(), s.file || 'figura.png') });
    this.note = el('p', 'ffm-note');
    this.note.setAttribute('aria-live', 'polite');
    box.appendChild(this.note);
    this.eqs = el('div', 'ffm-eqs');
    box.appendChild(this.eqs);
    this.graphics = el('div', 'ffm-graphics');
    box.appendChild(this.graphics);
  }

  slider(p) {
    const row = el('div', 'ffm-ctl');
    const id = `${this.id}-${p.id}`;
    const lab = el('label', 'ffm-lab');
    lab.htmlFor = id;
    const r = el('input', 'ffm-r');
    if (isLog(p)) Object.assign(r, { type: 'range', id, min: 0, max: 1000, step: 1, value: Math.round(1000 * pos01(p, p.value)) });
    else Object.assign(r, { type: 'range', id, min: p.min, max: p.max, step: p.step || 'any', value: p.value });
    r.style.setProperty('--c', p.color);
    const plus = el('button', 'ffm-plus', '+');
    plus.type = 'button';
    plus.setAttribute('aria-expanded', 'false');
    const out = el('output', 'ffm-val');
    out.htmlFor = id;
    const anim = el('div', 'ffm-anim');
    anim.hidden = true;
    const num = el('input');
    const lo = isLog(p) && p.zeroAtMin ? 0 : p.min;
    Object.assign(num, { type: 'number', min: lo, max: p.max, step: isLog(p) ? 'any' : p.step || 'any' });
    const bDn = el('button', 'ffm-btn', '−');
    const bPlay = el('button', 'ffm-btn', '▶');
    const bUp = el('button', 'ffm-btn', '+');
    [bDn, bPlay, bUp].forEach(b => { b.type = 'button'; });
    const spL = el('span');
    const sp = el('div', 'ffm-setter');
    const speeds = [0.06, 0.15, 0.4].map((k, i) => {
      const b = el('button', 'ffm-btn');
      b.type = 'button';
      b.addEventListener('click', () => { this.ui[p.id].speed = k; speedsSync(); if (this.anims[p.id]) this.play(p.id); });
      sp.appendChild(b);
      return [k, b, i];
    });
    const speedsSync = () => speeds.forEach(([k, b]) => b.setAttribute('aria-pressed', String(this.ui[p.id].speed === k)));
    const vl = el('span');
    anim.append(vl, num, bDn, bPlay, bUp, spL, sp);
    // tacche sul binario del cursore (soglie, valori notevoli): {v, label, color}; v può dipendere dagli altri valori
    const rw = el('div', 'ffm-rw');
    rw.appendChild(r);
    const marks = (p.marks || []).map(mk => {
      const t = el('span', 'ffm-mark');
      t.style.setProperty('--mc', mk.color || '#1565c0');
      const l = el('span', 'ffm-mark-l');
      t.appendChild(l);
      rw.appendChild(t);
      return [mk, l, t];
    });
    if (marks.length) row.classList.add('has-marks');
    row.append(lab, rw, plus, out, anim);
    const put = obj => (p.view ? this.viewSet(obj) : this.userSet(obj));
    const stepBy = d => {
      const st = +(p.step || (p.max - p.min) / 100);
      this.stop(p.id);
      if (isLog(p)) put({ [p.id]: val01(p, pos01(p, this.vals[p.id]) + d * 0.01) });
      else put({ [p.id]: Math.min(p.max, Math.max(p.min, this.vals[p.id] + d * st)) });
    };
    r.addEventListener('input', () => { this.stop(p.id); put({ [p.id]: isLog(p) ? val01(p, +r.value / 1000) : +r.value }); this.hl(p.id); });
    r.addEventListener('pointerdown', () => this.hl(p.id));
    r.addEventListener('focus', () => this.hl(p.id));
    r.addEventListener('pointerup', () => this.unhl());
    r.addEventListener('blur', () => this.unhl());
    plus.addEventListener('click', () => {
      anim.hidden = !anim.hidden;
      plus.setAttribute('aria-expanded', String(!anim.hidden));
    });
    num.addEventListener('change', () => {
      const v = parseFloat(String(num.value).replace(',', '.'));
      if (Number.isFinite(v)) { this.stop(p.id); put({ [p.id]: Math.min(p.max, Math.max(lo, v)) }); }
    });
    bDn.addEventListener('click', () => stepBy(-1));
    bUp.addEventListener('click', () => stepBy(1));
    bPlay.addEventListener('click', () => (this.anims[p.id] ? this.stop(p.id) : this.play(p.id)));
    this.ui[p.id] = { row, lab, r, out, num, plus, anim, bPlay, bDn, bUp, spL, vl, speeds, speedsSync, marks, speed: 0.15 };
    speedsSync();
    return row;
  }

  pad(pd) {
    const row = el('div', 'ffm-ctl ffm-padctl');
    const lab = el('div', 'ffm-lab');
    const pad = el('div', 'ffm-pad');
    pad.tabIndex = 0;
    pad.setAttribute('role', 'slider');
    const ring = el('div', 'ring');
    const knob = el('div', 'knob');
    pad.append(ring, knob);
    // pd.paint(ctx, lato, V): disegna il fondo della piastra (per esempio una mappa di livelli)
    let map = null;
    if (pd.paint) {
      map = el('canvas', 'map');
      pad.prepend(map);
      pad.classList.add('painted');
    }
    if (pd.size) { pad.style.width = `${pd.size}px`; pad.style.height = `${pd.size}px`; }
    const side = el('div', 'ffm-padside');
    const out = el('output');
    side.append(out);
    let bPlay = null;
    if (pd.playLabel) {
      bPlay = el('button', 'ffm-btn');
      bPlay.type = 'button';
      side.append(bPlay);
      bPlay.addEventListener('click', () => (this.anims[pd.th] ? this.stop(pd.th) : this.play(pd.th, { speed: pd.speed })));
    }
    row.append(lab, pad, side);
    let down = false;
    const off = () => !!pd.disabled?.(this.vals);
    const pick = e => {
      const b = pad.getBoundingClientRect();
      const x = ((e.clientX - b.left) / b.width * 2 - 1) * pd.extent;
      const y = (1 - (e.clientY - b.top) / b.height * 2) * pd.extent;
      if (pd.th) this.stop(pd.th);
      this.userSet(pd.fromXY(x, y, this.vals));
    };
    pad.addEventListener('pointerdown', e => {
      if (off()) return;
      down = true;
      pad.setPointerCapture(e.pointerId);
      pd.onGrab?.(this);
      pick(e);
      this.hl(null);
    });
    pad.addEventListener('pointermove', e => { if (down) pick(e); });
    const up = () => { if (down) { down = false; pd.onRelease?.(this); } };
    pad.addEventListener('pointerup', up);
    pad.addEventListener('pointercancel', up);
    const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    pad.addEventListener('keydown', e => {
      const k = ARROWS[e.key];
      if (!k || off()) return;
      e.preventDefault();
      const [x, y] = pd.toXY(this.vals);
      const d = pd.extent * 0.04;
      if (pd.th) this.stop(pd.th);
      pd.onGrab?.(this);
      this.userSet(pd.fromXY(x + k[0] * d, y + k[1] * d, this.vals));
    });
    pad.addEventListener('keyup', e => { if (ARROWS[e.key] && !off()) pd.onRelease?.(this); });
    this.ui[pd.id] = { row, lab, pad, ring, knob, out, bPlay, map, pd, key: null };
    return row;
  }

  setter(st) {
    const w = el('div', 'ffm-setctl');
    const lab = el('span', 'ffm-row-l');
    const bar = el('div', 'ffm-setter');
    bar.setAttribute('role', 'group');
    const btns = st.options.map(o => {
      const b = el('button', 'ffm-btn');
      b.type = 'button';
      // view: true = scelta di sola visualizzazione, che non fa uscire dallo stato notevole
      b.addEventListener('click', () => (st.view ? this.viewSet({ [st.id]: o.v }) : this.userSet({ [st.id]: o.v })));
      bar.appendChild(b);
      return b;
    });
    w.append(lab, bar);
    this.ui[st.id] = { w, lab, btns, st };
    return w;
  }

  check(c) {
    const lab = el('label', 'ffm-check');
    const i = el('input');
    i.type = 'checkbox';
    i.id = `${this.id}-${c.id}`;
    const t = el('span');
    lab.append(i, t);
    i.addEventListener('change', () => (c.view ? this.viewSet({ [c.id]: i.checked }) : this.userSet({ [c.id]: i.checked })));
    this.ui[c.id] = { lab, i, t, c };
    return lab;
  }

  relabel() {
    const s = this.spec;
    for (const p of s.params) {
      const u = this.ui[p.id];
      if (!u) continue;
      u.lab.innerHTML = `<span class="ffm-sym" style="color:${p.color}">${tr(p.sym)}</span><span class="ffm-name">${tr(p.name)}</span>`;
      u.plus.title = tr(UI.plus);
      u.plus.setAttribute('aria-label', tr(UI.plus));
      u.vl.textContent = tr(UI.value);
      u.num.setAttribute('aria-label', `${tr(p.name)}: ${tr(UI.value)}`);
      u.spL.textContent = tr(UI.speed);
      u.speeds.forEach(([, b, i]) => { b.textContent = tr([UI.slow, UI.normal, UI.fast][i]); });
      u.bDn.title = tr(UI.stepDown);
      u.bUp.title = tr(UI.stepUp);
      u.marks.forEach(([mk, l]) => { l.innerHTML = tr(mk.label); });
    }
    for (const pd of s.pads || []) {
      const u = this.ui[pd.id];
      u.lab.innerHTML = tr(pd.label);
      u.pad.setAttribute('aria-label', u.lab.textContent);
    }
    for (const st of s.setters || []) {
      const u = this.ui[st.id];
      u.lab.innerHTML = tr(st.label);
      st.options.forEach((o, i) => { u.btns[i].innerHTML = tr(o.label); });
    }
    for (const c of s.checks || []) this.ui[c.id].t.innerHTML = tr(c.label);
    if (this.ui.states) {
      this.ui.statesL.textContent = tr(UI.states);
      s.states.forEach((st, i) => { this.ui.states[i].innerHTML = tr(st.label); });
    }
    for (const [t, b] of this.ui.tools) { b.title = tr(t.title); b.setAttribute('aria-label', tr(t.title)); }
    this.note.innerHTML = this.active ? tr(this.active.note) : (s.intro ? tr(s.intro) : '');
    this.buildEqs();
    this.queue();
  }

  buildEqs() {
    const s = this.spec;
    this.eqs.innerHTML = '';
    this.eqEls = (s.equations || []).map(e => {
      const b = el('div', `ffm-eq ${e.cls || ''}`);
      b.innerHTML = s.eq[`${e.key}_${I18N.lang}`] || s.eq[e.key] || '';
      if (e.tag) b.appendChild(el('span', 'ffm-eqtag', tr(e.tag)));
      this.eqs.appendChild(b);
      return { e, b };
    });
    this.roEls = (s.readouts || []).map(r => {
      const b = el('div', `ffm-eq ffm-ro ${r.cls || 'green'}`);
      const l = el('span', 'l');
      if (r.label) l.innerHTML = `<span>${tr(r.label)}</span>`;
      if (r.eq) l.insertAdjacentHTML('beforeend', s.eq[`${r.eq}_${I18N.lang}`] || s.eq[r.eq] || '');
      const v = el('span', 'v');
      b.append(l, v);
      this.eqs.appendChild(b);
      return { r, b, v };
    });
    this.colorVars();
  }

  colorVars(dimExcept) {
    for (const svg of this.eqs.querySelectorAll('svg')) svg.style.color = dimExcept === undefined ? '' : '#bdbdbd';
    for (const p of this.spec.params) {
      const c = dimExcept === undefined || dimExcept === p.id ? p.color : '#bdbdbd';
      this.eqs.querySelectorAll('.p-' + p.id).forEach(g => { g.style.color = c; });
    }
  }
  hl(id) {
    clearTimeout(this.hlT);
    if (id) this.colorVars(id);
  }
  unhl() {
    clearTimeout(this.hlT);
    this.hlT = setTimeout(() => this.colorVars(), 700);
  }

  setColors(map) {
    for (const [id, c] of Object.entries(map)) {
      if (!this.P[id]) continue;
      this.P[id].color = c;
      this.ui[id]?.r.style.setProperty('--c', c);
    }
    this.relabel();
  }

  readout(id, html) {
    const r = this.roEls?.find(x => x.r.id === id);
    if (r) r.v.innerHTML = html;
  }

  sync() {
    const s = this.spec, V = this.vals;
    for (const p of s.params) {
      const u = this.ui[p.id];
      if (!u) continue;
      if (p.maxOf && +u.r.max !== p.max) { u.r.max = p.max; u.num.max = p.max; }
      if (document.activeElement !== u.r) u.r.value = isLog(p) ? Math.round(1000 * pos01(p, V[p.id])) : V[p.id];
      u.out.textContent = show(p, V[p.id]);
      if (document.activeElement !== u.num) u.num.value = isLog(p) ? String(+(+V[p.id]).toPrecision(4)) : (+V[p.id]).toFixed(p.digits ?? 2);
      for (const [mk, , t] of u.marks) {
        // una tacca il cui valore esce dal binario non si mostra
        const mv = typeof mk.v === 'function' ? mk.v(V) : mk.v, f = pos01(p, mv);
        const ok = Number.isFinite(f) && mv >= p.min * (1 - 1e-9) && mv <= p.max * (1 + 1e-9);
        t.style.display = ok ? '' : 'none';
        if (ok) t.style.left = `calc(8px + (100% - 16px) * ${f})`;
      }
      const dis = !!p.disabled?.(V);
      u.r.disabled = dis;
      u.row.style.opacity = dis ? 0.5 : '';
      const playing = !!this.anims[p.id];
      u.bPlay.textContent = playing ? '❚❚' : '▶';
      u.bPlay.title = tr(playing ? UI.pause : UI.play);
    }
    for (const pd of s.pads || []) {
      const u = this.ui[pd.id];
      const [x, y] = pd.toXY(V);
      const e = pd.extent;
      u.knob.style.left = `${(x / e + 1) * 50}%`;
      u.knob.style.top = `${(1 - (y / e + 1) / 2) * 100}%`;
      const rr = pd.ringR ? pd.ringR(V) / e * 100 : 0;
      Object.assign(u.ring.style, { width: `${rr}%`, height: `${rr}%`, left: `${50 - rr / 2}%`, top: `${50 - rr / 2}%`, display: rr ? '' : 'none' });
      u.out.innerHTML = pd.show(V);
      const dis = !!pd.disabled?.(V);
      u.pad.classList.toggle('off', dis);
      u.pad.setAttribute('aria-disabled', String(dis));
      u.knob.style.display = dis ? 'none' : '';
      if (u.map) {
        const side = u.pad.clientWidth, key = `${side}|${pd.paintKey ? pd.paintKey(V) : ''}`;
        if (side && key !== u.key) {
          u.key = key;
          const s = Math.min(window.devicePixelRatio || 1, 2);
          u.map.width = u.map.height = Math.round(side * s);
          const ctx = u.map.getContext('2d');
          ctx.setTransform(s, 0, 0, s, 0, 0);
          ctx.clearRect(0, 0, side, side);
          pd.paint(ctx, side, V);
        }
      }
      if (u.bPlay) {
        const playing = !!this.anims[pd.th];
        u.bPlay.textContent = (playing ? '❚❚ ' : '▶ ') + tr(playing ? pd.stopLabel : pd.playLabel);
        u.bPlay.setAttribute('aria-pressed', String(playing));
      }
    }
    for (const st of s.setters || []) {
      const u = this.ui[st.id];
      st.options.forEach((o, i) => {
        u.btns[i].setAttribute('aria-pressed', String(V[st.id] === o.v));
        u.btns[i].disabled = !!o.disabled?.(V);
      });
      u.w.style.display = st.when && !st.when(V) ? 'none' : '';
    }
    for (const c of s.checks || []) this.ui[c.id].i.checked = !!V[c.id];
    for (const { e, b } of this.eqEls || []) b.style.display = e.when && !e.when(V) ? 'none' : '';
    for (const { r, b, v } of this.roEls || []) {
      b.style.display = r.when && !r.when(V) ? 'none' : '';
      if (r.value) v.innerHTML = r.value(V);
    }
  }

  queue() { this.pending = true; }

  loop(now) {
    requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (this.tw) {
      const { from, to, t0, dur, done } = this.tw;
      const u = dur > 0 ? Math.min(1, Math.max(0, (now - t0) / dur)) : 1;
      const e = ease(u);
      for (const k in to) {
        // le grandezze a scala logaritmica passano da un valore all'altro per rapporti, non per differenze;
        // quelle a scala reciproca lungo il reciproco: sul binario il cursore si muove in tutti i casi con lo stesso passo
        const pos = from[k] > 0 && to[k] > 0 ? this.P[k]?.scale : null;
        this.vals[k] = u >= 1 ? to[k]
          : pos === 'log' ? from[k] * (to[k] / from[k]) ** e
          : pos === 'inv' ? 1 / (1 / from[k] + (1 / to[k] - 1 / from[k]) * e)
          : from[k] + (to[k] - from[k]) * e;
      }
      if (u >= 1) {
        this.tw = null;
        this.normalize();
        if (done) done();
      }
      this.pending = true;
    }
    this.limits();
    for (const [k, a] of Object.entries(this.anims)) {
      const p = this.P[k];
      let v;
      if (isLog(p)) {
        // sul binario logaritmico l'animazione avanza in posizione
        a.x = (a.x ?? pos01(p, this.vals[k])) + a.speed * dt;
        if (a.x > 1) { a.x = 1; a.speed = -Math.abs(a.speed); } else if (a.x < 0) { a.x = 0; a.speed = Math.abs(a.speed); }
        v = val01(p, a.x);
      } else {
        v = this.vals[k] + a.speed * dt;
        if (p.wrap) v = p.min + ((((v - p.min) % (p.max - p.min)) + (p.max - p.min)) % (p.max - p.min));
        else if (p.once && v >= p.max) { v = p.max; delete this.anims[k]; }
        else if (v > p.max) { v = p.max; a.speed = -Math.abs(a.speed); }
        else if (v < p.min) { v = p.min; a.speed = Math.abs(a.speed); }
      }
      this.vals[k] = v;
      this.pending = true;
    }
    if (this.pending) {
      this.pending = false;
      this.sync();
      this.spec.onChange?.(this.vals, this);
    }
  }

  // gli estremi che dipendono dagli altri valori: il valore resta dentro il binario
  limits() {
    for (const p of this.spec.params) {
      if (!p.maxOf) continue;
      const mx = p.maxOf(this.vals);
      if (Number.isFinite(mx) && mx > p.min) p.max = mx;
      if (this.vals[p.id] > p.max) this.vals[p.id] = p.max;
    }
  }

  normalize() {
    for (const p of this.spec.params) {
      if (p.wrap) {
        const span = p.max - p.min;
        this.vals[p.id] = p.min + ((((this.vals[p.id] - p.min) % span) + span) % span);
      }
    }
  }

  userSet(obj) {
    this.tw = null;
    Object.assign(this.vals, obj);
    this.markState(null);
    this.queue();
  }

  // cambia una scelta di visualizzazione senza toccare lo stato notevole né l'animazione in corso
  viewSet(obj) {
    Object.assign(this.vals, obj);
    this.queue();
  }

  markState(st) {
    this.active = st;
    this.ui.states?.forEach((b, i) => b.setAttribute('aria-pressed', String(this.spec.states[i] === st)));
    this.note.innerHTML = st ? tr(st.note) : (this.spec.intro ? tr(this.spec.intro) : '');
  }

  animateTo(target, dur = 1100, done) {
    const from = {}, to = {};
    for (const [k, v] of Object.entries(target)) {
      if (typeof v === 'number' && typeof this.vals[k] === 'number' && dur > 0) { from[k] = this.vals[k]; to[k] = v; }
      else this.vals[k] = v;
    }
    this.tw = { from, to, t0: performance.now(), dur, done };
    this.queue();
  }

  goState(st) {
    this.stopAll();
    this.markState(st);
    const target = typeof st.set === 'function' ? st.set(this.vals) : st.set;
    // duration può dipendere dallo stato di partenza; 0 = salto, senza transizione
    const dur = typeof st.duration === 'function' ? st.duration(this.vals) : st.duration ?? 1100;
    this.animateTo(target, dur, () => st.after?.(this));
  }

  play(id, o = {}) {
    const p = this.P[id];
    const k = o.speed ?? (this.ui[id]?.speed ?? 0.15) * (isLog(p) ? 1 : p.max - p.min);
    if (p.once) {
      // dall'estremo destro si riparte da capo
      if (this.vals[id] >= p.max - 1e-9 * (p.max - p.min)) this.vals[id] = p.min;
      this.anims[id] = { speed: Math.abs(k) };
    } else this.anims[id] = { speed: Math.sign(this.anims[id]?.speed || 1) * Math.abs(k) };
    this.queue();
  }
  stop(id) { delete this.anims[id]; this.queue(); }
  stopAll() { this.anims = {}; this.tw = null; this.queue(); }

  reset() {
    this.stopAll();
    this.markState(null);
    this.animateTo({ ...this.book }, 700, () => this.spec.onReset?.(this));
  }
}
