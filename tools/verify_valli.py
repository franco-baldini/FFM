"""Verifica indipendente della figura «valli-secondarie» (libro: Figura 16, §8.3; eq. (13) al §8.5.3, (12) al §8.5.2,
(2) al §4.2, (17) e (18) al §9.2; il regime sovrasmorzato ai §8.2 e §10.5; il principio di Maupertuis ai §8.5.3 e §A1.5).

Uso: python3 tools/verify_valli.py <numeri_js.json>     (numeri prodotti da tools/check-models.mjs)

Tre confronti:
  1. il codice della figura contro un calcolo rifatto qui da capo: la tensione scritta di nuovo; il gradiente per
     differenze finite; la (13) integrata nella sezione piana, a due dimensioni, con i simboli di Christoffel ricavati
     numericamente dalla metrica g = Q⁻² g0 (la figura usa la forma chiusa lungo la linea) e un integratore diverso;
  2. ciò che il libro dice: la (12) con ε = 10⁻³ e la tensione che non supera l'unità; la (2), con un pulso a ogni
     caduta della tensione e piacere nullo a ogni risalita; la (17) conservata senza viscosità e consumata secondo la
     (18); la traiettoria conservativa geodetica della metrica di Maupertuis e non di quella del paesaggio, con le
     cifre del caso di prova del §A1.7 rifatte con le stesse funzioni; il flusso di gradiente del regime
     sovrasmorzato, che si stabilisce nella valle vicina; lo smorzamento critico come doppio della frequenza propria;
  3. la figura a stampa, misurata sull'immagine (tools/stampa/figura16.json): il profilo, i punti rossi, la superficie.
"""
import json, os, sys
import numpy as np
from scipy.integrate import solve_ivp, quad
from scipy.optimize import brentq, minimize_scalar, least_squares

js = json.load(open(sys.argv[1]))['valli']
HERE = os.path.dirname(os.path.abspath(__file__))
PRINT = json.load(open(os.path.join(HERE, 'stampa', 'figura16.json')))
bad = []
def check(name, ok, detail=''):
    print(('   ok  ' if ok else '  NO   ') + name + (f'   [{detail}]' if detail else ''))
    if not ok: bad.append(name)

EPS, WELL, WV, VAL, START = js['eps'], js['well'], js['width'], js['valleys'], js['start']
K3, K4 = js['k3'], js['k4']

# --- il modello, riscritto: il plateau a uno, il pozzo dell'oggetto nell'origine, le valli allineate sull'asse
def tau2(a, x, y):
    t = 1 - WELL['d'] * np.exp(-(x * x + y * y) / (2 * WELL['s'] ** 2))
    for v in VAL: t = t - a * v['d'] * np.exp(-((x - v['c']) ** 2 + y * y) / (2 * WV ** 2))
    return t
def Q2(a, x, y): return 1 / (tau2(a, x, y) + EPS)                         # la (12), con la costante uguale a uno
def d4(f, u, h):                                                          # derivata prima, differenze centrate del quart'ordine
    return (-f(u + 2 * h) + 8 * f(u + h) - 8 * f(u - h) + f(u - 2 * h)) / (12 * h)
def grad_fd(a, x, y, h=2e-5):
    return np.array([d4(lambda u: tau2(a, u, y), x, h), d4(lambda u: tau2(a, x, u), y, h)])
def metric(a, x, y):                                                      # g = Q⁻² g0, g0 piatta
    return np.eye(2) / Q2(a, x, y) ** 2
def christoffel(a, x, y, h=2e-5):
    """Γ^i_jk = ½ g^il (∂_j g_lk + ∂_k g_lj − ∂_l g_jk), con le derivate della metrica per differenze finite."""
    dg = np.zeros((2, 2, 2))                                              # dg[l] = ∂_l g
    dg[0] = d4(lambda u: metric(a, u, y), x, h); dg[1] = d4(lambda u: metric(a, x, u), y, h)
    ginv = np.linalg.inv(metric(a, x, y)); G = np.zeros((2, 2, 2))
    for i in range(2):
        for j in range(2):
            for k in range(2):
                G[i, j, k] = 0.5 * sum(ginv[i, l] * (dg[j][l, k] + dg[k][l, j] - dg[l][j, k]) for l in range(2))
    return G, ginv
def acc13(a, gam, x, y, vx, vy):
    """La (13) senza il termine di forzamento aggiunto a parte (nella figura il forzamento è nelle valli): ẍ = −Γ ẋ ẋ − g⁻¹ ∂τ − γ ẋ."""
    G, ginv = christoffel(a, x, y); v = np.array([vx, vy])
    return -np.einsum('ijk,j,k->i', G, v, v) - ginv @ grad_fd(a, x, y) - gam * v
def energy(a, x, y, vx, vy):                                              # la (17)
    return 0.5 * (vx * vx + vy * vy) / Q2(a, x, y) ** 2 + tau2(a, x, y)
def tau1(a, s): return tau2(a, s, 0.0)
def dtau1(a, s, h=2e-5): return d4(lambda u: tau1(a, u), s, h)
def extrema(a, n=4000):
    ss = np.linspace(START / n, START, n); d = np.array([dtau1(a, s) for s in ss]); mins, humps = [0.0], []
    for i in range(1, n):
        if d[i - 1] * d[i] < 0:
            r = brentq(lambda s: dtau1(a, s), ss[i - 1], ss[i], xtol=1e-13)
            (humps if d[i - 1] > 0 else mins).append(r)
    return mins, humps
def run(a, gam, T=None, rtol=1e-10):
    """Il moto dal capo destro, in quiete, integrato nella sezione piana. Si ferma all'arrivo in x_obj oppure, come
    nella figura, quando l'energia sopra il fondo della valle è scesa a un decimillesimo della barriera."""
    T = T or js['t_cap']
    mins, humps = extrema(a)
    def rhs(t, z): return [z[2], z[3], *acc13(a, gam, *z)]
    hit = lambda t, z: z[0]; hit.terminal = True; hit.direction = -1
    def settled(t, z):
        b = sum(1 for h in humps if z[0] > h)
        if b == 0 or b >= len(mins): return 1.0
        bottom = tau1(a, mins[b]); barrier = min(tau1(a, humps[b - 1]), tau1(a, humps[b]) if b < len(humps) else 1.0) - bottom
        return energy(a, *z) - bottom - 1e-4 * barrier
    settled.terminal = True; settled.direction = -1
    return solve_ivp(rhs, (0, T), [START, 0.0, 0.0, 0.0], method='DOP853', rtol=rtol, atol=1e-12, dense_output=True, events=[hit, settled], max_step=0.05), mins, humps

print('1. Il codice della figura contro il calcolo rifatto')
# la tensione lungo la linea e le sue derivate
worst = [0, 0, 0]
for a, rows in js['profile'].items():
    a = float(a)
    for s, t, d1, d2 in rows:
        worst[0] = max(worst[0], abs(t - tau1(a, s))); worst[1] = max(worst[1], abs(d1 - dtau1(a, s)))
        worst[2] = max(worst[2], abs(d2 - d4(lambda u: dtau1(a, u), s, 1e-4)))
check('la tensione lungo la linea e le sue due derivate', worst[0] < 1e-14 and worst[1] < 1e-8 and worst[2] < 1e-5, 'scarti %.1e, %.1e, %.1e' % tuple(worst))
# il campo nella sezione piana: tensione, gradiente, accelerazione della (13)
w = [0, 0, 0]
for a, rows in js['field'].items():
    a = float(a)
    for (x, y), r in zip(js['points'], rows):
        w[0] = max(w[0], abs(r['tau'] - tau2(a, x, y))); w[1] = max(w[1], np.abs(np.array(r['grad']) - grad_fd(a, x, y)).max())
        for (vx, vy), acc, acc0 in zip(js['velocities'], r['acc'], r['acc0']):
            ref = acc13(a, 0.7, x, y, vx, vy); ref0 = acc13(a, 0.0, x, y, vx, vy)
            w[2] = max(w[2], np.abs(np.array(acc) - ref).max() / (1 + np.abs(ref).max()), np.abs(np.array(acc0) - ref0).max() / (1 + np.abs(ref0).max()))
check('la tensione e il gradiente nella sezione piana', w[0] < 1e-14 and w[1] < 1e-8, 'scarti %.1e, %.1e' % (w[0], w[1]))
check('l’accelerazione della (13): la forma chiusa contro i simboli di Christoffel ricavati dalla metrica', w[2] < 1e-6, 'scarto relativo %.1e' % w[2])
# minimi, dossi, frequenza propria
w = 0; wf = 0
for a, ex in js['extrema'].items():
    a = float(a); mins, humps = extrema(a)
    ok = len(mins) == len(ex['mins']) and len(humps) == len(ex['humps'])
    if not ok: w = 1; continue
    for m, mj in zip(mins, ex['mins']):
        w = max(w, abs(m - mj['s']), abs(tau1(a, m) - mj['tau']))
        if m > 0:
            w0 = Q2(a, m, 0) * np.sqrt(d4(lambda u: dtau1(a, u), m, 1e-4)); wf = max(wf, abs(w0 - mj['w0']) / w0)
    for h, hj in zip(humps, ex['humps']): w = max(w, abs(h - hj['s']), abs(tau1(a, h) - hj['tau']))
check('minimi e dossi lungo la linea', w < 1e-7, 'scarto %.1e' % w)
check('la frequenza propria nei minimi: la radice della curvatura per l’investimento', wf < 1e-5, 'scarto relativo %.1e' % wf)
w = max(abs(c - quad(lambda s: tau1(float(a), s) + EPS, 0, START, limit=200, epsabs=1e-12)[0]) for a, c in js['cost'].items())
check('il costo del cammino, ∫ds0/Q', w < 1e-8, 'scarto %.1e' % w)

# i moti: esito, durata, stato a tredici istanti, pulsi
kinds = {'object': 0, 'valley': 1}
wT = ws = wE = wp = 0; all_kind = True; n_runs = 0; out_of_line = 0
REF = {}
for r in js['runs']:
    a, gam = r['a'], r['g']
    if r['kind'] in ('plateau', 'moving'): continue
    sol, mins, humps = run(a, gam)
    REF[(a, gam)] = (sol, mins, humps)
    kind = 'object' if sol.t_events[0].size else 'valley' if sol.t_events[1].size else 'moving'
    all_kind &= kind == r['kind']
    if kind != r['kind']: print('        esito diverso per a = %g, γ = %g: %s contro %s' % (a, gam, kind, r['kind'])); continue
    n_runs += 1
    wT = max(wT, abs(sol.t[-1] - r['T']) / (1 if kind == 'object' else 20))
    for t, s, v, tau, p, E, Q in r['samples']:
        if t > sol.t[-1]: continue
        z = sol.sol(t); out_of_line = max(out_of_line, abs(z[1]), abs(z[3]))
        ws = max(ws, abs(z[0] - s), abs(z[2] - v) / (1 + abs(v)))
        wE = max(wE, abs(energy(a, *z) - E), abs(tau2(a, z[0], z[1]) - tau), abs(Q2(a, z[0], z[1]) - Q) / Q)
        dt = grad_fd(a, z[0], z[1]) @ z[2:]; pref = -K3 * (1 + K4 * tau2(a, z[0], z[1])) * dt if dt < 0 else 0.0
        wp = max(wp, abs(pref - p) / (1 + abs(pref)))
check('gli esiti dei moti: arrivo all’oggetto o arresto in una valle', all_kind, f'{n_runs} moti')
check('le durate: l’istante dell’arrivo, o quello in cui il punto è fermo', wT < 2e-3, 'scarto %.1e (arrivo), in ventesimi per l’arresto' % wT)
check('posizione e velocità lungo il moto', ws < 2e-6, 'scarto %.1e' % ws)
check('tensione, investimento ed energia meccanica lungo il moto', wE < 2e-6, 'scarto %.1e' % wE)
check('il piacere della (2) lungo il moto', wp < 2e-5, 'scarto relativo %.1e' % wp)
check('per simmetria il moto resta sulla linea rossa', out_of_line < 1e-6, 'scostamento %.1e, che è il rumore delle differenze finite' % out_of_line)
# i pulsi dell'arrivo senza viscosità, cercati sul calcolo rifatto
sol, mins, humps = REF[(1, 0)]
tt = np.linspace(0, sol.t[-1], 400001); Z = sol.sol(tt)
dtau = np.array([dtau1(1.0, s) for s in Z[0]]) * Z[2]; pp = np.where(dtau < 0, -K3 * (1 + K4 * tau1(1.0, Z[0])) * dtau, 0.0)
peaks = [i for i in range(1, len(tt) - 1) if pp[i] > pp[i - 1] and pp[i] >= pp[i + 1] and pp[i] > 1e-6]
r0 = next(r for r in js['runs'] if r['a'] == 1 and r['g'] == 0)
mine = [pp[i] for i in peaks]; theirs = sorted(q[4] for q in r0['pulses'])
# la spalla di V4 dà un secondo massimo dentro la stessa caduta: si confrontano i massimi delle cadute
falls = []; i0 = None
for i in range(len(tt)):
    if dtau[i] < 0 and i0 is None: i0 = i
    if (dtau[i] >= 0 or i == len(tt) - 1) and i0 is not None: falls.append(pp[i0:i + 1].max()); i0 = None
falls = [f for f in falls if f > 1e-6]
check('le cadute della tensione nell’arrivo senza viscosità: quante sono e quanto piacere danno', len(falls) == len(r0['pulses']) and max(abs(u - w) / w for u, w in zip(sorted(falls), theirs)) < 1e-4,
      'pulsi ' + ', '.join('%.3f' % f for f in falls))
# la soglia dell'arresto, cercata per bisezione sul calcolo rifatto
def reaches(a, gam):
    mins, humps = extrema(a)
    def rhs(t, z): return [z[2], z[3], *acc13(a, gam, *z)]
    hit = lambda t, z: z[0]; hit.terminal = True; hit.direction = -1
    def trapped(t, z):
        b = sum(1 for h in humps if z[0] > h)
        return 1.0 if b == 0 else energy(a, *z) - tau1(a, humps[b - 1])
    trapped.terminal = True; trapped.direction = -1
    s = solve_ivp(rhs, (0, js['t_cap']), [START, 0.0, 0.0, 0.0], method='DOP853', rtol=1e-9, atol=1e-11, events=[hit, trapped], max_step=0.05)
    return s.t_events[0].size > 0
w = 0; ths = {}
for a in ('0.5', '1', '2'):
    lo, hi = np.log(0.05), np.log(5.0)
    for _ in range(22):
        mid = (lo + hi) / 2
        if reaches(float(a), np.exp(mid)): lo = mid
        else: hi = mid
    ths[a] = np.exp((lo + hi) / 2); w = max(w, abs(ths[a] - js['threshold'][a]) / ths[a])
check('la soglia della viscosità oltre la quale il punto non arriva all’oggetto', w < 2e-4, ', '.join('%s: %.4f' % (a, t) for a, t in ths.items()))

print('2. Ciò che il libro dice')
check('ε = 10⁻³ (§8.5.2)', EPS == 1e-3)
# la tensione sta fra zero e uno su tutta la sezione, per ogni profondità del cursore; l'investimento sotto 1/ε
xs = np.linspace(js['domain']['x'][0], js['domain']['x'][1], 400); ys = np.linspace(js['domain']['y'][0], js['domain']['y'][1], 200)
Xg, Yg = np.meshgrid(xs, ys); lo = hi = None
for a in (0, 0.5, 1, js['a_max']):
    t = tau2(a, Xg, Yg); lo = t.min() if lo is None else min(lo, t.min()); hi = t.max() if hi is None else max(hi, t.max())
check('la tensione non supera l’unità e non scende sotto zero (§7.4, §8.5.2)', hi <= 1 and lo > 0, 'da %.3f a %.4f' % (lo, hi))
check('l’investimento resta sotto il tetto 1/ε', 1 / (lo + EPS) < 1 / EPS, 'al più %.2f' % (1 / (lo + EPS)))
check('nell’oggetto la tensione vale un decimo del plateau, cioè Q = 9,9', abs(tau1(1.0, 0.0) - 0.1) < 1e-4 and abs(Q2(1.0, 0, 0) - 9.9) < 0.005, 'τ = %.4f, Q = %.3f' % (tau1(1.0, 0.0), Q2(1.0, 0, 0)))
# le valli sono graduate: più profonde verso l'oggetto (didascalia); i fondi scendono, i dossi scendono
ex = js['extrema']['1']
bott = [m['tau'] for m in ex['mins']]; hum = [h['tau'] for h in ex['humps']]
check('le valli sono via via più profonde verso l’oggetto (didascalia)', all(np.diff(bott) > 0) and all(np.diff(hum) > 0) and all(np.diff([v['d'] for v in VAL]) > 0),
      'fondi ' + ', '.join('%.3f' % b for b in bott))
# la (2): mai negativa, nulla quando la tensione sale
check('il piacere non è mai negativo, ed è nullo quando la tensione sale (§4.2)', all(r['pNeg'] >= 0 and r['risePleasure'] == 0 for r in js['runs']))
# ciascuna valle dà un pulso; i pulsi crescono verso l'oggetto e l'ultimo, alla caduta nel pozzo, è il maggiore
ok = True; note = ''
for r in js['runs']:
    if r['kind'] != 'object' or r['a'] < 1: continue
    pk = [q[4] for q in r['pulses']]; where = [q[3] for q in r['pulses']]
    ok &= len(pk) == 5 and all(np.diff(pk) > 0) and r['pulses'][-1][5] == 1 and all(np.diff(where) < 0)
    if r['a'] == 1 and r['g'] == 0: note = ', '.join('%.3g' % q for q in pk)
check('quando il punto arriva, ogni valle dà un pulso: crescono verso l’oggetto, e l’ultimo è il maggiore (didascalia, §4.2)', ok, note)
r0 = next(r for r in js['runs'] if r['a'] == 1 and r['g'] == 0)
check('i quattro pulsi del Vorlust cadono sui fianchi delle quattro valli', all(v['c'] < q[3] < v['c'] + 2.5 * WV for v, q in zip(VAL, r0['pulses'])), ', '.join('%.3f' % q[3] for q in r0['pulses'][:4]))
# la (17) e la (18): senza viscosità l'energia si conserva; con la viscosità scende al ritmo γ Q⁻² |ẋ|²
sol, _, _ = REF[(1, 0)]; tt = np.linspace(0, sol.t[-1], 2001); E = np.array([energy(1.0, *sol.sol(t)) for t in tt])
check('senza viscosità l’energia meccanica (17) si conserva (§8.5.3)', np.ptp(E) < 1e-8 and abs(r0['eFirst'] - r0['eLast']) < 1e-8, 'deriva %.1e nel calcolo rifatto, %.1e nella figura' % (np.ptp(E), abs(r0['eFirst'] - r0['eLast'])))
w = 0
for key in ((1, js['g0']), (1, 0.4), (1, 1), (2, 0.3)):
    sol, _, _ = REF[key]; a, gam = key
    for t in np.linspace(0.05 * sol.t[-1], 0.97 * sol.t[-1], 60):
        h = 1e-4; dE = (energy(a, *sol.sol(t + h)) - energy(a, *sol.sol(t - h))) / (2 * h); z = sol.sol(t)
        rate = -gam * (z[2] ** 2 + z[3] ** 2) / Q2(a, z[0], z[1]) ** 2
        w = max(w, abs(dE - rate) / (1e-3 + abs(rate)))
check('con la viscosità l’energia scende secondo la (18): dE/dt = −γ Q⁻² |ẋ|²', w < 1e-3, 'scarto relativo %.1e' % w)
check('e non risale mai: alla fine è minore che all’inizio', all(r['eLast'] < r['eFirst'] for r in js['runs'] if r['g'] > 0 and r['kind'] in ('object', 'valley')))
# l'apertura: la viscosità basale, piccola e non nulla (§6.1.1), sta sotto la soglia dell'arresto, e il punto arriva all'oggetto
g0 = js['g0']; rb = next(r for r in js['runs'] if r['a'] == 1 and r['g'] == g0)
check('all’apertura la viscosità è piccola e non nulla (§6.1.1): sta sotto la soglia dell’arresto e il punto arriva all’oggetto',
      js['book']['g'] == g0 and 0 < g0 < 0.25 * js['threshold']['1'] and rb['kind'] == 'object' and len(rb['pulses']) == 5 and 0 < rb['eFirst'] - rb['eLast'] < 0.05,
      'γ = %g, un %.0f per cento della soglia; arrivo a t = %.3f, energia dissipata %.4f' % (g0, 100 * g0 / js['threshold']['1'], rb['T'], rb['eFirst'] - rb['eLast']))
# con la viscosità il punto arriva più tardi e con pulsi più piccoli
arr = sorted((r for r in js['runs'] if r['a'] == 1 and r['kind'] == 'object'), key=lambda r: r['g'])
check('finché arriva, più viscosità vuol dire arrivo più tardo e pulsi più piccoli', all(np.diff([r['T'] for r in arr]) > 0) and all(np.diff([r['vorMax'] for r in arr]) < 0) and all(np.diff([r['endlust']['p'] for r in arr]) < 0),
      'γ = ' + ', '.join('%g' % r['g'] for r in arr))

# la traiettoria conservativa è geodetica della metrica del cammino (Maupertuis), non di quella del paesaggio
def conservative(Qf, tauf, z0, T, rtol=1e-12):
    def rhs(t, z):
        x, y, vx, vy = z; h = 2e-5
        q = Qf(x, y); gx = d4(lambda u: tauf(u, y), x, h); gy = d4(lambda u: tauf(x, u), y, h)
        vg = vx * gx + vy * gy; v2 = vx * vx + vy * vy
        return [vx, vy, -q * q * gx - 2 * q * vg * vx + q * v2 * gx, -q * q * gy - 2 * q * vg * vy + q * v2 * gy]
    return solve_ivp(rhs, (0, T), z0, method='DOP853', rtol=rtol, atol=1e-14, dense_output=True), rhs
def curvatures(sol, rhs, phi, T, n=3001):
    """Curvatura geodetica della traiettoria nella metrica conforme e^{2φ} g0, a istanti equidistanti:
    κ = e^{−φ} (κ0 − ∂φ/∂n), con κ0 la curvatura piatta, presa dalle velocità e dalle accelerazioni dell'equazione."""
    out = []
    for t in np.linspace(0, T, n)[1:-1]:
        z = sol.sol(t); acc = rhs(t, z)[2:]; v = z[2:]; sp = np.hypot(*v)
        k0 = (v[0] * acc[1] - v[1] * acc[0]) / sp ** 3; nrm = np.array([-v[1], v[0]]) / sp; h = 1e-5
        dphi = (phi(z[:2] + h * nrm) - phi(z[:2] - h * nrm)) / (2 * h)
        out.append(np.exp(-phi(z[:2])) * (k0 - dphi))
    return np.abs(np.array(out))
# (a) il caso di prova del §A1.7, con queste stesse funzioni: le cifre del libro
Qb = lambda x, y: 1 + 0.9 * np.exp(-(x * x + y * y) / (2 * 0.35 ** 2)); taub = lambda x, y: 1 / Qb(x, y) - 1e-3
p0 = np.array([-0.90, -0.42]); u0 = np.array([0.945, 0.327]); u0 = u0 / np.hypot(*u0); Eb = 1.20
v0 = Qb(*p0) * np.sqrt(2 * (Eb - taub(*p0)))
sol, rhs = conservative(Qb, taub, [*p0, *(v0 * u0)], 3.0)
# la mediana dipende da quanti istanti si prendono (fra 5,19 e 5,25 con qualche centinaio, 5,221 a campionamento fitto): qui ventimila
kg = curvatures(sol, rhs, lambda q: -np.log(Qb(*q)), 3.0, 20001); km = curvatures(sol, rhs, lambda q: 0.5 * np.log(2 * (Eb - taub(*q))) - np.log(Qb(*q)), 3.0)
k300 = np.median(curvatures(sol, rhs, lambda q: -np.log(Qb(*q)), 3.0, 303))
check('caso di prova del §A1.7: la curvatura rispetto alla metrica del paesaggio vale 5,2·10⁻² in mediana (il libro: 5,196·10⁻²)', abs(np.median(kg) - 5.196e-2) < 5e-4,
      'mediana %.4e con ventimila istanti, %.4e con trecento' % (np.median(kg), k300))
check('e rispetto alla metrica del cammino è nulla', np.median(km) < 1e-7, 'mediana %.1e' % np.median(km))
tt = np.linspace(0, 3.0, 60001); Zt = sol.sol(tt); sp = np.hypot(Zt[2], Zt[3])
A0 = np.trapezoid(np.sqrt(2 * (Eb - taub(Zt[0], Zt[1]))) * sp, tt); A1 = np.trapezoid(np.sqrt(2 * (Eb - taub(Zt[0], Zt[1]))) * sp / Qb(Zt[0], Zt[1]), tt)
check('le due azioni ridotte del §A1.5 valgono 2,329 e 1,837, rapporto 1,268', abs(A0 - 2.329) < 1e-3 and abs(A1 - 1.837) < 1e-3 and abs(A0 / A1 - 1.268) < 1e-3, '%.4f e %.4f, rapporto %.4f' % (A0, A1, A0 / A1))
# (b) sul paesaggio della figura, per una traiettoria che non sta sull'asse
Qf = lambda x, y: Q2(1.0, x, y); tf = lambda x, y: tau2(1.0, x, y)
p0 = np.array([0.95, 0.20]); u0 = np.array([-0.96, -0.28]); u0 /= np.hypot(*u0); Ef = 1.05
v0 = Qf(*p0) * np.sqrt(2 * (Ef - tf(*p0)))
sol, rhs = conservative(Qf, tf, [*p0, *(v0 * u0)], 1.6)
kg = curvatures(sol, rhs, lambda q: -np.log(Qf(*q)), 1.6); km = curvatures(sol, rhs, lambda q: 0.5 * np.log(2 * (Ef - tf(*q))) - np.log(Qf(*q)), 1.6)
check('sul paesaggio della figura una traiettoria conservativa fuori dall’asse è geodetica della metrica del cammino e non di quella del paesaggio (§5.3, §8.5.3)',
      np.median(km) < 1e-5 and np.median(kg) > 1e-2, 'curvatura: %.1e rispetto a g̃, %.3f rispetto a g' % (np.median(km), np.median(kg)))
# (c) la linea rossa è una geodetica di tutte e due: per simmetria la derivata normale del fattore conforme vi è nulla
w = max(abs(grad_fd(a, s, 0.0)[1]) for a in (0.5, 1, 2) for s in np.linspace(0, 1, 101))
check('sulla linea rossa la tensione non ha pendenza trasversale: la linea è geodetica di g e di g̃, e il moto non la lascia', w < 1e-9, 'pendenza trasversale %.1e' % w)
# e fra i cammini vicini è quello di costo minimo; le valli lo accorciano
def path_cost(a, amp, k):
    f = lambda x: (tau2(a, x, amp * np.sin(k * np.pi * x / START)) + EPS) * np.hypot(1, amp * k * np.pi / START * np.cos(k * np.pi * x / START))
    return quad(f, 0, START, limit=400)[0]
c0 = path_cost(1.0, 0, 1); near = [path_cost(1.0, amp, k) for amp in (0.005, 0.02, 0.05, -0.02) for k in (1, 2, 3)]
check('la linea rossa costa meno dei cammini vicini che se ne scostano: nel disegno la traiettoria è anche il cammino di minimo costo (§5.3)', all(c > c0 for c in near), 'costo %.4f; i vicini da %.4f a %.4f' % (c0, min(near), max(near)))
check('le valli accorciano il cammino: 0,79 contro 0,88', abs(js['cost']['1'] - 0.79) < 0.005 and abs(js['cost']['0'] - 0.88) < 0.005 and js['cost']['2'] < js['cost']['1'] < js['cost']['0.5'] < js['cost']['0'],
      '%.4f con le valli della stampa, %.4f senza' % (js['cost']['1'], js['cost']['0']))

# il regime sovrasmorzato: la (13) degenera in un flusso di gradiente, γ ẋ = −g⁻¹ ∂τ; il punto si stabilisce nella valle vicina
r20 = next(r for r in js['runs'] if r['a'] == 1 and r['g'] == 20)
flow = solve_ivp(lambda t, z: [-Q2(1.0, z[0], 0.0) ** 2 * dtau1(1.0, z[0]) / 20], (0, r20['tLast']), [START - 1e-9], method='DOP853', rtol=1e-10, atol=1e-13, dense_output=True)
w = max(abs(flow.sol(t)[0] - s) for t, s, *_ in r20['samples'])
check('a viscosità 20 il moto segue il flusso di gradiente (§6.1.1, §8.2)', w < 0.01, 'scarto massimo %.4f sulla posizione' % w)
check('e si stabilisce nella prima valle, senza raggiungere l’oggetto', r20['kind'] == 'valley' and r20['name'] == 'V1' and abs(r20['samples'][-1][1] - VAL[0]['c']) < 0.002 and r20['sMin'] > VAL[0]['c'] - 0.002,
      'fermo a %.4f; non scende mai sotto %.4f' % (r20['samples'][-1][1], r20['sMin']))
# lo smorzamento critico: il doppio della frequenza propria (§10.5); sotto il punto oscilla, sopra striscia senza oscillare
mins, humps = extrema(1.0); m1 = mins[-1]
w0 = Q2(1.0, m1, 0) * np.sqrt(d4(lambda u: dtau1(1.0, u), m1, 1e-4))
check('lo smorzamento critico della prima valle è il doppio della frequenza propria', abs(js['critical']['1'] - 2 * w0) < 1e-4, '2ω0 = %.3f' % (2 * w0))
sw = js['sweep']['1']
below = [q for q in sw if 0.62 < q[0] < 0.7 * 2 * w0]; above = [q for q in sw if q[0] > 1.15 * 2 * w0]
check('sotto lo smorzamento critico il punto oscilla nella valle, sopra vi striscia senza oscillare (§10.5)', all(q[4] > 1 for q in below) and all(q[4] == 1 for q in above) and len(above) >= 2,
      'pulsi: da %d a %d sotto, %d sopra' % (min(q[4] for q in below), max(q[4] for q in below), above[0][4]))
# l'esito lungo il cursore della viscosità: una sola soglia, che cresce con la profondità delle valli
ok = True; ths = []
for a, rows in sorted(js['sweep'].items(), key=lambda q: float(q[0])):
    arrive = [q[1] == 'object' for q in rows]
    ok &= sum(1 for i in range(1, len(arrive)) if arrive[i] != arrive[i - 1]) == 1 and arrive[0]
    th = js['threshold'][a]; ok &= all((q[0] < th) == (q[1] == 'object') for q in rows)
    ths.append(th)
check('lungo il cursore della viscosità c’è una sola soglia: sotto il punto arriva all’oggetto, sopra si ferma in una valle', ok)
check('la soglia cresce con la profondità delle valli', all(np.diff(ths) > 0), ', '.join('%.3f' % t for t in ths))
check('con le valli della stampa la soglia sta a 0,61', abs(js['threshold']['1'] - 0.61) < 0.005, '%.4f' % js['threshold']['1'])
stopped = [q for q in js['sweep']['1'] if q[1] == 'valley']
check('oltre la soglia il punto si ferma in una valle secondaria: la seconda appena sopra la soglia, poi la prima', stopped[0][2] == 'V2' and all(q[2] in ('V1', 'V2') for q in stopped) and stopped[-1][2] == 'V1')
# senza valli il plateau è piatto e il punto non parte
flat = [r for r in js['runs'] if r['a'] == 0]
check('senza valli il punto non parte: sul plateau il gradiente è nullo', all(r['kind'] == 'plateau' and r['sMin'] == START for r in flat) and abs(dtau1(0.0, START)) < 1e-12 and js['threshold']['0'] is None,
      'pendenza al capo destro %.1e' % dtau1(0.0, START))
check('il punto parte in quiete dal capo destro e si muove verso l’oggetto', all(r['samples'][0][1] == START and r['samples'][0][2] == 0 and r['sMax'] <= START + 1e-12 for r in js['runs']))

print('3. La figura a stampa')
prof = np.array(PRINT['profilo']); res = np.array([tau1(1.0, s) for s in prof[:, 0]]) - prof[:, 1]
thick = PRINT['assi']['spessore_linea'] / (PRINT['assi']['orizzontale_y'] - PRINT['assi']['plateau_y'])
check('il profilo della tensione coincide con quello della stampa entro mezzo spessore della linea', np.sqrt(np.mean(res ** 2)) < thick / 2 and np.abs(res).max() < 0.75 * thick,
      'scarto quadratico medio %.4f, massimo %.4f; la linea è spessa %.3f' % (np.sqrt(np.mean(res ** 2)), np.abs(res).max(), thick))
check('l’asse verticale della stampa arriva a 1,2 volte il plateau, come nel pannello della figura', abs(PRINT['assi']['cima'] - 1.2) < 0.03, str(PRINT['assi']['cima']))
# nel pannello in alto i cinque punti rossi e il capo della linea stanno dove il modello li mette: una proiezione del piano (s, τ)
names = ['x_obj', 'V4', 'V3', 'V2', 'V1']; ss = [0.0] + [v['c'] for v in VAL[::-1]] + [START]
px = np.array([PRINT['punti'][n] for n in names] + [PRINT['capo_destro']]); src = np.array([[s, tau1(1.0, s)] for s in ss])
def proj(q, P):
    H = np.array([[q[0], q[1], q[2]], [q[3], q[4], q[5]], [q[6], q[7], 1.0]]); h = (H @ np.c_[P, np.ones(len(P))].T).T
    return h[:, :2] / h[:, 2:3]
# con sei punti una proiettività generica passerebbe quasi esattamente: si prova la più semplice, affine con una sola correzione prospettica lungo la linea
fit = least_squares(lambda q: (proj([q[0], q[1], q[2], q[3], q[4], q[5], q[6], 0.0], src) - px).ravel(), [760, 0, 566, 0, -130, 700, 0])
err = np.hypot(*(proj([*fit.x, 0.0], src) - px).T)
check('nel pannello in alto i punti rossi e il capo della linea stanno dove il modello li mette, entro il raggio dei dischi', err.max() < PRINT['raggio_punti'], 'scarto massimo %.1f pixel su %d punti; i dischi hanno raggio %.0f' % (err.max(), len(px), PRINT['raggio_punti']))
c = PRINT['superficie']
front = np.hypot(c['davanti_destra'][0] - c['davanti_sinistra'][0], c['davanti_destra'][1] - c['davanti_sinistra'][1])
x_obj = PRINT['punti']['x_obj'][0]; end = PRINT['capo_destro'][0]
left = (x_obj - (c['davanti_sinistra'][0] + c['dietro_sinistra'][0]) / 2) / (end - x_obj); right = ((c['davanti_destra'][0] + c['dietro_destra'][0]) / 2 - end) / (end - x_obj)
D = js['domain']
check('la superficie si estende oltre i capi della linea come nella stampa', abs(-D['x'][0] - left) < 0.04 and abs(D['x'][1] - START - right) < 0.04,
      'a sinistra %.3f contro %.3f, a destra %.3f contro %.3f' % (-D['x'][0], left, D['x'][1] - START, right))

print()
print('TUTTO IN ORDINE' if not bad else f'DA RIVEDERE: {len(bad)} controlli falliti')
sys.exit(1 if bad else 0)
