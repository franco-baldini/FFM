"""Verifica indipendente della figura «pressione-vettore» (libro: Figura 15, §8.1; eq. (10), (11), (12); §10.2.1, §10.2.2).

Uso: python3 tools/verify_pressione.py <numeri_js.json>     (numeri prodotti da tools/check-models.mjs)

Tre confronti:
  1. il codice della figura contro un calcolo rifatto qui da capo: la tensione scritta di nuovo, il gradiente per
     differenze finite (la figura usa la formula), le linee del campo con un integratore adattativo (la figura usa
     Runge-Kutta a passo fisso);
  2. ciò che il libro dice: le equazioni (10), (11) e (12) con ε = 10⁻³ e la tensione che non supera l'unità; il campo
     radiale dell'Es e il vettore nullo nel centro; l'asse fissato dall'investimento di x_obj, con la simmetria che
     resta e quella che cade; la rotazione come mutamento d'oggetto, a modulo invariato;
  3. la figura a stampa, misurata sull'immagine (tools/stampa/figura15.json): le sedici frecce, il foro, la freccia
     rossa, la stella, le freccette del pannello destro.
"""
import json, os, sys
import numpy as np
from scipy.integrate import solve_ivp
from scipy.optimize import minimize

js = json.load(open(sys.argv[1]))['pressione']
HERE = os.path.dirname(os.path.abspath(__file__))
PRINT = json.load(open(os.path.join(HERE, 'stampa', 'figura15.json')))
bad = []
def check(name, ok, detail=''):
    print(('   ok  ' if ok else '  NO   ') + name + (f'   [{detail}]' if detail else ''))
    if not ok: bad.append(name)

EPS, NEED, WELL, D = js['eps'], js['need'], js['well'], js['d_obj']
N, R0, LEN, LEN_FLOW, ANCHOR = js['arrows'], js['r0'], js['len'], js['len_flow'], js['anchor']
PTS = [np.array(p, float) for p in js['points']]
C = js['cases']

# --- il modello, riscritto: la tensione dell'Es dipende dalla sola distanza dal centro; l'oggetto vi scava una valle
def tau_es(x, y):                                                           # l'addensamento: (1 − r²/a²)³ dentro il raggio a, zero fuori
    return NEED['tb'] + NEED['d'] * np.clip(1 - (x * x + y * y) / NEED['a'] ** 2, 0, None) ** 3
QMIN = 1 / (NEED['tb'] + EPS)
def model(P):
    q = min(js['q_max'], max(QMIN, P['q'])); a = np.radians(P['th']); o = np.array([D * np.cos(a), D * np.sin(a)])
    depth = 0.0 if q <= QMIN else NEED['tb'] - (1 / q - EPS)               # la (12) rovesciata: τ(x_obj) = 1/Q(x_obj) − ε
    tau = lambda x, y: tau_es(x, y) - depth * np.exp(-((x - o[0]) ** 2 + (y - o[1]) ** 2) / (2 * WELL['s'] ** 2))
    return tau, o, depth, q
def grad_fd(f, x, y, h=2e-5):                                              # differenze centrate del quart'ordine
    return np.array([(-f(x + 2 * h, y) + 8 * f(x + h, y) - 8 * f(x - h, y) + f(x - 2 * h, y)) / (12 * h),
                     (-f(x, y + 2 * h) + 8 * f(x, y + h) - 8 * f(x, y - h) + f(x, y - 2 * h)) / (12 * h)])
def unit(f, x, y):
    g = grad_fd(f, x, y); n = np.hypot(*g)
    return -g / n if n > 1e-13 else np.zeros(2)
def line(f, p, length, sign=1):
    """La linea del campo per p, seguita per una lunghezza data, in avanti o all'indietro (passo adattativo)."""
    if length <= 0: return np.array(p, float)
    s = solve_ivp(lambda t, z: sign * unit(f, z[0], z[1]), (0, length), list(p), method='DOP853', rtol=1e-10, atol=1e-12)
    return s.y[:, -1]
def vector(P):
    tau, o, depth, q = model(P); g = grad_fd(tau, 0.0, 0.0); Q0 = 1 / (tau(0.0, 0.0) + EPS)
    return Q0 * np.hypot(*g), -g, Q0
NORM_BOOK = vector(js['book'])[0]
def arrow_length(P): return LEN - (LEN - LEN_FLOW) * min(1.0, vector(P)[0] / NORM_BOOK) ** 2
rot = lambda a: np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]])

print('1. Il codice della figura contro il calcolo rifatto')
worst = dict(tau=0, grad=0, Q=0, norm=0, comp=0, dir=0)
for name, c in C.items():
    tau, o, depth, q = model(c['P'])
    for p, s in zip(PTS, c['samples']):
        t = tau(*p); g = grad_fd(tau, *p); Q = 1 / (t + EPS); n0 = np.hypot(*g)
        worst['tau'] = max(worst['tau'], abs(t - s['tau'])); worst['grad'] = max(worst['grad'], np.abs(g - s['grad']).max())
        worst['Q'] = max(worst['Q'], abs(Q - s['Q']) / Q); worst['norm'] = max(worst['norm'], abs(Q * n0 - s['norm']))
        worst['comp'] = max(worst['comp'], np.abs(-Q * Q * g - s['comp']).max())
        if n0 > 1e-9: worst['dir'] = max(worst['dir'], np.abs(-g / n0 - s['dir']).max())
check('tensione, gradiente, investimento, modulo, componenti e direzione del campo: gli stessi in %d punti di %d casi' % (len(PTS), len(C)),
      worst['tau'] < 1e-13 and worst['grad'] < 1e-9 and worst['Q'] < 1e-12 and worst['norm'] < 1e-9 and worst['comp'] < 1e-8 and worst['dir'] < 1e-7,
      ', '.join(f'{k} {v:.1e}' for k, v in worst.items()))
d = max(max(abs(c['object']['depth'] - model(c['P'])[2]), abs(c['object']['q'] - model(c['P'])[3]), np.abs(np.array([c['object']['x'], c['object']['y']]) - model(c['P'])[1]).max()) for c in C.values())
check('posizione dell’oggetto, investimento e profondità della valle', d < 1e-13, f'{d:.1e}')
d = max(abs(c['vector']['norm'] - vector(c['P'])[0]) for c in C.values())
d2 = max(abs(c['strength'] - vector(c['P'])[0] / NORM_BOOK) for c in C.values())
d3 = max(abs(c['arrowLength'] - arrow_length(c['P'])) for c in C.values())
check('il vettore in x₀, il suo rapporto con quello della figura del libro, la lunghezza delle frecce', d < 1e-9 and d2 < 1e-8 and d3 < 1e-8, f'{d:.1e}, {d2:.1e}, {d3:.1e}')
check('sotto il minimo del cursore non c’è oggetto, sopra il massimo vale il massimo',
      C['sotto_il_minimo']['lines'] == C['es']['lines'] and not C['sotto_il_minimo']['found'] and C['sopra_il_massimo']['lines'] == C['profondo']['lines'] and C['sopra_il_massimo']['object']['q'] == js['q_max'])
# le sedici frecce: i capi calcolati qui con un altro integratore
worst, short, total = 0.0, [], 0
for name, c in C.items():
    tau = model(c['P'])[0]; L = arrow_length(c['P'])
    for k, ln in enumerate(c['lines']):
        a = 2 * np.pi * k / N; p = np.array([ANCHOR * np.cos(a), ANCHOR * np.sin(a)]); total += 1
        if ln['n'] < 61: short.append((name, k, ln)); continue           # 30 passi per parte più l'ancora: meno punti, freccia accorciata
        worst = max(worst, np.abs(line(tau, p, L / 2, -1) - ln['tail']).max(), np.abs(line(tau, p, L / 2, 1) - ln['tip']).max())
check('i capi delle frecce, rifatti con un integratore adattativo (%d frecce intere su %d)' % (total - len(short), total), worst < 2e-5, f'scarto massimo {worst:.1e} raggi')
# le frecce più corte finiscono dove il campo si annulla: un massimo o una sella della tensione
ok, info = True, []
for name, k, ln in short:
    tau = model(C[name]['P'])[0]; step = arrow_length(C[name]['P']) / 60
    ends = [np.hypot(*grad_fd(tau, *ln['tail'])), np.hypot(*grad_fd(tau, *ln['tip']))]; near = min(ends)
    ok &= near < 0.02 and ln['len'] < arrow_length(C[name]['P']); info.append(f'{name} {k}: lunga {ln["len"]:.2f}, pendenza al capo {near:.4f}')
check('le frecce accorciate (%d) finiscono dove la tensione ha un massimo o una sella' % len(short), ok and len(short) > 0, '; '.join(info))
ok = all(all(a > b for a, b in zip(ln['taus'], ln['taus'][1:])) for c in C.values() for ln in c['lines'] if ln['n'] > 1)
check('lungo ogni freccia, dalla coda alla punta, la tensione scende sempre', ok)

print('2. Ciò che il libro dice')
check('ε = 10⁻³ (§8.5.2)', EPS == 1e-3)
# (12), con la costante uguale a uno
d = max(abs(s['Q'] * (s['tau'] + EPS) - 1) for c in C.values() for s in c['samples'])
check('(12): Q · (τ + ε) = 1 in ogni punto', d < 1e-13, f'{d:.1e}')
d = max(abs(c['tauObj'] - (1 / c['object']['q'] - EPS)) for c in C.values()); d2 = max(abs(c['qObj'] - c['object']['q']) / c['object']['q'] for c in C.values())
check('(12) nell’oggetto: τ(x_obj) = 1/Q(x_obj) − ε, con Q(x_obj) letto sul cursore', d < 1e-13 and d2 < 1e-12, f'{d:.1e}, {d2:.1e}')
# la tensione non supera l'unità e non scende sotto zero; l'investimento resta sotto 1/ε
g = np.linspace(-3.4, 3.4, 341); X, Y = np.meshgrid(g, g); lo, hi = 9, -9
for c in C.values():
    T = model(c['P'])[0](X, Y); lo, hi = min(lo, T.min()), max(hi, T.max())
check('0 ≤ τ ≤ 1 dappertutto (§7.4, §8.5.2), e Q < 1/ε', lo >= 0 and hi <= 1 + 1e-15 and 1 / (lo + EPS) < 1 / EPS, f'τ fra {lo:.4f} e {hi:.4f}; Q al più {1 / (lo + EPS):.1f}')
r = np.hypot(X, Y); Tes = model(C['es']['P'])[0](X, Y)
check('nell’Es fuori dal contenitore la tensione è uniforme, e l’investimento di fondo è il minimo del cursore',
      np.all(Tes[r >= NEED['a']] == NEED['tb']) and np.all(Tes[r < NEED['a'] - 1e-9] > NEED['tb']) and abs(js['q_min'] - 1 / (NEED['tb'] + EPS)) < 1e-15 and NEED['a'] <= 1 < D,
      f"τ = {NEED['tb']}, Q = {js['q_min']:.4f}")
check('nell’Es la tensione è massima nel centro, e vi vale uno', abs(model(C['es']['P'])[0](0.0, 0.0) - 1) < 1e-15 and abs(model(C['es']['P'])[0](X, Y).max() - 1) < 1e-15)
# (10): la norma nella metrica g = Q⁻² g₀, e l'identità del §8.4
rng = np.random.default_rng(15); worst, worst2 = 0.0, 0.0
for name in ('es', 'libro', 'medio', 'poco', 'profondo', 'ruotato'):
    tau = model(C[name]['P'])[0]; lnQ = lambda x, y, tau=tau: -np.log(tau(x, y) + EPS)
    for p in rng.uniform(-2.4, 2.4, (60, 2)):
        gt = grad_fd(tau, *p); Q = 1 / (tau(*p) + EPS); F = -Q * Q * gt                    # (11): F = −∇_g τ, con g^{ij} = Q² δ^{ij}
        norm_g = np.sqrt(Q ** -2 * F @ F)                                                # ‖F‖_g² = g_ij F^i F^j
        worst = max(worst, abs(norm_g - Q * np.hypot(*gt))); worst2 = max(worst2, abs(norm_g - np.hypot(*grad_fd(lnQ, *p))))
check('(10): ‖F‖_g = Q · ‖∇₀τ‖₀, dalle componenti di F = −∇_g τ', worst < 1e-12, f'{worst:.1e}')
check('§8.4: sotto la (12) la norma è la norma piatta del gradiente di ln Q', worst2 < 1e-9, f'{worst2:.1e}')
# (11): la direzione è quella in cui la tensione scende più in fretta
worst = 0.0
for name in ('libro', 'medio', 'poco'):
    tau = model(C[name]['P'])[0]; angs = np.radians(np.arange(0, 360, 0.25))
    for p, s in zip(PTS, C[name]['samples']):
        if s['n0'] < 1e-6: continue
        drop = [tau(p[0] + 1e-4 * np.cos(a), p[1] + 1e-4 * np.sin(a)) - tau(*p) for a in angs]
        best = angs[int(np.argmin(drop))]; mine = np.arctan2(s['dir'][1], s['dir'][0])
        worst = max(worst, abs((np.degrees(best - mine) + 180) % 360 - 180))
check('(11): il campo punta dove la tensione diminuisce più rapidamente', worst <= 0.26, f'scarto massimo {worst:.2f}° su un giro a passi di 0,25°')
# l'Es: simmetria piena attorno al centro, campo radiale, vettore nullo in x₀
tau = model(C['es']['P'])[0]; worst = 0.0
for p in rng.uniform(-2, 2, (200, 2)):
    a = rng.uniform(0, 2 * np.pi); q = rot(a) @ p; m = rot(a) @ np.array([p[0], -p[1]])
    worst = max(worst, abs(tau(*q) - tau(*p)), abs(tau(*m) - tau(*p)))
check('Es: la tensione dipende dalla sola distanza dal centro (rotazioni e riflessioni attorno a x₀)', worst < 1e-15, f'{worst:.1e}')
inside = [(p, s) for p, s in zip(PTS, C['es']['samples']) if 0 < np.hypot(*p) < NEED['a']]; outside = [s for p, s in zip(PTS, C['es']['samples']) if np.hypot(*p) >= NEED['a']]
ok = all(np.hypot(*(np.array(s['dir']) - p / np.hypot(*p))) < 1e-12 and s['norm'] > 0 for p, s in inside) and all(s['norm'] == 0 for s in outside)
check('Es: il campo è radiale e punta via dal centro; fuori dal contenitore è nullo', ok and len(inside) >= 6 and len(outside) >= 5, f'{len(inside)} punti dentro, {len(outside)} fuori')
v = C['es']['vector']
check('Es: in x₀ il campo è nullo, e nessuna direzione è privilegiata', v['norm'] < 1e-15 and v['angle'] is None and not C['es']['found'] and vector(C['es']['P'])[0] < 1e-9, f"‖F(x₀)‖ = {v['norm']:.1e}")
check('Es: con la direzione dell’oggetto ruotata la figura non cambia', C['es_ruotato']['lines'] == C['es']['lines'] and C['es_ruotato']['vector']['norm'] < 1e-15)
# l'oggetto: una valle il cui fondo è x_obj, e il campo che vi porta
worst, info = 0.0, []
for name in ('libro', 'ruotato', 'profondo', 'medio', 'poco', 'primo_passo'):
    tau, o, depth, q = model(C[name]['P']); r = minimize(lambda z: tau(z[0], z[1]), o + 0.05, method='Nelder-Mead', options=dict(xatol=1e-10, fatol=1e-14))
    worst = max(worst, np.hypot(*(r.x - o))); info.append(f'{name} {np.hypot(*(r.x - o)):.1e}')
check('il fondo della valle è x_obj', worst < 1e-6, ', '.join(info))
worst = 0.0
for name in ('libro', 'ruotato', 'profondo'):
    tau, o, depth, q = model(C[name]['P'])
    s = solve_ivp(lambda t, z: unit(tau, z[0], z[1]), (0, D - 0.004), [0.0, 0.0], method='DOP853', rtol=1e-10, atol=1e-12)
    worst = max(worst, np.hypot(*(s.y[:, -1] - o)) - 0.004, np.hypot(*(np.array(C[name]['flowEnd']) - o)) - 0.012)
check('seguendo il campo dal centro si arriva a x_obj', worst < 1e-6, f'{worst:.1e}')
# la rottura: resta la riflessione che scambia i due lati dell'asse, cade quella lungo l'asse, cadono le rotazioni
keep, along, turn = 0.0, 9.0, 9.0
for name in ('libro', 'ruotato', 'medio', 'poco'):
    tau, o, depth, q = model(C[name]['P']); a = np.radians(C[name]['P']['th']); Rm, Rp = rot(-a), rot(a); da = dr = 0.0
    for p in rng.uniform(-2, 2, (300, 2)):
        u = Rm @ p                                                   # coordinate lungo l'asse e di traverso
        keep = max(keep, abs(tau(*(Rp @ np.array([u[0], -u[1]]))) - tau(*p)))
        da = max(da, abs(tau(*(Rp @ np.array([-u[0], u[1]]))) - tau(*p))); dr = max(dr, abs(tau(*(rot(1.0) @ p)) - tau(*p)))
    along, turn = min(along, da / depth), min(turn, dr / depth)
check('con l’oggetto resta la simmetria che scambia i due lati dell’asse (ciò che nel piano resta di G_obj)', keep < 1e-15, f'{keep:.1e}')
check('la riflessione lungo l’asse non è più una simmetria: l’investimento è addensato da un lato', along > 0.5, f'scarto almeno {along:.2f} volte la profondità della valle')
check('nessuna rotazione attorno al centro è più una simmetria', turn > 0.5, f'scarto almeno {turn:.2f} volte la profondità della valle')
ok, info = True, []
for name in ('libro', 'ruotato', 'profondo', 'medio', 'poco', 'primo_passo'):
    v = C[name]['vector']; th = C[name]['P']['th']; n, F, Q0 = vector(C[name]['P']); a = np.radians(th)
    across = abs(F @ np.array([-np.sin(a), np.cos(a)])); ok &= abs((v['angle'] - th + 180) % 360 - 180) < 1e-9 and across < 1e-9 and F @ np.array([np.cos(a), np.sin(a)]) > 0 and C[name]['found']
    ok &= abs(v['norm'] - v['q'] * v['n0']) < 1e-15 and abs(v['q'] - Q0) < 1e-12 and abs(v['tau'] - (1 / Q0 - EPS)) < 1e-12; info.append(f"{name} {v['norm']:.4f}")
check('la direzione di F(x₀) punta verso l’oggetto, e ‖F(x₀)‖_g = Q(x₀) · ‖∇₀τ(x₀)‖₀', ok, ', '.join(info))
# la rotazione, cioè il mutamento d'oggetto: cambia la direzione, il modulo resta
T = js['turn']; ref = next(t for t in T if t['th'] == 0)
d = max(abs(t['norm'] - ref['norm']) for t in T); d2 = max(abs((t['angle'] - t['th'] + 180) % 360 - 180) for t in T)
d3 = max(max(abs(t['depth'] - ref['depth']), abs(t['tauObj'] - ref['tauObj'])) for t in T)
check('rotazione (§8.1): la direzione cambia, il modulo resta identico in %d direzioni' % len(T), d < 1e-14 and d2 < 1e-9 and d3 < 1e-14, f'modulo {ref["norm"]:.6f}, scarto {d:.1e}')
worst = 0.0
for t in T:
    m = t['th'] / 22.5
    if abs(m - round(m)) > 1e-9: continue
    m = int(round(m)); Rm = rot(np.radians(t['th']))
    for k in range(N):
        worst = max(worst, np.abs(Rm @ np.array(ref['tips'][k]) - t['tips'][(k + m) % N]).max(), np.abs(Rm @ np.array(ref['tails'][k]) - t['tails'][(k + m) % N]).max())
check('ruotando l’oggetto di un multiplo di 22,5° le sedici frecce ruotano rigidamente con lui', worst < 1e-12, f'{worst:.1e}')
worst = 0.0
for t in T:
    if abs(t['th'] / 22.5 - round(t['th'] / 22.5)) < 1e-9: continue
    P = {'q': js['book']['q'], 'th': t['th']}; tau = model(P)[0]; L = arrow_length(P)
    for k in range(N):
        a = 2 * np.pi * k / N; p = np.array([ANCHOR * np.cos(a), ANCHOR * np.sin(a)])
        worst = max(worst, np.abs(line(tau, p, L / 2, 1) - t['tips'][k]).max())
check('e nelle altre direzioni seguono il campo ruotato', worst < 2e-5, f'{worst:.1e}')
# il cursore: il pozzo si approfondisce senza spostarsi, il vettore cresce senza cambiare direzione
S = np.array([[np.nan if v is None else v for v in row] for row in js['sweep']], float)
check('alzando il cursore la valle si approfondisce e il vettore cresce, sempre; al minimo è nullo',
      np.all(np.diff(S[:, 0]) > 0) and np.all(np.diff(S[:, 1]) > 0) and np.all(np.diff(S[:, 2]) > 0) and S[0, 2] < 1e-15 and np.isnan(S[0, 6]),
      f'‖F(x₀)‖_g da {S[0, 2]:.3f} a {S[-1, 2]:.3f}')
check('e non cambia direzione né verso', np.all(np.abs(S[1:, 6]) < 1e-9))
check('nel centro la tensione scende mentre la valle si scava, ma resta più alta che nell’oggetto', np.all(np.diff(S[:, 5]) < 0) and np.all(S[1:, 5] > 1 / S[1:, 0] - EPS))
b = C['libro']
check('alla figura del libro il vettore fa da unità: la freccia rossa e il foro hanno le misure della stampa', abs(b['strength'] - 1) < 1e-15 and b['opening'] == 1 and abs(b['arrowLength'] - LEN_FLOW) < 1e-15)
check('le frecce passano dalla lunghezza dell’Es a quella della stampa senza mai allungarsi', abs(S[0, 7] - LEN) < 1e-15 and np.all(np.diff(S[:, 7]) <= 1e-15) and abs(S[-1, 7] - LEN_FLOW) < 1e-15,
      f'da {S[0, 7]:.2f} a {S[-1, 7]:.2f}')

print('3. La figura a stampa')
rays = PRINT['frecce_es']
check('le frecce dell’Es sono sedici, una ogni 22,5°', N == len(rays) == 16 and all(abs(r[0] - 22.5 * k) < 1e-9 for k, r in enumerate(rays)))
worst = 0.0
for k, (r, ln) in enumerate(zip(rays, C['es']['lines'])):
    a = np.radians(r[0]); u = np.array([np.cos(a), np.sin(a)])
    worst = max(worst, np.hypot(*(np.array(ln['tail']) - r[1] * u)), np.hypot(*(np.array(ln['tip']) - r[2] * u)))
check('nell’Es le sedici frecce coincidono con quelle della stampa: da %.2f a %.2f raggi' % (R0, R0 + LEN), worst < 0.004, f'scarto massimo {worst:.4f} raggi')
check('x_obj sta alla distanza della stella', abs(D - PRINT['stella']['distanza']) < 0.005, f"{D} contro {PRINT['stella']['distanza']}")
check('il foro ha la semiapertura della stampa', abs(js['hole'] - PRINT['foro']['semiapertura']) < 0.3, f"{js['hole']}° contro {PRINT['foro']['semiapertura']}°")
fr = PRINT['freccia_rossa']
check('la freccia rossa va da dove a dove nella stampa', abs(js['red'][0] - fr['da']) < 0.003 and abs(js['red'][1] - fr['a']) < 0.003, f"{js['red']} contro [{fr['da']}, {fr['a']}]")
check('le freccette del pannello destro hanno la lunghezza della stampa', abs(LEN_FLOW - PRINT['freccette_lunghezza']) < 0.005, f"{LEN_FLOW} contro {PRINT['freccette_lunghezza']}")
check('e stanno alla distanza media dal centro che hanno nella stampa', abs(ANCHOR - PRINT['freccette_distanza']) < 0.03, f"{ANCHOR:.2f} contro {PRINT['freccette_distanza']}")
# le freccette della stampa sono disegnate a mano: convergono sul foro più di quanto il campo converga su x_obj
tau = model(js['book'])[0]; dev, hole = [], []
for s in PRINT['freccette']:
    if s['lunghezza'] > 0.2: continue                                # due freccette che si toccano
    u = unit(tau, *s['centro']); mine = np.degrees(np.arctan2(u[1], u[0])); c = np.array(s['centro'])
    dev.append(abs((s['direzione'] - mine + 180) % 360 - 180)); hole.append(abs((s['direzione'] - np.degrees(np.arctan2(-c[1], 1 - c[0])) + 180) % 360 - 180))
print(f'        le {len(dev)} freccette isolate della stampa deviano dal campo di {np.mean(dev):.0f}° in media (al più {max(dev):.0f}°): puntano al foro (scarto {np.mean(hole):.0f}°), il campo a x_obj')

print()
print('TUTTO IN ORDINE' if not bad else f'DA RIVEDERE: {len(bad)} controlli falliti')
sys.exit(1 if bad else 0)
