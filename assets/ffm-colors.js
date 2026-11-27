// ffm-colors.js — colori delle figure dinamiche di FFM.
// MMA: i primi colori della palette predefinita di Mathematica (ColorData[97]);
// BOOK: la palette fissa delle figure del libro, da usare dove il colore ha un significato.

export const MMA = ['#5E81B5', '#E19C24', '#8FB032', '#EB6235', '#8778B3', '#C56E1A', '#5D9EC7', '#FFBF00', '#A5609D', '#929600'];

export const BOOK = {
  r0: '#6d4c41',        // base R0, sistema percettivo
  fibre: '#2e7d32',     // fibre, Wortvorstellungen; preconscio
  red: '#c62828',       // bordi categoriali e pozzi; stato selezionato
  orange: '#ef6c00',    // omonimia
  violet: '#6a1b9a',    // identificazione primaria; inconscio; S_K
  darkgreen: '#1b5e20', // esiti univocamente informativi
  pink: '#ffcdd2',      // esiti strutturalmente ambigui
  gold: '#d4a017',      // modo di Goldstone
  grey: '#424242',      // afflusso Q(t)
  slate: '#37474f'      // modo massivo
};

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
function ramp(stops) {
  const s = stops.map(([t, h]) => [t, hex(h)]);
  return t => {
    t = Math.min(1, Math.max(0, t));
    for (let i = 1; i < s.length; i++) {
      if (t <= s[i][0]) {
        const [t0, c0] = s[i - 1], [t1, c1] = s[i], u = (t - t0) / (t1 - t0 || 1);
        return c0.map((v, k) => v + (c1[k] - v) * u);
      }
    }
    return s[s.length - 1][1];
  };
}

export const CMAPS = {
  // gradiente predefinito di ContourPlot/DensityPlot in Mathematica 10+ (approssimato): dal basso porpora al giallo pallido
  mma: ramp([[0, '#5a1e4e'], [0.18, '#992e47'], [0.36, '#cd4e3d'], [0.55, '#e88a4e'], [0.76, '#f4be74'], [1, '#fbe8b2']]),
  // il gradiente arancio delle figure del libro (YlOrBr): dal bruno al giallo
  book: ramp([[0, '#8c2d04'], [0.2, '#cc4c02'], [0.4, '#ec7014'], [0.6, '#fe9929'], [0.8, '#fec44f'], [1, '#fff4b8']]),
  // dal giallo pallido al rosso scuro (YlOrRd): l'investimento nelle figure del libro, chiaro dov'è basso e scuro dov'è alto
  ylorrd: ramp([[0, '#ffffcc'], [0.125, '#ffeda0'], [0.25, '#fed976'], [0.375, '#feb24c'], [0.5, '#fd8d3c'], [0.625, '#fc4e2a'], [0.75, '#e31a1c'], [0.875, '#bd0026'], [1, '#800026']]),
  // il gradiente azzurro della Figura 16 (Blues): dal quasi bianco al blu scuro
  blues: ramp([[0, '#f7fbff'], [0.125, '#deebf7'], [0.25, '#c6dbef'], [0.375, '#9ecae1'], [0.5, '#6baed6'], [0.625, '#4292c6'], [0.75, '#2171b5'], [0.875, '#08519c'], [1, '#08306b']]),
  // TemperatureMap di Mathematica (approssimata)
  temp: ramp([[0, '#2c4bd6'], [0.25, '#6b9cf0'], [0.5, '#dce7ee'], [0.75, '#f6b26b'], [1, '#d8452f']])
};

export const css = c => `rgb(${c.map(v => Math.round(v * 255)).join(',')})`;
export const rgba = (h, a) => { const [r, g, b] = hex(h); return `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`; };
export const rgb = hex;
