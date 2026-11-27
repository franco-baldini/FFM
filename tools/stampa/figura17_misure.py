"""Figura 17 a stampa: le misure lette sull'immagine, da cui la figura dinamica «attrazione-fissazione» prende le sue.

Legge l'immagine del manoscritto (2552 × 1672 pixel) e scrive tools/stampa/figura17.json:
  – i quattro vertici della superficie e il profilo dei due lati vicini, che la valle dell'oggetto incurva;
  – l'anello rosso (centro e semiassi), i sette anelli sottili dell'imbuto, il fondo della valle;
  – le frecce blu e la freccia verde, le scritte, il riquadro, la legenda (in pixel);
  – il punto di vista e la geometria che ne seguono: la sezione [−1, 1] × [−by, by] vista dalla camera della figura
    dinamica (assets/ffm-3d.js) con la distanza dell'osservatore lasciata libera; la posizione e la larghezza della
    valle, presa a campana con il fondo a un decimo del plateau; la posizione del polo e il raggio dell'anello;
    la profondità e la larghezza dell'imbuto, dai sette anelli.

Uso:  python3 tools/stampa/figura17_misure.py <figura17.png> [uscita.json]
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from scipy.optimize import least_squares, curve_fit

src = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'figura17.json')
A = np.asarray(Image.open(src).convert('RGBA')).astype(int)
H, W, _ = A.shape
R, G, B, AL = A[..., 0], A[..., 1], A[..., 2], A[..., 3]

def biggest(mask):
    lab, n = ndi.label(mask)
    sizes = ndi.sum(mask, lab, range(1, n + 1))
    return lab == 1 + int(np.argmax(sizes))
def blobs(mask, minpx):
    lab, n = ndi.label(mask)
    out_ = []
    for j, sl in enumerate(ndi.find_objects(lab), 1):
        m = lab[sl] == j
        if m.sum() >= minpx: out_.append((j, sl, int(m.sum())))
    return lab, out_

# --- la superficie: gli azzurri (non il blu pieno delle frecce, non il bianco)
surf = biggest((B > R + 12) & (B >= G) & (AL > 0) & ~((R > 235) & (G > 235)))
ys, xs = np.nonzero(surf)
pts = np.c_[xs, ys]
ext = lambda d: [int(v) for v in pts[np.argmax(pts @ np.array(d))]]
corners = {'sinistra': ext((-1, 0)), 'alto': ext((0, -1)), 'destra': ext((1, 0)), 'basso': ext((0, 1))}
closed = ndi.binary_closing(surf, iterations=2)
cols = np.nonzero(closed.any(0))[0]
low = np.array([np.nonzero(closed[:, x])[0].max() for x in cols])
jump = cols[1:][np.abs(np.diff(low)) > 6]            # dove il riquadro viola copre il lato vicino lungo
def edge(x0, x1, n):
    return [[int(x), int(low[np.searchsorted(cols, x)])] for x in np.linspace(x0, x1, n).round().astype(int)]
edge_x = edge(1000, 1620, 9)                           # il lato vicino lungo, a destra del riquadro
edge_y = edge(1700, 2050, 6)                           # il lato vicino corto

# --- l'anello rosso: l'ellisse per il centro della corona
red = (R > 170) & (G < 80) & (B < 80) & (AL > 0)
ring = biggest(red)
ry, rx = np.nonzero(ring)
c0 = np.array([rx.mean(), ry.mean()])
ang = np.arctan2(ry - c0[1], rx - c0[0])
rad = np.hypot(rx - c0[0], ry - c0[1])
mid, thick = [], []
for a, b in zip(np.linspace(-np.pi, np.pi, 181)[:-1], np.linspace(-np.pi, np.pi, 181)[1:]):
    m = (ang >= a) & (ang < b)
    if m.sum() > 3: mid.append((rx[m].mean(), ry[m].mean())); thick.append(rad[m].max() - rad[m].min())
mid = np.array(mid)
D = np.c_[mid[:, 0] ** 2, mid[:, 0] * mid[:, 1], mid[:, 1] ** 2, mid[:, 0], mid[:, 1], np.ones(len(mid))]
a_, b_, c_, d_, e_, f_ = np.linalg.svd(D)[2][-1]
Mq = np.array([[a_, b_ / 2], [b_ / 2, c_]])
ctr = np.linalg.solve(2 * Mq, [-d_, -e_])
val = f_ + 0.5 * (d_ * ctr[0] + e_ * ctr[1])
ev, evec = np.linalg.eigh(Mq / -val)
semi = sorted((1 / np.sqrt(ev)).tolist(), reverse=True)
ring_m = {'centro': [round(float(ctr[0]), 1), round(float(ctr[1]), 1)], 'semiassi': [round(semi[0], 1), round(semi[1], 1)], 'spessore': round(float(np.mean(thick)), 1)}

# --- i sette anelli sottili dell'imbuto: linee grigio-azzurre scure dentro l'anello rosso. Di ciascuno si vede l'arco
# lontano; la cima sta sulla verticale del centro, e la larghezza è quella della semiellisse, con il rapporto fra gli
# assi dell'anello rosso, che copre meglio l'arco.
x0, x1, y0, y1 = int(ctr[0] - 165), int(ctr[0] + 165), int(ctr[1] - 90), int(ctr[1] + 95)
sub = A[y0:y1, x0:x1]
thin = (sub[..., 2] > 120) & (sub[..., 2] < 200) & (sub[..., 0] > 60) & (sub[..., 0] < 130) & (sub[..., 1] > 90) & (sub[..., 1] < 160) & (sub[..., 2] - sub[..., 0] > 35)
cx = int(round(ctr[0])) - x0
colm = np.nonzero(thin[:, cx - 2:cx + 3].any(1))[0]
tops = [float(r_.mean()) + y0 for r_ in np.split(colm, np.nonzero(np.diff(colm) > 2)[0] + 1)][:7]
fat = ndi.binary_dilation(thin, iterations=1)
ratio = semi[1] / semi[0]
th = np.linspace(np.pi * 1.08, np.pi * 1.92, 90)        # l'arco lontano (in alto nell'immagine)
rings = []
for ytop in tops:
    best = (0, 0, 0)
    for a in np.arange(12, semi[0], 0.5):
        for dx in range(-8, 9, 2):
            ex = ctr[0] + dx + a * np.cos(th) - x0
            ey = (ytop + ratio * a) + ratio * a * np.sin(th) - y0
            ix, iy = ex.round().astype(int), ey.round().astype(int)
            ok = (ix >= 0) & (ix < fat.shape[1]) & (iy >= 0) & (iy < fat.shape[0])
            hit = fat[iy[ok], ix[ok]].sum() / len(th)
            if hit > best[0]: best = (hit, a, dx)
    rings.append({'cima_y': round(ytop, 1), 'semiasse': round(float(best[1]), 1), 'copertura': round(float(best[0]), 2)})

# --- il fondo della valle: il punto più scuro della superficie
lum = (0.299 * R + 0.587 * G + 0.114 * B).astype(float)
sm = ndi.gaussian_filter(np.where(surf, lum, lum[surf].mean()), 4)
by_, bx_ = np.unravel_index(np.argmin(np.where(surf, sm, 999)), sm.shape)

# --- le frecce: blu pieno e verde; la punta sta dal capo più largo
def arrows(mask, minpx=400):
    lab, bl = blobs(mask, minpx)
    res = []
    for j, sl, n in bl:
        yy, xx = np.nonzero(lab == j)
        p = np.c_[xx, yy].astype(float); c = p.mean(0)
        vt = np.linalg.svd(p - c, full_matrices=False)[2]
        t = (p - c) @ vt[0]; wid = np.abs((p - c) @ vt[1])
        a0, a1 = c + t.min() * vt[0], c + t.max() * vt[0]
        head, tail = (a1, a0) if wid[t > np.percentile(t, 80)].mean() > wid[t < np.percentile(t, 20)].mean() else (a0, a1)
        res.append({'pixel': n, 'coda': [round(float(tail[0])), round(float(tail[1]))], 'punta': [round(float(head[0])), round(float(head[1]))]})
    return res
inside = np.zeros_like(surf); inside[corners['alto'][1]:corners['basso'][1], corners['sinistra'][0]:corners['destra'][0]] = True
blue = arrows((abs(R - 31) < 28) & (abs(G - 119) < 30) & (abs(B - 180) < 30) & (AL > 0) & inside)
green = arrows((G > R + 40) & (G > B + 40) & (AL > 0) & inside)

# --- le scritte: i riquadri che le contengono, per colore
def bbox(mask, region=None):
    m = mask.copy()
    if region:
        z = np.zeros_like(m); z[region[1]:region[3], region[0]:region[2]] = True; m &= z
    yy, xx = np.nonzero(m)
    return [int(xx.min()), int(yy.min()), int(xx.max()), int(yy.max())] if len(xx) else None
redtext = red & ~ndi.binary_dilation(ring, iterations=3)
violet = (R > 80) & (R < 140) & (G < 70) & (B > 120) & (AL > 0)
navy = (R < 60) & (G > 50) & (G < 100) & (B > 100) & (B < 150) & (AL > 0)
black = (R < 60) & (G < 60) & (B < 60) & (AL > 0)
labels = {
    'fissazione (due righe)': bbox(redtext, (1000, 300, 1750, 460)),
    'x_f': bbox(redtext, (900, 440, 1040, 540)),
    'riquadro viola': bbox(violet, (600, 700, 1400, 1000)),
    'x_obj e attrazione normale': bbox(navy, (1000, 1085, 1500, 1230)),
    'tau(x)': bbox(black, (1900, 570, 2060, 680)),
    'titolo': bbox(black, (300, 100, 2300, 220)),
    'legenda': bbox((AL > 0) & ((R < 235) | (G < 235) | (B < 235)), (200, 1540, 2400, 1640))
}

# --- il punto di vista: la camera di View3D (prospettica, rivolta al centro del riquadro), con la distanza libera.
# La sezione è x in [−1, 1] lungo il lato vicino lungo, y in [−by, by] verso il fondo; la tensione va da 0 a 1,05.
Z0, Z1, DO = 0.0, 1.05, 0.9
def camera(az, el, by, bz, dist):
    Rb = np.sqrt(1 + by * by + bz * bz)
    v = np.array([np.cos(el) * np.cos(az), np.cos(el) * np.sin(az), np.sin(el)])
    C = Rb * dist * v
    f = -v; r = np.cross(f, [0, 0, 1.0]); r /= np.linalg.norm(r); u = np.cross(r, f)
    def proj(x, y, z):
        P = np.stack([np.asarray(x, float), np.asarray(y, float), (np.asarray(z, float) - Z0) / (Z1 - Z0) * 2 * bz - bz], -1) - C
        w = P @ f
        return np.stack([(P @ r) / w, -(P @ u) / w], -1)
    return proj
NAMES = 'az el by bz dist sc ox oy xo yo so xf yf rr'.split()
def model(p):
    q = dict(zip(NAMES, p))
    pr0 = camera(q['az'], q['el'], q['by'], q['bz'], q['dist'])
    pr = lambda x, y, z: q['sc'] * pr0(x, y, z) + [q['ox'], q['oy']]
    tau = lambda x, y: 1 - DO * np.exp(-((x - q['xo']) ** 2 + (y - q['yo']) ** 2) / (2 * q['so'] ** 2))
    return q, pr, tau
def ellipse(P):
    c = P.mean(0); s = np.linalg.svd(P - c, full_matrices=False)[1]
    return c, s[0] * np.sqrt(2 / len(P)), s[1] * np.sqrt(2 / len(P))
def resid(p):
    q, pr, tau = model(p)
    by = q['by']; res = []
    for (x, y), name in (((-1, -by), 'sinistra'), ((-1, by), 'alto'), ((1, by), 'destra'), ((1, -by), 'basso')):
        res.append(pr(x, y, tau(x, y)) - corners[name])
    s = np.linspace(-1, 1, 400)
    ex = pr(s, -by + 0 * s, tau(s, -by + 0 * s)); ey = pr(1 + 0 * s, s * by, tau(1 + 0 * s, s * by))
    ex = ex[np.argsort(ex[:, 0])]; ey = ey[np.argsort(ey[:, 0])]
    res.append(np.array([np.interp(x, ex[:, 0], ex[:, 1]) - y for x, y in edge_x]))
    res.append(np.array([np.interp(x, ey[:, 0], ey[:, 1]) - y for x, y in edge_y]))
    t = np.linspace(0, 2 * np.pi, 121)[:-1]
    xr, yr = q['xf'] + q['rr'] * np.cos(t), q['yf'] + q['rr'] * np.sin(t)
    c, a, b = ellipse(pr(xr, yr, tau(xr, yr)))
    res += [c - ring_m['centro'], np.array([a - semi[0], b - semi[1]]), pr(q['xo'], q['yo'], 1 - DO) - [bx_, by_]]
    return np.concatenate([np.atleast_1d(r_).ravel() for r_ in res])
lo = [-np.pi, 0.1, 0.4, 0.1, 2.0, 100, 0, 0, -1, -1, 0.1, -1, -1, 0.05]
hi = [np.pi, 1.4, 1.3, 1.0, 400.0, 30000, W, H, 1, 1, 1.0, 1, 1, 0.5]
best = None
for az0 in np.radians([-80, -60, -40]):
    for el0 in np.radians([20, 35]):
        for d0 in (4.0, 12.0, 40.0):
            try:
                s = least_squares(resid, [az0, el0, 0.8, 0.4, d0, 3000, W / 2, H / 2, 0.3, -0.1, 0.4, -0.4, 0.3, 0.2], bounds=(lo, hi),
                                  x_scale=[0.3, 0.2, 0.2, 0.2, 5.0, 1000, 200, 200, 0.3, 0.3, 0.2, 0.3, 0.3, 0.1])
            except Exception:
                continue
            if best is None or s.cost < best.cost: best = s
q, pr, tau = model(best.x)
rms = float(np.sqrt(np.mean(best.fun ** 2)))
px_tau = float((pr(q['xf'], q['yf'], 0.0) - pr(q['xf'], q['yf'], 1.0))[1])       # pixel per unità di tensione, al polo

# --- l'imbuto: la profondità a cui sta ciascun anello sottile, dalla cima del suo arco, e la campana che le interpola
k = q['rr'] / semi[0]                                    # dalle larghezze in pixel ai raggi nella sezione
Rk = np.array([r_['semiasse'] for r_ in rings]) * k
depth = np.array([r_['cima_y'] - ring_m['centro'][1] + ratio * r_['semiasse'] for r_ in rings]) / px_tau
(dep, sig), _ = curve_fit(lambda R_, d, s: d * np.exp(-R_ ** 2 / (2 * s * s)), Rk, depth, p0=[0.3, 0.08])
fit_err = float(np.abs(dep * np.exp(-Rk ** 2 / (2 * sig * sig)) - depth).max())

res = {
    'fonte': 'immagine della Figura 17 nel manoscritto (v114), 2552 × 1672 pixel',
    'dimensioni': [W, H],
    'vertici': corners,
    'lato_vicino_lungo': edge_x, 'lato_vicino_corto': edge_y, 'lato_coperto_dal_riquadro_da_x': [int(v) for v in jump],
    'anello_rosso': ring_m,
    'anelli_sottili': rings,
    'fondo_valle': [int(bx_), int(by_)],
    'frecce_blu': blue, 'freccia_verde': green,
    'scritte': labels,
    'vista': {'azimut_gradi': round(float(np.degrees(q['az'])), 2), 'elevazione_gradi': round(float(np.degrees(q['el'])), 2), 'by': round(float(q['by']), 4), 'bz': round(float(q['bz']), 4),
              'distanza_in_raggi_del_riquadro': round(float(q['dist']), 2), 'scala': round(float(q['sc']), 1), 'origine': [round(float(q['ox']), 1), round(float(q['oy']), 1)],
              'intervallo_tensione': [Z0, Z1], 'scarto_rms_pixel': round(rms, 2), 'pixel_per_unita_di_tensione': round(px_tau, 1)},
    'valle': {'centro': [round(float(q['xo']), 4), round(float(q['yo']), 4)], 'larghezza': round(float(q['so']), 4), 'profondita_assunta': DO},
    'polo': {'centro': [round(float(q['xf']), 4), round(float(q['yf']), 4)], 'raggio_anello': round(float(q['rr']), 4)},
    'imbuto': {'raggi': [round(float(v), 4) for v in Rk], 'profondita': [round(float(v), 4) for v in depth], 'profondita_al_centro': round(float(dep), 4), 'larghezza': round(float(sig), 4),
               'scarto_massimo': round(fit_err, 4)}
}
json.dump(res, open(out, 'w'), indent=1, ensure_ascii=False)
print('vertici', corners)
print('anello rosso', ring_m)
print('anelli sottili', [(r_['cima_y'], r_['semiasse'], r_['copertura']) for r_ in rings])
print('vista', res['vista'])
print('valle', res['valle'], ' polo', res['polo'])
print('imbuto', res['imbuto'])
print('frecce blu', len(blue), 'verde', len(green))
print('scritte', labels)
print('scritto', out)
