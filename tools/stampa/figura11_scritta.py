"""Figura 11 a stampa: sostituisce la coda della scritta rossa sotto il pannello destro, nello stesso carattere
dell'originale (DejaVu Serif, corpo 12, rosso #c22b2b). Il resto dell'immagine resta com'è, pixel per pixel.
Uso: python3 f11_label.py <image14.png> prova        → misura quanto la replica della coda vecchia coincide con l'originale
     python3 f11_label.py <image14.png> <uscita.png> → scrive l'immagine con la coda nuova"""
import sys, io
import numpy as np
from PIL import Image
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
plt.rcParams.update({'font.family': 'DejaVu Serif', 'mathtext.fontset': 'dejavuserif'})
W, H, DPI = 2911, 1345, 220
RED = '#c22b2b'
OLD_TAIL = 'i nodi investiti sono metricamente vicini'
NEW_TAIL = 'l’investimento sul cammino lo accorcia'
CUT = 2108                      # la coda comincia dopo la lineetta, che finisce a x = 2100
SIZE = 12.12                    # il corpo che riproduce la scritta originale (12 punti, misurati sull'immagine)

def is_red(a):
    return (abs(a[..., 0] - 194) < 45) & (a[..., 1] < 110) & (a[..., 2] < 110)

def render(text, x, base):
    """La scritta su fondo bianco, con il primo pixel d'inchiostro alla colonna x e la linea di base a base."""
    def once(tx):
        fig = plt.figure(figsize=(W / DPI, H / DPI), dpi=DPI)
        fig.text(tx / W, 1 - base / H, text, fontsize=SIZE, color=RED, ha='left', va='baseline')
        buf = io.BytesIO(); fig.savefig(buf, dpi=DPI, facecolor='white'); plt.close(fig)
        return np.asarray(Image.open(io.BytesIO(buf.getvalue())).convert('RGB')).astype(int)
    a = once(x)
    first = int(np.where(is_red(a).any(axis=0))[0].min())
    return once(x - (first - x)) if first != x else a

src = Image.open(sys.argv[1]).convert('RGBA')
A = np.asarray(src.convert('RGB')).astype(int)
tail = is_red(A) & (np.arange(W)[None, :] > CUT) & (np.arange(H)[:, None] > 1180)
ys, xs = np.where(tail)
x0, x1, y0, y1 = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())
if sys.argv[2] == 'prova':
    print('coda originale: x', x0, x1, 'y', y0, y1)
    best = None
    for base in np.arange(1291.0, 1296.01, 0.25):
        R = render(OLD_TAIL, x0, base)
        d = np.abs(R[y0 - 6:y1 + 7, x0 - 6:x1 + 7] - A[y0 - 6:y1 + 7, x0 - 6:x1 + 7]).sum(axis=2)
        score = float(d.mean())
        if best is None or score < best[0]: best = (score, base, int((d > 120).sum()))
    print('linea di base migliore: %.2f; differenza media %.2f su 765; pixel molto diversi %d su %d' % (best[1], best[0], best[2], (y1 - y0 + 13) * (x1 - x0 + 13)))
else:
    base = float(sys.argv[3])
    assert (A[y0 - 14:y1 + 15, x1 + 6:x1 + 40] == 255).all() and (A[y1 + 6:y1 + 30, CUT:x1] == 255).all(), 'il fondo attorno alla coda non è bianco'
    R = render(NEW_TAIL, x0, base)
    rr = np.where(is_red(R).any(axis=0))[0]
    out = np.asarray(src).copy()
    # si copre la coda vecchia (fondo bianco) e si copia la nuova, riga per riga della fascia
    ya, yb = y0 - 14, y1 + 15
    out[ya:yb, CUT:W, :3] = 255; out[ya:yb, CUT:W, 3] = 255
    out[ya:yb, CUT:W, :3] = R[ya:yb, CUT:W]
    Image.fromarray(out.astype('uint8'), 'RGBA').save(sys.argv[2])
    new = np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(int)
    same = (new[:, :CUT] == A[:, :CUT]).all() and (new[:ya] == A[:ya]).all() and (new[yb:] == A[yb:]).all()
    print('coda nuova: x', int(rr.min()), int(rr.max()), '; margine a destra', W - 1 - int(rr.max()), '; il resto dell\'immagine è identico:', bool(same))
