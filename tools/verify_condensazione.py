"""Verifica indipendente della figura «condensazione» (libro: Figura 14, §7.3; definizione e corollario al §7.4; eq. (9)).

Uso: python3 tools/verify_condensazione.py <numeri_js.json>     (numeri prodotti da tools/check-models.mjs)

Tre confronti:
  1. il codice della figura contro un calcolo rifatto qui da capo su tutti i 32768 grafi che la figura può
     raggiungere (le co-percezioni si aggiungono, il contesto a, b, c, d resta contiguo): classi di ≡ dalla sola
     definizione, aperti cercati con la sola (9);
  2. ciò che i §7.3 e §7.4 affermano: basta una co-percezione nuova che tocchi una sola delle due tracce; la scena che
     le contiene entrambe; il corollario; la clausola sul vicinato vuoto, con il conto dei 147 controesempi su tutti
     i grafi fino a sette nodi; l'esempio minimo;
  3. la figura a stampa ridisegnata (tools/stampa/figura14.json): tracce, archi, scene.
"""
import itertools, json, os, sys

js = json.load(open(sys.argv[1]))['condensazione']
HERE = os.path.dirname(os.path.abspath(__file__))
bad = []
def check(name, ok, detail=''):
    print(('   ok  ' if ok else '  NO   ') + name + (f'   [{detail}]' if detail else ''))
    if not ok: bad.append(name)

ALL = 'xyabcde'
def adjacency(edges, nodes):
    adj = {n: set() for n in nodes}
    for e in edges: adj[e[0]].add(e[1]); adj[e[1]].add(e[0])
    return adj
def nodes_of(edges): return ALL if any('e' in e for e in edges) else ALL[:6]
def twin_classes(adj):
    """Le classi di x ≡ y ⟺ N(x) = N(y) ≠ ∅ oppure x = y, dalla sola definizione."""
    out, seen = [], set()
    for n in adj:
        if n in seen: continue
        c = [m for m in adj if m == n or (adj[m] == adj[n] and adj[n])]
        seen |= set(c); out.append(''.join(c))
    return out
def opens(adj):
    """Tutti gli aperti, dalla sola (9): x ∈ U e x ~ y ⟹ y ∈ U."""
    names = list(adj); out = []
    for mask in range(1 << len(names)):
        U = {names[i] for i in range(len(names)) if mask >> i & 1}
        if all(adj[u] <= U for u in U): out.append(frozenset(U))
    return out
def separated(O, x, y): return any(x in U and y in V and not (U & V) for U in O for V in O)
def component(adj, x):
    seen, todo = {x}, [x]
    while todo:
        for v in adj[todo.pop()]:
            if v not in seen: seen.add(v); todo.append(v)
    return ''.join(sorted(seen))

print('FIGURA 14 — condensazione: tutti i grafi che la figura può raggiungere')
OPT, CTX = js['optional'], js['context'].split(',')
assert len(OPT) == 15 and len(js['family']) == 1 << 15
n_cond = n_sep = wrong = 0
brute = 0
facts = []
for m, row in enumerate(js['family']):
    edges = CTX + [e for i, e in enumerate(OPT) if m >> i & 1]
    adj = adjacency(edges, nodes_of(edges))
    Nx, Ny = adj['x'], adj['y']
    contig = 'y' in Nx
    cond = Nx == Ny and bool(Nx)
    why = 'cond' if cond else 'contig' if contig else 'empty' if not Nx and not Ny else 'diff'
    cx, cy = component(adj, 'x'), component(adj, 'y')
    sep = 'y' not in cx
    if m % 97 == 0 or m < 300:                     # su un campione, la separabilità cercata fra tutte le coppie di aperti
        brute += 1
        if separated(opens(adj), 'x', 'y') != sep: wrong += 1
    mine = '|'.join([str(int(cond)), why, str(int(sep)), str(int(contig)), ' '.join(twin_classes(adj)), cx, cy])
    if mine != row: wrong += 1
    n_cond += cond; n_sep += sep
    facts.append((edges, adj, cond, sep, contig))
check(f'tutti i 32768 grafi: coppia (x, y), classi di ≡ e intorni minimi come nella figura; x ≡ y in {n_cond} grafi, separabili in {n_sep}; su {brute} grafi la separabilità è cercata fra tutte le coppie di aperti', wrong == 0, f'{wrong} discordanze')

print('   — ciò che il libro afferma')
c = js['cases']
check('il disegno originale (x e y legate ad a, b, c, d e nessun altro arco): anche a, b, c, d sono condensabili fra loro; il quoziente ha due nodi',
      c['disegno_originale']['classes'] == ['xy', 'abcd'], ' '.join(c['disegno_originale']['classes']))
check('§7.3, la figura ridisegnata: le due scene, {x, a, b, c, d} e {y, a, b, c, d}, entrano come sottografi completi; l\'unica coppia condensabile è (x, y); il quoziente ha cinque nodi',
      sorted(js['book'].split(',')) == sorted({''.join(sorted(p)) for s in js['scenes'] for p in itertools.combinations(s, 2)}) and c['libro']['classes'] == ['xy', 'a', 'b', 'c', 'd'] and c['libro']['cond'],
      ' '.join(c['libro']['classes']))
# basta una sola co-percezione nuova che tocchi una delle due tracce e non l'altra
ok1 = ok2 = True; n1 = 0
index = {frozenset(e): i for i, e in enumerate(OPT)}
for m, (edges, adj, cond, sep, contig) in enumerate(facts):
    if not cond: continue
    for i, e in enumerate(OPT):
        if m >> i & 1: continue
        touches = ('x' in e) + ('y' in e)
        after = facts[m | (1 << i)]
        if touches == 1: n1 += 1; ok1 &= not after[2]                      # tocca una sola delle due: la classe si spezza
        if e == 'xy': ok2 &= (not after[2]) and after[4]                   # le contiene entrambe: contigue, non più condensabili
check(f'§7.3: basta una sola co-percezione nuova che tocchi una delle due tracce e non l\'altra perché la classe si spezzi (provato su {n1} aggiunte, in tutti i grafi con x ≡ y)', ok1)
check('§7.3: la scena che le contiene entrambe le rende contigue, e il corollario le esclude dalla condensabilità', ok2)
check('§7.3: la coppia è revocabile e si riacquista: con e contigua a x i vicinati differiscono; con e contigua anche a y tornano a coincidere',
      c['nuova']['why'] == 'diff' and not c['nuova']['cond'] and c['riacquistata']['cond'] and c['riacquistata']['classes'][0] == 'xy')
check('§7.3, esempio minimo: due tracce con gli stessi due vicini si separano all\'aggiunta di un solo arco, e il quoziente passa da un nodo a due',
      c['minimo']['classes'][0] == 'xy' and c['minimo']['cond'] and c['minimo_piu_uno']['classes'][:2] == ['x', 'y'] and not c['minimo_piu_uno']['cond'])
# corollario e clausola, su tutte le coppie di tutti i grafi della famiglia
cor = cla = True
for edges, adj, *_ in facts[::7]:
    comp = {n: component(adj, n) for n in adj}
    for u, v in itertools.combinations(adj, 2):
        if adj[u] == adj[v] and adj[u]: cor &= v not in adj[u] and comp[u] == comp[v]      # condensabili: mai contigue, e inseparabili
        if adj[u] == adj[v] and comp[u] != comp[v]: cla &= not adj[u] and not adj[v]       # stesso vicinato e separabili: solo se isolate
check('§7.4, corollario: due tracce condensabili non sono mai contigue, e sono sempre inseparabili (tutte le coppie, un grafo su sette)', cor)
check('§7.4, clausola: coppie con lo stesso vicinato e tuttavia separabili sono tutte e sole coppie di tracce isolate (tutte le coppie, un grafo su sette)', cla)
check('«Tracce isolate»: N(x) = N(y) = ∅, dunque non condensabili; e separabili, perché {x} e {y} sono aperti',
      c['isolate']['why'] == 'empty' and c['isolate']['sep'] and c['isolate']['Ux'] == ['x'] and c['isolate']['Uy'] == ['y'] and c['isolate']['classes'] == ['x', 'y', 'a', 'b', 'c', 'd'])
try:
    from networkx.generators.atlas import graph_atlas_g
    import networkx as nx
    count, only_isolated, graphs = 0, True, 0
    for g in graph_atlas_g():
        graphs += 1
        comp = {n: frozenset(nx.node_connected_component(g, n)) for n in g}
        for u, v in itertools.combinations(g.nodes, 2):
            if set(g[u]) == set(g[v]) and comp[u] != comp[v]:
                count += 1; only_isolated &= g.degree(u) == 0 and g.degree(v) == 0
    check(f'§7.4: su tutti i grafi fino a sette nodi ({graphs}, a meno di isomorfismo) i controesempi sono 147, e sono tutti e soli coppie di tracce isolate', count == 147 and only_isolated, f'contati {count}')
except ImportError:
    print('   (networkx assente: il conto dei 147 controesempi è saltato)')

print('CONFRONTO CON LA FIGURA A STAMPA')
path = os.path.join(HERE, 'stampa', 'figura14.json')
if os.path.exists(path):
    S = json.load(open(path, encoding='utf-8'))
    err = max(abs(js['pos'][n][i] - S['vicini'][n][i]) for n in 'abcd' for i in (0, 1))
    cx, cy = S['pannelli'][0]
    exy = max(abs(js['pos']['x'][0] - (S['x_y'][0][0][0] - cx)), abs(js['pos']['y'][0] - (S['x_y'][0][1][0] - cx)), abs(js['pos']['x'][1] - (S['x_y'][0][0][1] - cy)))
    cx3 = S['pannelli'][2][0]
    ef = max(abs(js['fused']['x'][0] - (S['x_y'][2][0][0] - cx3)), abs(js['fused']['y'][0] - (S['x_y'][2][1][0] - cx3)))
    check(f'le sei tracce stanno dove le mette la stampa: scarto massimo {max(err, exy):.1f} pixel su {S["dimensioni"][0]}; nel terzo pannello x e y fuse, scarto {ef:.1f}', max(err, exy) < 1.5 and ef < 1.5)
    norm = lambda es: sorted(''.join(sorted(e)) for e in es)
    check('gli archi sono quelli disegnati: gli otto dell\'originale e i sei fra i vicini', norm(js['book'].split(',')) == norm(S['archi_originale'] + S['archi_contesto']) and norm(js['drawn'].split(',')) == norm(S['archi_originale']))
else:
    print('   (tools/stampa/figura14.json assente: confronto saltato)')

print()
print('TUTTO IN ORDINE' if not bad else f'DA RIVEDERE: {len(bad)} controlli falliti')
sys.exit(1 if bad else 0)
