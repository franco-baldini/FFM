"""Verifica indipendente dei modelli delle figure dinamiche (riferimento in Python/SciPy).

Uso: python3 tools/verify_models.py <numeri_js.json>
Confronta i numeri del codice JS con un'integrazione indipendente e con i valori stampati nel libro.
"""
import json, sys
import numpy as np
from scipy.integrate import solve_ivp
from scipy.optimize import minimize

js = json.load(open(sys.argv[1]))
W0, T0, T1, Q0 = 0.4, 1.0, 4.0, 0.6

def Q(p, t):
    if p['src'] == 'ego':
        return Q0
    if t < T0 or t > T0 + p['T']:
        return 0.0
    return 2 * p['q'] / p['T'] ** 2 * (t - T0) if p['prof'] == 'ramp' else p['q'] / p['T']

def run(p, tEnd):
    f = lambda t, y: [y[1], -W0 ** 2 * y[0] - p['g'] * y[1] + Q(p, t)]
    pts = [0.0] + ([T1] if p['src'] == 'ego' else [T0, T0 + p['T']]) + [tEnd]
    ts, xs, vs = [], [], []
    y = [0.0, 0.0]
    for a, b in zip(pts[:-1], pts[1:]):
        s = solve_ivp(f, (a, b), y, method='DOP853', rtol=1e-10, atol=1e-12, dense_output=True)
        tt = np.linspace(a, b, max(2, int((b - a) / 0.0005)))
        Y = s.sol(tt)
        ts += list(tt); xs += list(Y[0]); vs += list(Y[1])
        y = list(s.y[:, -1])
        if p['src'] == 'ego' and abs(b - T1) < 1e-12:
            y[1] += p['q']
            ts.append(b); xs.append(y[0]); vs.append(y[1])
    return np.array(ts), np.array(xs), np.array(vs)

presets = {
    'auto': dict(src='exc', prof='rect', q=5.4, T=0.9, g=3),
    'lento': dict(src='exc', prof='ramp', q=5.4, T=12, g=3),
    'segnale': dict(src='ego', q=1.2, g=3),
    'preparato': dict(src='exc', prof='rect', q=5.4, T=0.9, g=13),
    'lattante': dict(src='exc', prof='ramp', q=5.4, T=12, g=0.8, thr=0.3),
    'segnale_lattante': dict(src='ego', q=1.2, g=1),
}
worst = 0
print('ANGOSCIA (soglia 0,5)          picco  [JS]     sopra soglia [JS]   tau max [JS]')
for k, p in presets.items():
    tEnd = 8 if p['src'] == 'ego' else 14
    t, x, v = run(p, tEnd)
    thr = p.get('thr', 0.5)
    above = np.sum(np.diff(t)[(v[:-1] > thr) & (v[1:] > thr)])
    j = js['angoscia'][k]
    d = max(abs(v.max() - j['peak']), abs(above - j['above']), abs(x.max() - j['xmax']))
    worst = max(worst, d)
    print(f'{k:18s} {v.max():8.4f} [{j["peak"]:.4f}]   {above:7.4f} [{j["above"]:.4f}]   {x.max():7.4f} [{j["xmax"]:.4f}]')
print(f'massimo scarto JS/riferimento: {worst:.2e}')

a = js['angoscia']
print('\nCONFRONTO CON LA FIGURA 7 STAMPATA')
print(f'  picco della derivata (stampa: 1,83, «quasi 4 volte la soglia»): {a["auto"]["peak"]:.3f} = {a["auto"]["peak"]/0.5:.2f} x soglia')
print(f'  tensione massima, afflusso breve (stampa: circa 1,7): {a["auto"]["xmax"]:.3f}')
print(f'  rampa lunga, tensione a t = 13 (stampa: circa 1,45): {a["lento"]["x13"]:.3f}; picco della derivata (stampa: circa 0,22): {a["lento"]["peak"]:.3f}')
print(f'  segnale: sopra soglia per (stampa: 0,4): {a["segnale"]["above"]:.3f}; salto della derivata da {a["segnale"]["vBefore"]:.3f} a {a["segnale"]["vAfter"]:.3f} (stampa: picco circa 1,35)')
print(f'  segnale: gradino della tensione dopo l’impulso, q/γ (stampa: +0,4): {1.2/3:.3f}')
print(f'  Io preparato (γ = 13): picco {a["preparato"]["peak"]:.3f} < 0,5? {a["preparato"]["peak"] < 0.5}')
print(f'  lattante (γ = 0,8 = 2ω0, soglia 0,3), rampa lunga: picco {a["lattante"]["peak"]:.3f}, sopra soglia per {a["lattante"]["above"]:.2f}; con soglia 0,5 non la supererebbe: per una rampa lenta la derivata tende a a/ω0² = {0.075/0.16:.3f}, indipendente da γ')

s = js['sombrero']
mu, la = np.sqrt(2), 1.0
V = lambda p: -mu**2 * (p[0]**2 + p[1]**2) + la * (p[0]**2 + p[1]**2) ** 2
r = minimize(V, [0.3, 0.2]).x
print('\nSOMBRERO (μ = √2, λ = 1, come nella Figura 23)')
print(f'  raggio della valle: JS {s["v"]:.6f}, minimo numerico {np.hypot(*r):.6f}, formula μ/√(2λ) {mu/np.sqrt(2*la):.6f}')
print(f'  fondo della valle: JS {s["Vmin"]:.6f}, numerico {V(r):.6f} (scala della figura: −1)')
print(f'  variazione di V lungo la valle (deve essere 0): {s["valleyVariation"]:.2e}')
print(f'  con ε = 0,3: V a 45° {s["K"]["at45"]:.4f} (= Vmin), V a 0° {s["K"]["at0"]:.4f}, soglia lungo la valle {s["K"]["barrier"]:.4f} (= ε)')
print(f'  taglio a V = 0,5 lungo θ = 0: r = {s["rTop0"]:.4f}; V lì = {V([s["rTop0"],0]):.4f}')
