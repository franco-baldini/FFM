"""Figura 14 a stampa: il contesto co-percepito.

Nel disegno del manoscritto (v110, 3432 × 1540 pixel) x e y sono legate ad a, b, c, d e non c'è altro arco. Così
a, b, c e d hanno tutte il vicinato {x, y}, che non è vuoto, e non sono contigue: per la definizione del §7.4 sono
condensabili fra loro quanto x e y. Il quoziente del grafo disegnato ha due nodi, il terzo pannello ne mostra cinque.
Il rimedio è nel §7.3: la coppia nasce da «due scene che condividono tutti gli altri membri», e una scena entra nel
grafo come sottografo completo. Qui i vicini sono resi contigui fra loro nei tre pannelli – le scene sono
{x, a, b, c, d} e {y, a, b, c, d} – con archi più chiari passati sotto il disegno, e in basso c'è una riga di legenda.
Fuori dagli archi nuovi e dalla legenda l'immagine resta identica, pixel per pixel.

C'è anche una variante più leggera, «coppie»: contigue soltanto a con b e c con d, cioè quattro scene di tre tracce,
{x, a, b}, {y, a, b}, {x, c, d}, {y, c, d}. Anche lì l'unica coppia condensabile è (x, y).

Uso:  python3 tools/stampa/figura14_contesto.py <originale.png> <uscita.png> [scena|coppie]
      python3 tools/stampa/figura14_contesto.py <originale.png> prova     (quanto la replica di un testo dell'originale coincide)
"""
import sys, io, math, itertools
import numpy as np
from PIL import Image, ImageDraw
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

plt.rcParams.update({'font.family': 'DejaVu Serif', 'mathtext.fontset': 'dejavuserif'})
W, H, DPI = 3432, 1540, 220
# --- misure dell'originale
CENTRES = [(548.6, 784.85), (1715.5, 784.85), (2882.4, 784.85)]     # centro dei tre pannelli
HW, HH = 289.0, 240.85                                              # a, c in alto e b, d in basso: (±HW, ±HH) dal centro
XY = [((449.2, 784.9), (647.8, 784.8)), ((1616.1, 784.9), (1814.6, 784.8)), ((2856.5, 784.9), (2908.0, 784.8))]
RING = 57.3                                                         # raggio dei nodi, anello bianco compreso
EDGE = (144, 164, 174)                                              # colore degli archi dell'originale
U_FILL, U_C, U_R = (227, 240, 250), (1715.5, 784.8), 406.5          # il disco dell'aperto U nel pannello centrale
# --- archi nuovi
LIGHT = (188, 200, 207)                                             # tinta degli archi fra i vicini
LW = 4.6                                                            # spessore, in pixel (gli archi dell'originale: 5,4)
SS = 4                                                              # sovracampionamento
# --- legenda
SIZE, BASE = 12.0, 1400.0                                           # corpo dei sottotitoli dell'originale; linea di base
SET = lambda s: r'$\{' + r',\,'.join(s) + r'\}$'
VARIANTS = {
    # i vicini tutti contigui fra loro: due scene di cinque tracce, uguali salvo il membro che varia
    'scena': (['ab', 'ac', 'ad', 'bc', 'bd', 'cd'],
              f'contiguità fra i vicini: le due scene, {SET("xabcd")} e {SET("yabcd")}, condividono tutti gli altri membri'),
    # contigue a con b e c con d: quattro scene di tre tracce, a contesto ripetuto
    'coppie': (['ab', 'cd'],
               f'contiguità fra i vicini: le scene {SET("xab")} e {SET("yab")}, {SET("xcd")} e {SET("ycd")}, condividono tutti gli altri membri'),
}
BOOK_EDGES = [p + q for p in 'xy' for q in 'abcd']                  # il grafo disegnato nell'originale


def condensable(edges):
    """Le coppie condensabili secondo il §7.4: stesso vicinato, non vuoto (e dunque mai contigue)."""
    adj = {n: set() for n in 'xyabcd'}
    for u, v in edges: adj[u].add(v); adj[v].add(u)
    return [u + v for u, v in itertools.combinations('xyabcd', 2) if adj[u] == adj[v] and adj[u]]
SAMPLE, GAP = 112, 26                                               # lunghezza del tratto d'esempio e distanza dal testo


def bezier(p0, p1, p2, p3, n=240):
    t = np.linspace(0, 1, n)[:, None]
    return (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3


def context_paths(cx, cy, edges):
    """Gli archi fra i vicini: i lati sono diritti; le due diagonali passano sopra x e y, e sopra la figura fusa."""
    P = {'a': (cx - HW, cy - HH), 'b': (cx - HW, cy + HH), 'c': (cx + HW, cy - HH), 'd': (cx + HW, cy + HH)}
    P = {k: np.array(v, float) for k, v in P.items()}
    u1 = np.array([math.cos(math.radians(16)), math.sin(math.radians(16))])       # parte da a fra il lato alto e l'arco a–y
    u2 = np.array([-math.cos(math.radians(70)), -math.sin(math.radians(70))])     # arriva in d fra l'arco y–d e il lato destro
    ad = bezier(P['a'], P['a'] + 620 * u1, P['d'] + 290 * u2, P['d'])
    out = []
    for e in edges:
        if e == 'ad': out.append(ad)
        elif e == 'bc': out.append(np.column_stack([2 * cx - ad[:, 0], ad[:, 1]]))  # c–b: la stessa curva, specchiata
        else: out.append(np.array([P[e[0]], P[e[1]]]))
    return out


def clearance(edges):
    """La distanza minima, in pixel, fra le diagonali e l'anello di x e di y nei tre pannelli."""
    best = 1e9
    for (cx, cy), xy in zip(CENTRES, XY):
        for path in context_paths(cx, cy, [e for e in edges if e in ('ad', 'bc')]):
            for (x, y) in xy: best = min(best, float(np.hypot(path[:, 0] - x, path[:, 1] - y).min()) - RING - LW / 2)
    return best


def coverage(edges):
    """Quanto ogni pixel è coperto dagli archi nuovi (0…1); gli archi si fermano all'anello bianco dei nodi."""
    layer = Image.new('L', (W * SS, H * SS), 0)
    dr = ImageDraw.Draw(layer)
    for (cx, cy) in CENTRES:
        for path in context_paths(cx, cy, edges):
            dr.line([(float(x) * SS, float(y) * SS) for x, y in path], fill=255, width=int(round(LW * SS)), joint='curve')
    for (cx, cy), xy in zip(CENTRES, XY):
        nodes = [(cx - HW, cy - HH), (cx - HW, cy + HH), (cx + HW, cy - HH), (cx + HW, cy + HH), *xy]
        for (x, y) in nodes:
            dr.ellipse([(x - RING) * SS, (y - RING) * SS, (x + RING) * SS, (y + RING) * SS], fill=0)
    return np.asarray(layer.resize((W, H), Image.BOX)).astype(float) / 255


def under(A, alpha, colour):
    """Mette un tratto di colore dato SOTTO il disegno: dove c'è già inchiostro, il tratto non si vede."""
    yy, xx = np.mgrid[0:H, 0:W]
    inside = (xx - U_C[0]) ** 2 + (yy - U_C[1]) ** 2 <= U_R ** 2
    bg = np.where(inside[..., None], np.array(U_FILL, float), 255.0)
    den = np.maximum(bg - np.array(EDGE, float), 1)
    beta = np.clip(((bg - A) / den).max(axis=2), 0, 1)                             # quanto il pixel è già coperto
    beta[beta > 0.97] = 1                                                          # coperto del tutto: resta com'è
    out = A - ((1 - beta) * alpha)[..., None] * (bg - np.array(colour, float))
    return np.clip(np.rint(out), 0, 255)


def render(text, x, size=SIZE, base=BASE, colour='black', **kw):
    """Il testo su fondo bianco, con il primo pixel d'inchiostro alla colonna x e la linea di base a base."""
    def once(tx):
        fig = plt.figure(figsize=(W / DPI, H / DPI), dpi=DPI)
        fig.text(tx / W, 1 - base / H, text, fontsize=size, color=colour, ha='left', va='baseline', **kw)
        buf = io.BytesIO(); fig.savefig(buf, dpi=DPI, facecolor='white'); plt.close(fig)
        return np.asarray(Image.open(io.BytesIO(buf.getvalue())).convert('RGB')).astype(int)
    tx = x
    for _ in range(3):
        a = once(tx)
        first = int(np.where((a.sum(axis=2) < 600).any(axis=0))[0].min())
        if first == x: break
        tx += x - first
    return a


if __name__ == '__main__':
    src = Image.open(sys.argv[1]).convert('RGB')
    assert src.size == (W, H), src.size
    A = np.asarray(src).astype(float)
    if sys.argv[2] == 'prova':
        # il sottotitolo del primo pannello, «due tracce distinte», rifatto: dà il corpo dei testi dell'originale
        best = None
        for size in np.arange(11.8, 12.21, 0.05):
            for base in np.arange(1183.0, 1188.01, 0.5):
                R = render('due tracce distinte', 375, size, base, colour='#37474f', style='italic')
                d = np.abs(R[1150:1195, 365:735] - A[1150:1195, 365:735]).sum(axis=2)
                if best is None or d.mean() < best[0]: best = (float(d.mean()), float(size), float(base), int((d > 150).sum()), d.size)
        print('«due tracce distinte»: replica migliore con corpo %.2f e base %.1f: differenza media %.1f su 765, pixel molto diversi %d su %d' % (best[1], best[2], best[0], best[3], best[4]))
        sys.exit(0)

    edges, legend = VARIANTS[sys.argv[3] if len(sys.argv) > 3 else 'scena']
    old, new = condensable(BOOK_EDGES), condensable(BOOK_EDGES + edges)
    print('coppie condensabili nel grafo dell\'originale:', old, '| nel grafo ridisegnato:', new)
    assert new == ['xy'], new
    if any(e in ('ad', 'bc') for e in edges):
        gap = clearance(edges)
        print('le diagonali passano ad almeno %.0f pixel dall\'anello di x e di y' % gap)
        assert gap > 20, gap
    assert (A[1250:] == 255).all(), 'la fascia in basso non è bianca'
    alpha = coverage(edges)
    out = under(A, alpha, LIGHT)

    # --- legenda: un tratto d'esempio e la frase, centrati
    T = render(legend, 600)
    ink = np.where((T.sum(axis=2) < 740).any(axis=0))[0]
    rows = np.where((T.sum(axis=2) < 740).any(axis=1))[0]
    tw = int(ink.max() - ink.min() + 1)
    left = (W - (SAMPLE + GAP + tw)) // 2
    y_mid = int(round(BASE - 0.36 * SIZE * DPI / 72))                              # a metà dell'occhio delle minuscole
    out[y_mid - 2:y_mid + 3, left:left + SAMPLE] = LIGHT
    x_text = left + SAMPLE + GAP
    out[rows.min() - 2:rows.max() + 3, x_text:x_text + tw] = T[rows.min() - 2:rows.max() + 3, ink.min():ink.max() + 1]

    Image.fromarray(out.astype(np.uint8)).save(sys.argv[2], dpi=(DPI, DPI))
    changed = (out != A).any(axis=2)
    box = np.zeros((H, W), bool); box[rows.min() - 2:rows.max() + 3, left:x_text + tw] = True
    assert not (changed & ~(alpha > 0) & ~box).any(), 'è cambiato qualcosa fuori dagli archi nuovi e dalla legenda'
    # sotto gli archi nuovi l'originale ha soltanto il fondo e gli archi di prima: nessun nodo, nessuna scritta, nessun bordo
    assert (A[alpha > 0.02].min(axis=1) >= 140).all(), 'un arco nuovo passa sopra un nodo o una scritta'
    # e dove l'originale ha un arco pieno, quello resta com'era: gli archi nuovi gli passano sotto
    full = (np.abs(A - np.array(EDGE, float)).max(axis=2) <= 1)
    assert not (changed & full).any(), 'toccato un arco dell\'originale'
    print('scritto', sys.argv[2], '| pixel cambiati:', int(changed.sum()), 'su', W * H, '(%.1f per cento), tutti negli archi nuovi e nella legenda' % (100 * changed.sum() / (W * H)))
