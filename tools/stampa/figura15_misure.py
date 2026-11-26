"""Figura 15 a stampa: le misure lette sull'immagine, da cui la figura dinamica «pressione-vettore» prende le sue.

Legge l'immagine del manoscritto (2592 × 1599 pixel) e scrive tools/stampa/figura15.json: i due contenitori, il punto
centrale e le sedici frecce dell'Es, il foro, la freccia rossa, la stella di x_obj, le freccette del pannello destro.
Le lunghezze sono in raggi del contenitore, gli angoli in gradi, con l'asse y verso l'alto.

Uso:  python3 tools/stampa/figura15_misure.py <figura15.png> [uscita.json]
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

src = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'figura15.json')
A = np.asarray(Image.open(src).convert('RGB')).astype(int)
H, W, _ = A.shape
r, g, b = A[..., 0], A[..., 1], A[..., 2]
near = lambda c, tol: (abs(r - c[0]) < tol) & (abs(g - c[1]) < tol) & (abs(b - c[2]) < tol)
violet, green, red = near((94, 53, 177), 12), near((46, 125, 50), 12), near((198, 40, 40), 14)
lilac = (b > r + 15) & (r > g + 10) & (b - g > 50)                 # le frecce viola, sfumature comprese
yy, xx = np.mgrid[0:H, 0:W]

def circle(mask, guess, band):
    """Cerchio ai minimi quadrati sui pixel del bordo: quelli della maschera a distanza `band` dal centro presunto."""
    d = np.hypot(xx - guess[0], yy - guess[1]); sel = mask & (d > band[0]) & (d < band[1])
    xs, ys = xx[sel].astype(float), yy[sel].astype(float)
    cx, cy, c = np.linalg.lstsq(np.c_[2 * xs, 2 * ys, np.ones(len(xs))], xs ** 2 + ys ** 2, rcond=None)[0]
    R = float(np.sqrt(c + cx ** 2 + cy ** 2)); dd = np.hypot(xs - cx, ys - cy)
    return float(cx), float(cy), R, float(dd.max() - dd.min())

cxL, cyL, RL, wL = circle(violet, (659, 863), (262, 300))
cxR, cyR, RR, _ = circle(green, (1679, 863), (262, 300))
dot = violet & (np.hypot(xx - cxL, yy - cyL) < 40)
dot_r = float(np.sqrt(dot.sum() / np.pi))

# --- le sedici frecce dell'Es: dove cominciano e dove finiscono lungo ciascun raggio
rays = []
for k in range(16):
    th = np.radians(22.5 * k); u = (np.cos(th), -np.sin(th))
    on = [s for s in np.arange(18, 255, 0.5) if lilac[int(round(cyL + u[1] * s)), int(round(cxL + u[0] * s))]]
    rays.append([22.5 * k, round(min(on) / RL, 4), round(max(on) / RL, 4)])

# --- il foro: i due capi dell'arco verde. L'arco è il tratto lungo; la punta della freccetta di «foro» tocca la
# circonferenza e va scartata. Il capo superiore è coperto dal riquadro di «foro»: l'apertura si legge su quello inferiore
d = np.hypot(xx - cxR, yy - cyR); ring = green & (abs(d - RR) < 2.5)
ang = np.degrees(np.arctan2(-(yy[ring] - cyR), xx[ring] - cxR)); bins = np.zeros(3600, bool); bins[(((ang + 180) % 360) * 10).astype(int) % 3600] = True   # da −180° a 180°, un decimo di grado per casella
lab, n = ndi.label(np.r_[bins, bins])
for k in range(1, n + 1):
    if (lab == k).sum() < 30: lab[lab == k] = 0                    # meno di tre gradi: non è l'arco
empty = lab == 0; gl, gn = ndi.label(empty); sizes = ndi.sum(empty, gl, range(1, gn + 1)); idx = np.nonzero(gl == np.argmax(sizes) + 1)[0]
hole = [round(idx.min() / 10 % 360 - 180, 1), round((idx.max() + 1) / 10 % 360 - 180, 1)]

# --- la freccia rossa e la stella
ys, xs = np.nonzero(red & (abs(yy - cyR) < 90) & (xx > cxR + 0.9 * RR))
star = xs > xs.max() - 60; arrow = ~star
star_c = (float(xs[star].mean()), float(ys[star].mean())); star_w = int(xs[star].max() - xs[star].min())
shaft = int(red[:, int(cxR + 1.3 * RR)].sum())

# --- le freccette del pannello destro: una componente connessa ciascuna; se due si toccano contano per una
inside = lilac & (np.hypot(xx - cxR, yy - cyR) < RR - 12)
lab, n = ndi.label(ndi.binary_dilation(inside, iterations=2)); small = []
for k in range(1, n + 1):
    sel = (lab == k) & inside
    if sel.sum() < 60: continue
    pts = np.c_[xx[sel], yy[sel]].astype(float); c = pts.mean(0); _, _, vt = np.linalg.svd(pts - c, full_matrices=False)
    t = (pts - c) @ vt[0]; w = abs((pts - c) @ vt[1]); dirv = vt[0] * np.sign(np.sum(t * (w > np.percentile(w, 85))))   # la punta è dalla parte più larga
    small.append({'centro': [round((c[0] - cxR) / RR, 3), round(-(c[1] - cyR) / RR, 3)], 'lunghezza': round((t.max() - t.min()) / RR, 3),
                  'direzione': round(float(np.degrees(np.arctan2(-dirv[1], dirv[0]))), 1)})
small.sort(key=lambda s: s['centro'])
single = [s for s in small if s['lunghezza'] < 0.2]

res = {
    'fonte': 'immagine della Figura 15 nel manoscritto (v112), %d × %d pixel' % (W, H),
    'dimensioni': [W, H],
    'sinistro': {'centro': [round(cxL, 1), round(cyL, 1)], 'raggio': round(RL, 1), 'bordo': round(wL / RL, 4), 'pieno': [int(v) for v in A[int(cyL) + 150, int(cxL) + 150]]},
    'destro': {'centro': [round(cxR, 1), round(cyR, 1)], 'raggio': round(RR, 1), 'pieno': [int(v) for v in A[int(cyR) + 150, int(cxR) - 150]]},
    'punto_centrale': round(dot_r / RL, 4),
    'frecce_es': rays,
    'foro': {'capo_inferiore': hole[0], 'arco_visibile_da': hole[1], 'semiapertura': -hole[0], 'nota': 'il capo superiore è coperto dal riquadro di «foro»'},
    'freccia_rossa': {'da': round((xs[arrow].min() - cxR) / RR, 3), 'a': round((xs[arrow].max() - cxR) / RR, 3), 'asta': round(shaft / RR, 4)},
    'stella': {'distanza': round((star_c[0] - cxR) / RR, 3), 'fuori_asse': round(-(star_c[1] - cyR) / RR, 3), 'larghezza': round(star_w / RR, 3)},
    'freccette': small,
    'freccette_lunghezza': round(float(np.mean([s['lunghezza'] for s in single])), 3),
    'freccette_distanza': round(float(np.mean([np.hypot(*s['centro']) for s in small])), 3)
}
json.dump(res, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('contenitori: sinistro (%.1f, %.1f) raggio %.1f; destro (%.1f, %.1f) raggio %.1f' % (cxL, cyL, RL, cxR, cyR, RR))
print('frecce dell’Es: da %.3f–%.3f a %.3f–%.3f raggi' % (min(q[1] for q in rays), max(q[1] for q in rays), min(q[2] for q in rays), max(q[2] for q in rays)))
print('foro: capo inferiore a %.1f°, arco di nuovo visibile da %.1f°;  freccia rossa da %.3f a %.3f;  stella a %.3f' % (hole[0], hole[1], res['freccia_rossa']['da'], res['freccia_rossa']['a'], res['stella']['distanza']))
print('freccette: %d componenti, lunghezza %.3f, distanza media dal centro %.3f' % (len(small), res['freccette_lunghezza'], res['freccette_distanza']))
print('scritto', out)
