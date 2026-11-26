"""Disegna la Figura 5 del libro (§4.3, «Il modello dinamico del piacere») dal modello, nello stile delle figure a stampa.

  τ̈ = −ω0² τ − γ τ̇ + Q_fonte + α sin(ω_F t),  dalla quiete                      (3)
  p = −k3 (1 + k4 τ) τ̇ Θ(−τ̇)                                                    (2)

La salita segue la (3) finché la tensione tocca il 95 per cento dell'asintoto Q_fonte/ω0² (la convenzione
delle note al §4.3); lì la Befriedigung è imposta dall'esterno: crollo lineare fino a zero.
Sono gli stessi parametri e le stesse regole con cui si apre la figura dinamica «piacere-dinamico».

Uso:  python3 tools/stampa/figura5.py figura5.png
"""
import sys
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from scipy.optimize import brentq

# Parametri del disegno. L'ampiezza del forzamento è pari all'eccitazione somatica (α = Q_fonte):
# è la condizione delle note al §4.3 perché la tensione non scenda sotto lo zero.
BOOK = dict(w0=0.05, g=0.2, Q=0.065, a=0.065, wF=2 * np.pi / 13.7)
K3, K4 = 0.76, 0.145          # coefficienti della (2), gli stessi della Figura 4
F_END = 0.95                  # quota dell'asintoto a cui finisce la salita
COLLAPSE = 0.6                # durata del crollo, in unità di 1/ω0
YTOP = 1.0305                 # cima dell'asse rispetto al massimo della tensione
RED, GREEN, GREEN_INK = '#d62728', '#2ca02c', '#2e7d32'


def solution(P):
    """Soluzione esatta della (3) dalla quiete: restituisce τ(t) e τ̇(t)."""
    w0, g, Q, a, wF = (P[k] for k in ('w0', 'g', 'Q', 'a', 'wF'))
    tinf = Q / w0 ** 2
    den = (w0 ** 2 - wF ** 2) ** 2 + (g * wF) ** 2
    C, D = a * (w0 ** 2 - wF ** 2) / den, -a * g * wF / den          # risposta stazionaria: C sin + D cos
    y0, v0 = -tinf - D, -C * wF                                        # perché τ(0) = 0 e τ̇(0) = 0
    disc = complex(g * g - 4 * w0 * w0)
    if abs(disc) < 1e-12:                                              # smorzamento critico
        h, b = g / 2, v0 + g / 2 * y0
        hom = lambda t: np.exp(-h * t) * (y0 + b * t)
        dhom = lambda t: np.exp(-h * t) * (b - h * (y0 + b * t))
    else:
        r1, r2 = (-g + np.sqrt(disc)) / 2, (-g - np.sqrt(disc)) / 2
        c1 = (v0 - r2 * y0) / (r1 - r2); c2 = y0 - c1
        hom = lambda t: (c1 * np.exp(r1 * t) + c2 * np.exp(r2 * t)).real
        dhom = lambda t: (c1 * r1 * np.exp(r1 * t) + c2 * r2 * np.exp(r2 * t)).real
    tau = lambda t: tinf + C * np.sin(wF * t) + D * np.cos(wF * t) + hom(t)
    dtau = lambda t: C * wF * np.cos(wF * t) - D * wF * np.sin(wF * t) + dhom(t)
    return tau, dtau, tinf


def course(P, f=F_END, t_end=None, k3=K3, k4=K4, dt=0.01):
    """Il decorso: salita fino alla quota f dell'asintoto (o fino a t_end, se dato), crollo lineare, quiete."""
    tau, dtau, tinf = solution(P)
    if t_end is None:
        t, step = 0.0, min(dt, 0.05 / P['wF'])
        while tau(t + step) < f * tinf:
            t += step
            if t > 1e5: raise RuntimeError('la tensione non raggiunge la quota richiesta')
        t_end = brentq(lambda x: tau(x) - f * tinf, t, t + step)
    ts = np.append(np.arange(0, t_end, dt), t_end)
    y, v = tau(ts), dtau(ts)
    tauB, dur = float(y[-1]), COLLAPSE / P['w0']
    pl = lambda yy, vv: np.where(vv < 0, -k3 * (1 + k4 * yy) * vv, 0.0)
    xmax = 1.5 * max(t_end, 10 / P['w0'])
    T = np.concatenate([ts, [t_end, t_end + dur, t_end + dur, xmax]])
    Y = np.concatenate([y, [tauB, 0, 0, 0]])
    V = np.concatenate([v, [-tauB / dur, -tauB / dur, 0, 0]])
    p = pl(Y, V)
    # i pulsi del Vorlust: i massimi del piacere nei tratti in discesa della salita
    pc = pl(y, v); falls = []
    idx = np.where(v < -1e-9 * P['Q'] / P['g'])[0]                      # sotto questa soglia la velocità è zero di macchina
    if len(idx):
        for run in np.split(idx, np.where(np.diff(idx) > 1)[0] + 1):
            k = run[np.argmax(pc[run])]
            falls.append((float(ts[run[0]]), float(ts[k]), float(pc[k])))
    return dict(t=T, tau=Y, p=p, tB=float(t_end), tauB=tauB, dur=dur, xmax=xmax, tinf=tinf, tauMax=float(y.max()),
                falls=falls, endlust=float(k3 * (1 + k4 * tauB) * tauB / dur))


# Lo stile del disegno originale del manoscritto (misurato sull'immagine): corpi, spessori, legenda
STYLE = dict(tick=10, xlabel=16, xpad=4, legend=13, handle=2.0, note=11, tau_lw=2.35, p_lw=1.1, arrow_lw=1.0,
             borderpad=0.4, labelspacing=0.5, handletextpad=0.8, borderaxespad=0.5)


def draw(c, out, x_max=None, dpi=220):
    """La figura a stampa: 11 × 5,8 pollici, lo stesso riquadro delle Figure 4 e 5 del manoscritto."""
    S = STYLE
    plt.rcParams.update({'font.family': 'DejaVu Serif', 'mathtext.fontset': 'dejavuserif', 'axes.linewidth': 0.8})
    fig = plt.figure(figsize=(11, 5.8), dpi=dpi)
    W, H = 11 * dpi, 5.8 * dpi
    ax = fig.add_axes([144.5 / W, 1 - 1122.5 / H, (2383.5 - 144.5) / W, (1122.5 - 37.5) / H])
    xmax, top = (x_max or c['xmax']), YTOP * c['tauMax']
    ax.set_xlim(0, xmax); ax.set_ylim(0, top)
    ax.grid(True, color='#eeeeee', linewidth=0.8); ax.set_axisbelow(True)
    ax.plot(c['t'], c['tau'], color=RED, lw=S['tau_lw'], label=r'$\tau(t)$')
    ax.plot(c['t'], c['p'], color=GREEN, lw=S['p_lw'], label=r'$p(t)$')
    ax.set_xlabel(r'$t$', fontsize=S['xlabel'], labelpad=S['xpad'])
    ax.tick_params(labelsize=S['tick'], length=3.5, width=0.8)
    ax.legend(loc='upper right', fontsize=S['legend'], handlelength=S['handle'], borderpad=S['borderpad'],
              labelspacing=S['labelspacing'], handletextpad=S['handletextpad'], borderaxespad=S['borderaxespad'])

    # le tre scritte, alle distanze che hanno nel disegno originale
    note = dict(fontsize=S['note'], style='italic')
    arr = lambda col: dict(arrowstyle='->', color=col, lw=S['arrow_lw'])
    falls = c['falls']
    if falls:
        t0, tm, pm = min(falls, key=lambda q: abs(q[1] - 0.75 * c['tB']))     # il pulso più vicino ai tre quarti della salita
        ax.annotate('crescendo del Vorlust', xy=(tm + S.get('v_dx', 0.0) * xmax, pm + S.get('v_dy', 0.005) * top),
                    xytext=(tm - S.get('v_tx', 0.182) * xmax, pm + S.get('v_ty', 0.143) * top), color=GREEN_INK, arrowprops=arr(GREEN_INK), **note)
    e = 0.77 * c['endlust']
    ax.annotate('Endlust', xy=(c['tB'] + S.get('e_dx', 0.0) * xmax, e), xytext=(c['tB'] - S.get('e_tx', 0.12) * xmax, e + S.get('e_ty', 0.0714) * top),
                color=GREEN_INK, arrowprops=arr(GREEN_INK), **note)
    bt, bv = c['tB'] + 0.55 * c['dur'], 0.45 * c['tauB']
    ax.annotate('Befriedigung', xy=(bt + S.get('b_dx', 0.0) * xmax, bv), xytext=(bt + S.get('b_tx', 0.085) * xmax, bv + S.get('b_ty', 0.13) * top),
                color=RED, arrowprops=arr(RED), **note)
    fig.savefig(out, dpi=dpi)
    plt.close(fig)


if __name__ == '__main__':
    c = course(BOOK)
    draw(c, sys.argv[1] if len(sys.argv) > 1 else 'figura5.png')
    print(f"Befriedigung a t = {c['tB']:.2f}; cadute: {len(c['falls'])}, la prima a t = {c['falls'][0][0]:.1f}; "
          f"Vorlust fino a {max(q[2] for q in c['falls']):.3f}; Endlust {c['endlust']:.2f}; asse t fino a {c['xmax']:.1f}")
