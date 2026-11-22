// Modello della figura «sombrero».
// Libro: §10.1 e Figura 23 (il potenziale e le due direzioni), §13.3.2–13.3.3 (il campionamento),
// §13.5 e Figura 37 B (la piattezza di V lungo lo scorrimento), §22 e Figura 63 (il ciclo sonno-veglia).

// --- il potenziale della Figura 23: V(φ) = −μ²|φ|² + λ|φ|⁴, con φ = φ1 + i φ2
export const vRad = P => P.mu / Math.sqrt(2 * P.la);           // raggio della valle
export const Vmin = P => -(P.mu ** 4) / (4 * P.la);            // quota della valle
export const Vr = (r, P) => -P.mu * P.mu * r * r + P.la * r ** 4;
export const dVr = (r, P) => -2 * P.mu * P.mu * r + 4 * P.la * r ** 3;   // pendenza radiale: la forza di richiamo è −dV/dr
export const V = (x, y, P) => Vr(Math.hypot(x, y), P);
// raggio a cui la superficie raggiunge la quota di taglio zTop, entro rDom
export const rTop = (P, zTop, rDom) => Math.min(rDom, Math.sqrt((P.mu * P.mu + Math.sqrt(P.mu ** 4 + 4 * P.la * zTop)) / (2 * P.la)));

// --- il campionamento della coscienza, eq. (37): Δt ∝ 1/(Q_Cs − Q_critico)
// La (37) è una proporzionalità. Qui l'investimento è misurato in unità di Q_critico e l'intervallo
// è l'inverso dell'eccedenza, come nel bilancio della nota 883: la scala dei tempi è arbitraria.
export const QC = 1;
export const excess = q => q - QC;
export const selected = q => q >= QC;                           // sotto la soglia la selezione cede (§13.3.3)
export const interval = q => (q > QC ? 1 / (q - QC) : Infinity); // vale sopra la soglia soltanto
export const rate = q => Math.max(0, q - QC);                   // campionamenti per unità di tempo

// Valori del ciclo sonno-veglia: il libro ne fissa il verso (il risveglio atterra lontano dalla soglia,
// più in alto di dove il campionamento era cessato: §13.3.3, §22) e non la misura.
// Queste sono le proporzioni schematiche della Figura 63, misurate sul disegno (1,668 e 0,250 volte la soglia).
export const QW = 1.67;   // atterraggio del risveglio
export const QS = 0.25;   // livello del sonno

// --- cinematica del passo (§13.3.3, posizione del modello): ogni scorrimento è un salto
// di ampiezza fissa, una rappresentazione, compiuto in un tempo fisso
export const NOTCH = 20;                    // punti equivalenti disegnati sulla valle, come i venti della Figura 42
export const STEP = 2 * Math.PI / NOTCH;    // ampiezza del salto sul cerchio dello schema
export const TS = 0.45;                     // durata del salto, minore del più breve intervallo che il cursore consente

// il campionatore: la fase avanza al ritmo dell'eccedenza, e ogni unità intera è un campionamento
export class Sampler {
  constructor() { this.reset(0); }
  reset(t = 0) { this.t = t; this.phase = 0; this.n = 0; }
  // avanza di dt con investimento q; restituisce gli istanti dei campionamenti avvenuti nel tratto
  step(dt, q) {
    const out = [], r = rate(q);
    let left = dt;
    while (r > 0 && this.phase + r * left >= 1) {
      const d = (1 - this.phase) / r;
      this.t += d;
      left -= d;
      this.phase = 0;
      this.n += 1;
      out.push(this.t);
    }
    this.t += left;
    this.phase += r * left;
    return out;
  }
}

// --- la discesa di riferimento del §13.3.2: eccedenza che cala linearmente, e(t) = e0 (1 − t/T)
export const fallExcess = (t, e0, T) => Math.max(0, e0 * (1 - t / T));
export const fallTotal = (e0, T) => e0 * T / 2;                    // campionamenti dell'intera discesa
export const fallLeft = (e, e0, T) => e * e * T / (2 * e0);        // quanti ne restano all'eccedenza e
export const fallDrift = (e, e0, T) => e0 / (T * e * e);           // δ: intervallo corrente diviso il tempo che manca alla soglia
// le due leggi del libro, nella clausola della discesa lineare: restano 1/(2δ) campionamenti,
// e la frazione che resta è l'inverso del quadrato del fattore di cui l'intervallo è cresciuto
