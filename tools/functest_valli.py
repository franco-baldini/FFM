"""Prova funzionale della figura «valli-secondarie» (Figura 16 del libro): apertura, cursore del tempo e animazione,
viscosità con le due tacche, profondità delle valli, stati notevoli, piacere in scala e ingrandito, energia meccanica,
scritte, vista 3D, immagine, azzeramento, varianti, lingua, telefono.

Uso: python3 tools/functest_valli.py <cartella del sito> <cartella dei fotogrammi>
"""
import io, math, re, subprocess, sys, time
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

root, out = sys.argv[1], sys.argv[2]
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8776', '--bind', '127.0.0.1'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
bad = []
def check(name, cond, info=''):
    if not cond: bad.append(name)
    print(('  ok   ' if cond else '  NO   ') + name + (f'  [{info}]' if info != '' else ''))
G0, TB, T0, THR, CRIT = 0.1, 3.1764, 3.0532, 0.6100, 11.066   # viscosità e durata del moto all'apertura, durata senza viscosità, soglia dell'arresto e smorzamento critico con le valli della stampa
G_MIN, G_MAX = 0.02, 20
RED, GREEN, BOOK_GREEN = (194, 43, 43), (143, 176, 50), (44, 160, 44)
# la linea dell'energia è grigio-azzurra e sottile: i suoi pixel sono scuri e un poco più blu che rossi; il riempimento dei pulsi è verde pallido
slate = lambda im: int(((abs(im[..., 0] - 55) < 50) & (abs(im[..., 1] - 71) < 50) & (abs(im[..., 2] - 79) < 50) & (im[..., 2] >= im[..., 0] + 8)).sum())
pale = lambda im: int(((im[..., 1] > im[..., 2] + 12) & (im[..., 1] >= im[..., 0]) & (im[..., 0] > 190)).sum())
gpos = lambda g: 0 if g <= 0 else round(1000 * math.log(g / G_MIN) / math.log(G_MAX / G_MIN))

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        def open_page(vp=(1180, 1700), dpr=1, touch=False):
            ctx = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, device_scale_factor=dpr, locale='it-IT', has_touch=touch)
            pg = ctx.new_page(); logs = []
            pg.on('console', lambda m: logs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
            pg.on('pageerror', lambda e: logs.append(f'PAGEERROR: {e}'))
            pg.goto('http://127.0.0.1:8776/fig/valli-secondarie/index.html'); pg.wait_for_timeout(1800)
            return ctx, pg, logs
        def tools(pg):
            cv = pg.locator('.ffm-2dc'); v3 = pg.locator('.ffm-3d')
            def ro(label):
                e = pg.locator('.ffm-ro', has_text=label).first
                return re.sub(r'\s+', ' ', e.locator('.v').inner_text()).strip() if e.is_visible() else None
            def rov(k):                                               # le letture, nell'ordine: esito, tensione, piacere, energia, costo
                return re.sub(r'\s+', ' ', pg.locator('.ffm-ro .v').nth(k).inner_text()).strip()
            btn = lambda name: pg.get_by_role('button', name=name, exact=True)
            data = lambda k: cv.get_attribute(f'data-{k}')
            num = lambda k: float(data(k))
            def slide(pid, v, wait=300):
                pg.evaluate("([id, v]) => { const r = document.querySelector('#valli-' + id); r.value = v; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('pointerup')); r.blur(); }", [pid, v]); pg.wait_for_timeout(wait)
            def shot(loc=None):
                return np.asarray(Image.open(io.BytesIO((loc or cv).screenshot())).convert('RGB')).astype(int)
            count = lambda im, c, tol=14: int(((abs(im[..., 0] - c[0]) < tol) & (abs(im[..., 1] - c[1]) < tol) & (abs(im[..., 2] - c[2]) < tol)).sum())
            def marks(pid):                                           # le tacche di un cursore: etichetta → posizione sul binario, da 0 a 1 (None se nascosta)
                res = {}
                for m in pg.locator(f'.ffm-ctl:has(#valli-{pid}) .ffm-mark').all():
                    # il browser riscrive calc(8px + (100% − 16px)·f) come calc(100f% ± … px)
                    st = m.get_attribute('style') or ''; f = re.search(r'calc\(([-0-9.eE]+)%', st)
                    res[m.inner_text().strip()] = None if 'display: none' in st or not f else float(f.group(1)) / 100
                return res
            def wait_stop(limit=45000):                               # aspetta che l'animazione del tempo finisca
                t0 = time.time()
                while data('playing') == 'true' and (time.time() - t0) * 1000 < limit: pg.wait_for_timeout(250)
                pg.wait_for_timeout(200)
            return cv, v3, ro, rov, btn, data, num, slide, shot, count, marks, wait_stop
        gval = lambda f: G_MIN * (G_MAX / G_MIN) ** f

        print('FIGURA 16 — il paesaggio metrico e le valli secondarie lungo la geodetica')
        ctx, pg, logs = open_page()
        cv, v3, ro, rov, btn, data, num, slide, shot, count, marks, wait_stop = tools(pg)
        check('apertura: il punto è in quiete al capo destro, sul plateau; con la viscosità basale arriverà all’oggetto',
              (num('t'), num('s'), data('kind'), data('name'), data('playing')) == (0, 1, 'object', 'obj', 'false') and abs(num('dur') - TB) < 1e-3 and abs(num('tau') - 0.99925) < 1e-5,
              f"t = {data('t')}, s = {data('s')}, τ = {data('tau')}, durata {data('dur')}")
        check('apertura: le letture', (rov(0), rov(1), rov(2), rov(3), rov(4)) == ('raggiunge xobj a t = 3,18', '0,999 Q = 1', '0 Vorlust fino a 2,42 · Endlust 18,5', '0,999 dissipata 0,000', '0,790 senza valli 0,885'),
              ' | '.join(rov(k) for k in range(5)))
        check('apertura: la viscosità è 0,1, piccola e non nulla', pg.locator('.ffm-ctl:has(#valli-g) output').inner_text().strip() == '0,1' and int(pg.locator('#valli-g').input_value()) == gpos(G0), pg.locator('.ffm-ctl:has(#valli-g) output').inner_text())
        check('apertura: quattro equazioni; la (13) dice dove sta il forzamento, e la metrica del cammino del settore conservativo non è mostrata',
              pg.locator('.ffm-eq:not(.ffm-ro):visible').count() == 4 and pg.locator('.ffm-eq', has_text='il forzamento è nelle valli').is_visible() and not pg.locator('.ffm-eq', has_text='settore conservativo').is_visible())
        check('la didascalia è quella allineata al §8.3: la linea rossa è la traiettoria del flusso pulsionale', 'La linea rossa è questa traiettoria – geodetica di g̃ a energia fissata (§8.5.3).' in pg.locator('.ffm-cap').inner_text()
              and 'punti intermedi della traiettoria del flusso pulsionale' in pg.locator('.ffm-cap').inner_text() and 'processo primario' not in pg.locator('.ffm-cap').inner_text())
        check('apertura: il cursore del tempo va da zero alla durata del moto', abs(float(pg.locator('#valli-t').get_attribute('max')) - TB) < 1e-3 and float(pg.locator('#valli-t').input_value()) == 0)
        mk = marks('g')
        check('apertura: sul cursore della viscosità la tacca dell’arresto sta a 0,61 e quella dello smorzamento critico a 11,1',
              abs(gval(mk['arresto']) - THR) < 0.004 and abs(gval(mk['2ω0']) - CRIT) < 0.05, {k: round(gval(v), 3) for k, v in mk.items()})
        im = shot(); H, W, _ = im.shape
        n_red, n_green, n_slate = count(im, RED), count(im, GREEN, 22), slate(im)
        check('apertura, pannello in basso: la tensione lungo la geodetica, nessun pulso e nessuna linea dell’energia, come a stampa', n_red > 1500 and n_green == 0 and n_slate < 30, (n_red, n_green, n_slate))
        im3 = shot(v3)
        peach = int(((im3[..., 0] > 200) & (im3[..., 1] > 140) & (im3[..., 1] < 235) & (im3[..., 2] < 170)).sum()); red3 = count(im3, RED, 30)
        check('apertura, pannello in alto: la superficie e la linea rossa', peach > 30000 and red3 > 800, (peach, red3))
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f16_apertura.png')

        print(' il tempo')
        slide('t', 2.3)
        check('a t = 2,3 il punto ha passato la prima valle e sta scendendo nella seconda; l’energia è scesa di poco', abs(num('s') - 0.6522) < 2e-3 and abs(num('energy') - 0.99036) < 1e-4, f"s = {data('s')}, E = {data('energy')}")
        im = shot(); g1 = count(im, GREEN, 22)
        check('compaiono i pulsi di piacere e la linea dell’energia', g1 > 60 and slate(im) > 500, (g1, slate(im)))
        slide('t', 10)
        check('alla fine del cursore il punto è arrivato in x_obj, dove la tensione vale un decimo', abs(num('t') - TB) < 1e-3 and abs(num('s')) < 1e-6 and abs(num('tau') - 0.1) < 1e-3 and num('p') == 0,
              f"t = {data('t')}, s = {data('s')}, τ = {data('tau')}")
        g2 = count(shot(), GREEN, 22)
        check('con l’Endlust il verde cresce', g2 > 3 * g1, (g1, g2))
        check('la lettura della tensione: 0,100 con Q = 9,9', rov(1) == '0,100 Q = 9,9', rov(1))
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f16_arrivo.png')
        slide('t', 0)
        play = pg.locator('.ffm-tools button').nth(1)
        play.click(); pg.wait_for_timeout(1500)
        t_mid = num('t')
        check('▶ avvia il moto: il tempo scorre', data('playing') == 'true' and 0 < t_mid < TB and play.get_attribute('aria-pressed') == 'true', f"t = {t_mid}")
        wait_stop()
        check('e si ferma da solo alla fine, senza tornare indietro', data('playing') == 'false' and abs(num('t') - TB) < 1e-3 and play.get_attribute('aria-pressed') == 'false', f"t = {data('t')}")
        play.click(); pg.wait_for_timeout(700)
        t_again = num('t')
        check('premuto alla fine, ▶ riparte da capo', data('playing') == 'true' and t_again < 1.2, f"t = {t_again}")
        play.click(); pg.wait_for_timeout(300)
        check('premuto durante il moto, lo ferma', data('playing') == 'false' and 0 < num('t') < TB, f"t = {data('t')}")

        print(' la viscosità')
        slide('g', gpos(0.3)); slide('t', 99)
        check('viscosità 0,3: il punto arriva più tardi, e l’energia è scesa', data('kind') == 'object' and abs(num('dur') - 3.479) < 0.02 and abs(num('energy') - 0.9025) < 2e-3, f"durata {data('dur')}, E = {data('energy')}")
        check('la lettura dell’energia dice quanta ne è stata dissipata', rov(3).startswith('0,90') and 'dissipata 0,09' in rov(3), rov(3))
        check('con la viscosità la metrica del cammino del settore conservativo non è più mostrata', not pg.locator('.ffm-eq', has_text='settore conservativo').is_visible() and pg.locator('.ffm-eq:not(.ffm-ro):visible').count() == 4)
        slide('g', gpos(0.65)); slide('t', 99)
        check('viscosità 0,65, appena oltre la tacca: il punto si ferma nella seconda valle', (data('kind'), data('name')) == ('valley', 'V2') and abs(num('s') - 0.625) < 3e-3 and rov(0).startswith('si ferma in V2'), f"{rov(0)}; s = {data('s')}")
        slide('g', gpos(1)); slide('t', 99)
        check('viscosità 1: si ferma nella prima valle, dopo avervi oscillato', (data('kind'), data('name')) == ('valley', 'V1') and abs(num('s') - 0.832) < 3e-3 and int(data('pulses')) > 5 and abs(num('energy') - 0.9199) < 1e-3,
              f"{rov(0)}; pulsi {data('pulses')}, E = {data('energy')}")
        check('il cursore del tempo segue la durata del moto', abs(float(pg.locator('#valli-t').get_attribute('max')) - num('dur')) < 1e-3 and num('dur') > 8, data('dur'))
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f16_arresto_v1.png')
        slide('g', gpos(15)); slide('t', 99)
        check('viscosità 15, oltre lo smorzamento critico: una sola discesa, senza oscillazioni', (data('kind'), data('name'), data('pulses')) == ('valley', 'V1', '1'), f"pulsi {data('pulses')}")
        slide('g', 0)
        check('cursore a sinistra: la viscosità è zero esatto', pg.locator('.ffm-ctl:has(#valli-g) output').inner_text().strip() == '0' and abs(num('dur') - T0) < 1e-3)
        slide('t', 99)
        check('a viscosità zero l’energia si conserva, e compare la metrica del cammino del settore conservativo', abs(num('energy') - 0.99925) < 1e-5 and rov(3) == '0,999 conservata'
              and pg.locator('.ffm-eq', has_text='settore conservativo').is_visible() and pg.locator('.ffm-eq:not(.ffm-ro):visible').count() == 5, rov(3))

        print(' la profondità delle valli')
        slide('a', 0.5)
        mk = marks('g')
        check('valli a metà profondità: la tacca dell’arresto scende a 0,41', abs(gval(mk['arresto']) - 0.4121) < 0.004, round(gval(mk['arresto']), 4))
        slide('g', gpos(0.45)); slide('t', 99)
        check('e la viscosità 0,45, che con le valli della stampa lasciava passare, ora ferma il punto', data('kind') == 'valley', f"{rov(0)}")
        slide('a', 0); slide('g', 0)
        check('senza valli il punto non parte', data('kind') == 'plateau' and num('s') == 1 and rov(0) == 'non parte: sul plateau il gradiente è nullo' and num('dur') == 10, rov(0))
        mk = marks('g')
        check('senza valli le due tacche spariscono', mk['arresto'] is None and mk['2ω0'] is None, mk)
        check('il costo del cammino senza valli: 0,885', rov(4).startswith('0,885'), rov(4))
        slide('t', 6)
        im = shot()
        check('e scorrendo il tempo nulla si muove: né pulsi né energia', num('s') == 1 and count(im, GREEN, 22) == 0, f"s = {data('s')}")
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f16_senza_valli.png')
        slide('a', 2); slide('t', 99)
        check('valli profonde il doppio: pulsi maggiori, arrivo più rapido', data('kind') == 'object' and num('dur') < 2.2 and num('vor') > 8 and rov(4).startswith('0,695'), f"durata {data('dur')}, Vorlust fino a {data('vor')}, costo {rov(4)}")

        print(' gli stati notevoli')
        btn('Figura del libro').click(); pg.wait_for_timeout(1500)
        check('«Figura del libro» riporta all’apertura', (num('t'), num('s'), data('kind')) == (0, 1, 'object') and abs(num('dur') - TB) < 1e-3 and data('playing') == 'false' and btn('Figura del libro').get_attribute('aria-pressed') == 'true')
        btn('Verso l’oggetto').click(); pg.wait_for_timeout(2500)
        check('«Verso l’oggetto» avvia il moto con la viscosità basale', data('playing') == 'true' and 0 < num('t') < TB, f"t = {data('t')}")
        wait_stop()
        check('e il punto arriva: cinque pulsi, l’ultimo è l’Endlust', abs(num('s')) < 1e-6 and data('pulses') == '5' and abs(num('end') - 18.5) < 0.05 and abs(num('energy') - 0.96339) < 1e-4 and btn('Verso l’oggetto').get_attribute('aria-pressed') == 'true', f"pulsi {data('pulses')}, Endlust {data('end')}")
        btn('Senza viscosità').click(); pg.wait_for_timeout(1200); wait_stop()
        check('«Senza viscosità»: il caso limite, il punto arriva prima e l’energia si conserva', data('kind') == 'object' and abs(num('dur') - T0) < 1e-3 and abs(num('s')) < 1e-6 and abs(num('energy') - 0.99925) < 1e-5
              and abs(num('end') - 18.9) < 0.05 and rov(3) == '0,999 conservata' and pg.locator('.ffm-eq', has_text='settore conservativo').is_visible(), f"durata {data('dur')}, E = {data('energy')}, {rov(3)}")
        btn('Arresto su una meta parziale').click(); pg.wait_for_timeout(1200); wait_stop()
        check('«Arresto su una meta parziale»: regime sovrasmorzato, il punto si stabilisce nella prima valle', (data('kind'), data('name'), data('pulses')) == ('valley', 'V1', '1') and abs(num('s') - 0.832) < 3e-3 and num('scale') >= 5,
              f"{rov(0)}; piacere disegnato × {data('scale')}")
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f16_meta_parziale.png')
        btn('Senza valli').click(); pg.wait_for_timeout(1600)
        check('«Senza valli»: il plateau è piatto e il punto non parte', data('kind') == 'plateau' and num('s') == 1)
        btn('Figura del libro').click(); pg.wait_for_timeout(1500)

        print(' il piacere, l’energia, le scritte')
        slide('t', 99)
        check('«in scala» il piacere è diviso per venti: l’Endlust sta nel riquadro', num('scale') == 0.05)
        a0 = shot()
        btn('ingrandito').click(); pg.wait_for_timeout(400)
        a1 = shot()
        check('«ingrandito» lo divide per cinque: i pulsi del Vorlust crescono, l’Endlust esce dal riquadro', num('scale') == 0.2 and pale(a1) > 2 * pale(a0), (pale(a0), pale(a1)))
        check('la scelta è di sola vista: lo stato notevole resta', btn('Figura del libro').get_attribute('aria-pressed') == 'true')
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f16_ingrandito.png')
        btn('in scala').click(); pg.wait_for_timeout(300)
        slide('g', gpos(0.4)); slide('t', 3.2)
        with_e = slate(shot())
        pg.locator('#valli-en').click(); pg.wait_for_timeout(300)
        no_e = slate(shot())
        check('la linea dell’energia meccanica si toglie', with_e > 600 and no_e < 0.2 * with_e, (with_e, no_e))
        pg.locator('#valli-en').click(); pg.wait_for_timeout(200)
        r_on = shot(); r3_on = shot(v3)
        pg.locator('#valli-lab').click(); pg.wait_for_timeout(400)
        r_off = shot(); r3_off = shot(v3)
        gone = (int(np.abs(r_on - r_off).sum()), int(np.abs(r3_on - r3_off).sum()))
        check('le scritte si tolgono, nel pannello in basso e sulla superficie', gone[0] > 200000 and gone[1] > 20000, gone)
        pg.locator('#valli-lab').click(); pg.wait_for_timeout(300)

        print(' la vista')
        btn('Figura del libro').click(); pg.wait_for_timeout(1500)
        v0 = shot(v3); box = v3.bounding_box()
        cx, cy = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
        pg.mouse.move(cx, cy); pg.mouse.down(); pg.mouse.move(cx + 160, cy + 40, steps=8); pg.mouse.up(); pg.wait_for_timeout(900)
        v1 = shot(v3)
        check('la superficie si ruota trascinando', np.abs(v1 - v0).mean() > 4, f'differenza media {np.abs(v1 - v0).mean():.1f}')
        pg.mouse.dblclick(cx, cy); pg.wait_for_timeout(900)
        v2 = shot(v3)
        check('il doppio clic riporta la vista della stampa', np.abs(v2 - v0).mean() < 0.6, f'differenza media {np.abs(v2 - v0).mean():.2f}')
        slide('a', 1.4); slide('g', gpos(2)); slide('t', 3)
        pg.locator('.ffm-tools button').first.click(); pg.wait_for_timeout(1400)
        check('il pulsante di azzeramento riporta alla figura del libro', (num('t'), num('s')) == (0, 1) and abs(num('dur') - TB) < 1e-3 and float(pg.locator('#valli-a').input_value()) == 1, f"t = {data('t')}, durata {data('dur')}")
        v3b = shot(v3)
        check('e alla vista della stampa', np.abs(v3b - v0).mean() < 0.6, f'differenza media {np.abs(v3b - v0).mean():.2f}')
        slide('t', 99)
        pg.locator('.ffm-tools button').last.click(); pg.wait_for_timeout(1200)
        img = pg.locator('.ffm-modal img')
        w, h = img.evaluate('e => [e.naturalWidth, e.naturalHeight]')
        cw = cv.bounding_box(); b3 = v3.bounding_box()
        check('l’immagine da salvare ha i due pannelli, a tre volte la risoluzione', pg.locator('.ffm-modal').is_visible() and abs(w - 3 * cw['width']) <= 3 and abs(h - 3 * (cw['height'] + b3['height'])) <= 6,
              f"{w} × {h} px; pannelli {cw['width']:.0f} × {b3['height']:.0f} + {cw['height']:.0f}")
        check('e il file ha il nome della figura', pg.locator('.ffm-modal a.dl').get_attribute('download') == 'valli-secondarie.png')
        pg.locator('.ffm-modal .x').click(); pg.wait_for_timeout(200)

        print(' varianti e lingua')
        pg.locator('.ffm-pilot .ffm-btn', has_text='C').first.click(); pg.wait_for_timeout(900)
        c3 = shot(v3); blue = int(((c3[..., 2] > c3[..., 0] + 12) & (c3[..., 2] > 150)).sum())
        check('variante C: la superficie prende l’azzurro della figura a stampa, il piacere il verde del libro', blue > 20000 and count(shot(), BOOK_GREEN, 30) > 100, (blue, count(shot(), BOOK_GREEN, 30)))
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f16_C.png')
        pg.locator('.ffm-pilot .ffm-btn', has_text='B').first.click(); pg.wait_for_timeout(900)
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f16_B.png')
        pg.locator('.ffm-pilot .ffm-btn', has_text='A').first.click(); pg.wait_for_timeout(900)
        pg.locator('.ffm-lang button', has_text='EN').click(); pg.wait_for_timeout(600)
        check('in inglese: titolo, letture con il punto decimale, stati', pg.locator('.ffm-title').inner_text() == 'The metric landscape and the secondary valleys along the geodesic'
              and rov(0) == 'reaches xobj at t = 3.18' and rov(4) == '0.790 without valleys 0.885' and btn('Towards the object').count() == 1 and btn('Without viscosity').count() == 1
              and 'The red line is this trajectory' in pg.locator('.ffm-cap').inner_text(), f"{rov(0)} | {rov(4)}")
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f16_en.png')
        pg.locator('.ffm-lang button', has_text='IT').click(); pg.wait_for_timeout(400)
        check('nessun errore nella console', not logs, logs)
        ctx.close()

        print(' sul telefono')
        ctx, pg, logs = open_page((390, 844), 2, True)
        cv, v3, ro, rov, btn, data, num, slide, shot, count, marks, wait_stop = tools(pg)
        over = pg.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        check('la pagina sta nella larghezza dello schermo', over <= 0, f'{over} px')
        b2, b3 = cv.bounding_box(), v3.bounding_box()
        check('i due pannelli stanno uno sopra l’altro, larghi quanto lo schermo', b2['width'] >= 320 and b3['width'] >= 320 and b2['y'] > b3['y'] + b3['height'] - 2 and 230 <= b2['height'] <= 330, f"{b3['width']:.0f} × {b3['height']:.0f}, {b2['width']:.0f} × {b2['height']:.0f}")
        lab = pg.locator('.ffm-ctl:has(#valli-a) .ffm-lab'); lb = lab.bounding_box()
        check('il nome del cursore della profondità si legge per intero', lab.evaluate('e => e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1'), f"{lb['width']:.0f} × {lb['height']:.0f}")
        pg.locator('.ffm-tools button').nth(1).click(); pg.wait_for_timeout(1200)
        check('▶ avvia il moto', data('playing') == 'true' and num('t') > 0)
        wait_stop()
        check('e il punto arriva in x_obj', abs(num('s')) < 1e-6 and data('pulses') == '5', f"s = {data('s')}")
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f16_telefono.png')
        check('nessun errore nella console', not logs, logs)
        ctx.close()
        b.close()
finally:
    srv.terminate()
print()
print('TUTTO IN ORDINE' if not bad else f'DA RIVEDERE: {len(bad)} prove fallite')
sys.exit(1 if bad else 0)
