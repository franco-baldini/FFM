"""Figura 17 a stampa: le scritte del riquadro viola, rifatte nel carattere dell'originale (DejaVu Serif).

Parte dall'immagine del manoscritto (v114, 2552 × 1672 pixel) e cambia soltanto le tre righe dentro il riquadro:
  «‖F‖_g = Q ‖∇₀τ‖₀  (eq. 10):  /  l'attrazione è amplificata da Q,  /  non dalla profondità di τ»
  → «‖F‖_g = Q ‖∇₀τ‖₀  (eq. 10)  /  l'attrazione che si osserva  /  è la risultante del trattenere».
La didascalia del libro dice che la (10) amplifica «la forza di ogni moto che vi transita sotto un gradiente esterno»,
che «al polo stesso la tensione è piatta, e nessuna forza propria vi attrae (§A1.4)», e si chiude così: «l'attrazione
che si osserva è la risultante del trattenere». Il riquadro vecchio diceva ancora che l'attrazione è amplificata da Q.
Il riquadro nuovo è quello della figura dinamica. Il bordo del riquadro e il resto dell'immagine restano identici,
pixel per pixel.

Uso:  python3 tools/stampa/figura17_riquadro.py <originale.png> <uscita.png>
      python3 tools/stampa/figura17_riquadro.py <originale.png> prova [confronto.png]
          (quanto la replica delle scritte vecchie, rifatta con lo stesso procedimento, coincide con l'originale)
"""
import sys, io
import numpy as np
from PIL import Image
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

plt.rcParams.update({'font.family': 'DejaVu Serif', 'mathtext.fontset': 'dejavuserif'})
W, H, DPI = 2552, 1672, 220
VIOLET = (106, 27, 154)
SIZE = 10.5                              # il corpo, misurato sull'originale: le tre righe vecchie tornano larghe 393, 497 e 397 pixel
AREA = (752, 778, 1265, 914)             # dentro il riquadro, lontano dal bordo: x0, y0, x1, y1 (esclusi gli ultimi)
CENTRE = 1008.5                          # il centro del riquadro, fra i due bordi verticali (743–745 e 1271–1273)
# le righe vecchie, con la linea di base e il centro dell'inchiostro misurati sull'originale
OLD = [(r'$\|\mathbf{F}\|_g = Q\,\|\nabla_0\tau\|_0$  (eq. 10):', 810.5, 1010.0),
       ('l’attrazione è amplificata da $Q$,', 857.25, 1007.5),
       (r'non dalla profondità di $\tau$', 900.25, 1009.0)]
# le righe nuove, sulle stesse linee di base, centrate nel riquadro
NEW = [(r'$\|\mathbf{F}\|_g = Q\,\|\nabla_0\tau\|_0$  (eq. 10)', 810.5, CENTRE),
       ('l’attrazione che si osserva', 857.25, CENTRE),
       ('è la risultante del trattenere', 900.25, CENTRE)]


def ink(a):
    """I pixel viola, bordo sfumato compreso."""
    return (a[..., 2] > a[..., 1] + 12) & (a[..., 0] > a[..., 1] + 4) & (a[..., 1] < 236)


def cover(text, base, centre):
    """Quanta scritta c'è in ogni pixel (da 0 a 1), con il centro dell'inchiostro alla colonna centre e la linea di base a base."""
    def once(tx):
        fig = plt.figure(figsize=(W / DPI, H / DPI), dpi=DPI)
        fig.text(tx / W, 1 - base / H, text, fontsize=SIZE, color=[c / 255 for c in VIOLET], ha='left', va='baseline')
        buf = io.BytesIO(); fig.savefig(buf, dpi=DPI, facecolor='white'); plt.close(fig)
        return np.asarray(Image.open(io.BytesIO(buf.getvalue())).convert('RGB')).astype(float)
    tx = centre - 260
    for _ in range(5):
        a = once(tx)
        cols = np.where((a[..., 1] < 200).any(axis=0))[0]
        got = (cols.min() + cols.max()) / 2
        if abs(got - centre) < 0.26: break
        tx += centre - got
    return np.clip((255 - a[..., 1]) / (255 - VIOLET[1]), 0, 1)


def clean(A):
    """Il riquadro senza le scritte: i pixel dell'inchiostro, allargati di due, presi dal fondo che li circonda."""
    x0, y0, x1, y1 = AREA
    box = A[y0:y1, x0:x1].copy()
    m = ink(box)
    for _ in range(2):                                   # allarga la maschera di un pixel per volta
        g = m.copy(); g[1:] |= m[:-1]; g[:-1] |= m[1:]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]; m = g
    assert not m[0].any() and not m[-1].any() and not m[:, 0].any() and not m[:, -1].any(), 'la scritta tocca il margine dell’area'
    # il fondo sotto la scritta: media dei quattro vicini, ripetuta fino a che non cambia più (interpolazione armonica)
    box[m] = box[~m].mean(axis=0)
    for _ in range(4000):
        nb = (np.roll(box, 1, 0) + np.roll(box, -1, 0) + np.roll(box, 1, 1) + np.roll(box, -1, 1)) / 4
        d = np.abs(nb[m] - box[m]).max()
        box[m] = nb[m]
        if d < 0.01: break
    out = A.copy(); out[y0:y1, x0:x1] = box
    return out, int(m.sum())


def write(A, lines):
    """Le righe scritte sul fondo: il viola pieno dove la copertura è uno, sfumato sul bordo delle lettere."""
    x0, y0, x1, y1 = AREA
    out = A.copy()
    for text, base, centre in lines:
        c = cover(text, base, centre)
        ys, xs = np.where(c > 0.004)
        assert xs.min() >= x0 + 2 and xs.max() < x1 - 2 and ys.min() >= y0 + 2 and ys.max() < y1 - 2, f'«{text}» esce dall’area: x {xs.min()}–{xs.max()}, y {ys.min()}–{ys.max()}'
        c = c[y0:y1, x0:x1, None]
        out[y0:y1, x0:x1] = out[y0:y1, x0:x1] * (1 - c) + np.array(VIOLET, float) * c
    return out


if __name__ == '__main__':
    src = Image.open(sys.argv[1])
    assert src.size == (W, H), src.size
    rgba = np.asarray(src.convert('RGBA'))
    A = rgba[..., :3].astype(float)
    base, n = clean(A)
    x0, y0, x1, y1 = AREA
    if sys.argv[2] == 'prova':
        R = np.rint(write(base, OLD)).astype(int)
        d = np.abs(R[y0:y1, x0:x1] - A[y0:y1, x0:x1].astype(int)).sum(axis=2)
        mo, mr = ink(A[y0:y1, x0:x1]), ink(R[y0:y1, x0:x1].astype(float))
        print(f'area {x1 - x0} × {y1 - y0} pixel; inchiostro tolto: {n} pixel')
        print(f'replica delle scritte vecchie: differenza media {d.mean():.2f} su 765; pixel molto diversi (oltre 150) {(d > 150).sum()} su {d.size}; '
              f'pixel d’inchiostro: originale {mo.sum()}, replica {mr.sum()}, in comune {(mo & mr).sum()}')
        if len(sys.argv) > 3:
            pad = 8; o = rgba[y0 - pad:y1 + pad, x0 - pad:x1 + pad, :3]; r = np.clip(R[y0 - pad:y1 + pad, x0 - pad:x1 + pad], 0, 255).astype(np.uint8)
            n_ = np.clip(np.rint(write(base, NEW)), 0, 255).astype(np.uint8)[y0 - pad:y1 + pad, x0 - pad:x1 + pad]
            Image.fromarray(np.vstack([o, r, n_])).save(sys.argv[3])
            print('confronto (originale, replica, nuovo) in', sys.argv[3])
    else:
        N = np.clip(np.rint(write(base, NEW)), 0, 255).astype(np.uint8)
        out = rgba.copy(); out[..., :3] = N
        same = (out == rgba).all(axis=2)
        ys, xs = np.where(~same)
        assert xs.min() >= x0 and xs.max() < x1 and ys.min() >= y0 and ys.max() < y1
        extra = {'dpi': src.info['dpi']} if 'dpi' in src.info else {}       # l'originale non dichiara una risoluzione: non la si aggiunge
        Image.fromarray(out, 'RGBA').save(sys.argv[2], optimize=True, **extra)
        print(f'scritto {sys.argv[2]}: {W} × {H}; pixel cambiati {(~same).sum()}, tutti fra x {xs.min()}–{xs.max()} e y {ys.min()}–{ys.max()}, dentro il riquadro')
