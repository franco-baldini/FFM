"""Figura 15 a stampa: due scritte corrette, rifatte nel carattere dell'originale (DejaVu Serif).

Parte dall'immagine del manoscritto (v111, 2592 × 1599 pixel) e cambia soltanto due scritte:
  – il titolo del pannello destro, «Io inconscio: vettore direzionato» → «Real-Ich definitivo: vettore direzionato»:
    il §8.1 colloca il vettore direzionato nel Real-Ich definitivo, cioè nell'Io preconscio, «e non l'Io inconscio»,
    e la didascalia dice «A destra il Real-Ich definitivo»;
  – sulla freccia fra i due pannelli, «trovamento dell'oggetto» → «reperimento dell'oggetto», che è il termine del libro.
    Nell'originale l'asta della freccia passava sulla linea di base di «dell'oggetto» e ne tagliava le g: le due righe
    sono rialzate di 22 pixel, e l'asta è rimessa intera.
Il resto dell'immagine resta identico, pixel per pixel.

Uso:  python3 tools/stampa/figura15_scritte.py <originale.png> <uscita.png>
      python3 tools/stampa/figura15_scritte.py <originale.png> prova      (quanto la replica delle scritte vecchie coincide con l'originale)
"""
import sys, io
import numpy as np
from PIL import Image
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

plt.rcParams.update({'font.family': 'DejaVu Serif', 'mathtext.fontset': 'dejavuserif'})
W, H, DPI = 2592, 1599, 220
BG = (253, 254, 253)                     # il fondo dell'immagine non è bianco pieno
GREEN, GREY = (46, 125, 50), (67, 67, 67)

# Ogni scritta: testo vecchio e nuovo, colore, peso e stile, riquadro in cui cercarla (x0, y0, x1, y1), corpo e linea di
# base misurati sull'originale. Il centro della scritta resta dov'era.
STEPS = [
    dict(old='Io inconscio: vettore direzionato', new='Real-Ich definitivo: vettore direzionato', color=GREEN, weight='bold', style='normal',
         box=(1250, 235, 2200, 320), size=13.0, base=290.0),
    dict(old='trovamento', new='reperimento', color=GREY, weight='normal', style='italic',
         box=(1060, 765, 1290, 812), size=9.5, base=800.5),
]
# La seconda riga della scritta sulla freccia, e l'asta che la attraversava
LINE2 = dict(old="dell'oggetto", new='dell’oggetto', color=GREY, weight='normal', style='italic', size=9.5, base=859.5, centre=1167.5)
RAISE = 22                               # di quanto salgono le due righe
SHAFT = (860, 867)                       # le righe dell'asta della freccia, bordo sfumato compreso
LABEL = (1066, 1274)                     # le colonne della scritta sulla freccia


def ink(a, color):
    """I pixel della scritta: del suo colore, bordo sfumato compreso."""
    if color == GREEN: return (a[..., 1] > a[..., 0] + 20) & (a[..., 1] > a[..., 2] + 20)
    return (abs(a[..., 0] - a[..., 1]) < 12) & (abs(a[..., 1] - a[..., 2]) < 12) & (a[..., 0] < 215)


def render(st, text, size, base, centre):
    """La scritta sul fondo dell'immagine, con il centro dell'inchiostro alla colonna centre e la linea di base a base."""
    def once(tx):
        fig = plt.figure(figsize=(W / DPI, H / DPI), dpi=DPI)
        fig.text(tx / W, 1 - base / H, text, fontsize=size, color=[c / 255 for c in st['color']], fontweight=st['weight'], fontstyle=st['style'], ha='left', va='baseline')
        buf = io.BytesIO(); fig.savefig(buf, dpi=DPI, facecolor=[c / 255 for c in BG]); plt.close(fig)
        return np.asarray(Image.open(io.BytesIO(buf.getvalue())).convert('RGB')).astype(int)
    tx = centre - 300
    for _ in range(4):
        a = once(tx)
        cols = np.where(ink(a, st['color']).any(axis=0))[0]
        got = (cols.min() + cols.max()) / 2
        if abs(got - centre) < 0.26: break
        tx += centre - got
    return a


def find(a, st):
    x0, y0, x1, y1 = st['box']
    ys, xs = np.where(ink(a[y0:y1, x0:x1], st['color']))
    return int(xs.min() + x0), int(xs.max() + x0), int(ys.min() + y0), int(ys.max() + y0)


if __name__ == '__main__':
    src = Image.open(sys.argv[1]).convert('RGBA')
    assert src.size == (W, H), src.size
    assert (np.asarray(src)[..., 3] == 255).all(), 'l\'immagine ha pixel trasparenti'
    A = np.asarray(src.convert('RGB')).astype(int)
    if sys.argv[2] == 'prova':
        for st in STEPS:
            bx0, bx1, by0, by1 = find(A, st)
            centre = (bx0 + bx1) / 2
            best = None
            # prima il corpo, dalla larghezza; poi corpo e base insieme, dal confronto pixel per pixel
            widths = {}
            for size in np.arange(st['size'] - 3, st['size'] + 3.01, 0.25):
                R = render(st, st['old'], size, st['base'], centre)
                cols = np.where(ink(R, st['color']).any(axis=0))[0]; widths[float(size)] = int(cols.max() - cols.min())
            s0 = min(widths, key=lambda s: abs(widths[s] - (bx1 - bx0)))
            for size in np.arange(s0 - 0.2, s0 + 0.201, 0.05):
                for base in np.arange(by1 - 3.0, by1 + 12.01, 0.5):
                    R = render(st, st['old'], size, base, centre)
                    d = np.abs(R[by0 - 8:by1 + 12, bx0 - 6:bx1 + 7] - A[by0 - 8:by1 + 12, bx0 - 6:bx1 + 7]).sum(axis=2)
                    if best is None or d.mean() < best[0]: best = (float(d.mean()), float(size), float(base), int((d > 150).sum()), d.size)
            print(f"«{st['old']}»: x {bx0}–{bx1}, y {by0}–{by1}; replica migliore con corpo {best[1]:.2f} e base {best[2]:.1f}: "
                  f"differenza media {best[0]:.1f} su 765, pixel molto diversi {best[3]} su {best[4]}")
        sys.exit(0)

    out = A.copy()
    changed = np.zeros((H, W), bool)
    # --- la scritta sulla freccia: via le due righe vecchie, l'asta rimessa intera
    x0, x1 = LABEL
    zone = A[765:885, x0:x1]
    # solo grigi: fondo, scritta, asta; l'immagine è a tavolozza, e qualche pixel sfumato della scritta è finito sul lilla chiaro
    greyish = (abs(zone[..., 0] - zone[..., 1]) < 12) & (abs(zone[..., 1] - zone[..., 2]) < 12)
    assert (greyish | (zone == np.array((236, 231, 245))).all(axis=2)).all(), 'nella zona della scritta sulla freccia c\'è dell\'altro'
    clean = A[SHAFT[0]:SHAFT[1], 1040]                                  # il profilo dell'asta dove non c'è scritta
    assert all((A[SHAFT[0]:SHAFT[1], x] == clean).all() for x in (1000, 1050, 1300, 1330)), 'l\'asta non ha un profilo uniforme'
    out[765:885, x0:x1] = BG
    out[SHAFT[0]:SHAFT[1], x0:x1] = clean[:, None, :]
    changed[765:885, x0:x1] = True
    R2 = render(LINE2, LINE2['new'], LINE2['size'], LINE2['base'] - RAISE, LINE2['centre'])
    ys, xs = np.where(ink(R2[765:SHAFT[0]], GREY)); ys += 765
    assert x0 < xs.min() and xs.max() < x1 and ys.max() < SHAFT[0] - 8, 'la seconda riga non sta sopra l\'asta'
    out[ys.min() - 3:ys.max() + 4, xs.min() - 4:xs.max() + 5] = R2[ys.min() - 3:ys.max() + 4, xs.min() - 4:xs.max() + 5]
    print(f"«{LINE2['new']}»: y {int(ys.min())}–{int(ys.max())}, sopra l'asta della freccia (righe {SHAFT[0] + 1}–{SHAFT[1] - 2}) di {SHAFT[0] + 1 - int(ys.max())} pixel")
    for st in STEPS:
        bx0, bx1, by0, by1 = find(A, st)
        centre = (bx0 + bx1) / 2
        up = RAISE if st['old'] == 'trovamento' else 0
        R = render(st, st['new'], st['size'], st['base'] - up, centre)
        ys, xs = np.where(ink(R, st['color']))
        xa, xb = min(bx0, int(xs.min())) - 10, max(bx1, int(xs.max())) + 11
        ya, yb = min(by0, int(ys.min())) - 8, max(by1, int(ys.max())) + 9
        # attorno alla scritta vecchia, e dove arriva la nuova, c'è soltanto il fondo
        ring = np.ones((yb - ya, xb - xa), bool); ring[max(0, by0 - ya - 3):by1 - ya + 4, bx0 - xa - 3:bx1 - xa + 4] = False
        assert (out[ya:yb, xa:xb][ring] == np.array(BG)).all(), f"attorno a «{st['old']}» non c'è soltanto il fondo"
        assert 0 < xa and xb < W, 'la scritta nuova esce dall\'immagine'
        out[ya:yb, xa:xb] = R[ya:yb, xa:xb]
        changed[ya:yb, xa:xb] = True
        print(f"«{st['new']}»: x {int(xs.min())}–{int(xs.max())} (prima {bx0}–{bx1}), y {int(ys.min())}–{int(ys.max())} (prima {by0}–{by1})")
    Image.fromarray(out.astype('uint8'), 'RGB').save(sys.argv[2], dpi=(DPI, DPI))
    new = np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(int)
    print('fuori dai riquadri delle due scritte l\'immagine è identica all\'originale:', bool((new[~changed] == A[~changed]).all()), '| pixel nei riquadri:', int(changed.sum()), 'su', W * H)
    shaft = new[SHAFT[0]:SHAFT[1], 1000:1320]
    print('l\'asta della freccia è intera:', bool((shaft == shaft[:, :1]).all()))
