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
    'impulso_lattante': dict(src='ego', q=1.2, g=1),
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
print(f'  picco della derivata (stampa: 1,83; didascalia, dalla v117: «oltre tre volte e mezza la soglia»): {a["auto"]["peak"]:.3f} = {a["auto"]["peak"]/0.5:.2f} x soglia')
print(f'  tensione massima, afflusso breve (stampa: circa 1,7): {a["auto"]["xmax"]:.3f}')
print(f'  rampa lunga, tensione a t = 13 (stampa: circa 1,45): {a["lento"]["x13"]:.3f}; picco della derivata (stampa: circa 0,22): {a["lento"]["peak"]:.3f}')
print(f'  segnale: sopra soglia per (stampa: 0,4): {a["segnale"]["above"]:.3f}; salto della derivata da {a["segnale"]["vBefore"]:.3f} a {a["segnale"]["vAfter"]:.3f} (stampa: picco circa 1,35)')
print(f'  segnale: gradino della tensione dopo l’impulso, q/γ (stampa: +0,4): {1.2/3:.3f}')
print(f'  Io preparato (γ = 13): picco {a["preparato"]["peak"]:.3f} < 0,5? {a["preparato"]["peak"] < 0.5}')
print(f'  lattante (γ = 0,8 = 2ω0, soglia 0,3), rampa lunga: picco {a["lattante"]["peak"]:.3f}, sopra soglia per {a["lattante"]["above"]:.2f}; con soglia 0,5 non la supererebbe: per una rampa lenta la derivata tende a a/ω0² = {0.075/0.16:.3f}, indipendente da γ')

# --- le correzioni delle versioni v117–v120 al §4.5 e alla didascalia della Figura 7
# (registro_v117: D6, B7, C11, C12; registro_v120: C11b)
print('\nLE PRECISAZIONI DELLE VERSIONI v117–v120 (§4.5, Figura 7)')
fails = []
def ok(cond, msg):
    print(('  ok  ' if cond else '  NO  ') + msg)
    if not cond: fails.append(msg)
r = a['auto']['peak'] / 0.5
ok(3.5 < r < 4, f'D6: il picco è «oltre tre volte e mezza la soglia»: {r:.2f}')
ok(2.5 < 0.9 * 3 < 3, f'D6: l’afflusso dura «quasi tre volte il tempo di legame»: {0.9 * 3:.1f}')
ok(1 < a['auto']['xmax'] / a['lento']['xmax'] < 1.3, f'B7: livello dell’afflusso breve «dello stesso ordine … e anzi un poco più alto»: {a["auto"]["xmax"]:.3f} contro {a["lento"]["xmax"]:.3f}')
v = js['angoscia_v117']
def peak_ref(q, T, g):
    t, x, vv = run(dict(src='exc', prof='rect', q=q, T=T, g=g), 14)
    return vv.max()
dmax = 0
for row in v['shortT']:
    ref = peak_ref(5.4, row['T'], 3); dmax = max(dmax, abs(ref - row['peak']))
pk = [row['peak'] for row in v['shortT']]
ok(all(b > a_ for a_, b in zip(pk, pk[1:])) and pk[-1] < 5.4 and pk[-1] > 0.98 * 5.4,
   'C11: accorciando il tempo la derivata cresce, ma l’immissione le aggiunge la quantità (5,4) e non di più: ' + ', '.join(f'T = {row["T"]}: {row["peak"]:.3f}' for row in v['shortT']))
for row in v['small']:
    ref = peak_ref(0.4, row['T'], 3); dmax = max(dmax, abs(ref - row['peak']))
ok(all(row['peak'] < 0.4 < 0.5 for row in v['small']),
   'C11b: a tensione ferma una quantità minore della soglia (0,4 contro 0,5) non basta in nessun tempo: ' + ', '.join(f'{row["peak"]:.3f}' for row in v['small']))
for row in v['under']:
    ref = peak_ref(row['Q'] * 12, 12, row['g']); dmax = max(dmax, abs(ref - row['peak']))
lim = v['under'][0]['Q'] / W0
ok(all(row['peak'] <= lim + 1e-9 for row in v['under']) and v['under'][0]['peak'] > 0.97 * lim,
   f'C12: sotto lo smorzamento critico la derivata non supera Q/ω0 = {lim:.3f}: ' + ', '.join(f'γ = {row["g"]}: {row["peak"]:.3f}' for row in v['under']))
for row in v['floor']:
    ref = peak_ref(row['Q'] * 12, 12, row['g']); dmax = max(dmax, abs(ref - row['peak']))
ok(all(row['peak'] < 0.5 for row in v['floor']) and v['floor'][0]['Q'] < W0 * 0.5,
   f'C12: sotto il pavimento ω0·soglia = {W0 * 0.5:.2f} l’afflusso (0,19) non porta la derivata alla soglia con nessuna viscosità: ' + ', '.join(f'{row["peak"]:.3f}' for row in v['floor']))
sg = {row['q']: row for row in v['signal']}
for row in v['signal']:
    t, x, vv = run(dict(src='ego', q=row['q'], g=3), 8)
    i = int(np.argmax(np.diff(t) == 0))
    dmax = max(dmax, abs(vv[i] - row['before']), abs(vv[i + 1] - row['after']))
ok(abs(sg[0.33]['before'] - 0.167) < 1e-3 and sg[0.33]['after'] < 0.5 < sg[0.34]['after'] and sg[0.4]['after'] > 0.5 and sg[0.33]['above'] == 0 and sg[0.34]['above'] > 0,
   f'C11b: dove la tensione sta già salendo ne basta meno: derivata {sg[0.33]["before"]:.3f} all’arrivo dell’impulso; un impulso di 0,33 non basta ({sg[0.33]["after"]:.3f}), uno di 0,34 sì ({sg[0.34]["after"]:.3f}), uno di 0,4, minore della soglia, la supera ({sg[0.4]["after"]:.3f})')
ok(dmax < 2e-3, f'i numeri del modello JS coincidono con l’integrazione indipendente: scarto massimo {dmax:.1e}')

s = js['sombrero']
mu, la = np.sqrt(2), 1.0
V = lambda p: -mu**2 * (p[0]**2 + p[1]**2) + la * (p[0]**2 + p[1]**2) ** 2
r = minimize(V, [0.3, 0.2]).x
print('\nSOMBRERO (μ = √2, λ = 1, come nella Figura 23)')
print(f'  raggio della valle: JS {s["v"]:.6f}, minimo numerico {np.hypot(*r):.6f}, formula μ/√(2λ) {mu/np.sqrt(2*la):.6f}')
print(f'  fondo della valle: JS {s["Vmin"]:.6f}, numerico {V(r):.6f} (scala della figura: −1); cocuzzolo: {s["V0"]:.6f}')
print(f'  variazione di V lungo la valle (deve essere 0): {s["valleyVariation"]:.2e}')
print(f'  curvatura radiale nella valle: JS {s["curvature"]:.5f}, attesa 4μ² = {4*mu**2:.5f}')
print(f'  taglio a V = 0,5: r = {s["rTop"]:.4f}; V lì = {s["VatRTop"]:.4f}')

print('\nCAMPIONAMENTO, eq. (37): intervallo = 1/(Q_Cs − Q_critico), Q_critico = 1')
for q, dt in s['interval'].items():
    print(f'  Q_Cs = {q}: JS {dt:.4f}, atteso {1/(float(q)-1):.4f}')
print(f'  alla soglia: {s["intervalAtThreshold"]}; sotto la soglia: {s["intervalBelow"]} (il campionamento non ha luogo)')
print(f'  durata del salto {s["TS"]} < intervallo minimo del cursore {s["interval"]["2.5"]:.4f}: {s["TS"] < s["interval"]["2.5"]}')
print(f'  ciclo: risveglio a {s["QW"]}, sonno a {s["QS"]} (Figura 63, misurati sul disegno: 1,668 e 0,250)')

print('\nDISCESA DI RIFERIMENTO (§13.3.2): eccedenza che cala linearmente')
def cont(e0, T):
    N = e0 * T / 2
    return [T * (1 - np.sqrt(max(0.0, 1 - 2 * k / (e0 * T)))) for k in range(1, int(np.ceil(N - 1e-9)))]
def disc(e0, T):
    t, ts = 0.0, []
    while True:
        e = e0 * (1 - t / T)
        if e <= 0: break
        t += 1 / e
        if t >= T: break
        ts.append(t)
    return ts
for d in s['descents']:
    e0, T = d['e0'], d['T']
    c, m = cont(e0, T), disc(e0, T)
    crep = lambda ts, dl: sum(1 for t in ts if t < T and (1 / (e0 * (1 - t / T))) / (T - t) > dl)
    rest = lambda ts, f: sum(1 for t in ts if t > T * (1 - 1 / f)) / len(ts)
    print(f'  e0 = {e0}, T = {T}: campionamenti JS {d["n"]} · continuo {len(c)} (formula {d["total"]:.2f}) · mappa discreta {len(m)}')
    print(f'     regione con δ > 0,1: attesi 1/(2δ) = 5 · JS {d["crep01"]} · continuo {crep(c, 0.1)} · mappa {crep(m, 0.1)}')
    if e0 * T / 2 > 60:
        print(f'     regione con δ > 0,01: attesi 50 · JS {d["crep001"]} · continuo {crep(c, 0.01)} · mappa {crep(m, 0.01)}')
    print(f'     intervallo raddoppiato: resta 1/4 · JS {d["rest2"]:.4f} · continuo {rest(c, 2):.4f} · mappa {rest(m, 2):.4f}')
    print(f'     a metà eccedenza: restano JS {d["leftHalf"]:.3f} = 1/(2δ) con δ = {d["driftHalf"]:.5f}: {1/(2*d["driftHalf"]):.3f}')

if fails:
    sys.exit('PRECISAZIONI NON VERIFICATE: %d' % len(fails))
