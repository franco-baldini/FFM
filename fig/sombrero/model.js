// Modello della figura «sombrero» (libro: §10.1, Figura 23).
// V(φ) = −μ²|φ|² + λ|φ|⁴, con φ = φ1 + i φ2.
// Il termine in ε non è nel libro: illustra il pannello (c), la rottura discreta di S_K,
// ε(φ1² − φ2²)²/v⁴: quattro bacini a 45°, 135°, 225°, 315° e una soglia pari a ε lungo la valle.

export const vRad = P => P.mu / Math.sqrt(2 * P.la);
export const Vmin = P => -(P.mu ** 4) / (4 * P.la);

export function V(x, y, P) {
  const r2 = x * x + y * y, r4 = r2 * r2;
  let z = -P.mu * P.mu * r2 + P.la * r4;
  if (P.ep > 0) {
    // ε (φ1² − φ2²)² / v⁴ = ε r⁴ (1 + cos 4θ) / (2 v⁴): nullo sulle diagonali, dove stanno i quattro bacini
    z += P.ep * (x * x - y * y) ** 2 / vRad(P) ** 4;
  }
  return z;
}

// V sul cerchio della valle |φ| = v, in funzione dell'angolo (radianti)
export const valleyV = (th, P) => Vmin(P) + P.ep * (1 + Math.cos(4 * th)) / 2;

// raggio a cui la superficie raggiunge la quota di taglio zTop nella direzione th, entro rDom
export function rTop(th, P, zTop, rDom) {
  const c = Math.cos(th), s = Math.sin(th);
  const f = r => V(r * c, r * s, P) - zTop;
  if (f(rDom) <= 0) return rDom;
  let lo = Math.min(vRad(P), rDom), hi = rDom;
  if (f(lo) > 0) lo = 0;
  for (let k = 0; k < 40; k++) {
    const m = (lo + hi) / 2;
    if (f(m) > 0) hi = m; else lo = m;
  }
  return (lo + hi) / 2;
}
