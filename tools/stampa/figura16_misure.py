"""Figura 16 a stampa: le misure lette sull'immagine, da cui la figura dinamica «valli-secondarie» prende le sue.

Legge l'immagine del manoscritto (1672 × 1584 pixel) e scrive tools/stampa/figura16.json:
  – il profilo della tensione lungo la geodetica (pannello in basso), in unità in cui l'asse orizzontale va da 0 a 1
    e quello verticale vale 0 sull'asse delle ascisse e 1 sulla linea tratteggiata del plateau;
  – i quattro vertici della superficie, i cinque punti rossi (x_obj e V4 … V1) e il capo destro della linea rossa
    (pannello in alto), in pixel.

Uso:  python3 tools/stampa/figura16_misure.py <figura16.png> [uscita.json]
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

src = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'figura16.json')
A = np.asarray(Image.open(src).convert('RGB')).astype(int)
H, W, _ = A.shape
r, g, b = A[..., 0], A[..., 1], A[..., 2]
red = (r > 150) & (g < 110) & (b < 110)
dark = (r < 90) & (g < 90) & (b < 90)
grey = (abs(r - g) < 12) & (abs(g - b) < 12) & (r > 110) & (r < 190)

# --- pannello in basso: gli assi e la linea del plateau
low = slice(900, H)
col = dark[low].sum(axis=0); x_axis = int(np.argmax(col))                       # l'asse verticale: la colonna più scura
rows = dark[low, x_axis + 40:].sum(axis=1); y_axis = 900 + int(np.argmax(rows))  # l'asse orizzontale: la riga più scura
xs_axis = np.nonzero(dark[y_axis])[0]; x_end = int(xs_axis.max())
dash = grey[900:y_axis - 60, x_axis + 5:x_end].sum(axis=1); y_plateau = 900 + int(np.argmax(dash))
top = np.nonzero(dark[:, x_axis])[0]; y_top = int(top[top > 900].min())

# --- il profilo: per ogni colonna il tratto rosso che continua quello della colonna accanto, da destra verso sinistra
# (le scritte rosse V1 … V4 e x_obj stanno sotto la curva e non la toccano)
prof = {}
prev = None
for x in range(x_end, x_axis + 2, -1):
    ys = np.nonzero(red[900:y_axis, x])[0] + 900
    if not len(ys): continue
    runs = np.split(ys, np.nonzero(np.diff(ys) > 1)[0] + 1)
    cands = [(run.mean(), len(run)) for run in runs]
    if prev is None: c = min(cands, key=lambda q: q[0])                          # al capo destro la curva è il tratto più alto
    else: c = min(cands, key=lambda q: abs(q[0] - prev))
    if prev is not None and abs(c[0] - prev) > 6: continue
    prof[x] = c[0]; prev = c[0]
px = np.array(sorted(prof)); py = np.array([prof[x] for x in px])
s = (px - x_axis) / (x_end - x_axis); t = (y_axis - py) / (y_axis - y_plateau)
thick = float(np.median([len(np.nonzero(red[900:y_axis, x])[0]) for x in px[len(px) // 2:]]))

# --- pannello in alto: la superficie azzurra e i suoi quattro vertici
blue = (b > r + 8) & (b > 120) & ~red
ys, xs = np.nonzero(blue[250:800]); ys += 250
P = np.c_[xs, ys]
corner = lambda f: [int(v) for v in P[np.argmin(f(P))]]
corners = {'dietro_sinistra': corner(lambda p: p[:, 0] + p[:, 1]), 'dietro_destra': corner(lambda p: -p[:, 0] + p[:, 1]),
           'davanti_destra': corner(lambda p: -p[:, 0] - p[:, 1]), 'davanti_sinistra': corner(lambda p: p[:, 0] - p[:, 1])}

# --- i punti rossi: dove il rosso è più spesso della linea
core = ndi.binary_erosion(red[250:800], iterations=6)
lab, n = ndi.label(core)
area = ndi.sum(core, lab, range(1, n + 1))
big = [k + 1 for k in range(n) if area[k] > 0.4 * area.max()]                      # i cinque dischi; i resti della linea, dove scende ripida, sono più piccoli
dots = sorted(([round(float(c[1]), 1), round(float(c[0] + 250), 1)] for c in ndi.center_of_mass(core, lab, big)), key=lambda q: q[0])
dot_r = float(np.median([np.sqrt(area[k - 1] / np.pi) for k in big])) + 6                  # il raggio dei dischi: quello del nucleo più i sei pixel erosi
ys2, xs2 = np.nonzero(red[400:700]); ys2 += 400
right = xs2 >= xs2.max() - 3; line_end = [round(float(xs2[right].mean()), 1), round(float(ys2[right].mean()), 1)]

data = {
    'fonte': f'immagine della Figura 16 nel manoscritto (v112), {W} × {H} pixel',
    'dimensioni': [W, H],
    'assi': {'verticale_x': x_axis, 'orizzontale_y': y_axis, 'fine_x': x_end, 'plateau_y': y_plateau, 'cima_y': y_top,
             'cima': round((y_axis - y_top) / (y_axis - y_plateau), 3), 'spessore_linea': thick},
    'profilo': [[round(float(a), 4), round(float(c), 4)] for a, c in zip(s[::6], t[::6])],
    'superficie': corners,
    'punti': {'x_obj': dots[0], 'V4': dots[1], 'V3': dots[2], 'V2': dots[3], 'V1': dots[4]} if len(dots) == 5 else dots,
    'capo_destro': line_end,
    'raggio_punti': round(dot_r, 1),
}
json.dump(data, open(out, 'w'), ensure_ascii=False, indent=1)
print(f'assi: verticale x = {x_axis}, orizzontale y = {y_axis}, fine x = {x_end}; plateau y = {y_plateau}; cima dell’asse verticale a {data["assi"]["cima"]} volte il plateau')
print(f'profilo: {len(px)} colonne, da s = {s.min():.3f} a {s.max():.3f}; τ da {t.min():.3f} a {t.max():.3f}; spessore della linea {thick:.0f} px, cioè {thick / (y_axis - y_plateau):.3f}')
print('vertici della superficie:', corners)
print('punti rossi:', [[round(v) for v in d] for d in dots], f' raggio {dot_r:.1f} px;  capo destro della linea:', [round(v) for v in line_end])
print('scritto', out)
