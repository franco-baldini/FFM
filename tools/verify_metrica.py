"""Verifica indipendente della figura «metrica-conforme» (libro: §5.3, eq. (5), Figura 11; §14.2 per la gola).

Uso: python3 tools/verify_metrica.py <numeri_js.json>     (numeri prodotti da tools/check-models.mjs)

Tre confronti:
  1. il codice della figura contro un calcolo rifatto qui da capo (il campo scritto di nuovo, il costo del
     percorso con una quadratura adattativa, mentre la figura usa la regola di Simpson);
  2. i numeri del libro: i due costi scritti nella Figura 11, il dimezzamento delle distanze al raddoppio
     dell'investimento (§5.3), la gola del §14.2;
  3. la figura a stampa, misurata sull'immagine (tools/stampa/figura11.json): nodi, archi, percorso rosso,
     abbassamento dei nodi nel pannello deformato.
"""
import heapq, json, os, sys
import numpy as np
from scipy.integrate import quad

js = json.load(open(sys.argv[1]))['metrica']
HERE = os.path.dirname(os.path.abspath(__file__))
bad = []
def check(name, ok, detail=''):
    print(('   ok  ' if ok else '  NO   ') + name + (f'   [{detail}]' if detail else ''))
    if not ok: bad.append(name)
close = lambda a, b, tol: abs(a - b) <= tol * max(1.0, abs(a), abs(b))

NODES = {k: np.array(v, float) for k, v in js['nodes'].items()}
EDGES, PATH, EPS = js['edges'], js['path'], js['eps']

def field(P, mode):
    """Q(x1, x2): fondo Q_basso che sale a Q_alto nei centri delle zone, larghezza σ, tutto riscalato da λ."""
    cs = [NODES[PATH[0]], NODES[PATH[-1]]] if mode == 'capi' else [np.array([P['cx'], P['cy']])]
    def Q(x, y):
        miss = 1.0
        for c in cs: miss *= 1 - np.exp(-((x - c[0]) ** 2 + (y - c[1]) ** 2) / (2 * P['s'] ** 2))
        return min(1 / EPS, P['lam'] * (P['qb'] + (P['qa'] - P['qb']) * (1 - miss)))
    return Q

def seg_cost(Q, a, b):
    L = float(np.hypot(*(b - a)))
    # i pozzi stretti stanno ai capi o lungo il segmento: si spezza l'intervallo perché la quadratura li veda
    return L * quad(lambda u: 1 / Q(*(a + (b - a) * u)), 0, 1, points=[0.02, 0.05, 0.1, 0.5, 0.9, 0.95, 0.98], limit=400, epsabs=1e-12, epsrel=1e-12)[0]

def path_cost(Q, path):
    flat = sum(float(np.hypot(*(NODES[b] - NODES[a]))) for a, b in zip(path, path[1:]))
    return flat, sum(seg_cost(Q, NODES[a], NODES[b]) for a, b in zip(path, path[1:]))

print('FIGURA 11 — metrica conforme: il costo del percorso rosso, ∫ds = ∫ds0/Q')
ref = {}
for name, c in js['cases'].items():
    Q = field(c['P'], c['mode'])
    flat, conf = path_cost(Q, PATH)
    ref[name] = (flat, conf)
    xs = list(NODES.values()) + [np.array([0.0, 0.0]), np.array([-3.0, 2.5]), np.array([3.0, -2.5])]
    samp = max(abs(Q(*p) - v) for p, v in zip(xs, c['samples']))
    gx, gy = np.meshgrid(np.linspace(-3, 3, 241), np.linspace(-2.5, 2.5, 201))
    grid = np.vectorize(Q)(gx, gy)
    # una zona stretta può cadere fra due punti della griglia: si guarda anche nel suo centro
    P = c['P']; cen = [NODES[PATH[0]], NODES[PATH[-1]]] if c['mode'] == 'capi' else [np.array([np.clip(P['cx'], -3, 3), np.clip(P['cy'], -2.5, 2.5)])]
    grid = np.append(grid.ravel(), [Q(*p) for p in cen])
    ok = close(c['flat'], flat, 1e-12) and close(c['conf'], conf, 2e-7) and samp < 1e-12 and close(c['hi'], grid.max(), 2e-3) and close(c['lo'], grid.min(), 2e-3)
    check(f"{name}: piatto {flat:.4f}, deformato {conf:.4f}, rapporto {conf / flat:.4f}; Q fra {grid.min():.3f} e {grid.max():.3f}", ok,
          f"figura: {c['flat']:.4f}, {c['conf']:.4f}; estremi {c['lo']:.3f}–{c['hi']:.3f}; campo: scarto {samp:.1e}")
check('il tetto sull\'investimento, Q ≤ 1/ε, non è mai toccato nei casi provati', all(c['hi'] < 1 / EPS for c in js['cases'].values()))

print('   — i numeri del libro')
flat, conf = ref['libro']
check(f'Figura 11: il percorso rosso costa {flat:.2f} nello spazio piatto (a stampa: 6.0) e {conf:.2f} in quello deformato (a stampa: 3.1)',
      f'{flat:.1f}' == '6.0' and f'{conf:.1f}' == '3.1' and close(ref['piatto'][1], flat, 1e-12))
check(f"§5.3, raddoppiare l'investimento dimezza le distanze: {ref['raddoppiato'][1]:.4f} = {conf:.4f} / 2; dimezzarlo le raddoppia: {ref['dimezzato'][1]:.4f}",
      close(ref['raddoppiato'][1], conf / 2, 1e-9) and close(ref['dimezzato'][1], 2 * conf, 1e-9))
# §14.2: investimento dieci ai due capi e un decimo nella gola, che occupa nove decimi del tragitto
two_level = 0.9 / 0.1 + 0.1 / 10
check(f'§14.2, il conto a due livelli: {two_level:.2f} («la distanza vale nove»), contro {1 / 10:.1f} con investimento alto lungo tutto il tragitto', f'{two_level:.0f}' == '9')
Qg = field(js['cases']['gola']['P'], 'capi')
tot = low = 0.0
for a, b in zip(PATH, PATH[1:]):
    L = float(np.hypot(*(NODES[b] - NODES[a]))); u = (np.arange(4000) + 0.5) / 4000
    q = np.array([Qg(*(NODES[a] + (NODES[b] - NODES[a]) * t)) for t in u])
    tot += L; low += L * np.mean(q < 0.2)
gf, gc = ref['gola']
check(f'stato «Una gola sul cammino»: Q = 10 ai due capi, 0,1 nella gola, che occupa {low / tot * 100:.0f}% del tragitto; la distanza vale {gc / gf:.2f} volte quella piatta',
      abs(Qg(*NODES[PATH[0]]) - 10) < 1e-9 and abs(Qg(*NODES[PATH[-1]]) - 10) < 1e-9 and abs(low / tot - 0.9) < 0.01 and f'{gc / gf:.1f}' == '9.0')
ff, fc = ref['fuori']
check(f'stato «Investimento fuori dal cammino»: {fc:.2f} contro {ff:.2f} dello spazio piatto', f'{fc:.1f}' == '5.8')

# ----------------------------------------------------------------------------------------------
print('CONFRONTO CON LA FIGURA A STAMPA')
path = os.path.join(HERE, 'stampa', 'figura11.json')
if os.path.exists(path):
    S = json.load(open(path, encoding='utf-8'))
    def homography(src, dst):
        A = []
        for (x, y), (X, Y) in zip(src, dst):
            A.append([x, y, 1, 0, 0, 0, -X * x, -X * y, -X]); A.append([0, 0, 0, x, y, 1, -Y * x, -Y * y, -Y])
        return np.linalg.svd(np.array(A))[2][-1].reshape(3, 3)
    Hm = homography(S['vertici_piano'], S['vertici'])
    def to_px(p):
        q = Hm @ np.array([p[0], p[1], 1.0]); return q[:2] / q[2]
    err = {k: float(np.hypot(*(to_px(NODES[k]) - np.array(S['nodi'][k])))) for k in NODES}
    scale = float(np.hypot(*(to_px([1, 0]) - to_px([0, 0]))))
    check(f"i 13 nodi stanno dove li mette la stampa: scarto massimo {max(err.values()):.1f} pixel (un'unità del piano ≈ {scale:.0f} pixel)", max(err.values()) < 2.5 and set(S['nodi']) == set(NODES))
    canon = lambda es: sorted(''.join(sorted(e)) for e in es)
    check(f"i {len(EDGES)} archi e il percorso rosso {'–'.join(PATH)} sono quelli disegnati", canon(EDGES) == canon(S['archi']) and PATH == S['percorso'])
    # nel pannello deformato i nodi scendono in proporzione a Q − 1: una sola costante per tutti e tredici
    Qb = field(js['book'], 'zona')
    dy = np.array([S['nodi_destra'][k][1] - S['nodi'][k][1] for k in NODES]); dq = np.array([Qb(*NODES[k]) - 1 for k in NODES])
    k1 = float(dy @ dq / (dq @ dq)); res = dy - k1 * dq
    check(f'pannello deformato: i nodi scendono di {k1:.1f} pixel per unità di Q; scarto quadratico medio {np.sqrt(np.mean(res ** 2)):.2f} pixel, massimo {np.abs(res).max():.2f}',
          np.sqrt(np.mean(res ** 2)) < 2.0 and np.abs(res).max() < 4.0)
else:
    print('   (tools/stampa/figura11.json assente: confronto saltato)')

# ----------------------------------------------------------------------------------------------
print('PER IL LIBRO (non sono controlli della figura)')
adj = {k: [] for k in NODES}
for e in EDGES: adj[e[0]].append(e[1]); adj[e[1]].append(e[0])
def cheapest(weight, a, b):
    dist, prev, heap = {a: 0.0}, {}, [(0.0, a)]
    while heap:
        d, u = heapq.heappop(heap)
        if u == b: break
        if d > dist[u]: continue
        for v in adj[u]:
            nd = d + weight(u, v)
            if nd < dist.get(v, np.inf): dist[v], prev[v] = nd, u; heapq.heappush(heap, (nd, v))
    p = [b]
    while p[-1] != a: p.append(prev[p[-1]])
    return p[::-1], dist[b]
Qb = field(js['book'], 'zona')
p0, d0 = cheapest(lambda u, v: float(np.hypot(*(NODES[v] - NODES[u]))), PATH[0], PATH[-1])
p1, d1 = cheapest(lambda u, v: seg_cost(Qb, NODES[u], NODES[v]), PATH[0], PATH[-1])
print(f"        fra i capi del percorso rosso il cammino più breve sulla rete è {'–'.join(p0)} nello spazio piatto ({d0:.2f} contro {ref['libro'][0]:.2f})")
print(f"        e {'–'.join(p1)} in quello deformato ({d1:.2f} contro {ref['libro'][1]:.2f}): il percorso rosso non è il cammino di minimo costo")
print(f"        investimento ai capi del percorso rosso nel disegno: Q({PATH[0]}) = {Qb(*NODES[PATH[0]]):.2f}, Q({PATH[-1]}) = {Qb(*NODES[PATH[-1]]):.2f}")

print()
print('TUTTO IN ORDINE' if not bad else f'DA RIVEDERE: {len(bad)} controlli falliti')
sys.exit(1 if bad else 0)
