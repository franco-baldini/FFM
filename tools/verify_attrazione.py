"""Verifica indipendente della figura «attrazione-fissazione» (libro: Figura 17, §8.4; eq. (10) al §8.4, (12) al §8.5.2,
(13) al §8.5.3, (22) al §9.2, (17) e (18) al §9.2; la piega al §A1.1; il polo, la deviazione e la soglia al §A1.4).

Uso: python3 tools/verify_attrazione.py <numeri_js.json>     (numeri prodotti da tools/check-models.mjs)

Tre confronti:
  1. il codice della figura contro un calcolo rifatto qui da capo: i campi scritti di nuovo, con i gradienti per
     differenze finite; la norma (10) e l'accelerazione della (13) ricavate dalla metrica g = Q⁻² g0 con i simboli di
     Christoffel numerici (la figura usa la forma chiusa); il moto dei punti con un integratore diverso (LSODA; la
     figura usa un integratore esponenziale suo); i conteggi, le soglie, gli anelli; la prova della spinta, con il
     fondo dell'imbuto, i due moti, l'uscita dalla sezione e le spinte che bastano a uscire;
  2. ciò che il libro dice: la piega del §A1.1 con le sue tre radici e il contrasto «quasi undici»; la soglia n* con
     le cifre 2,299 e 5,461; il rapporto delle velocità di transito; la deviazione verso l'esterno di una ventina di
     gradi a tre ampiezze e di quasi sessanta a due; la (10) amplificata al polo; il polo stretto ma non basso; il
     fondo viscoso che «fissa con facilità ma differenzia male»; la stessa spinta che porta un punto fuori dalla valle
     dell'oggetto e non fuori dal polo; e le cifre che la pagina cita;
  3. la figura a stampa, misurata sull'immagine (tools/stampa/figura17.json): la valle, il polo, l'anello, l'imbuto.
"""
import json, os, sys
import numpy as np
from scipy.integrate import solve_ivp, quad
from scipy.optimize import brentq

js = json.load(open(sys.argv[1]))['attrazione']
HERE = os.path.dirname(os.path.abspath(__file__))
PRINT = json.load(open(os.path.join(HERE, 'stampa', 'figura17.json')))
bad = []
def check(name, ok, detail=''):
    print(('   ok  ' if ok else '  NO   ') + name + (f'   [{detail}]' if detail else ''))
    if not ok: bad.append(name)

EPS, OBJ, POLE = js['eps'], js['obj'], js['pole']
G0, AD = js['g0'], js['a_dep']
RB, DP, T_END = js['r_book'], js['d_print'], js['t_end']
XO = np.array([OBJ['x'], OBJ['y']]); XF = np.array([POLE['x'], POLE['y']])

# --- il modello, riscritto: il plateau a uno, la valle dell'oggetto, il polo come una sola campana
def bell(x, y, c, s): return np.exp(-((x - c[0]) ** 2 + (y - c[1]) ** 2) / (2 * s * s))
def tau(P, x, y): return 1 - OBJ['d'] * bell(x, y, XO, OBJ['s']) - P['d'] * bell(x, y, XF, POLE['s'])
def rho(P, x, y): return 1 + (P['r'] - 1) * bell(x, y, XF, POLE['s'])
def Q(P, x, y): return rho(P, x, y) / (tau(P, x, y) + EPS)                 # la (12), rotta al polo
def gam(P, x, y, g0=None, a=None): return (G0 if g0 is None else g0) + (AD if a is None else a) * rho(P, x, y) ** P['n']
def d4(f, u, h): return (-f(u + 2 * h) + 8 * f(u + h) - 8 * f(u - h) + f(u - 2 * h)) / (12 * h)
def grad(f, x, y, h=2e-5): return np.array([d4(lambda u: f(u, y), x, h), d4(lambda u: f(x, u), y, h)])
def metric(P, x, y): return np.eye(2) / Q(P, x, y) ** 2                    # g = Q⁻² g0
def christoffel(P, x, y, h=2e-5):
    g = metric(P, x, y); gi = np.linalg.inv(g)
    dg = np.zeros((2, 2, 2))                                               # dg[k] = ∂_k g
    dg[0] = d4(lambda u: metric(P, u, y), x, h); dg[1] = d4(lambda u: metric(P, x, u), y, h)
    G = np.zeros((2, 2, 2))
    for m in range(2):
        for a in range(2):
            for b in range(2):
                G[m, a, b] = 0.5 * sum(gi[m, l] * (dg[a][l, b] + dg[b][l, a] - dg[l][a, b]) for l in range(2))
    return G
def acc_metric(P, x, y, v):                                                 # la (13) senza forzamento, dalla metrica
    G = christoffel(P, x, y); gi = np.linalg.inv(metric(P, x, y)); dt = grad(lambda a, b: tau(P, a, b), x, y)
    return -np.einsum('mab,a,b->m', G, v, v) - gi @ dt - gam(P, x, y) * np.asarray(v)
def rhs(P, g0=None, a=None):                                                # la stessa, in forma chiusa, per l'integrazione
    r, n, d = P['r'], P['n'], P['d']; so, sp = OBJ['s'], POLE['s']
    g0 = G0 if g0 is None else g0; a = AD if a is None else a
    def f(t, s):
        x, y, vx, vy = s
        ax, ay = x - XO[0], y - XO[1]; go = OBJ['d'] * np.exp(-(ax * ax + ay * ay) / (2 * so * so))
        bx, by = x - XF[0], y - XF[1]; be = np.exp(-(bx * bx + by * by) / (2 * sp * sp))
        t_ = 1 - go - d * be
        tx = go * ax / so ** 2 + d * be * bx / sp ** 2; ty = go * ay / so ** 2 + d * be * by / sp ** 2
        ro = 1 + (r - 1) * be; rx = -(r - 1) * be * bx / sp ** 2; ry = -(r - 1) * be * by / sp ** 2
        q = ro / (t_ + EPS); lx = rx / ro - tx / (t_ + EPS); ly = ry / ro - ty / (t_ + EPS)
        ga = g0 + a * ro ** n; lv = lx * vx + ly * vy; v2 = vx * vx + vy * vy
        return [vx, vy, 2 * lv * vx - v2 * lx - q * q * tx - ga * vx, 2 * lv * vy - v2 * ly - q * q * ty - ga * vy]
    return f
A0 = np.arctan2(XF[1] - XO[1], XF[0] - XO[0])
def start(k): a = A0 + np.radians(k * js['start']['step']); return XO + js['start']['radius'] * np.array([np.cos(a), np.sin(a)])
def run(P, k, T=T_END, t_eval=None, dense=False, g0=None, a=None, rtol=1e-11, atol=1e-13):
    x0 = start(k)
    return solve_ivp(rhs(P, g0, a), [0, T], [x0[0], x0[1], 0, 0], method='LSODA', rtol=rtol, atol=atol, t_eval=t_eval, dense_output=dense, max_step=0.02)
def in_ring(x, y): return np.hypot(x - XF[0], y - XF[1]) < POLE['ring']
def in_valley(x, y): return np.hypot(x - XO[0], y - XO[1]) < js['valley_r']

print('1. Il codice della figura contro un calcolo rifatto da capo')
worst = dict(f=0, force=0, acc=0, en=0)
for name, pts in js['fields'].items():
    P = js['runs'][name]['P']
    for p in pts:
        x, y, f = p['x'], p['y'], np.array(p['f'])
        gt = grad(lambda a, b: tau(P, a, b), x, y); gl = grad(lambda a, b: np.log(Q(P, a, b)), x, y)
        ref = np.array([tau(P, x, y), gt[0], gt[1], rho(P, x, y), Q(P, x, y), gl[0], gl[1], gam(P, x, y)])
        worst['f'] = max(worst['f'], np.max(np.abs(f - ref) / (1e-6 + np.abs(ref))))
        g = metric(P, x, y); F = -np.linalg.inv(g) @ gt                     # F^μ = −g^{μν} ∂_ν τ, e la sua norma in g
        worst['force'] = max(worst['force'], abs(p['force'] - np.sqrt(F @ g @ F)) / (1e-9 + np.sqrt(F @ g @ F)))
        for v, a_js, e_js in zip([[0, 0], [0.5, -0.3], [-0.2, 0.9], [3, 1], [-0.01, 0.02]], p['acc'], p['energy']):
            ref_a = acc_metric(P, x, y, v)
            worst['acc'] = max(worst['acc'], np.max(np.abs(np.array(a_js) - ref_a)) / (1e-6 + np.max(np.abs(ref_a))))
            e_ref = 0.5 * np.dot(v, g @ np.array(v, float)) + tau(P, x, y)   # la (17): ½ g(ẋ, ẋ) + τ
            worst['en'] = max(worst['en'], abs(e_js - e_ref) / (1e-9 + abs(e_ref)))
check('tensione, gradiente, investimento, gradiente del suo logaritmo e viscosità coincidono con quelli riscritti qui', worst['f'] < 2e-6, 'scarto relativo massimo %.1e' % worst['f'])
check('la norma (10) della figura è la norma in g della forza −g⁻¹∂τ', worst['force'] < 2e-6, '%.1e' % worst['force'])
check('l’accelerazione della figura è quella della (13) con i simboli di Christoffel ricavati dalla metrica', worst['acc'] < 5e-5, '%.1e' % worst['acc'])
check('l’energia meccanica della figura è la (17)', worst['en'] < 1e-9, '%.1e' % worst['en'])

# il moto dei punti: LSODA contro l'integratore della figura
dev, devv, dtau_, worst_run = 0, 0, 0, ''
sols = {}
for name, R in js['runs'].items():
    P = R['P']
    for pt in R['pts']:
        k = pt['k']; S = np.array(pt['samples']); ts = S[:, 0]
        sol = run(P, k, t_eval=ts)
        sols[(name, k)] = sol
        d = np.hypot(sol.y[0] - S[:, 1], sol.y[1] - S[:, 2]).max()
        if d > dev: dev, worst_run = d, '%s, k = %d' % (name, k)
        devv = max(devv, (np.hypot(sol.y[2] - S[:, 3], sol.y[3] - S[:, 4]) / (1 + np.hypot(sol.y[2], sol.y[3]))).max())
        for row in S:
            gt = grad(lambda a, b: tau(P, a, b), row[1], row[2])
            dtau_ = max(dtau_, abs(row[5] - tau(P, row[1], row[2])), abs(row[6] - gt @ row[3:5]) / (1 + abs(row[6])))
check('le traiettorie dei punti coincidono con quelle integrate qui con LSODA, in tutti i casi di prova', dev < 2e-3, 'scarto massimo di posizione %.1e (%s); di velocità, relativo, %.1e' % (dev, worst_run, devv))
check('le velocità coincidono', devv < 2e-2, '%.1e' % devv)
check('la tensione e la sua derivata lungo il moto, che dà il colore dei punti, sono coerenti con posizione e velocità', dtau_ < 1e-6, '%.1e' % dtau_)

# la simmetria speculare: il punto −k è l'immagine del punto k rispetto alla retta per x_obj e x_f
u = (XF - XO) / np.linalg.norm(XF - XO)
def mirror(p): w = np.asarray(p) - XO; return XO + 2 * (w @ u) * u - w
def mirror_v(v): v = np.asarray(v); return 2 * (v @ u) * u - v
ms = 0
for R in js['runs'].values():
    for pt in R['pts']:
        m = pt['mirror']
        ms = max(ms, np.abs(mirror(m[0:2]) - m[4:6]).max(), np.abs(mirror_v(m[2:4]) - m[6:8]).max())
check('i punti dei due lati sono immagini speculari rispetto alla retta per x_obj e x_f', ms < 1e-9, '%.1e' % ms)
# e la riflessione lascia davvero fermi i campi, sicché l'immagine speculare di una soluzione è una soluzione
sym = 0
rng = np.random.default_rng(3)
for _ in range(40):
    p = rng.uniform([-1, -0.8], [1, 0.8]); q = mirror(p); P = js['book']
    sym = max(sym, abs(tau(P, *p) - tau(P, *q)), abs(Q(P, *p) - Q(P, *q)) / Q(P, *p))
check('la riflessione lascia invariati la tensione e l’investimento', sym < 1e-12, '%.1e' % sym)
st = np.array(js['starts']); K = js['start']['k']
check('le partenze stanno sull’arco di raggio %g attorno a x_obj, a passi di %g gradi, centrato sulla direzione del polo' % (js['start']['radius'], js['start']['step']),
      max(np.abs(st[i] - start(i - K)).max() for i in range(len(st))) < 1e-12 and len(st) == js['npts'] == 2 * K + 1)
check('le partenze stanno dentro la sezione disegnata e fuori dall’anello rosso', all(abs(p[0]) < 1 and abs(p[1]) < 0.8 and not in_ring(*p) for p in st),
      'la più vicina al polo a %.3f dal suo centro' % min(np.hypot(*(p - XF)) for p in st))

# i conteggi: quanti punti entro l'anello rosso e quanti nella valle, istante per istante
def counts(name, t):
    ring = valley = 0
    for k in range(-K, K + 1):
        sol = dense[(name, abs(k))]; s = sol.sol(t)[:2]
        if k < 0: s = mirror(s)
        if in_ring(*s): ring += 1
        elif in_valley(*s): valley += 1
    return ring, valley
dense = {}
cnt_bad = []
for name, R in js['runs'].items():
    for k in range(K + 1): dense[(name, k)] = run(R['P'], k, dense=True, rtol=1e-10, atol=1e-12)
    for t, a, b in R['counts']:
        if counts(name, t) != (a, b): cnt_bad.append((name, t, (a, b), counts(name, t)))
check('i conteggi dei punti entro l’anello e nella valle coincidono a tutti gli istanti di prova', not cnt_bad, str(cnt_bad[:3]) if cnt_bad else '%d casi × %d istanti' % (len(js['runs']), len(js['runs']['libro']['counts'])))

# la (18): l'energia meccanica cala lungo il moto di γ Q⁻² |ẋ|²
P = js['book']; sol = dense[('libro', 3)]
tt = np.linspace(0.5, T_END, 400); h = 1e-4
def E(t): s = sol.sol(t); return 0.5 * (s[2] ** 2 + s[3] ** 2) / Q(P, s[0], s[1]) ** 2 + tau(P, s[0], s[1])
dE = np.array([(E(t + h) - E(t - h)) / (2 * h) for t in tt])
ref = np.array([-(gam(P, *sol.sol(t)[:2]) * (sol.sol(t)[2] ** 2 + sol.sol(t)[3] ** 2) / Q(P, *sol.sol(t)[:2]) ** 2) for t in tt])
check('lungo il moto l’energia meccanica cala secondo la (18): dE/dt = −γ Q⁻² |ẋ|²', np.abs(dE - ref).max() < 1e-4 * (1 + np.abs(ref).max()), 'scarto massimo %.1e' % np.abs(dE - ref).max())
check('nessun punto esce dalla sezione disegnata, per nessuna combinazione dei cursori', js['excursion'] < 0, 'il più vicino al bordo ne resta a %.3f' % -js['excursion'])

# gli anelli sottili: a passi uguali di ∫ρ dR, l'ultimo a nove decimi dell'anello rosso
rg = 0
for r, radii in js['rings'].items():
    r = float(r); I = lambda R_: quad(lambda s: 1 + (r - 1) * np.exp(-s * s / (2 * POLE['s'] ** 2)), 0, R_, epsabs=1e-13)[0]
    out = 0.9 * POLE['ring']; tot = I(out)
    ref_r = [brentq(lambda R_: I(R_) - tot * j / 7, 0, out) for j in range(1, 8)]
    rg = max(rg, np.abs(np.array(radii) - ref_r).max())
check('i sette anelli sottili stanno a passi uguali di ∫ρ dR', rg < 2e-6, '%.1e' % rg)
r1 = np.array(js['rings']['1']); rb = np.array(js['rings'][str(RB)])
check('senza piega sono equidistanti; con la piega del libro si addensano al centro', np.ptp(np.diff(r1)) < 1e-9 and rb[0] < 0.6 * r1[0] and np.all(np.diff(np.diff(rb)) > 0),
      'raggi con la piega: ' + ' '.join('%.3f' % v for v in rb))

# le due soglie di permanenza del punto centrale, rifatte per bisezione
def held(n, d): s = run(dict(r=RB, n=n, d=d), 0, rtol=1e-9, atol=1e-11); return bool(in_ring(s.y[0][-1], s.y[1][-1]))
def bis(f, lo, hi, it=12):
    for _ in range(it):
        mid = 0.5 * (lo + hi)
        if f(mid): hi = mid
        else: lo = mid
    return hi
hp = bis(lambda n: held(n, DP), 1.2, 3); hf = bis(lambda n: held(n, 0), 3, 5)
check('con l’imbuto della stampa il punto centrale resta al polo dallo stesso esponente', abs(hp - js['hold_print']) < 2e-3, 'qui %.4f, figura %.4f' % (hp, js['hold_print']))
check('con la tensione piatta, dallo stesso esponente', abs(hf - js['hold_flat']) < 2e-3, 'qui %.4f, figura %.4f' % (hf, js['hold_flat']))

# --- la prova della spinta: due punti fermi sui fondi ricevono la stessa energia cinetica, ½ Q⁻² |ẋ|²
PU = js['push']; YB = js['domain']['y'][1]
def pole_bottom(P):                                                         # il minimo della tensione vicino al polo, se c'è
    p = XF.copy(); h = 1e-4; f = lambda a, b: tau(P, a, b)
    for _ in range(80):
        g = grad(f, p[0], p[1])
        hxx = (f(p[0] + h, p[1]) - 2 * f(*p) + f(p[0] - h, p[1])) / h ** 2; hyy = (f(p[0], p[1] + h) - 2 * f(*p) + f(p[0], p[1] - h)) / h ** 2
        hxy = (f(p[0] + h, p[1] + h) - f(p[0] + h, p[1] - h) - f(p[0] - h, p[1] + h) + f(p[0] - h, p[1] - h)) / (4 * h * h)
        if hxx * hyy - hxy * hxy <= 0 or hxx <= 0: return XF.copy(), False
        st = np.linalg.solve(np.array([[hxx, hxy], [hxy, hyy]]), g); p = p - st
        if np.hypot(*(p - XF)) > POLE['ring']: return XF.copy(), False
        if np.hypot(*st) < 1e-11: return p, True
    return XF.copy(), False
def leaves(t, s): return max(abs(s[0]) - 1, abs(s[1]) - YB)
leaves.terminal = True; leaves.direction = 1
def push_run(P, i, e=1.0, T=None):
    b, _ = pole_bottom(P); x0 = XO if i == 0 else b
    d = (np.array(PU['toward']) - XO) if i == 0 else (XO - XF); d = d / np.hypot(*d)
    v = Q(P, *x0) * np.sqrt(2 * e)
    return x0, solve_ivp(rhs(P), [0, PU['t_push'] if T is None else T], [x0[0], x0[1], v * d[0], v * d[1]], method='LSODA', rtol=1e-11, atol=1e-13, events=leaves, dense_output=True, max_step=0.01)
pb = 0; pm = 0; pe = 0; pf = 0; pk = 0; pruns = {}
for name, R in PU['runs'].items():
    P = R['P']; b, ok = pole_bottom(P)
    pb = max(pb, np.hypot(b[0] - R['bottom'][0], b[1] - R['bottom'][1]) + (ok != R['bottom'][2]))
    for i in (0, 1):
        x0, sol = push_run(P, i); pruns[(name, i)] = (x0, sol)
        ex = sol.t_events[0][0] if len(sol.t_events[0]) else None
        pe = max(pe, 9 if (ex is None) != (R['exit'][i] is None) else 0 if ex is None else abs(ex - R['exit'][i]) + np.hypot(sol.y_events[0][0][0] - R['exitAt'][i][0], sol.y_events[0][0][1] - R['exitAt'][i][1]))
        for t, x, y, vx, vy, ta, di in R['samples'][i]:
            q = sol.sol(t); pm = max(pm, np.hypot(q[0] - x, q[1] - y), np.hypot(q[2] - vx, q[3] - vy) / (1 + np.hypot(vx, vy)))
            if t == 0: pk = max(pk, abs(0.5 * (vx * vx + vy * vy) / Q(P, x, y) ** 2 - PU['energy']))
        tt = np.linspace(0, sol.t[-1], 4001); far = np.hypot(sol.sol(tt)[0] - x0[0], sol.sol(tt)[1] - x0[1]).max()
        pf = max(pf, abs(far - R['far'][i]['d']))
check('il fondo dell’imbuto, minimo della tensione vicino al polo, coincide (dove l’abbassamento non basta a farne uno, è il centro)', pb < 1e-6, '%.1e; con i valori del libro (%.4f, %.4f)' % (pb, *PU['runs']['libro']['bottom'][:2]))
check('i due punti partono con la stessa energia cinetica nella metrica conforme, ½ Q⁻² |ẋ|² = %g' % PU['energy'], pk < 1e-9, '%.1e' % pk)
check('i moti dei due punti coincidono con quelli rifatti con LSODA, in tutti i casi di prova', pm < 5e-4, 'scarto massimo %.1e su %d casi' % (pm, len(PU['runs'])))
check('coincidono l’istante e il punto in cui un punto lascia la sezione', pe < 2e-3, '%.1e; il punto di x_obj esce a t = %.3f in (%.3f; %.3f)' % (pe, PU['runs']['libro']['exit'][0], *PU['runs']['libro']['exitAt'][0][:2]))
check('e la distanza massima dal fondo', pf < 2e-3, '%.1e' % pf)
# la (18) vale anche qui: il punto di x_f restituisce al mezzo tutta l'energia ricevuta
x0, sol = pruns[('libro', 1)]; P = js['book']
Em = lambda t: 0.5 * (sol.sol(t)[2] ** 2 + sol.sol(t)[3] ** 2) / Q(P, *sol.sol(t)[:2]) ** 2 + tau(P, *sol.sol(t)[:2])
diss = quad(lambda t: gam(P, *sol.sol(t)[:2]) * (sol.sol(t)[2] ** 2 + sol.sol(t)[3] ** 2) / Q(P, *sol.sol(t)[:2]) ** 2, 0, sol.t[-1], points=[0.01, 0.03, 0.1, 0.3], limit=400)[0]
check('lungo il moto del punto di x_f l’energia dissipata secondo la (18) è tutta la spinta', abs(diss - PU['energy']) < 2e-3 and abs(Em(0) - Em(sol.t[-1]) - PU['energy']) < 1e-6, '∫γ Q⁻² |ẋ|² dt = %.4f; E da %.4f a %.4f' % (diss, Em(0), Em(sol.t[-1])))
# le spinte che bastano a uscire: appena sotto il valore della figura il punto resta, appena sopra esce
def out(P, i, e):
    x0, s = push_run(P, i, e, T_END)
    return bool(len(s.t_events[0])) or np.hypot(s.y[0][-1] - x0[0], s.y[1][-1] - x0[1]) > (js['valley_r'] if i == 0 else POLE['ring'])
thr = [('x_obj', js['book'], 0, PU['thr_obj'])] + [('x_f, n = %g' % n, dict(js['book'], n=n), 1, v) for n, v in PU['thr_pole']]
tb = [(nm, v) for nm, P, i, v in thr if out(P, i, 0.98 * v) or not out(P, i, 1.02 * v)]
check('le spinte che bastano a uscire sono quelle della figura, entro il due per cento', not tb, str(tb) if tb else ', '.join('%s: %.3g' % (nm, v) for nm, P, i, v in thr))

print('2. Ciò che il libro dice')
FC = js['fold_cal']; fold = lambda B: FC['c'] / B + FC['la'] * B ** 3 - B ** 5 / FC['chi']
roots = [brentq(lambda B: fold(B) - FC['tau'], a, b) for a, b in ((0.05, 0.5), (0.8, 1.8), (2.2, 2.9))]
check('la piega del §A1.1 (c = 0,6, λ = 1,20, χ = 6,00) alla tensione 2,601078 ha le radici 0,232, 1,336 e 2,511',
      [round(v, 3) for v in roots] == [0.232, 1.336, 2.511] and (FC['c'], FC['la'], FC['chi'], FC['tau']) == (0.6, 1.2, 6, 2.601078), ' '.join('%.4f' % v for v in roots))
F = js['fold']
check('la figura trova le stesse radici', max(abs(F['normal'] - roots[0]), abs(F['threshold'] - roots[1]), abs(F['pole'] - roots[2])) < 1e-9)
check('al polo l’investimento legato è «quasi undici volte» quello del fondo: il contrasto è 10,82, e la figura lo arrotonda al passo del cursore',
      abs(roots[2] / roots[0] - 10.8229) < 1e-3 and abs(F['contrast'] - roots[2] / roots[0]) < 1e-9 and RB == 10.82, '%.4f' % (roots[2] / roots[0]))
check('«la costitutiva prevede al fondo 0,231 e vi si trova 0,232»', round(FC['c'] / FC['tau'], 3) == 0.231 and round(roots[0], 3) == 0.232, '%.4f e %.4f' % (FC['c'] / FC['tau'], roots[0]))
body = [brentq(lambda B: 1 / B + 2.0 * B ** 3 - B ** 5 / 3.6 - FC['tau'] / FC['c'], a, b) for a, b in ((0.05, 0.5), (0.8, 1.8), (2.2, 2.9))]
check('nelle unità del corpo del libro (costante uno, λ = 2,00, χ = 3,60) le radici sono le stesse', np.abs(np.array(body) - roots).max() < 1e-9)
check('le curve della piega coincidono', max(abs(v - fold(B)) for B, v in js['fold_curve']) < 1e-9)

nst = lambda r, ratio=1.0: 2 + np.log(1 + ratio * (1 - r ** -2)) / np.log(r)
check('la soglia in forma chiusa, n* = 2 + ln(1 + (γ0/a)(1 − r⁻²))/ln r, con A e γ0 unitari e contrasto dieci vale 2,299', round(nst(10), 3) == 2.299, '%.4f' % nst(10))
n_bg = brentq(lambda n: n - (2 + np.log(1 + 0.232 ** -n * (1 - 1e-2)) / np.log(10)), 3, 8)
check('a fondo 0,232, con il deposito letto come potenza, la soglia vale 5,461', round(n_bg, 3) == 5.461, '%.4f' % n_bg)
check('la figura prende γ0 e il deposito sul fondo uguali, come in quella taratura', G0 == AD, 'γ0 = a = %g' % G0)
ne = max(abs(v - nst(r)) for r, v in js['nstar'] if r > 1.001)
check('la soglia della figura è la forma chiusa', ne < 1e-12 and abs(dict((r, v) for r, v in js['nstar'])[10] - 2.29885) < 1e-5, 'a contrasto dieci %.4f; al contrasto del libro %.4f' % (nst(10), nst(RB)))
check('per r → 1 la soglia tende a 2 + 2γ0/a', abs(js['nstar'][0][1] - 4) < 1e-12 and abs(js['nstar'][1][1] - 4) < 1e-3)
re_ = max(abs(v - r * r * (G0 + AD) / (G0 + AD * r ** n)) / v for r, n, v in js['ratio'])
check('il rapporto delle velocità di transito è r² (γ0 + a)/(γ0 + a rⁿ)', re_ < 1e-12)
check('alla soglia il rapporto vale uno; sotto, il polo accelera il transito; sopra, lo frena',
      all(abs(v - 1) < 1e-9 for r, n, v in js['ratio'] if r > 1 and abs(n - nst(r)) < 1e-9) and all((v > 1) == (n < nst(r)) for r, n, v in js['ratio'] if r > 1 and abs(n - nst(r)) > 1e-9))
# il rapporto è davvero quello di Q²/γ fra il centro del polo e il fondo, a pari tensione
Pb = dict(r=RB, n=3, d=0); P1 = dict(r=1, n=3, d=0)
q2g = lambda P: Q(P, *XF) ** 2 / gam(P, *XF)
check('e coincide con il rapporto di Q²/γ fra il centro del polo e lo stesso punto senza piega', abs(q2g(Pb) / q2g(P1) - RB ** 2 * (G0 + AD) / (G0 + AD * RB ** 3)) < 1e-12, '%.4f' % (q2g(Pb) / q2g(P1)))

# la deviazione delle geodetiche attorno a una metrica contratta: il pozzo di prova gaussiano del §9.2, contrasto dieci
def deflection(b, sig=1.0, c=10.0):
    lnq = lambda x, y: np.log(1 + (c - 1) * np.exp(-(x * x + y * y) / (2 * sig * sig)))
    def f(t, s):
        x, y, vx, vy = s
        e = (c - 1) * np.exp(-(x * x + y * y) / (2 * sig * sig)); lx, ly = -e * x / sig ** 2 / (1 + e), -e * y / sig ** 2 / (1 + e)
        lv = lx * vx + ly * vy; v2 = vx * vx + vy * vy
        return [vx, vy, 2 * lv * vx - v2 * lx, 2 * lv * vy - v2 * ly]       # la geodetica di g = Q⁻² g0: senza forza e senza attrito
    s = solve_ivp(f, [0, 400], [-12 * sig, b, 1, 0], method='LSODA', rtol=1e-11, atol=1e-13, events=lambda t, s: s[0] ** 2 + s[1] ** 2 - (14 * sig) ** 2)
    return np.degrees(np.arctan2(s.y[3][-1], s.y[2][-1]))                 # positiva: verso l'esterno, dalla parte in cui passa
d3, d2 = deflection(3.0), deflection(2.0)
check('una metrica contratta devia le geodetiche verso l’esterno: «una ventina di gradi a tre ampiezze caratteristiche»', 17 < d3 < 23, '%.1f°' % d3)
check('«e quasi sessanta a due»', 54 < d2 < 60, '%.1f°' % d2)
runs = js['runs']
dm = lambda name, k: runs[name]['pts'][k]['dmin']
check('nella figura, sul polo piatto, i punti che passano accanto al polo ne sono allontanati', all(dm('piatto3', k) > dm('niente', k) + m for k, m in ((1, 0.03), (2, 0.03), (3, 0.005))) and dm('piatto5', 2) > dm('niente', 2) + 0.03,
      'distanza minima dal centro, senza piega e con: ' + ', '.join('%.3f → %.3f' % (dm('niente', k), dm('piatto3', k)) for k in (1, 2, 3)))

ap = js['at_pole']
check('la (10) al polo: con la piega la norma della forza è r volte quella che la (12) darebbe', all(abs(ap[k]['force'] / ap[k]['force12'] - js['runs'][k]['P']['r']) < 1e-9 for k in ap),
      'con i valori della stampa %.3f contro %.4f' % (ap['libro']['force'], ap['libro']['force12']))
check('al polo stesso la tensione è piatta: il gradiente che vi resta è quello della valle dell’oggetto, con e senza l’abbassamento', abs(ap['libro']['slope'] - ap['piatto3']['slope']) < 1e-12,
      'pendenza esterna %.4f' % ap['libro']['slope'])
gp = grad(lambda a, b: -js['d_print'] * bell(a, b, XF, POLE['s']), *XF)
check('la campana del polo ha gradiente nullo nel suo centro', np.abs(gp).max() < 1e-9)
Pk = js['book']
check('x_f non è più basso di x_obj: è più stretto', tau(Pk, *XF) > tau(Pk, *XO) + 0.4 and POLE['s'] < OBJ['s'] / 3, 'τ(x_f) = %.3f, τ(x_obj) = %.3f; larghezze %.3f e %.2f' % (tau(Pk, *XF), tau(Pk, *XO), POLE['s'], OBJ['s']))
check('il fondo di x_obj sta a un decimo del plateau e quello di x_f a sei decimi', abs(tau(Pk, *XO) - 0.1) < 1e-3 and round(tau(Pk, *XF), 1) == 0.6)
gx, gy = np.meshgrid(np.linspace(-1, 1, 201), np.linspace(-0.8, 0.8, 161))
check('la tensione non supera l’unità, e fuori dal polo l’investimento è quello della (12) con ε = 10⁻³', tau(Pk, gx, gy).max() <= 1 and EPS == 1e-3 and abs(Q(Pk, 0.9, -0.7) * (tau(Pk, 0.9, -0.7) + EPS) - 1) < 1e-9)
check('al centro del polo l’investimento è r volte quello della (12)', abs(ap['libro']['Q'] / ap['libro']['Q12'] - RB) < 1e-9, 'Q = %.2f contro %.3f' % (ap['libro']['Q'], ap['libro']['Q12']))
check('l’esponente all’apertura è il cubo della corsa della Figura 73, e l’apertura sta sopra la soglia', js['n_book'] == 3 and js['book']['n'] == 3 > nst(RB))

# gli esiti: ciò che la pagina dice dei nove punti
R = runs['libro']
ent = [p for p in R['pts'] if p['tIn'] is not None]
check('con i valori del libro cinque punti entrano nell’anello rosso e vi restano; gli altri quattro non vi entrano e scendono nella valle',
      R['counts'][-1][1:] == [5, 4] and [p['k'] for p in ent] == [0, 1, 2] and all(p['endRing'] and p['endSpeed'] < 1e-6 for p in ent) and all(p['dmin'] > POLE['ring'] + 0.02 for p in R['pts'][3:]),
      'i due più esterni passano a %.2f e %.2f dal centro del polo' % (R['pts'][3]['dmin'], R['pts'][4]['dmin']))
osc = dense[('libro', 4)]; tt = np.linspace(0, T_END, 6001); dO = np.hypot(osc.sol(tt)[0] - XO[0], osc.sol(tt)[1] - XO[1])
turns = int(np.sum((dO[1:-1] > dO[:-2]) & (dO[1:-1] > dO[2:]) & (tt[1:-1] > 4)))
t_in = tt[np.argmax(dO < js['valley_r'])]
check('nella valle di x_obj il punto oscilla sempre meno e non ne esce', turns >= 6 and dO[tt > t_in].max() < js['valley_r'] and dO[tt > 10].max() < 0.5 * dO[(tt > t_in + 0.5) & (tt < 6)].max(),
      '%d risalite fino a t = %g; dopo l’ingresso non supera %.2f dal fondo' % (turns, T_END, dO[tt > t_in + 0.3].max()))
S = runs['senza']
check('senza la piega lo stesso imbuto non trattiene: chi vi entra ne esce', S['counts'][-1][1] == 0 and all(p['tOut'] is not None for p in S['pts'] if p['tIn'] is not None) and sum(p['tIn'] is not None for p in S['pts']) >= 3,
      'uscite a t = ' + ', '.join('%.1f' % p['tOut'] for p in S['pts'] if p['tIn'] is not None))
B_ = runs['sotto']
check('sotto la soglia (n = 1,5) nessun punto resta al polo', B_['counts'][-1][1] == 0 and B_['P']['n'] < nst(RB) and all(p['tOut'] is not None for p in B_['pts'] if p['tIn'] is not None))
F5, F3 = runs['piatto5'], runs['piatto3']
check('sul polo piatto, con n = 5, il punto centrale resta; con n = 3 lo attraversa', F5['pts'][0]['endRing'] and F5['pts'][0]['endSpeed'] < 0.01 and F3['pts'][0]['tOut'] is not None,
      'con n = 3 esce dall’anello a t = %.2f' % F3['pts'][0]['tOut'])
check('la pagina dice: il punto centrale resta al polo da n = 1,87 con l’imbuto della stampa e da n = 3,87 con la tensione piatta', round(js['hold_print'], 2) == 1.87 and round(js['hold_flat'], 2) == 3.87,
      '%.4f e %.4f' % (js['hold_print'], js['hold_flat']))
# la prova della spinta
L = PU['runs']['libro']; C = PU['climb']
check('con i valori del libro la stessa spinta porta il punto di x_obj fuori dalla sezione e non quello di x_f', L['exit'][0] is not None and L['exit'][1] is None and L['far'][1]['d'] < POLE['ring'] / 2 and L['samples'][1][-1][6] < 1e-3,
      'x_obj esce a t = %.2f; x_f si allontana di %.3f e a t = %g è a %.0e dal fondo' % (L['exit'][0], L['far'][1]['d'], L['samples'][1][-1][0], L['samples'][1][-1][6]))
vc = tau(js['book'], *C['edge']) - tau(js['book'], *XO); bb, _ = pole_bottom(js['book']); dd = (XO - XF) / np.hypot(*(XO - XF))
pc = max(tau(js['book'], *(bb + s_ * dd)) for s_ in np.linspace(0, 0.6, 6001)) - tau(js['book'], *bb)
check('la pagina dice: una salita di 0,84 per x_obj e di 0,20 per x_f, e x_f che si allontana di 0,10', abs(vc - C['valley']) < 1e-6 and abs(pc - C['pole']) < 1e-5 and '%.2f' % vc == '0.84' and '%.2f' % pc == '0.20' and '%.2f' % L['far'][1]['d'] == '0.10',
      '%.4f, %.4f e %.4f' % (vc, pc, L['far'][1]['d']))
check('a trattenere non è la profondità: il punto che resta ha davanti la salita più bassa', pc < vc / 4 and tau(js['book'], *bb) > 6 * tau(js['book'], *XO), 'fondo dell’imbuto a %.3f, della valle a %.3f' % (tau(js['book'], *bb), tau(js['book'], *XO)))
tp = dict((n, v) for n, v in PU['thr_pole'])
check('la pagina dice: per uscire a x_obj serve una spinta di 0,94; a x_f di 1,39 con l’esponente 3, di 7,1 con 3,5 e di 52 con 4', '%.2f' % PU['thr_obj'] == '0.94' and '%.2f' % tp[3] == '1.39' and '%.1f' % tp[3.5] == '7.1' and '%.0f' % tp[4] == '52',
      '%.4f; %.4f, %.3f, %.2f' % (PU['thr_obj'], tp[3], tp[3.5], tp[4]))
check('«poco più della salita» per x_obj, «quasi sette volte la salita» per x_f', 1.05 < PU['thr_obj'] / vc < 1.2 and 6.5 < tp[3] / pc < 7, '%.2f e %.2f volte' % (PU['thr_obj'] / vc, tp[3] / pc))
check('la spinta della figura sta fra le due: basta al primo e non al secondo', PU['thr_obj'] < PU['energy'] < tp[3])
check('sotto la soglia dell’esponente, o senza la piega, esce anche il punto di x_f', PU['runs']['sotto']['exit'][1] is not None and PU['runs']['senza']['exit'][1] is not None,
      'a t = %.2f e a t = %.2f' % (PU['runs']['sotto']['exit'][1], PU['runs']['senza']['exit'][1]))
check('sul polo piatto con l’esponente 5 non si muove; con l’esponente 3 la pendenza della valle lo porta via', PU['runs']['piatto5']['far'][1]['d'] < 0.01 and PU['runs']['piatto3']['far'][1]['d'] > POLE['ring'],
      '%.4f e %.3f' % (PU['runs']['piatto5']['far'][1]['d'], PU['runs']['piatto3']['far'][1]['d']))
sc = {q['e']: q for q in PU['scan']}
check('una spinta dimezzata non fa uscire nessuno dei due; una tripla li fa uscire entrambi', sc[0.5]['exit'] == [None, None] and max(sc[0.5]['end']) < 0.05 and None not in sc[3]['exit'],
      'con 0,5 arrivano a %.2f e a %.2f' % tuple(sc[0.5]['far']))
check('alzando l’esponente, il contrasto o l’abbassamento la spinta che il polo regge non cala', all(a[1] <= b[1] for k in ('thr_pole', 'thr_pole_r', 'thr_pole_d') for a, b in zip(PU[k], PU[k][1:])))
check('la pagina dice: al polo la viscosità vale 254', '%.0f' % ap['libro']['gamma'] == '254', '%.1f' % ap['libro']['gamma'])
check('la pagina dice: 4,84 invece di 0,447', '%.2f' % ap['libro']['force'] == '4.84' and '%.3f' % ap['libro']['force12'] == '0.447')
hv = {n: (a, b) for n, a, b in js['held_vs_n']}
check('alzando l’esponente i punti trattenuti non calano', all(hv[a][0] <= hv[b][0] and hv[a][1] <= hv[b][1] for a, b in zip(sorted(hv), sorted(hv)[1:])), str(js['held_vs_n']))
check('e nemmeno alzando il contrasto', all(a[1] <= b[1] for a, b in zip(js['held_vs_r'], js['held_vs_r'][1:])), str(js['held_vs_r']))
# «un fondo costituzionalmente vischioso fissa con facilità ma differenzia male»: con γ0 = a = 1 l'imbuto trattiene anche senza piega
Pn = dict(r=1, n=3, d=DP); thick = 0
for k in range(-2, 3):
    s = run(Pn, abs(k), g0=1.0, a=1.0, rtol=1e-9, atol=1e-11)
    thick += bool(in_ring(s.y[0][-1], s.y[1][-1]))
check('con un fondo cinque volte più viscoso lo stesso imbuto, senza piega, trattiene: «fissa con facilità ma differenzia male»', thick >= 3 and S['counts'][-1][1] == 0, '%d dei cinque punti centrali, contro nessuno con γ0 = %g' % (thick, G0))

print('3. La figura a stampa')
V, PV, PP, PI = PRINT['vista'], PRINT['valle'], PRINT['polo'], PRINT['imbuto']
check('la misura della stampa torna entro un pixel', V['scarto_rms_pixel'] < 1, '%.2f pixel di scarto quadratico medio' % V['scarto_rms_pixel'])
check('la valle dell’oggetto sta dove la stampa la mette, con la stessa larghezza', np.hypot(OBJ['x'] - PV['centro'][0], OBJ['y'] - PV['centro'][1]) < 0.01 and abs(OBJ['s'] - PV['larghezza']) < 0.01 and OBJ['d'] == PV['profondita_assunta'],
      'centro (%.3f, %.3f), larghezza %.3f' % (*PV['centro'], PV['larghezza']))
check('il polo sta dove la stampa lo mette, e l’anello rosso ha lo stesso raggio', np.hypot(POLE['x'] - PP['centro'][0], POLE['y'] - PP['centro'][1]) < 0.01 and abs(POLE['ring'] - PP['raggio_anello']) < 0.005,
      'centro (%.3f, %.3f), raggio %.4f' % (*PP['centro'], PP['raggio_anello']))
check('l’imbuto ha la profondità e la larghezza lette sui sette anelli della stampa', abs(DP - PI['profondita_al_centro']) < 0.01 and abs(POLE['s'] - PI['larghezza']) < 0.003,
      'profondità %.3f, larghezza %.4f' % (PI['profondita_al_centro'], PI['larghezza']))
res = np.array(PI['profondita']) - DP * np.exp(-np.array(PI['raggi']) ** 2 / (2 * POLE['s'] ** 2))
check('la campana della figura passa per i sette anelli entro due centesimi di tensione', np.abs(res).max() < 0.02, 'scarto massimo %.3f' % np.abs(res).max())
check('la sezione ha le proporzioni della stampa', abs(js['domain']['y'][1] - V['by']) < 0.005 and js['domain']['x'] == [-1, 1], 'by = %.4f' % V['by'])
check('l’imbuto è profondo poco più di un terzo della valle', 0.34 < DP / OBJ['d'] < 0.40, '%.3f' % (DP / OBJ['d']))

print('TUTTO IN ORDINE' if not bad else f'DA RIVEDERE: {len(bad)} controlli falliti')
sys.exit(1 if bad else 0)
