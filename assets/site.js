// site.js — testi comuni e avvio delle pagine del sito di accompagnamento di FFM.

import { initLang, mountLangSwitch, applyI18n, tr, onLang } from './ffm-ui.js';

export const SITE = {
  book: { it: '<b>Fondamenti di metapsicologia formale</b> · figure dinamiche', en: '<b>Foundations of Formal Metapsychology</b> · dynamic figures' },
  foot: {
    it: 'Franco Baldini, <i>Fondamenti di metapsicologia formale. Verso una fisica freudiana della mente</i>. Ogni figura calcola dal vivo le equazioni del libro; all’apertura coincide con la figura stampata.',
    en: 'Franco Baldini, <i>Foundations of Formal Metapsychology: Towards a Freudian Physics of the Mind</i>. Each figure computes the book’s equations live; when it opens it matches the printed figure.'
  },
  pilotL: { it: 'Tavola di prova, variante:', en: 'Style test, variant:' },
  pilotH: {
    it: 'A: resa di Mathematica. B: superficie colorata per quota; curve con assi e griglia. C: i colori delle figure del libro.',
    en: 'A: Mathematica rendering. B: surface coloured by height; curves with axes and grid. C: the colours of the book’s figures.'
  }
};

export function bootPage({ figures, pilot = true, dict = {} }) {
  initLang();
  const host = document.querySelector('.ffm-lang-host');
  if (host) mountLangSwitch(host);
  applyI18n(document, { ...SITE, ...dict });
  const mounted = figures.map(([el, mount]) => mount(el));
  if (pilot) {
    const bar = document.querySelector('.ffm-pilot');
    if (bar) {
      bar.innerHTML = '<span data-k="l"></span><span class="ffm-setter"></span><span data-k="h"></span>';
      const set = bar.querySelector('.ffm-setter');
      let cur = 'A';
      const bs = ['A', 'B', 'C'].map(v => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ffm-btn';
        b.textContent = v;
        b.addEventListener('click', () => { cur = v; sync(); mounted.forEach(m => m.setVariant(v)); });
        set.appendChild(b);
        return [v, b];
      });
      const sync = () => bs.forEach(([v, b]) => b.setAttribute('aria-pressed', String(v === cur)));
      const text = () => {
        bar.querySelector('[data-k=l]').innerHTML = tr(SITE.pilotL);
        bar.querySelector('[data-k=h]').innerHTML = tr(SITE.pilotH);
      };
      onLang(text);
      text();
      sync();
    }
  }
  return mounted;
}
