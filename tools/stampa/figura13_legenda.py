"""Figura 13 a stampa: la legenda rimessa a posto, nel carattere dell'originale (DejaVu Serif).

Nell'immagine del manoscritto (v105, 2772 × 1848 pixel) la legenda ha due difetti: il simbolo della
«traccia mnestica» è un disco schiacciato, che si legge come una lineetta, e l'ultima voce è tagliata dal
bordo («vicinato chiuso N[x]: contenuto obbligato di ogni»). Qui le tre voci sono riaccostate, il simbolo è
ridisegnato come un nodo, e la frase è completata con le parole che la figura stessa usa nel riquadro in alto
(«ogni aperto di a»): «… contenuto obbligato di ogni aperto di x».
Sopra la legenda l'immagine resta identica, pixel per pixel.

Uso:  python3 tools/stampa/figura13_legenda.py <originale.png> <uscita.png>
      python3 tools/stampa/figura13_legenda.py <originale.png> prova     (quanto la replica del testo vecchio coincide con l'originale)
"""
import sys, io
import numpy as np
from PIL import Image, ImageDraw
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

plt.rcParams.update({'font.family': 'DejaVu Serif', 'mathtext.fontset': 'dejavuserif'})
W, H, DPI = 2772, 1848, 220
Y0, Y1 = 1728, 1812                      # la fascia della legenda
NODE = (38, 50, 56)                      # il colore dei nodi
SIZE, BASE = 12.55, 1782.5               # corpo e linea di base del testo della legenda, misurati sull'originale
MARGIN, GAP = 50, 115                    # margine laterale e distanza fra le voci


def render(text, x, size=SIZE, base=BASE):
    """Il testo su fondo bianco, con il primo pixel d'inchiostro alla colonna x e la linea di base a base."""
    def once(tx):
        fig = plt.figure(figsize=(W / DPI, H / DPI), dpi=DPI)
        fig.text(tx / W, 1 - base / H, text, fontsize=size, color='black', ha='left', va='baseline')
        buf = io.BytesIO(); fig.savefig(buf, dpi=DPI, facecolor='white'); plt.close(fig)
        return np.asarray(Image.open(io.BytesIO(buf.getvalue())).convert('RGB')).astype(int)
    tx = x
    for _ in range(3):
        a = once(tx)
        first = int(np.where((a[Y0:Y1].sum(axis=2) < 380).any(axis=0))[0].min())
        if first == x: break
        tx += x - first
    return a


def groups(a, gap=22):
    """Le parti della legenda: intervalli di colonne con inchiostro, separati da almeno gap colonne bianche."""
    cols = np.where((a[Y0:Y1].sum(axis=2) < 740).any(axis=0))[0]
    return [(int(g.min()), int(g.max())) for g in np.split(cols, np.where(np.diff(cols) > gap)[0] + 1)]


if __name__ == '__main__':
    src = Image.open(sys.argv[1]).convert('RGBA')
    A = np.asarray(src.convert('RGB')).astype(int)
    g = groups(A)                         # [simbolo+testo 1, linea, testo 2, riquadro, «vicinato chiuso», «N[x]: … ogni»]
    assert len(g) == 6, g
    if sys.argv[2] == 'prova':
        x0, x1 = g[2]
        best = None
        for size in np.arange(SIZE - 0.16, SIZE + 0.161, 0.04):
            for base in np.arange(BASE - 1.0, BASE + 1.01, 0.25):
                R = render('contiguità (co-percezione)', x0, size, base)
                d = np.abs(R[Y0:Y1, x0 - 6:x1 + 7] - A[Y0:Y1, x0 - 6:x1 + 7]).sum(axis=2)
                if best is None or d.mean() < best[0]: best = (float(d.mean()), float(size), float(base), int((d > 150).sum()), d.size)
        print('«contiguità (co-percezione)»: replica migliore con corpo %.2f e base %.2f: differenza media %.1f su 765, pixel molto diversi %d su %d' % (best[1], best[2], best[0], best[3], best[4]))
        sys.exit(0)

    band = A[Y0:Y1]
    # dentro la prima voce: dove finisce il simbolo schiacciato e dove comincia il testo
    c1 = np.where((band[:, g[0][0]:g[0][1] + 1].sum(axis=2) < 740).any(axis=0))[0] + g[0][0]
    cut = int(c1[np.argmax(np.diff(c1))]) + 1                      # la pausa più larga separa simbolo e testo
    t1 = (int(c1[c1 > cut].min()), g[0][1])
    # dentro l'ultima parte: dove comincia l'ultima parola, «ogni»
    c6 = np.where((band[:, g[5][0]:g[5][1] + 1].sum(axis=2) < 380).any(axis=0))[0] + g[5][0]
    gaps = np.where(np.diff(c6) > 9)[0]
    ogni = int(c6[gaps[-1] + 1])
    tail = render(r'ogni aperto di $x$', 0 + 400)                  # la coda, da ricopiare dove serve
    tcols = np.where((tail[Y0:Y1].sum(axis=2) < 740).any(axis=0))[0]
    tail_w = int(tcols.max() - tcols.min() + 1)

    disc = 36                                                       # diametro del nodo nella legenda
    w1 = disc + 24 + (t1[1] - t1[0] + 1)
    w2 = g[2][1] - g[1][0] + 1
    w3 = (ogni - g[3][0]) + tail_w
    gap = min(GAP, (W - 2 * MARGIN - w1 - w2 - w3) // 2)
    assert gap >= 60, 'la legenda non entra nella riga'
    left = (W - (w1 + w2 + w3 + 2 * gap)) // 2

    out = np.asarray(src).copy()
    assert (A[Y0:Y0 + 8] == 255).all() and (A[Y1 - 8:Y1] == 255).all(), 'la fascia della legenda non è isolata'
    out[Y0:Y1, :, :3] = 255
    def move(x_from, x_to, dest):
        out[Y0:Y1, dest:dest + (x_to - x_from + 1), :3] = A[Y0:Y1, x_from:x_to + 1]
        return dest + (x_to - x_from + 1)
    # prima voce: il nodo ridisegnato e il testo originale
    x = left
    yc = (1752 + 1780) // 2 + 1
    im = Image.fromarray(out.astype('uint8'), 'RGBA'); big = 4
    layer = Image.new('RGBA', (disc * big, disc * big), (255, 255, 255, 0))
    ImageDraw.Draw(layer).ellipse((0, 0, disc * big - 1, disc * big - 1), fill=NODE + (255,))
    im.alpha_composite(layer.resize((disc, disc), Image.LANCZOS), (x, yc - disc // 2))
    out = np.asarray(im).copy()
    x = move(t1[0], t1[1], x + disc + 24) + gap
    # seconda voce: linea e testo originali
    x = move(g[1][0], g[2][1], x) + gap
    # terza voce: riquadro e testo originali fino a «ogni» escluso, poi la coda composta di nuovo
    x = move(g[3][0], ogni - 1, x)
    out[Y0:Y1, x:x + tail_w, :3] = tail[Y0:Y1, tcols.min():tcols.max() + 1]
    end = x + tail_w
    Image.fromarray(out.astype('uint8'), 'RGBA').save(sys.argv[2])
    new = np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(int)
    print(f'legenda da x = {left} a x = {end} (margine a destra {W - end}); distanza fra le voci {gap}')
    print('sopra e sotto la fascia della legenda l\'immagine è identica all\'originale:', bool((new[:Y0] == A[:Y0]).all() and (new[Y1:] == A[Y1:]).all()))
