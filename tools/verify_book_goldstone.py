# Controllo indipendente dei numeri che il libro dà sul modo di Goldstone e sul campionamento
# (§13.3.2, §13.3.3, §22, note 882 e 883). Nessun dato del libro viene letto: sono conti rifatti da capo.
import math, random

print("A. Sombrero V = -mu^2 r^2 + lam r^4, mu = sqrt2, lam = 1")
mu, lam = math.sqrt(2), 1.0
V = lambda r: -mu*mu*r*r + lam*r**4
v = mu/math.sqrt(2*lam)
print(f"   raggio della valle {v:.6f}  V_min {V(v):.6f}  V(0) {V(0):.6f}  curvatura radiale nella valle {(-2*mu*mu + 12*lam*v*v):.6f} (= 4 mu^2 = {4*mu*mu:.6f})")

print("B. Discesa di riferimento: eccedenza che cala linearmente, Delta t = 1/e")
def descent(e0, T, mode):
    # istanti dei campionamenti: 'cont' = fase che avanza al ritmo e(t); 'map' = t_{n+1} = t_n + 1/e(t_n)
    ts = []
    if mode == 'cont':
        # fase(t) = e0 (t - t^2/2T); campionamento a ogni intero
        N = e0*T/2
        k = 1
        while k < N - 1e-9:
            # e0 (t - t^2/(2T)) = k  ->  t = T (1 - sqrt(1 - 2k/(e0 T)))
            ts.append(T*(1 - math.sqrt(max(0.0, 1 - 2*k/(e0*T)))))
            k += 1
    else:
        t = 0.0
        while True:
            e = e0*(1 - t/T)
            if e <= 0: break
            t = t + 1/e
            if t >= T: break
            ts.append(t)
    return ts
for e0, T in [(1.0, 2000.0), (0.7, 90.0), (1.3, 90.0)]:
    tc, tm = descent(e0, T, 'cont'), descent(e0, T, 'map')
    print(f"   e0={e0} T={T}: campionamenti totali continuo {e0*T/2:.2f}; contati {len(tc)}; sulla mappa discreta {len(tm)}")
    for delta in (0.1, 0.01, 0.001):
        # campionamenti in cui delta_corrente = (1/e)/(T - t) supera delta
        def crep(ts):
            return sum(1 for t in ts if t < T and (1/(e0*(1-t/T)))/(T-t) > delta)
        if 1/(2*delta) < e0*T/2:
            print(f"      delta={delta}: attesi 1/(2 delta) = {1/(2*delta):.0f}; continuo {crep(tc)}; mappa {crep(tm)}")
    # frazione che resta quando l'intervallo e' cresciuto del fattore f
    for f in (2, 10):
        e = e0/f
        tcut = T*(1 - e/e0)
        rest_c = sum(1 for t in tc if t > tcut)/len(tc)
        rest_m = sum(1 for t in tm if t > tcut)/len(tm)
        print(f"      intervallo x{f}: frazione che resta attesa 1/f^2 = {1/f**2:.4f}; continuo {rest_c:.4f}; mappa {rest_m:.4f}")

print("C. Con il solo termine per atto (eccedenza che decade esponenzialmente) l'esponente scende a uno")
kappa, e0 = 0.05, 1.0
for f in (2, 10):
    # campionamenti restanti = integrale di e dt da t(e0/f) a infinito = (e0/f)/kappa ; totali = e0/kappa
    print(f"   intervallo x{f}: frazione che resta {(e0/f/kappa)/(e0/kappa):.4f} = 1/f")

print("D. Nota 882: forma normale della cuspide  x' = y + 3 b^2 x - x^3")
for b in (0.5, 1.0, 1.7):
    y_of = lambda x: x**3 - 3*b*b*x
    folds = (b, -b)
    thr = (y_of(b), y_of(-b))
    # atterraggi: radice semplice di x^3 - 3 b^2 x = y alla soglia
    land_wake = max(r for r in [2*b, -b] )          # (x-2b)(x+b)^2
    land_sleep = min(r for r in [-2*b, b])          # (x+2b)(x-b)^2
    chk = abs(y_of(2*b) - thr[1]) + abs(y_of(-2*b) - thr[0])
    print(f"   b={b}: pieghe a x=±{b}; soglie sulla lenta {thr[0]:+.4f} e {thr[1]:+.4f} (= ∓2b^3 = {2*b**3:.4f}); isteresi {thr[1]-thr[0]:.4f} (= 4b^3 = {4*b**3:.4f});"
          f" il risveglio atterra a x={land_wake} = 2b, eccedenza sopra la piega {land_wake-b} = b; il sonno a x={land_sleep}; residuo del controllo {chk:.1e}")
print("   guadagno lineare dell'allocazione 3b^2: l'isteresi 4b^3 = 4 (g/3)^(3/2), cioè cresce come g^(3/2)")

print("E. Nota 883: durata della veglia al variare dell'intensità (quota)")
Qc, inflow, c0, a, Q0 = 0.05, 0.1, 0.2, 2.0, 1.0
def wake(quota, two_terms, dt=1e-4):
    Q, t = Q0, 0.0
    while True:
        e = quota*Q - Qc
        if e <= 0: return t
        dQ = inflow - c0 - (a*e if two_terms else 0.0)
        Q += dQ*dt; t += dt
        if t > 1e4: return float('inf')
for two in (False, True):
    d1, d2 = wake(0.6, two), wake(2.0, two)
    print(f"   {'due termini' if two else 'solo tasso costante'}: quota 0,6 -> {d1:.4f}; quota 2 -> {d2:.4f}; variazione {100*(d2/d1-1):+.1f}%")
print(f"   in forma chiusa: solo tasso {(1-Qc/2)/(1-Qc/0.6):.4f}  (= +{100*((1-Qc/2)/(1-Qc/0.6)-1):.1f}%); due termini {(math.log(40)/4)/(math.log(12)/1.2):.4f} (= {100*((math.log(40)/4)/(math.log(12)/1.2)-1):.1f}%)")
random.seed(1)
def wake_closed(quota, c0, a):
    # dQ/dt = inflow - c0 - a (quota Q - Qc)  lineare: Q' = A - B Q, A = inflow - c0 + a Qc, B = a quota
    A, B = inflow - c0 + a*Qc, a*quota
    Qend = Qc/quota
    Qinf = A/B
    if Qinf >= Qend: return float('inf')
    return math.log((Q0 - Qinf)/(Qend - Qinf))/B
bad = 0
for _ in range(2000):
    q1, q2 = sorted((random.uniform(0.4, 2.5), random.uniform(0.4, 2.5)))
    cc, aa = random.uniform(0.12, 0.40), random.uniform(0.2, 5.0)
    if not wake_closed(q2, cc, aa) < wake_closed(q1, cc, aa): bad += 1
print(f"   prova di robustezza: su 2000 coppie la veglia non si accorcia in {bad} casi")

print("F. §13.3.2: attrito su una direzione piatta, energia iniziale 3")
E0 = 3.0; v0 = math.sqrt(2*E0)
g = 0.05
t12 = -math.log(1 - 12*g/v0)/g
print(f"   viscosità 1/20: percorre 12 unità in t = {t12:.4f}; energia consumata {100*(1-math.exp(-2*g*t12)):.2f}%")
g2 = 6*g
print(f"   viscosità sei volte maggiore, stesso tempo: consumata {100*(1-math.exp(-2*g2*t12)):.2f}%; percorre {v0/g2*(1-math.exp(-g2*t12)):.3f} unità")

print("G. (37): intervallo completamente monotono dell'eccedenza; valori usati nella figura (Q_critico = 1)")
for q in (2.3, 1.7, 1.1, 1.02):
    print(f"   Q_Cs = {q}: eccedenza {q-1:.2f}  Delta t = {1/(q-1):.3f}")
