"""Figura 11 a stampa: le scritte ritoccate, rifatte nel carattere dell'originale (DejaVu Serif).

Parte dall'immagine originale del manoscritto (v105, 2911 × 1345 pixel) e cambia soltanto tre scritte:
  – sotto il pannello destro, «i nodi investiti sono metricamente vicini» → «l'investimento sul cammino lo accorcia» (§14.2);
  – nei titoli dei due pannelli, «(senza investimento)» → «(investimento uniforme)» e
    «(con investimento)» → «(investimento non uniforme)»: con la (5) lo spazio piatto è quello a investimento uniforme.
Il resto dell'immagine resta identico, pixel per pixel.

Uso:  python3 tools/stampa/figura11_scritte.py <originale.png> <uscita.png>
      python3 tools/stampa/figura11_scritte.py <originale.png> prova      (quanto la replica delle scritte vecchie coincide con l'originale)
"""
import sys, io
import numpy as np
from PIL import Image
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

plt.rcParams.update({'font.family': 'DejaVu Serif', 'mathtext.fontset': 'dejavuserif'})
W, H, DPI = 2911, 1345, 220
RED = (194, 43, 43)

# Ogni scritta: testo vecchio e nuovo, colore, peso, riquadro in cui cercarla (x0, y0, x1, y1), come si allinea
# («left»: il primo pixel resta dov'era; «center»: resta il centro), corpo e linea di base misurati sull'originale.
STEPS = [
    dict(old='i nodi investiti sono metricamente vicini', new='l’investimento sul cammino lo accorcia', color=RED, weight='normal',
         box=(2108, 1236, 2911, 1320), anchor='left', size=12.12, base=1294.0),
    dict(old='(senza investimento)', new='(investimento uniforme)', color=(0, 0, 0), weight='bold',
         box=(380, 134, 1200, 182), anchor='center', size=13.51, base=169.0, top=4),
    dict(old='(con investimento)', new='(investimento non uniforme)', color=(0, 0, 0), weight='bold',
         box=(1800, 134, 2640, 182), anchor='center', size=13.51, base=169.0, top=4),
]


def ink(a, color):
    """I pixel della scritta: vicini al suo colore (il bordo sfumato è più chiaro)."""
    if sum(color) < 60: return a.sum(axis=2) < 380
    return (abs(a[..., 0] - color[0]) < 45) & (a[..., 1] < 110) & (a[..., 2] < 110)


def render(text, color, weight, size, base, anchor, target):
    """La scritta su fondo bianco, con il primo pixel (o il centro) alla colonna target e la linea di base a base."""
    def once(tx):
        fig = plt.figure(figsize=(W / DPI, H / DPI), dpi=DPI)
        fig.text(tx / W, 1 - base / H, text, fontsize=size, color=[c / 255 for c in color], fontweight=weight, ha='left', va='baseline')
        buf = io.BytesIO(); fig.savefig(buf, dpi=DPI, facecolor='white'); plt.close(fig)
        return np.asarray(Image.open(io.BytesIO(buf.getvalue())).convert('RGB')).astype(int)
    tx = target if anchor == 'left' else target - 200
    for _ in range(3):
        a = once(tx)
        cols = np.where(ink(a, color).any(axis=0))[0]
        got = cols.min() if anchor == 'left' else (cols.min() + cols.max()) / 2
        if abs(got - target) < 0.26: break
        tx += target - got
    return a


def find(a, st):
    x0, y0, x1, y1 = st['box']
    m = ink(a[y0:y1, x0:x1], st['color'])
    ys, xs = np.where(m)
    return int(xs.min() + x0), int(xs.max() + x0), int(ys.min() + y0), int(ys.max() + y0)


if __name__ == '__main__':
    src = Image.open(sys.argv[1]).convert('RGBA')
    A = np.asarray(src.convert('RGB')).astype(int)
    if sys.argv[2] == 'prova':
        for st in STEPS:
            bx0, bx1, by0, by1 = find(A, st)
            target = bx0 if st['anchor'] == 'left' else (bx0 + bx1) / 2
            best = None
            for size in np.arange(st['size'] - 0.12, st['size'] + 0.121, 0.04):
                for base in np.arange(st['base'] - 0.5, st['base'] + 0.51, 0.25):
                    R = render(st['old'], st['color'], st['weight'], size, base, st['anchor'], target)
                    d = np.abs(R[by0 - 6:by1 + 7, bx0 - 6:bx1 + 7] - A[by0 - 6:by1 + 7, bx0 - 6:bx1 + 7]).sum(axis=2)
                    if best is None or d.mean() < best[0]: best = (float(d.mean()), float(size), float(base), int((d > 150).sum()), d.size)
            print(f"«{st['old']}»: x {bx0}–{bx1}, y {by0}–{by1}; replica migliore con corpo {best[1]:.2f} e base {best[2]:.2f}: "
                  f"differenza media {best[0]:.1f} su 765, pixel molto diversi {best[3]} su {best[4]}")
    else:
        out = np.asarray(src).copy()
        changed = np.zeros((H, W), bool)
        for st in STEPS:
            bx0, bx1, by0, by1 = find(A, st)
            target = bx0 if st['anchor'] == 'left' else (bx0 + bx1) / 2
            R = render(st['new'], st['color'], st['weight'], st['size'], st['base'], st['anchor'], target)
            cols = np.where(ink(R, st['color']).any(axis=0))[0]
            xa, xb = min(bx0, int(cols.min())) - 10, max(bx1, int(cols.max())) + 11
            ya, yb = by0 - st.get('top', 10), by1 + 11                   # sopra i titoli c'è, vicina, la prima riga del titolo
            # attorno alla scritta vecchia, e dove arriva la nuova, il fondo dev'essere bianco
            ring = np.ones((yb - ya, xb - xa), bool); ring[max(0, by0 - ya - 3):by1 - ya + 4, bx0 - xa - 3:bx1 - xa + 4] = False     # il bordo sfumato dei caratteri sta nel riquadro
            assert (A[ya:yb, xa:xb][ring] == 255).all(), f"il fondo attorno a «{st['old']}» non è bianco"
            assert 0 < xa and xb < W, 'la scritta nuova esce dall\'immagine'
            out[ya:yb, xa:xb, :3] = R[ya:yb, xa:xb]; out[ya:yb, xa:xb, 3] = 255
            changed[ya:yb, xa:xb] = True
            print(f"«{st['new']}»: x {int(cols.min())}–{int(cols.max())} (prima {bx0}–{bx1}); margine a destra {W - 1 - int(cols.max())}")
        Image.fromarray(out.astype('uint8'), 'RGBA').save(sys.argv[2])
        new = np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(int)
        print('fuori dai tre riquadri l\'immagine è identica all\'originale:', bool((new[~changed] == A[~changed]).all()))
