"""Verifica indipendente della figura «grafo-contiguita» (libro: Figura 13, §7.2; eq. (9) e definizioni del §7.4; eq. (7) del §7.2.1).

Uso: python3 tools/verify_grafo.py <numeri_js.json>     (numeri prodotti da tools/check-models.mjs)

Tre confronti:
  1. il codice della figura contro un calcolo rifatto qui da capo, e per forza bruta: gli aperti si cercano
     fra tutti i 256 sottoinsiemi delle otto tracce con la sola definizione (9);
  2. ciò che il libro afferma: gli aperti sono le unioni di componenti, due tracce si separano se e solo se
     stanno in componenti diverse, senza archi la topologia è discreta, catena e triangolo hanno la stessa
     topologia ma solo la catena ha una coppia condensabile, due tracce condensabili non sono mai contigue;
  3. la figura a stampa, misurata sull'immagine (tools/stampa/figura13.json): nodi, archi, i due vicinati chiusi.
"""
import itertools, json, os, sys
import numpy as np

js = json.load(open(sys.argv[1]))['grafo']
HERE = os.path.dirname(os.path.abspath(__file__))
bad = []
def check(name, ok, detail=''):
    print(('   ok  ' if ok else '  NO   ') + name + (f'   [{detail}]' if detail else ''))
    if not ok: bad.append(name)

NAMES = sorted(js['nodes'])
def adjacency(key):
    adj = {n: set() for n in NAMES}
    for e in (key.split(',') if key else []): adj[e[0]].add(e[1]); adj[e[1]].add(e[0])
    return adj
def opens(adj):
    """Tutti gli aperti, dalla sola definizione (9): x ∈ U e x ~ y ⟹ y ∈ U."""
    out = []
    for mask in range(1 << len(NAMES)):
        U = {NAMES[i] for i in range(len(NAMES)) if mask >> i & 1}
        if all(adj[x] <= U for x in U): out.append(frozenset(U))
    return out
def dist(adj, x, y):
    seen, frontier, d = {x}, [x], 0
    while frontier:
        if y in frontier: return d
        frontier = sorted({v for u in frontier for v in adj[u]} - seen); seen |= set(frontier); d += 1
    return None

print('FIGURA 13 — grafo di contiguità: gli aperti cercati fra tutti i sottoinsiemi con la sola (9)')
facts = {}
for name, c in js['cases'].items():
    adj = adjacency(c['key']); O = opens(adj)
    comps = sorted({frozenset(c2) for c2 in map(lambda n: min((U for U in O if n in U), key=len), NAMES)}, key=sorted)
    # l'aperto più piccolo che contiene x, dalla forza bruta; e le unioni di componenti
    unions = {frozenset().union(*S) for r in range(len(comps) + 1) for S in itertools.combinations(comps, r)}
    ok = set(O) == unions and sorted(map(sorted, comps)) == sorted(map(sorted, c['components']))
    for x in NAMES:
        smallest = min((U for U in O if x in U), key=len)
        ok &= sorted(smallest) == sorted(sum(c['layers'][x], [])) and sorted(adj[x] | {x}) == c['closedN'][x]
        ok &= all(set(layer) == {y for y in NAMES if dist(adj, x, y) == k} for k, layer in enumerate(c['layers'][x]))
    sep_ok = twin_ok = True
    for x, y in itertools.combinations(NAMES, 2):
        p = c['pairs'][x + y]
        separated = any(x in U and y in V and not (U & V) for U in O for V in O)
        distinguished = any((x in U) != (y in U) for U in O)
        sep_ok &= p['sep'] == separated == distinguished and p['d'] == dist(adj, x, y) and p['contig'] == (y in adj[x])
        twin_ok &= p['twin'] == (adj[x] == adj[y] and len(adj[x]) > 0)
    twins = sorted(x + y for x, y in itertools.combinations(NAMES, 2) if adj[x] == adj[y] and adj[x])
    facts[name] = dict(adj=adj, O=O, comps=comps, twins=twins)
    check(f"{name}: {len(O)} aperti = unioni di {len(comps)} componenti; aperto più piccolo, strati, separabilità, distanze e condensabilità come nella figura; condensabili: {twins or 'nessuna'}",
          ok and sep_ok and twin_ok and twins == c['twins'])

print('   — ciò che il libro afferma')
F = facts['libro']
check('§7.2, grafo del libro: una sola componente, dunque due aperti soltanto (il vuoto e il tutto), e nessuna coppia di tracce separabile', len(F['O']) == 2)
check('§7.2: ogni aperto è anche chiuso (il complemento di un aperto è aperto), in tutti i casi provati', all(frozenset(NAMES) - U in f['O'] for f in facts.values() for U in f['O']))
check('§7.2: senza archi la topologia è discreta (tutti i 256 sottoinsiemi sono aperti); con il primo arco a e b non hanno più alcun aperto che le distingua',
      len(facts['senza_archi']['O']) == 256 and not any(('a' in U) != ('b' in U) for U in facts['primo_arco']['O']) and len(facts['primo_arco']['O']) == 128)
A = facts['catena_triangolo']
tri, cha = frozenset('bce'), frozenset('adg')
check('§7.2: catena e triangolo generano la medesima topologia (ciascuno un blocco indivisibile), ma solo la catena ha una coppia condensabile, a e g',
      tri in A['O'] and cha in A['O'] and not any(0 < len(U & tri) < 3 or 0 < len(U & cha) < 3 for U in A['O']) and A['twins'] == ['ag'])
check('§7.4: due tracce condensabili non sono mai contigue: nei casi provati e in tutti i 1024 grafi su cinque tracce',
      all(x[1] not in f['adj'][x[0]] for f in facts.values() for x in f['twins']) and
      all(not (adj5[u] == adj5[v] and adj5[u] and v in adj5[u]) for mask in range(1 << 10)
          for adj5 in [{n: {m for e, (p, q) in enumerate(itertools.combinations('abcde', 2)) if mask >> e & 1 for n2, m in ((p, q), (q, p)) if n2 == n} for n in 'abcde'}]
          for u, v in itertools.combinations('abcde', 2)))
D = facts['due_componenti']
check('§7.4: tolto l\'arco a–d, tracce di componenti diverse sono separate da aperti disgiunti che sono anche chiusi, e la loro distanza è infinita',
      frozenset('dgh') in D['O'] and frozenset('abcef') in D['O'] and dist(D['adj'], 'd', 'a') is None)
c = js['cases']['libro']
check('non-transitività nel grafo del libro: a ~ b e b ~ e, ma a non è contigua a e; restano a distanza due e inseparabili',
      c['pairs']['ae']['contig'] is False and c['pairs']['ae']['mid'] == 'b' and c['pairs']['ae']['d'] == 2 and c['pairs']['ae']['sep'] is False)
check('grafo del libro: g e f, le più lontane, sono a distanza quattro e nessun aperto le separa', c['pairs']['fg']['d'] == 4 and c['pairs']['fg']['sep'] is False)

print('CONFRONTO CON LA FIGURA A STAMPA')
path = os.path.join(HERE, 'stampa', 'figura13.json')
if os.path.exists(path):
    S = json.load(open(path, encoding='utf-8'))
    unit = S['dimensioni'][0] / 3
    err = max(float(np.hypot(js['nodes'][n][0] * unit - S['nodi'][n][0], js['nodes'][n][1] * unit - S['nodi'][n][1])) for n in NAMES)
    check(f'le otto tracce stanno dove le mette la stampa: scarto massimo {err:.1f} pixel su {S["dimensioni"][0]}', err < 1.5)
    check(f"i nove archi sono quelli disegnati, e quello rosso è a–b", sorted(S['archi']) == sorted(js['book'].split(',')) and S['arco_rosso'] == ['ab'])
    check(f"le due zone tratteggiate della stampa sono i vicinati chiusi: N[a] = {S['vicinati_chiusi']['a']}, N[b] = {S['vicinati_chiusi']['b']}",
          S['vicinati_chiusi']['a'] == c['closedN']['a'] and S['vicinati_chiusi']['b'] == c['closedN']['b'])
else:
    print('   (tools/stampa/figura13.json assente: confronto saltato)')

print()
print('TUTTO IN ORDINE' if not bad else f'DA RIVEDERE: {len(bad)} controlli falliti')
sys.exit(1 if bad else 0)
