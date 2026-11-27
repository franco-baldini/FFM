"""Prova funzionale della figura «attrazione-fissazione» (Figura 17 del libro): apertura e confronto con la stampa,
cursore del tempo e animazione, contrasto, esponente con la tacca n*, abbassamento attorno al polo, stati notevoli,
frecce, anello rosso, tracce, scritte, vista 3D, immagine, azzeramento, varianti, lingua, telefono.

Uso: python3 tools/functest_attrazione.py <cartella del sito> <cartella dei fotogrammi>
"""
import io, json, os, re, subprocess, sys, time
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

root, out = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
PRINT = json.load(open(os.path.join(HERE, 'stampa', 'figura17.json')))
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8777', '--bind', '127.0.0.1'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
bad = []
def check(name, cond, info=''):
    if not cond: bad.append(name)
    print(('  ok   ' if cond else '  NO   ') + name + (f'  [{info}]' if info != '' else ''))
R_BOOK, N_BOOK, D_PRINT, T_END, NSTAR = 10.82, 3, 0.33, 12, 2.2893          # i valori d'apertura, la durata del moto, la soglia al contrasto del libro
# i colori dei segni: l'anello rosso, le frecce blu e verde, il riquadro viola, i punti in quiete
red = lambda im: int(((im[..., 0] > 170) & (im[..., 1] < 80) & (im[..., 2] < 80)).sum())
blue = lambda im: int(((abs(im[..., 0] - 31) < 22) & (abs(im[..., 1] - 119) < 22) & (abs(im[..., 2] - 180) < 26)).sum())
green = lambda im: int(((abs(im[..., 0] - 46) < 22) & (abs(im[..., 1] - 125) < 22) & (abs(im[..., 2] - 50) < 26)).sum())
violet = lambda im: int(((abs(im[..., 0] - 106) < 30) & (im[..., 1] < 80) & (abs(im[..., 2] - 154) < 36)).sum())
dark = lambda im: int(((im[..., 0] < 50) & (im[..., 1] < 50) & (im[..., 2] < 50)).sum())
def ellipse(P):
    P = np.asarray(P, float); c = P.mean(0); s = np.linalg.svd(P - c, full_matrices=False)[1]
    return c, s[0] * np.sqrt(2 / len(P)), s[1] * np.sqrt(2 / len(P))

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        def open_page(vp=(1180, 1500), dpr=1, touch=False):
            ctx = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, device_scale_factor=dpr, locale='it-IT', has_touch=touch)
            pg = ctx.new_page(); logs = []
            pg.on('console', lambda m: logs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
            pg.on('pageerror', lambda e: logs.append(f'PAGEERROR: {e}'))
            pg.goto('http://127.0.0.1:8777/fig/attrazione-fissazione/index.html'); pg.wait_for_timeout(2000)
            return ctx, pg, logs
        def tools(pg):
            v3 = pg.locator('.ffm-3d')
            def rov(k):                                               # le letture in vista, nell'ordine: i punti (nove o due, secondo la prova), Q, γ, la norma (10), il rapporto di transito
                return re.sub(r'\s+', ' ', pg.locator('.ffm-ro:visible .v').nth(k).inner_text()).strip()
            btn = lambda name: pg.get_by_role('button', name=name, exact=True)
            data = lambda k: v3.get_attribute(f'data-{k}')
            num = lambda k: float(data(k))
            def slide(pid, v, wait=350):
                pg.evaluate("([id, v]) => { const r = document.querySelector('#attr-' + id); r.value = v; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('pointerup')); r.blur(); }", [pid, v]); pg.wait_for_timeout(wait)
            def shot(loc=None):
                return np.asarray(Image.open(io.BytesIO((loc or v3).screenshot())).convert('RGB')).astype(int)
            def marks(pid):                                           # le tacche di un cursore: etichetta → posizione sul binario, da 0 a 1
                res = {}
                for m in pg.locator(f'.ffm-ctl:has(#attr-{pid}) .ffm-mark').all():
                    st = m.get_attribute('style') or ''; f = re.search(r'calc\(([-0-9.eE]+)%', st)
                    res[m.inner_text().strip()] = None if 'display: none' in st or not f else float(f.group(1)) / 100
                return res
            outv = lambda pid: pg.locator(f'.ffm-ctl:has(#attr-{pid}) output').inner_text().strip()
            def wait_stop(limit=60000):                               # aspetta che l'animazione del tempo finisca
                t0 = time.time()
                while data('playing') == 'true' and (time.time() - t0) * 1000 < limit: pg.wait_for_timeout(250)
                pg.wait_for_timeout(250)
            vals = lambda: tuple(float(pg.locator(f'#attr-{k}').input_value()) for k in 'rnd')
            return v3, rov, btn, data, num, slide, shot, marks, outv, wait_stop, vals

        print('FIGURA 17 — il paesaggio della tensione: attrazione normale e fissazione')
        ctx, pg, logs = open_page()
        v3, rov, btn, data, num, slide, shot, marks, outv, wait_stop, vals = tools(pg)
        check('apertura: i valori del libro, i nove punti in quiete fuori dall’anello e dalla valle', vals() == (R_BOOK, N_BOOK, D_PRINT) and (num('t'), data('ring'), data('valley'), data('playing')) == (0, '0', '0', 'false'),
              f"r, n, d = {vals()}; t = {data('t')}")
        check('apertura: i cursori mostrano 10,82, 3,00, 0,33 e 0,00', (outv('r'), outv('n'), outv('d'), outv('t')) == ('10,82', '3,00', '0,33', '0,00'), ' | '.join(outv(k) for k in 'rndt'))
        check('apertura: le letture', (rov(0), rov(1), rov(2), rov(3), rov(4)) == ('0 entro l’anello rosso · 0 nella valle di xobj', '17 la (12) darebbe 1,57', '254 sul fondo 0,4', '4,84 senza piega 0,447', '0,185 soglia n* = 2,289'),
              ' | '.join(rov(k) for k in range(5)))
        mk = {k: marks(k) for k in 'rnd'}
        check('le tacche: «libro» al contrasto 10,82, n* alla soglia, «stampa» alla profondità dell’imbuto',
              abs(mk['r']['libro'] - (R_BOOK - 1) / 11) < 2e-3 and abs(mk['n']['n*'] - NSTAR / 5) < 2e-3 and abs(mk['d']['stampa'] - D_PRINT / 0.5) < 2e-3, str(mk))
        eqs = pg.locator('.ffm-eqs .ffm-eq:not(.ffm-ro)'); tags = [re.sub(r'\s+', ' ', t).strip() for t in pg.locator('.ffm-eqs .ffm-eq:not(.ffm-ro) .ffm-eqtag').all_inner_texts()]
        check('cinque equazioni: la (10), la (12) rotta al polo, la (22) con il deposito, la (13) senza forzamento, il transito e la soglia',
              eqs.count() == 5 and tags[0] == '(10)' and tags[1].startswith('(12); al polo è rotta del fattore r') and tags[2].startswith('(22)') and tags[3] == '(13), senza forzamento' and '§A1.4' in tags[4], tags)
        o = shot()
        check('apertura: l’anello rosso, le frecce blu e la freccia verde, il riquadro viola, i nove punti scuri', red(o) > 1200 and blue(o) > 1200 and green(o) > 250 and violet(o) > 300 and dark(o) > 700,
              f'rosso {red(o)}, blu {blue(o)}, verde {green(o)}, viola {violet(o)}, scuro {dark(o)}')
        check('apertura: frecce e anello sono pieni', (num('arrows'), num('seal')) == (1, 1))
        v3.screenshot(path=f'{out}/f17_apertura.png')
        btn('Figura del libro').click(); pg.wait_for_timeout(1200)
        ref = shot()                                                  # l'apertura, con la nota dello stato sotto i pulsanti

        # la vista: i vertici della superficie, il fondo della valle e l'anello cadono dove li mette la stampa, a meno di scala e posizione
        L = json.loads(data('land')); V = PRINT['vertici']
        src = np.array(L['corners'] + [L['bottom']]); dst = np.array([V['sinistra'], V['alto'], V['destra'], V['basso'], PRINT['fondo_valle']], float)
        A = np.c_[src[:, 0], np.ones(5), np.zeros(5)]; B = np.c_[src[:, 1], np.zeros(5), np.ones(5)]
        sol = np.linalg.lstsq(np.r_[A, B], np.r_[dst[:, 0], dst[:, 1]], rcond=None)[0]
        to_print = lambda P: np.c_[sol[0] * np.asarray(P)[:, 0] + sol[1], sol[0] * np.asarray(P)[:, 1] + sol[2]]
        res = np.hypot(*(to_print(src) - dst).T); width = V['destra'][0] - V['sinistra'][0]
        check('la vista è quella della stampa: vertici e fondo della valle coincidono entro mezzo centesimo della larghezza', res.max() < 0.005 * width, f'scarto massimo {res.max():.1f} px su {width} px della stampa')
        c, ea, eb = ellipse(to_print(L['ring'])); PR = PRINT['anello_rosso']
        check('l’anello rosso sta dove lo mette la stampa, con la stessa forma', np.hypot(c[0] - PR['centro'][0], c[1] - PR['centro'][1]) < 0.005 * width and abs(ea - PR['semiassi'][0]) < 0.03 * PR['semiassi'][0] and abs(eb - PR['semiassi'][1]) < 0.04 * PR['semiassi'][1],
              f"centro ({c[0]:.0f}, {c[1]:.0f}) contro ({PR['centro'][0]:.0f}, {PR['centro'][1]:.0f}); semiassi {ea:.0f} × {eb:.0f} contro {PR['semiassi'][0]:.0f} × {PR['semiassi'][1]:.0f}")

        print(' il tempo')
        slide('t', 0.3)
        check('partito il moto le frecce cominciano a spegnersi', 0 < num('arrows') < 1, data('arrows'))
        slide('t', 2.5)
        a = shot()
        check('a t = 2,5 i cinque punti più vicini sono entro l’anello; le frecce sono spente', (data('ring'), data('valley'), num('arrows')) == ('5', '0', 0) and blue(a) < 0.4 * blue(o) and green(a) < 0.2 * green(o),
              f"anello {data('ring')}, valle {data('valley')}; blu {blue(a)}, verde {green(a)}")
        slide('t', 5)
        check('a t = 5 gli altri quattro sono nella valle dell’oggetto', (data('ring'), data('valley')) == ('5', '4') and rov(0) == '5 entro l’anello rosso · 4 nella valle di xobj', rov(0))
        a = shot(); gb = (green(a), blue(a))
        slide('t', 5.6); a2 = shot()
        check('nella valle i punti sono blu in discesa e verdi in risalita', gb[0] + gb[1] > 150 and green(a2) + blue(a2) > 150 and (gb[0] > 60 or green(a2) > 60) and (gb[1] > 60 or blue(a2) > 60), f'verde e blu a t = 5: {gb}; a t = 5,6: {(green(a2), blue(a2))}')
        slide('t', T_END)
        check('alla fine: cinque fermi al polo, quattro nella valle', (data('ring'), data('valley')) == ('5', '4') and abs(float(data('x0')) + 0.35) < 0.02 and abs(float(data('y0')) - 0.24) < 0.02, f"il punto centrale è in ({data('x0')}, {data('y0')})")
        v3.screenshot(path=f'{out}/f17_fine.png')
        pg.locator('#attr-trk').click(); pg.wait_for_timeout(300)
        noTr = shot()
        pg.locator('#attr-trk').click(); pg.wait_for_timeout(300)
        withTr = shot()
        check('le tracce si tolgono', np.abs(withTr - noTr).sum() > 20000, int(np.abs(withTr - noTr).sum()))
        slide('t', 0)
        play = pg.locator('.ffm-tools button').nth(1)
        play.click(); pg.wait_for_timeout(1500)
        t1 = num('t')
        check('▶ avvia il moto', data('playing') == 'true' and 0.1 < t1 < 3 and play.get_attribute('aria-pressed') == 'true', f't = {t1:.2f} dopo un secondo e mezzo')
        play.click(); pg.wait_for_timeout(500); t2 = num('t'); pg.wait_for_timeout(500)
        check('e lo ferma', data('playing') == 'false' and num('t') == t2 and t2 > t1)
        play.click(); pg.wait_for_timeout(800); wait_stop(90000)
        check('ripreso, arriva alla fine e si ferma', data('playing') == 'false' and num('t') == T_END and data('ring') == '5', f"t = {data('t')}")
        play.click(); pg.wait_for_timeout(1200)
        check('premuto alla fine, ricomincia da capo', data('playing') == 'true' and num('t') < 3, f"t = {data('t')}")
        play.click(); pg.wait_for_timeout(500)

        print(' gli stati notevoli')
        btn('Entra e non esce').click(); pg.wait_for_timeout(1500)
        check('«Entra e non esce»: i valori del libro, e il moto parte', vals() == (R_BOOK, N_BOOK, D_PRINT) and data('playing') == 'true')
        wait_stop()
        check('  alla fine cinque punti sono entro l’anello', (data('ring'), data('valley')) == ('5', '4') and 'cinque punti' in pg.locator('.ffm-note').inner_text())
        btn('Polo piatto').click(); pg.wait_for_timeout(1500)
        check('«Polo piatto»: abbassamento nullo ed esponente 5', vals() == (R_BOOK, 5, 0) and data('playing') == 'true' and rov(3).startswith('3,19') and num('seal') == 1, f'{vals()}; (10) al polo: {rov(3)}')
        wait_stop()
        check('  resta ciò che attraversa il polo: il punto centrale e i due accanto', data('ring') == '3' and data('valley') == '6', f"anello {data('ring')}, valle {data('valley')}")
        v3.screenshot(path=f'{out}/f17_piatto.png')
        btn('Sotto la soglia').click(); pg.wait_for_timeout(1500)
        s = shot()
        check('«Sotto la soglia»: esponente 1,5; il rapporto di transito supera uno e l’anello rosso scompare', vals() == (R_BOOK, 1.5, D_PRINT) and num('ratio') > 1 and num('seal') == 0 and red(s) < 0.25 * red(o),
              f"rapporto {data('ratio')}, rosso {red(s)} contro {red(o)}")
        wait_stop()
        check('  nessun punto resta al polo', (data('ring'), data('valley')) == ('0', '9'))
        btn('Senza piega').click(); pg.wait_for_timeout(1500)
        check('«Senza piega»: contrasto uno; l’investimento al polo è quello della (12)', vals() == (1, N_BOOK, D_PRINT) and rov(1) == '1,57 la (12) darebbe 1,57' and rov(3) == '0,447 senza piega 0,447' and num('seal') == 0, f'{rov(1)} | {rov(3)}')
        pg.wait_for_timeout(1500)
        mid = int(data('ring'))
        wait_stop()
        check('  i punti entrano nell’imbuto e ne escono: alla fine nessuno è entro l’anello', mid >= 1 and (data('ring'), data('valley')) == ('0', '9'), f'entro l’anello durante il moto {mid}, alla fine {data("ring")}')
        v3.screenshot(path=f'{out}/f17_senza_piega.png')
        btn('Figura del libro').click(); pg.wait_for_timeout(2500)
        b0 = shot()
        # --- la prova della spinta
        print(' la prova della spinta')
        names = [x.inner_text() for x in pg.locator('.ffm-states .ffm-btn').all()]
        check('sei stati notevoli, con «Una spinta uguale» dopo «Entra e non esce»', names == ['Figura del libro', 'Entra e non esce', 'Una spinta uguale', 'Polo piatto', 'Sotto la soglia', 'Senza piega'], names)
        tmax = lambda: float(pg.locator('#attr-t').get_attribute('max'))
        setter = lambda txt: pg.locator('.ffm-manip .ffm-setter .ffm-btn', has_text=txt).first
        check('la prova si sceglie: nove punti in quiete, oppure due punti spinti', setter('nove punti in quiete').get_attribute('aria-pressed') == 'true' and setter('due punti spinti').get_attribute('aria-pressed') == 'false' and data('pr') == 'discesa' and tmax() == T_END)
        btn('Una spinta uguale').click(); pg.wait_for_timeout(1500)
        check('«Una spinta uguale»: i valori del libro, due punti, il tempo dura due unità, e il moto parte', vals() == (R_BOOK, N_BOOK, D_PRINT) and data('pr') == 'spinta' and tmax() == 2 and data('playing') == 'true'
              and setter('due punti spinti').get_attribute('aria-pressed') == 'true' and 'stessa energia cinetica' in pg.locator('.ffm-note').inner_text(), f"prova {data('pr')}, durata {tmax()}")
        wait_stop()
        sp = shot()
        check('  alla fine il punto di x_obj è uscito dalla sezione e quello di x_f è tornato sul fondo', (num('t'), data('gone0'), data('gone1')) == (2, 'true', 'false') and num('d1') < 1e-3 and abs(num('far1') - 0.0976) < 2e-3 and abs(float(data('exit0')) - 0.594) < 2e-3,
              f"uscita a t = {float(data('exit0')):.3f}; x_f al più a {data('far1')}")
        check('  la lettura lo dice', rov(0) == 'xobj è uscito dalla sezione · xf a 0,00 dal fondo, al più 0,10' and rov(1) == '17 la (12) darebbe 1,57', rov(0))
        v3.screenshot(path=f'{out}/f17_spinta_fine.png')
        pg.locator('#attr-trk').click(); pg.wait_for_timeout(500)
        check('  sul bordo resta la punta di freccia verde, che si toglie con le tracce', green(sp) - green(shot()) > 25, f'{green(sp)} contro {green(shot())}')
        pg.locator('#attr-trk').click(); pg.wait_for_timeout(300)
        slide('t', 0.03)
        check('  a t = 0,03 il punto di x_f è al massimo della sua corsa, un decimo scarso; quello di x_obj sta risalendo', 0.09 < num('d1') < 0.1 and 0.1 < num('d0') < 0.4 and data('gone0') == 'false', f"x_f a {data('d1')}, x_obj a {data('d0')}")
        v3.screenshot(path=f'{out}/f17_spinta_inizio.png')
        slide('t', 0.3)
        check('  a t = 0,3 quello di x_f è già di nuovo sul fondo; quello di x_obj è oltre metà salita', num('d1') < 1e-3 and 0.5 < num('d0') < 0.7 and data('gone0') == 'false' and rov(0) == 'xobj a 0,58 dal fondo · xf a 0,00 dal fondo, al più 0,10', rov(0))
        slide('n', 1.5); slide('t', 1)
        check('  con l’esponente a 1,5, sotto la soglia, esce anche il punto di x_f', data('gone1') == 'true' and data('exit1') != 'null' and rov(0) == 'xobj è uscito dalla sezione · xf è uscito dalla sezione', rov(0))
        slide('n', 3); slide('r', 1); slide('t', 1)
        check('  e con il contrasto a uno, senza la piega', data('gone1') == 'true', f"uscita a t = {float(data('exit1')):.2f}")
        slide('r', R_BOOK); slide('n', 5); slide('d', 0); slide('t', 2)
        check('  sul polo piatto, con l’esponente 5, non si muove', data('gone1') == 'false' and num('far1') < 0.01, data('far1'))
        slide('n', 3); slide('d', D_PRINT); slide('t', 1.2)
        setter('nove punti in quiete').click(); pg.wait_for_timeout(700)
        check('  cambiata la prova a mano, il moto riparte da capo con i nove punti e il tempo torna a dodici unità', (data('pr'), num('t'), data('playing'), tmax()) == ('discesa', 0, 'false', T_END) and rov(0) == '0 entro l’anello rosso · 0 nella valle di xobj' and data('gone0') is None, rov(0))
        slide('t', 5)
        setter('due punti spinti').click(); pg.wait_for_timeout(700)
        check('  e viceversa', (data('pr'), num('t'), data('playing'), tmax()) == ('spinta', 0, 'false', 2) and data('ring') is None and rov(0) == 'xobj a 0,00 dal fondo · xf a 0,00 dal fondo, al più 0,10', rov(0))
        pg.locator('.ffm-tools button').nth(1).click(); pg.wait_for_timeout(1500)
        check('  ▶ avvia la prova della spinta', data('playing') == 'true' and 0 < num('t') < 2)
        wait_stop()
        check('  che finisce a t = 2', num('t') == 2 and data('gone0') == 'true')
        btn('Figura del libro').click(); pg.wait_for_timeout(2500)
        b0 = shot()
        check('«Figura del libro» riporta l’apertura', vals() == (R_BOOK, N_BOOK, D_PRINT) and data('pr') == 'discesa' and tmax() == T_END and (num('t'), data('playing'), num('arrows')) == (0, 'false', 1) and np.abs(b0 - ref).mean() < 0.6, f'differenza media {np.abs(b0 - ref).mean():.2f}')

        print(' i cursori')
        slide('n', 2.2); slide('t', T_END)
        s = shot()
        check('esponente 2,2, poco sotto n*: l’anello è scomparso; con l’imbuto della stampa tre punti restano ancora', num('seal') == 0 and num('ratio') > 1 and data('ring') == '3' and red(s) < 0.25 * red(o), f"rapporto {data('ratio')}, entro l’anello {data('ring')}")
        slide('n', 2.6)
        check('esponente 2,6, sopra n*: l’anello ricompare, più tenue', 0.2 < num('seal') < 1 and num('ratio') < 1, f"opacità {data('seal')}")
        slide('n', 1.8)
        check('esponente 1,8: nessuno resta', data('ring') == '0')
        slide('n', 3); slide('d', 0)
        check('abbassamento nullo: al polo la tensione è piatta e niente gli scorre incontro; il punto centrale lo attraversa', data('ring') == '0' and rov(1).startswith('11,2') and rov(3) == '3,19 senza piega 0,295', f'{rov(1)} | {rov(3)}')
        slide('n', 5)
        check('con l’esponente a 5 vi resta', int(data('ring')) >= 1)
        slide('d', D_PRINT); slide('n', 3); slide('r', 10)
        check('con il contrasto a dieci la soglia vale 2,299, come nel libro', rov(4).endswith('soglia n* = 2,299') and abs(marks('n')['n*'] - 2.2989 / 5) < 2e-3, rov(4))
        slide('r', 1)
        check('con il contrasto a uno la tacca n* sale a 4', abs(marks('n')['n*'] - 4 / 5) < 2e-3 and rov(4) == '1 soglia n* = 4,000', rov(4))
        slide('r', 4)
        check('contrasto 4: l’anello c’è, più tenue; tre punti restano', 0 < num('seal') < 1 and data('ring') == '3', f"opacità {data('seal')}, entro l’anello {data('ring')}")
        slide('r', R_BOOK); slide('t', 0)

        print(' le scritte e la vista')
        l_on = shot()
        pg.locator('#attr-lab').click(); pg.wait_for_timeout(400)
        l_off = shot()
        check('le scritte si tolgono: titolo, riquadro, legenda', violet(l_off) < 30 and violet(l_on) > 300 and np.abs(l_on - l_off).sum() > 150000, (violet(l_on), violet(l_off)))
        pg.locator('#attr-lab').click(); pg.wait_for_timeout(300)
        v0 = shot(); box = v3.bounding_box()
        cx, cy = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
        pg.mouse.move(cx, cy); pg.mouse.down(); pg.mouse.move(cx + 160, cy + 40, steps=8); pg.mouse.up(); pg.wait_for_timeout(900)
        v1 = shot()
        check('la superficie si ruota trascinando', np.abs(v1 - v0).mean() > 4, f'differenza media {np.abs(v1 - v0).mean():.1f}')
        pg.mouse.dblclick(cx, cy); pg.wait_for_timeout(900)
        v2 = shot()
        check('il doppio clic riporta la vista della stampa', np.abs(v2 - v0).mean() < 0.6, f'differenza media {np.abs(v2 - v0).mean():.2f}')
        pg.locator('.ffm-tools button').nth(2).click(); pg.wait_for_timeout(900)
        vt = shot(); Lt = json.loads(data('land')); ct, at_, bt = ellipse(Lt['ring'])
        check('la vista dall’alto mostra l’anello come un cerchio', np.abs(vt - v0).mean() > 4 and bt / at_ > 0.97, f'rapporto fra gli assi {bt / at_:.3f}')
        slide('r', 6); slide('n', 4); slide('d', 0.1); slide('t', 3)
        pg.locator('.ffm-tools button').first.click(); pg.wait_for_timeout(1500)
        v3b = shot()
        check('il pulsante di azzeramento riporta alla figura del libro e alla sua vista', vals() == (R_BOOK, N_BOOK, D_PRINT) and num('t') == 0 and np.abs(v3b - v0).mean() < 0.6, f'{vals()}; differenza media {np.abs(v3b - v0).mean():.2f}')
        slide('t', 6)
        pg.locator('.ffm-tools button').last.click(); pg.wait_for_timeout(1500)
        img = pg.locator('.ffm-modal img')
        w, h = img.evaluate('e => [e.naturalWidth, e.naturalHeight]'); b3 = v3.bounding_box()
        check('l’immagine da salvare è a tre volte la risoluzione', pg.locator('.ffm-modal').is_visible() and abs(w - 3 * b3['width']) <= 3 and abs(h - 3 * b3['height']) <= 3, f"{w} × {h} px; riquadro {b3['width']:.0f} × {b3['height']:.0f}")
        check('e il file ha il nome della figura', pg.locator('.ffm-modal a.dl').get_attribute('download') == 'attrazione-fissazione.png')
        big = np.asarray(Image.open(io.BytesIO(__import__('base64').b64decode(img.get_attribute('src').split(',')[1]))).convert('RGB')).astype(int)
        check('l’immagine porta la superficie, l’anello, il riquadro e la legenda', red(big) > 9 * 1200 and violet(big) > 9 * 250 and big.shape[1] == w, f'rosso {red(big)}, viola {violet(big)}')
        Image.fromarray(big.astype(np.uint8)).save(f'{out}/f17_immagine.png')
        pg.locator('.ffm-modal .x').click(); pg.wait_for_timeout(200)
        slide('t', 0)

        print(' varianti e lingua')
        azz = lambda im: int(((im[..., 2] > im[..., 0] + 25) & (im[..., 2] > 170)).sum())
        pesca = lambda im: int(((im[..., 0] > 200) & (im[..., 0] > im[..., 2] + 50) & (im[..., 1] > 140)).sum())
        a_ = shot(); capA = pg.locator('.ffm-cap').inner_text()
        pg.locator('.ffm-pilot .ffm-btn', has_text='C').first.click(); pg.wait_for_timeout(1000)
        c_ = shot(); capC = pg.locator('.ffm-cap').inner_text()
        check('variante A: la superficie ha il colore delle altre figure tridimensionali; variante C: l’azzurro chiaro della stampa, con la valle blu scuro',
              pesca(a_) > 60000 and azz(a_) < 5000 and azz(c_) > 60000 and pesca(c_) < 5000 and int(((c_[..., 2] > 90) & (c_[..., 0] < 40) & (c_[..., 1] < 100)).sum()) > 800, (pesca(a_), azz(a_), azz(c_), pesca(c_)))
        v3.screenshot(path=f'{out}/f17_C.png')
        pg.locator('.ffm-pilot .ffm-btn', has_text='B').first.click(); pg.wait_for_timeout(1000)
        capB = pg.locator('.ffm-cap').inner_text()
        check('la didascalia nomina il colore delle regioni piatte soltanto dove il colore dice la quota: azzurro chiaro nella C, giallo chiaro nella B, nessuno nella A',
              'le regioni piatte sono ad alta tensione' in capA and 'azzurro' not in capA and 'le regioni piatte (azzurro chiaro) sono ad alta tensione' in capC and 'le regioni piatte (giallo chiaro) sono ad alta tensione' in capB)
        v3.screenshot(path=f'{out}/f17_B.png')
        pg.locator('.ffm-pilot .ffm-btn', has_text='A').first.click(); pg.wait_for_timeout(1000)
        pg.locator('.ffm-lang button', has_text='EN').click(); pg.wait_for_timeout(900)
        check('in inglese: titolo, letture con il punto decimale, stati, didascalia', pg.locator('.ffm-title').inner_text() == 'The landscape of the tension τ(x) in the space of representations'
              and rov(0) == '0 inside the red ring · 0 in the valley of xobj' and rov(3) == '4.84 without the fold 0.447' and rov(4) == '0.185 threshold n* = 2.289'
              and btn('Flat pole').count() == 1 and btn('Without the fold').count() == 1 and 'the attraction that is observed is the resultant of the retention' in pg.locator('.ffm-cap').inner_text(), f'{rov(0)} | {rov(3)} | {rov(4)}')
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f17_en.png')
        pg.locator('.ffm-lang button', has_text='IT').click(); pg.wait_for_timeout(500)
        cap = pg.locator('.ffm-cap').inner_text()
        check('la didascalia è quella del libro, con le due frasi su ciò che la figura disegna', 'non è più basso di xobj: è più stretto' in cap and 'l’attrazione che si osserva è la risultante del trattenere' in cap and 'l’investimento entra e non esce' in cap
              and 'quella è il bordo rialzato della Figura 25' in cap and 'che è il caso del polo di ordine finito' in cap and 'quel caso la figura non lo disegna' in cap)
        txt = pg.locator('.ffm-text')
        heads = [x.inner_text() for x in txt.locator('h3').all()]; lists = [len(u.locator('li').all()) for u in txt.locator('ul').all()]
        obs = txt.locator('ul').nth(0).inner_text(); nd = txt.locator('ul').nth(1).inner_text()
        check('sotto la didascalia: «Che cosa osservare» con sette voci e «Che cosa la figura non disegna» con sei', heads == ['Che cosa osservare', 'Che cosa la figura non disegna'] and lists == [7, 6], f'{heads} {lists}')
        check('le osservazioni non dicono più che i punti escono dalla valle dell’oggetto, e spiegano la prova della spinta', 'entrano ed escono' not in obs and 'vi oscillano, sempre meno' in obs and 'una salita di 0,84' in obs and 'una di 0,20' in obs)
        check('il capitolo nuovo dichiara il limite continuo, la singolarità essenziale, la barriera, le vie d’uscita, lo scioglimento, il primo oggetto',
              all(k in nd for k in ('«irraggiungibile e inabbandonabile»', '«non ha un comportamento regolare a nessuna scala»', '«ma non tiene il punto»', '«entra dal versante interno ed esce da quello esterno»', '«nulla può uscirne»', '«il primo oggetto e il polo di fissazione sono formalmente lo stesso ramo»')))
        pg.locator('.ffm-lang button', has_text='EN').click(); pg.wait_for_timeout(700)
        check('in inglese: lo stato, la scelta della prova, il capitolo nuovo', btn('The same push').count() == 1 and pg.locator('.ffm-manip .ffm-setter .ffm-btn', has_text='two points pushed').count() == 1
              and [x.inner_text() for x in txt.locator('h3').all()] == ['What to look for', 'What the figure does not draw'] and '“unreachable and unleavable”' in txt.locator('ul').nth(1).inner_text())
        pg.locator('.ffm-lang button', has_text='IT').click(); pg.wait_for_timeout(500)
        check('nessun errore nella console', not logs, logs)
        ctx.close()

        print(' sul telefono')
        ctx, pg, logs = open_page((390, 844), 2, True)
        v3, rov, btn, data, num, slide, shot, marks, outv, wait_stop, vals = tools(pg)
        over = pg.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        check('la pagina sta nella larghezza dello schermo', over <= 0, f'{over} px')
        b3 = v3.bounding_box()
        check('il riquadro della figura è largo quanto lo schermo', b3['width'] >= 320 and 360 <= b3['height'] <= 460, f"{b3['width']:.0f} × {b3['height']:.0f}")
        ok = all(pg.locator(f'.ffm-ctl:has(#attr-{k}) .ffm-lab').evaluate('e => e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1') for k in 'rndt')
        check('i nomi dei cursori si leggono per intero', ok)
        Lp = json.loads(data('land')); xs = [q[0] for q in Lp['corners']]
        check('la superficie sta tutta nel riquadro', min(xs) > 8 and max(xs) < Lp['size'][0] - 8, f'da {min(xs):.0f} a {max(xs):.0f} su {Lp["size"][0]}')
        pg.locator('.ffm-tools button').nth(1).click(); pg.wait_for_timeout(1500)
        check('▶ avvia il moto', data('playing') == 'true' and num('t') > 0)
        wait_stop()
        check('e alla fine cinque punti sono al polo', (data('ring'), data('valley')) == ('5', '4') and num('t') == T_END)
        btn('Una spinta uguale').click(); pg.wait_for_timeout(1500)
        wait_stop()
        check('«Una spinta uguale» funziona anche qui: un punto esce, l’altro resta', (data('pr'), data('gone0'), data('gone1')) == ('spinta', 'true', 'false') and num('t') == 2)
        over = pg.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        check('e la pagina resta nella larghezza dello schermo', over <= 0, f'{over} px')
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f17_telefono_spinta.png')
        btn('Figura del libro').click(); pg.wait_for_timeout(2000)
        pg.locator('.ffm-tools button').nth(1).click(); pg.wait_for_timeout(600); wait_stop()
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f17_telefono.png')
        check('nessun errore nella console', not logs, logs)
        ctx.close()
        b.close()
finally:
    srv.terminate()
print()
print('TUTTO IN ORDINE' if not bad else f'DA RIVEDERE: {len(bad)} prove fallite')
sys.exit(1 if bad else 0)
