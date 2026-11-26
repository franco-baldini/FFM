"""Verifica indipendente delle due figure del piacere (libro: §4.2, Figura 4; §4.3, Figura 5).

Uso: python3 tools/verify_piacere.py <numeri_js.json>     (numeri prodotti da tools/check-models.mjs)

Tre confronti:
  1. il codice delle figure contro un calcolo rifatto qui da capo (per la Figura 5, l'integrazione
     numerica della (3) con un metodo di Runge-Kutta adattativo, mentre la figura usa la soluzione in forma chiusa);
  2. i numeri che il libro dà nelle note al §4.3 (cadute durante la salita, parte convessa dell'inviluppo,
     sovraelongazione, tensione sotto lo zero);
  3. la Figura 4 misurata sulla stampa (tools/stampa/figura4.json) e la Figura 5 disegnata da tools/stampa/figura5.py.
"""
import json, os, sys
import numpy as np
from scipy.integrate import solve_ivp

js = json.load(open(sys.argv[1]))
HERE = os.path.dirname(os.path.abspath(__file__))
bad = []

def check(name, ok, detail=''):
    print(('   ok  ' if ok else '   NO  ') + name + (f'   [{detail}]' if detail else ''))
    if not ok:
        bad.append(name)

def close(a, b, tol):
    return a is not None and b is not None and abs(a - b) <= tol * max(1.0, abs(b))


# ----------------------------------------------------------------------------------------------
print('FIGURA 4 — modello cinematico: tensione prescritta, piacere dalla (2)')
K = js['cinematico']
B = K['book']
A_, T_, TB, TF, RISE = B['envA'], B['envT'], B['tB'], B['tFall'], B['rise']
env = lambda t: A_ * (1 - np.exp(-t / T_))
denv = lambda t: A_ / T_ * np.exp(-t / T_)

def tension(t, form, a, per):
    """Tensione prescritta e sua velocità, scritte qui in forma vettoriale e indipendente dal codice della figura."""
    t = np.asarray(t, float)
    if form == 'saw' and a > 0:
        ph = np.mod(t, per)
        up = ph < RISE * per
        rip = np.where(up, a * ph / (RISE * per), a * (1 - (ph - RISE * per) / ((1 - RISE) * per)))
        drip = np.where(up, a / (RISE * per), -a / ((1 - RISE) * per))
    elif form == 'smooth' and a > 0:
        w = 2 * np.pi / per
        rip, drip = a / 2 * (1 - np.cos(w * t)), a / 2 * w * np.sin(w * t)
    else:
        rip, drip = 0 * t, 0 * t
    tau, dtau = env(t) + rip, denv(t) + drip
    tauB = float(env(TB) + (rip_at(TB, form, a, per)))
    col = (t >= TB) & (t < TB + TF)
    tau = np.where(col, tauB * (1 - (t - TB) / TF), tau)
    dtau = np.where(col, -tauB / TF, dtau)
    rest = t >= TB + TF
    return np.where(rest, 0.0, tau), np.where(rest, 0.0, dtau), tauB

def rip_at(t, form, a, per):
    if form == 'saw' and a > 0:
        ph = t % per
        # all'istante della Befriedigung vale il tratto che finisce: il dente è intero se t è un multiplo del periodo
        if abs(ph) < 1e-12 or abs(ph - per) < 1e-12:
            return 0.0
        return a * ph / (RISE * per) if ph < RISE * per else a * (1 - (ph - RISE * per) / ((1 - RISE) * per))
    if form == 'smooth' and a > 0:
        return a / 2 * (1 - np.cos(2 * np.pi / per * t))
    return 0.0

def pleasure(tau, dtau, k3, k4):
    return np.where(dtau < 0, -k3 * (1 + k4 * tau) * dtau, 0.0)

def pulses(form, a, per, k3, k4, dt=2e-4):
    t = np.arange(0, TB, dt)
    tau, dtau, tauB = tension(t, form, a, per)
    p = pleasure(tau, dtau, k3, k4)
    neg = dtau < 0
    starts = np.where(neg & ~np.r_[False, neg[:-1]])[0]
    ends = np.where(neg & ~np.r_[neg[1:], False])[0]
    tops = [float(p[i:j + 1].max()) for i, j in zip(starts, ends)]
    return tops, tauB, float(tau.max()), k3 * (1 + k4 * tauB) * tauB / TF

states = {
    'denti': ('saw', 1, 5, B['k3'], B['k4']), 'liscia': ('none', 0, 5, B['k3'], B['k4']),
    'senza_amplificazione': ('saw', 1, 5, B['k3'], 0.0), 'ondulazioni_lisce': ('smooth', 1, 5, B['k3'], B['k4']),
    'periodo_3': ('saw', 1, 3, B['k3'], B['k4']), 'ampiezza_piccola': ('saw', 0.05, 5, B['k3'], B['k4']),
    'periodo_7': ('saw', 1.5, 7, B['k3'], B['k4']),
}
for name, (form, a, per, k3, k4) in states.items():
    tops, tauB, tmax, endl = pulses(form, a, per, k3, k4)
    s = K['states'][name]
    ok = (len(tops) == s['pulses'] and close(s['tauB'], tauB, 1e-9) and close(s['endlust'], endl, 1e-9) and close(s['tauMax'], tmax, 2e-4)
          and (not tops or (close(s['first'], tops[0], 3e-3) and close(s['last'], tops[-1], 3e-3)))
          and (not tops or np.allclose(s['heights'], tops, rtol=3e-3, atol=2e-3)))
    check(f'{name}: {len(tops)} pulsi' + (f', da {tops[0]:.3f} a {tops[-1]:.3f}' if tops else '') + f'; Endlust {endl:.3f}; tensione al crollo {tauB:.3f}', ok,
          f"figura: {s['pulses']} pulsi" + (f", da {s['first']:.3f} a {s['last']:.3f}" if s['pulses'] else '') + f"; Endlust {s['endlust']:.3f}")
# la curva del libro, punto per punto
t = np.array(K['curve']['t'])
tau, dtau, _ = tension(t, 'saw', B['a'], B['per'])
p = pleasure(tau, dtau, B['k3'], B['k4'])
ph = np.mod(t, B['per'])
away = (np.abs(ph - RISE * B['per']) > 1e-6) & (ph > 1e-6) & (np.abs(t - TB) > 1e-6) & (np.abs(t - TB - TF) > 1e-6)   # fuori dagli istanti in cui la velocità salta
check('curva del libro: tensione identica punto per punto', np.abs(tau - np.array(K['curve']['tau'])).max() < 1e-9, f"scarto massimo {np.abs(tau - np.array(K['curve']['tau'])).max():.1e}")
check('curva del libro: piacere identico punto per punto', np.abs(p - np.array(K['curve']['p']))[away].max() < 1e-9, f"scarto massimo {np.abs(p - np.array(K['curve']['p']))[away].max():.1e}")
st = K['states']
check('piacere nullo per tutta la salita liscia; resta il solo pulso della Befriedigung', st['liscia']['pulses'] == 0 and st['liscia']['endlust'] > 0)
check('i pulsi crescono (figura del libro)', all(b > a for a, b in zip(st['denti']['heights'], st['denti']['heights'][1:])))
h0 = st['senza_amplificazione']['heights']
check(f'con k4 = 0 i pulsi sono quasi uguali: da {h0[0]:.3f} a {h0[-1]:.3f} (+{100 * (h0[-1] / h0[0] - 1):.1f}%)', h0[-1] / h0[0] < 1.1)
check('non negatività del piacere', min(K['curve']['p']) >= 0)


# ----------------------------------------------------------------------------------------------
print('FIGURA 5 — modello dinamico: la (3) integrata numericamente, Befriedigung alla quota scelta dell\'asintoto')
D = js['dinamico']
K3, K4 = D['k3'], D['k4']

def integrate(P, f=0.95, phase=0.0, t_stop=None):
    """Integra la (3) dalla quiete fino all'istante in cui la tensione raggiunge f volte l'asintoto.
    Restituisce quell'istante, la soluzione densa, gli istanti in cui comincia una caduta."""
    w0, g, Q, a, wF = P['w0'], P['g'], P['Q'], P['a'], P['wF']
    tinf = Q / w0 ** 2
    rhs = lambda t, y: [y[1], -w0 ** 2 * y[0] - g * y[1] + Q + a * np.sin(wF * t + phase)]
    hit = lambda t, y: y[0] - f * tinf
    hit.terminal, hit.direction = True, 1
    down = lambda t, y: y[1]                      # la velocità passa da positiva a negativa: comincia una caduta
    down.direction = -1
    H = t_stop or 60 * max(g / w0 ** 2, 1 / w0, 2 * np.pi / wF)
    s = solve_ivp(rhs, (0, H), [0.0, 0.0], method='DOP853', rtol=1e-11, atol=1e-13, dense_output=True,
                  events=[hit, down], max_step=2 * np.pi / wF / 60)
    tB = float(s.t_events[0][0]) if len(s.t_events[0]) else None
    return tB, s.sol, s.t_events[1], tinf

def reference(P, f=0.95):
    tB, sol, starts, tinf = integrate(P, f)
    starts = starts[starts < tB]
    tt = np.linspace(0, tB, 400001)
    y = sol(tt)
    p = np.where(y[1] < 0, -K3 * (1 + K4 * y[0]) * y[1], 0.0)
    tauB = float(sol(tB)[0])
    dur = D['collapse'] / P['w0']
    return dict(tB=tB, tauB=tauB, falls=len(starts), firstFall=float(starts[0]) if len(starts) else None, vorMax=float(p.max()),
                endlust=K3 * (1 + K4 * tauB) * tauB / dur, tauMin=float(y[0].min()), sol=sol)

for name, c in D['cases'].items():
    if name == 'estremo':
        continue                                   # decine di migliaia di periodi: controllato più sotto con una stima
    r = reference(c['P'], c['f'])
    ok = (close(c['tB'], r['tB'], 1e-7) and close(c['tauB'], r['tauB'], 1e-8) and c['falls'] == r['falls'] and close(c['endlust'], r['endlust'], 1e-8)
          and close(c['vorMax'], r['vorMax'], 2e-5) and (r['firstFall'] is None) == (c['firstFall'] is None)
          and (r['firstFall'] is None or abs(c['firstFall'] - r['firstFall']) < 2e-2 * 2 * np.pi / c['P']['wF']))
    ff = '' if r['firstFall'] is None else f", la prima a t = {r['firstFall']:.2f}"
    check(f"{name}: incontro a t = {r['tB']:.3f}; cadute {r['falls']}{ff}; Vorlust fino a {r['vorMax']:.4f}; Endlust {r['endlust']:.3f}", ok,
          f"figura: t = {c['tB']:.3f}; cadute {c['falls']}; {c['vorMax']:.4f}; {c['endlust']:.3f}")
c = D['cases']['estremo']
per = 2 * np.pi / c['P']['wF']
check(f"caso estremo ({c['points']} punti): {c['falls']} cadute in {c['tB'] / per:.0f} periodi del forzamento, una per periodo", abs(c['falls'] - (c['tB'] - c['firstFall']) / per) < 2)
# la curva del disegno, punto per punto, contro l'integrazione numerica
book = D['cases']['disegno']
r = reference(book['P'], 0.95)
t = np.array(D['curve']['t'])
m = t <= r['tB'] - 1e-6
y = r['sol'](t[m])
check('curva del disegno: tensione identica all\'integrazione numerica', np.abs(y[0] - np.array(D['curve']['tau'])[m]).max() < 1e-7, f"scarto massimo {np.abs(y[0] - np.array(D['curve']['tau'])[m]).max():.1e}")
pr = np.where(y[1] < 0, -K3 * (1 + K4 * y[0]) * y[1], 0.0)
check('curva del disegno: piacere identico all\'integrazione numerica', np.abs(pr - np.array(D['curve']['p'])[m]).max() < 1e-7, f"scarto massimo {np.abs(pr - np.array(D['curve']['p'])[m]).max():.1e}")
check('la tensione non scende mai sotto lo zero nei casi provati', all(v['tauMin'] > -1e-9 for v in D['cases'].values()))

print('   — i numeri del libro (note al §4.3)')
book255 = {'0.95': [0, 14, 56], '0.9': [0, 11, 44], '0.99': [0, 19, 80]}
ex = lambda g, wF=2.0: dict(w0=0.4, g=g, Q=1.0, a=1.0, wF=wF)
for f, exp in book255.items():
    mine = [reference(ex(g), float(f))['falls'] for g in (0.5, 3, 10)]
    check(f'cadute con viscosità 0,5 / 3 / 10, salita fino al {round(float(f) * 100)}%: {mine} (libro: {exp})', mine == exp and D['nota255'][f] == exp, f"figura: {D['nota255'][f]}")
fast = [reference(ex(0.5, wF))['falls'] for wF in (40.0, 200.0)]
check(f'nessuna caduta con viscosità 0,5 anche a frequenza del forzamento cento volte maggiore: {fast}', fast == [0, 0] and D['nota255_rapido'] == [0, 0])

def envelope(w0, g, Q, f=0.95):
    """Inviluppo: la (3) senza forzamento. Istante del flesso, istante in cui raggiunge f volte l'asintoto, massimo."""
    tinf = Q / w0 ** 2
    rhs = lambda t, y: [y[1], -w0 ** 2 * y[0] - g * y[1] + Q]
    acc = lambda t, y: -w0 ** 2 * y[0] - g * y[1] + Q
    acc.direction = -1
    hit = lambda t, y: y[0] - f * tinf
    hit.direction = 1
    s = solve_ivp(rhs, (0, 80 * max(g / w0 ** 2, 1 / w0, 1 / g)), [0.0, 0.0], method='DOP853', rtol=1e-12, atol=1e-14, events=[acc, hit], dense_output=True, max_step=0.02 / w0)
    return s.t_events[0][0], s.t_events[1][0], float(s.y[0].max()) / tinf - 1

sh = []
for z in (0.1, 1.0, 5.0):
    ti, tr, _ = envelope(0.4, 0.8 * z, 1.0)
    sh.append(ti / tr)
check('parte convessa della salita a 0,1 / 1 / 5 volte lo smorzamento critico: ' + ' / '.join(f'{100 * v:.1f}%' for v in sh) + ' (libro: 91% / 21% / 1,6%)',
      [round(100 * sh[0]), round(100 * sh[1]), round(100 * sh[2], 1)] == [91, 21, 1.6] and np.allclose(sh, D['nota254']['convessa'], atol=2e-3), 'figura: ' + ' / '.join(f'{100 * v:.1f}%' for v in D['nota254']['convessa']))
over = envelope(0.4, 0.5, 1.0)[2]
check(f'con frequenza naturale 0,4 e viscosità 0,5 la salita supera l\'asintoto del {100 * over:.1f}% (libro: circa 8%)', abs(over - 0.08) < 0.005 and abs(D['nota254']['supera'] - over) < 1e-5)
# nota sulla tensione negativa: forzamento che parte dal suo minimo
P253 = dict(w0=0.1, g=0.3, Q=1.0, a=1.5, wF=2.0)
_, sol, _, _ = integrate(P253, 0.95, phase=-np.pi / 2, t_stop=6.0)
tt = np.linspace(0, 3, 300001)
yy = sol(tt)[0]
check(f'con il forzamento al suo minimo (frequenza naturale 0,1, viscosità 0,3, frequenza del forzamento 2, eccitazione 1, ampiezza 1,5) la tensione scende a {yy.min():.3f} a t = {tt[yy.argmin()]:.2f} (libro: circa −0,06 attorno a t = 0,7)',
      abs(yy.min() + 0.06) < 0.005 and abs(tt[yy.argmin()] - 0.7) < 0.05)
_, sol0, _, _ = integrate(P253, 0.95, phase=0.0, t_stop=6.0)
check(f'gli stessi valori nella (3) com\'è scritta, con il seno che parte da zero: minimo {sol0(tt)[0].min():.4f}', sol0(tt)[0].min() > -1e-9)
# il meccanismo del regime sovrasmorzato (nota sul numero delle cadute)
P = ex(3.0)
vlim, tchar, vosc = P['Q'] / P['g'], P['g'] / P['w0'] ** 2, P['a'] / np.hypot(P['wF'], P['g'])
first = reference(P)['firstFall']
print(f'        velocità limite {vlim:.3f}; tempo caratteristico {tchar:.2f}; velocità di oscillazione ≈ {vosc:.3f}; soglia stimata a t ≈ {tchar * np.log(vlim / vosc):.2f}, prima caduta a t = {first:.2f}')


# ----------------------------------------------------------------------------------------------
print('CONFRONTO CON LE FIGURE A STAMPA')
PXT = 300 / 2239.0                                  # unità di tempo per pixel nelle figure a stampa
def load(n):
    path = os.path.join(HERE, 'stampa', f'figura{n}.json')
    return json.load(open(path, encoding='utf-8')) if os.path.exists(path) else None

s4 = load(4)
if s4:
    px = s4['pixel']
    pt = np.array(s4['tau'])
    u = np.mod(pt[:, 0], 5) / 5
    m = (pt[:, 0] > 1) & (pt[:, 0] < 199) & (u > 0.08) & (u < 0.86)          # i tratti in salita, dove il centro del tratto è ben definito
    d = np.interp(pt[m, 0], K['curve']['t'], K['curve']['tau']) - pt[m, 1]
    check(f'Figura 4, tensione: scarto quadratico medio {np.sqrt(np.mean(d ** 2)) / px:.2f} pixel, massimo {np.abs(d).max() / px:.2f} (un pixel = {px} unità)', np.sqrt(np.mean(d ** 2)) < 1.0 * px)
    hp = np.array(s4['pulsi'])[:39, 1]             # il quarantesimo pulso si fonde a stampa con l'Endlust
    d = np.array(K['states']['denti']['heights'])[:39] - hp
    check(f'Figura 4, cime dei pulsi del Vorlust: scarto medio {d.mean() / px:+.2f} pixel, massimo {np.abs(d).max() / px:.2f}', abs(d.mean()) < 0.6 * px and np.abs(d).max() < 1.5 * px)
    pe = np.array(s4['endlust'])
    d = np.interp(pe[:, 0], K['curve']['t'], K['curve']['p']) - pe[:, 1]
    check(f'Figura 4, Endlust: scarto quadratico medio {np.sqrt(np.mean(d ** 2)) / px:.2f} pixel', np.sqrt(np.mean(d ** 2)) < 2.0 * px)
    # il crollo è quasi verticale: lo scarto si misura in orizzontale, in pixel dell'asse dei tempi
    pc = np.array(s4['crollo'])
    tauB = K['states']['denti']['tauB']
    d = (TB + TF * (1 - pc[:, 1] / tauB)) - pc[:, 0]
    check(f'Figura 4, crollo: scarto orizzontale medio {d.mean() / PXT:+.2f} pixel, massimo {np.abs(d).max() / PXT:.2f}', abs(d.mean()) < 1.0 * PXT and np.abs(d).max() < 3.0 * PXT)
else:
    print('   (tools/stampa/figura4.json assente: confronto saltato)')

# La Figura 5 a stampa è disegnata da tools/stampa/figura5.py: stessi parametri, stesse regole, stesse curve della figura dinamica
sys.path.insert(0, os.path.join(HERE, 'stampa'))
import figura5 as F5
c5 = F5.course(F5.BOOK)
check('Figura 5: il disegno a stampa e la figura dinamica partono dagli stessi parametri',
      all(close(F5.BOOK[k], D['book'][k], 1e-12) for k in F5.BOOK) and F5.K3 == K3 and F5.K4 == K4 and F5.COLLAPSE == D['collapse'] and F5.YTOP == D['ytop'] and F5.F_END == book['f'],
      f"stampa {F5.BOOK} k3 {F5.K3}; figura {D['book']} k3 {K3}")
check(f"Figura 5, Befriedigung: a stampa a t = {c5['tB']:.3f}, nella figura a t = {book['tB']:.3f}; asse fino a {c5['xmax']:.2f}",
      close(c5['tB'], book['tB'], 1e-7) and close(c5['xmax'], book['xmax'], 1e-7) and close(c5['tauB'], book['tauB'], 1e-8) and close(c5['tauMax'], book['tauMax'], 1e-6))
first5 = c5['falls'][0][0] if c5['falls'] else None
check(f"Figura 5: {len(c5['falls'])} cadute a stampa, la prima a t = {first5:.2f}; Vorlust fino a {max(q[2] for q in c5['falls']):.4f}; Endlust {c5['endlust']:.3f}",
      len(c5['falls']) == book['falls'] and abs(first5 - book['firstFall']) < 0.02 and close(max(q[2] for q in c5['falls']), book['vorMax'], 2e-4) and close(c5['endlust'], book['endlust'], 1e-8),
      f"figura: {book['falls']} cadute, la prima a t = {book['firstFall']:.2f}; {book['vorMax']:.4f}; {book['endlust']:.3f}")
tt5 = np.array(D['curve']['t']); m5 = tt5 <= c5['tB'] - 1e-6
d_tau = np.abs(np.interp(tt5[m5], c5['t'], c5['tau']) - np.array(D['curve']['tau'])[m5]).max()
d_p = np.abs(np.interp(tt5[m5], c5['t'], c5['p']) - np.array(D['curve']['p'])[m5]).max()
check(f'Figura 5: le curve disegnate a stampa coincidono con quelle della figura (scarto massimo {d_tau:.1e} nella tensione, {d_p:.1e} nel piacere)', d_tau < 2e-5 and d_p < 2e-5)
check('Figura 5: nel disegno l\'ampiezza del forzamento è pari all\'eccitazione somatica, e la tensione non scende sotto lo zero', D['book']['a'] == D['book']['Q'] and book['tauMin'] > -1e-9)

print()
print('TUTTO IN ORDINE' if not bad else f'DA RIVEDERE: {len(bad)} controlli falliti')
sys.exit(1 if bad else 0)
