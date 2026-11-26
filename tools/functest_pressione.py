"""Prova funzionale della figura «pressione-vettore» (Figura 15 del libro): apertura, cursore dell'investimento, i due
pannelli che coincidono al minimo, stati notevoli, x_obj trascinato attorno al contenitore, animazione della direzione,
curve di livello, scritte che si attenuano sotto la stella, immagine, azzeramento, lingua, telefono.

Uso: python3 tools/functest_pressione.py <cartella del sito> <cartella dei fotogrammi>
"""
import base64, io, json, math, re, subprocess, sys, time
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

root, out = sys.argv[1], sys.argv[2]
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8775', '--bind', '127.0.0.1'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
bad = []
def check(name, cond, info=''):
    if not cond: bad.append(name)
    print(('  ok   ' if cond else '  NO   ') + name + (f'  [{info}]' if info != '' else ''))
QMIN, QMAX, NORM = 1 / 0.931, 25, 0.3933                      # il fondo dell'Es, il massimo del cursore, il modulo alla figura del libro
VIOLET, GREEN, RED, FILL, LEVEL = (94, 53, 177), (46, 125, 50), (198, 40, 40), (236, 231, 245), (120, 144, 156)

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        def open_page(vp=(1180, 1500), dpr=1, touch=False):
            ctx = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, device_scale_factor=dpr, locale='it-IT', has_touch=touch)
            pg = ctx.new_page(); logs = []
            pg.on('console', lambda m: logs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
            pg.on('pageerror', lambda e: logs.append(f'PAGEERROR: {e}'))
            pg.goto('http://127.0.0.1:8775/fig/pressione-vettore/index.html'); pg.wait_for_timeout(1500)
            return ctx, pg, logs
        def tools(pg):
            cv = pg.locator('.ffm-2dc')
            def ro(label):
                e = pg.locator('.ffm-ro', has_text=label).first
                return re.sub(r'\s+', ' ', e.locator('.v').inner_text()).strip() if e.is_visible() else None
            btn = lambda name: pg.get_by_role('button', name=name, exact=True)
            state = lambda name, wait=1700: (btn(name).click(), pg.wait_for_timeout(wait))
            data = lambda k: cv.get_attribute(f'data-{k}')
            num = lambda k: float(data(k))
            def slide(pid, v, wait=250):
                pg.evaluate("([id, v]) => { const r = document.querySelector('#pressione-' + id); r.value = v; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('pointerup')); }", [pid, v]); pg.wait_for_timeout(wait)
            def shot():
                return np.asarray(Image.open(io.BytesIO(cv.screenshot())).convert('RGB')).astype(int)
            count = lambda im, c, tol=14: int(((abs(im[..., 0] - c[0]) < tol) & (abs(im[..., 1] - c[1]) < tol) & (abs(im[..., 2] - c[2]) < tol)).sum())
            dirs = lambda: json.loads(data('dirs'))
            pos = lambda: json.loads(data('pos'))
            return cv, ro, btn, state, data, num, slide, shot, count, dirs, pos
        off = lambda a, b2: abs((a - b2 + 180) % 360 - 180)

        print('FIGURA 15 — dalla pressione isotropa al vettore direzionato')
        ctx, pg, logs = open_page()
        cv, ro, btn, state, data, num, slide, shot, count, dirs, pos = tools(pg)
        check('apertura: l’oggetto è investito con Q = 10 a 0°, il vettore è quello della figura del libro',
              (num('q'), num('th'), data('found'), num('strength'), num('opening'), data('title')) == (10, 0, '1', 1, 1, 'real') and abs(num('norm') - NORM) < 1e-4,
              f"Q = {data('q')}, θ = {data('th')}, ‖F(x₀)‖ = {data('norm')}")
        check('apertura: le sedici frecce puntano verso l’oggetto', len(dirs()) == 16 and max(off(d, 0) for d in dirs()) <= 22, dirs())
        check('apertura: O(4) rotta, la valle a 0,099, il modulo 0,393 e la direzione a 0°',
              ro('la simmetria attorno al centro') == 'rotta: O(4) → Gobj, dim Gobj = 3' and ro('la valle') == '0,099' and ro('il modulo') == '1,405 × 0,280 = 0,393' and ro('la direzione di') == 'verso xobj, a 0°',
              f"{ro('la simmetria attorno al centro')} | {ro('la valle')} | {ro('il modulo')} | {ro('la direzione di')}")
        im = shot(); P = pos(); R = P['R']
        n_fill, n_vio, n_green, n_red = count(im, FILL, 3), count(im, VIOLET), count(im, GREEN), count(im, RED)
        disc = math.pi * R * R
        check('apertura: a sinistra il contenitore pieno dell’Es, a destra quello aperto del Real-Ich; la freccia rossa e la stella',
              0.8 * disc < n_fill < 1.02 * disc and n_vio > 1200 and n_green > 1000 and n_red > 400, (n_fill, round(disc), n_vio, n_green, n_red))
        # il foro: sul bordo destro, verso la stella, il verde manca; dalla parte opposta c'è
        ring = lambda im, c, ang: im[int(round(c[1] - R * math.sin(math.radians(ang)))), int(round(c[0] + R * math.cos(math.radians(ang))))]
        is_green = lambda px: sum(abs(int(a) - c) for a, c in zip(px, GREEN)) < 120
        probe = {a: ring(im, P['cR'], a) for a in (180, 90, -90, 25, -25, 8, -8)}
        check('apertura: il contenitore è forato verso x_obj, per circa 15° da una parte e dall’altra',
              all(is_green(probe[a]) for a in (180, 90, -90, 25, -25)) and all(min(probe[a]) > 235 for a in (8, -8)), {a: tuple(int(v) for v in px) for a, px in probe.items()})
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f15_apertura.png')
        h0 = cv.bounding_box()['height']

        slide('q', 0)
        check('cursore al minimo: x_obj è investito come il fondo, non c’è oggetto', abs(num('q') - QMIN) < 1e-4 and (data('found'), num('strength'), num('opening'), data('title')) == ('0', 0, 0, 'es'), f"Q = {data('q')}")
        check('cursore al minimo: le sedici frecce sono i raggi dell’Es', max(off(d, 22.5 * k) for k, d in enumerate(dirs())) <= 0.5, dirs())
        check('cursore al minimo: O(4) intatta, nessuna valle, in x₀ il campo è nullo',
              ro('la simmetria attorno al centro') == 'O(4) intatta' and ro('la valle') == '0,930: come il fondo, nessuna valle' and ro('il modulo') == '0,999 × 0,000 = 0,000' and ro('la direzione di') == 'nessuna: in x0 il campo è nullo',
              f"{ro('la simmetria attorno al centro')} | {ro('la valle')} | {ro('il modulo')} | {ro('la direzione di')}")
        im = shot(); P = pos()
        cut = lambda c: im[int(c[1]) - R - 6:int(c[1]) + R + 7, int(c[0]) - R - 6:int(c[0]) + R + 7]
        a, c2 = cut(P['cL']), cut(P['cR']); diff = np.abs(a - c2).mean()
        check('cursore al minimo: i due pannelli coincidono', diff < 2.5 and count(im, FILL, 3) > 1.6 * disc and count(im, GREEN) == 0, f'scarto medio {diff:.2f} su 255; pieni {count(im, FILL, 3)}')
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f15_minimo.png')
        slide('q', 500)
        mid = 1 / ((1 / QMIN + 1 / QMAX) / 2)
        check('a metà corsa il cursore è a metà fra i reciproci degli estremi', abs(num('q') - mid) < 0.006 and 0 < num('strength') < 1, f"Q = {data('q')}, atteso {mid:.3f}")
        spread = max(off(d, 0) for d in dirs() if d is not None)
        check('a metà corsa le frecce sono piegate verso l’oggetto, non ancora allineate', 30 < spread <= 180 and off(dirs()[0], 0) < 1 and data('title') == 'real', dirs())
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f15_meta.png')
        slide('q', 1000)
        check('cursore al massimo: il pozzo è più profondo, il vettore più lungo, la direzione la stessa', num('q') == QMAX and num('strength') > 1.05 and num('opening') == 1 and ro('la direzione di') == 'verso xobj, a 0°', f"Q = {data('q')}, {data('strength')}")
        pg.locator('#pressione-q').focus(); pg.keyboard.press('ArrowLeft'); pg.wait_for_timeout(200)
        check('la tastiera muove il cursore', QMIN < num('q') < QMAX, data('q'))

        state('Es: pressione isotropa')
        check('stato «Es: pressione isotropa»: il cursore torna al minimo, la nota cita il §10.2.1', abs(num('q') - QMIN) < 1e-4 and data('found') == '0' and '§10.2.1' in pg.locator('.ffm-note').inner_text())
        state('Figura del libro')
        check('stato «Figura del libro»', (num('q'), num('th'), num('strength')) == (10, 0, 1))
        btn('Mutamento d’oggetto').click(); pg.wait_for_timeout(700)
        th_mid, n_mid = num('th'), num('norm'); pg.wait_for_timeout(1500)
        check('stato «Mutamento d’oggetto»: durante la rotazione il modulo non cambia', 5 < th_mid < 130 and abs(n_mid - NORM) < 1e-4, f'a {th_mid:.0f}° ‖F(x₀)‖ = {n_mid}')
        check('stato «Mutamento d’oggetto»: l’oggetto è a 135°, e il vettore punta lì', (num('q'), num('th')) == (10, 135) and abs(num('norm') - NORM) < 1e-4 and ro('la direzione di') == 'verso xobj, a 135°' and ro('il modulo') == '1,405 × 0,280 = 0,393',
              f"{ro('la direzione di')} | {ro('il modulo')}")
        check('le sedici frecce hanno ruotato con l’oggetto', max(off(d, 135) for d in dirs()) <= 22, dirs())
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f15_mutamento.png')
        state('Il pozzo si approfondisce')
        check('stato «Il pozzo si approfondisce»: Q sale a 25 nello stesso punto, la direzione resta', (num('q'), num('th')) == (25, 135) and num('strength') > 1.05 and ro('la direzione di') == 'verso xobj, a 135°', f"{data('q')}, {data('strength')}")

        # --- x_obj trascinato attorno al contenitore
        state('Figura del libro')
        bx = cv.bounding_box(); P = pos(); sx, sy = bx['x'] + P['star'][0], bx['y'] + P['star'][1]
        tx = bx['x'] + P['cR'][0] + 2.18 * R * math.cos(math.radians(-60)); ty = bx['y'] + P['cR'][1] + 2.18 * R * math.sin(math.radians(60))
        pg.mouse.move(sx, sy); pg.mouse.down(); pg.mouse.move((sx + tx) / 2 + 30, (sy + ty) / 2, steps=6); pg.mouse.move(tx, ty, steps=6); pg.mouse.up(); pg.wait_for_timeout(300)
        check('trascinando la stella l’oggetto va a −60°: cambia la direzione, il modulo no', abs(num('th') + 60) < 1.5 and num('q') == 10 and abs(num('norm') - NORM) < 1e-4 and ro('la direzione di') == 'verso xobj, a −60°',
              f"θ = {data('th')}, ‖F(x₀)‖ = {data('norm')}, {ro('la direzione di')}")
        check('uscendo dallo stato notevole il suo pulsante si spegne', btn('Figura del libro').get_attribute('aria-pressed') == 'false')
        P2 = pos(); gb = pg.locator('.ffm-grip').bounding_box()
        check('la maniglia segue la stella', abs(gb['x'] + gb['width'] / 2 - (bx['x'] + P2['star'][0])) < 2 and abs(gb['y'] + gb['height'] / 2 - (bx['y'] + P2['star'][1])) < 2)
        im_fade = shot()
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f15_trascinata.png')
        # le scritte sotto la freccia rossa si attenuano: a −90° la freccia attraversa quelle in basso
        strong = lambda im, y0, y1: count(im[int(y0):int(y1)], GREEN, 40)
        slide('th', 0); im0 = shot(); yB = P['cR'][1] + R + 20
        slide('th', -90); im90 = shot()
        check('le scritte che finiscono sotto la freccia rossa si attenuano', strong(im90, yB, yB + 30) < 0.5 * strong(im0, yB, yB + 30) and strong(im0, yB, yB + 30) > 150, (strong(im0, yB, yB + 30), strong(im90, yB, yB + 30)))
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f15_sotto.png')
        slide('th', 90); im_top = shot()
        check('e così il titolo quando la stella gli passa sopra', strong(im_top, 8, 32) < 0.7 * strong(im0, 8, 32), (strong(im0, 8, 32), strong(im_top, 8, 32)))

        # --- l'animazione della direzione
        slide('th', 0)
        row = pg.locator('.ffm-ctl').nth(1); row.locator('.ffm-plus').click(); pg.wait_for_timeout(150)
        row.locator('.ffm-anim .ffm-btn', has_text='▶').click(); pg.wait_for_timeout(900)
        th_a, n_a = num('th'), num('norm'); pg.wait_for_timeout(500); th_b = num('th')
        row.locator('.ffm-anim .ffm-btn', has_text='❚❚').click(); pg.wait_for_timeout(200); th_c = num('th'); pg.wait_for_timeout(300)
        check('animazione della direzione: l’oggetto gira attorno al contenitore, a modulo fermo; poi si ferma', th_a > 20 and th_b > th_a + 10 and abs(n_a - NORM) < 1e-4 and num('th') == th_c, f'{th_a:.0f}° → {th_b:.0f}° → fermo a {th_c:.0f}°')
        row.locator('.ffm-plus').click()
        # --- l'animazione dell'investimento: sul binario a scala reciproca il cursore va e viene fra i due estremi
        slide('th', 0); slide('q', 930)
        row = pg.locator('.ffm-ctl').nth(0); row.locator('.ffm-plus').click(); pg.wait_for_timeout(150)
        row.locator('.ffm-anim .ffm-btn', has_text='veloce').click(); row.locator('.ffm-anim .ffm-btn', has_text='▶').click()
        seen = []
        for _ in range(16): pg.wait_for_timeout(330); seen.append(num('q'))
        row.locator('.ffm-anim .ffm-btn', has_text='❚❚').click(); pg.wait_for_timeout(150); row.locator('.ffm-plus').click()
        turns = sum(1 for i in range(1, len(seen) - 1) if (seen[i] - seen[i - 1]) * (seen[i + 1] - seen[i]) < 0)
        check('animazione dell’investimento: il cursore va e viene fra il minimo e il massimo', min(seen) >= QMIN - 1e-4 and max(seen) <= QMAX and max(seen) > 9 and min(seen) < 1.2 and turns >= 1, f'da {min(seen):.2f} a {max(seen):.2f}, {turns} inversioni')

        # --- curve di livello, scritte
        state('Figura del libro')
        im_off = shot()
        pg.get_by_label('livelli di τ', exact=True).check(); pg.wait_for_timeout(300)
        im_on = shot(); changed = np.abs(im_on - im_off).sum(axis=2) > 24; lev = int(changed.sum())
        check('«livelli di τ»: compaiono le curve di livello, e il pulsante dello stato resta acceso', lev > 6000 and btn('Figura del libro').get_attribute('aria-pressed') == 'true', lev)
        # attorno a x_obj le curve sono chiuse: partendo dalla stella se ne attraversano parecchie, e la più interna gira tutt'attorno
        # (verso il contenitore la copre la freccia rossa)
        faint = np.abs(im_on - im_off).sum(axis=2) > 9                # le curve sono sottili: di sbieco lasciano pixel molto chiari
        sxy = pos()['star']; at = lambda r, a: bool(faint[int(round(sxy[1] - r * math.sin(a))), int(round(sxy[0] + r * math.cos(a)))])
        crossed = []
        for ang in (60, 110, 140, 220, 250, 300):
            line = [at(r, math.radians(ang)) for r in range(14, 100)]
            crossed.append(sum(1 for i in range(1, len(line)) if line[i] and not line[i - 1]))
        r1 = round(0.337 * R); free = [a for a in np.linspace(0, 2 * math.pi, 72, endpoint=False) if abs(math.degrees(a) - 180) > 20]
        closed = sum(any(at(r1 + dd, a) for dd in range(-3, 4)) for a in free)
        check('attorno a x_obj le curve di livello si chiudono: è la valle', min(crossed) >= 4 and closed >= 0.95 * len(free), f'curve attraversate {crossed}; la più interna è chiusa in {closed} direzioni su {len(free)}')
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f15_livelli.png')
        slide('q', 0); es_on = shot(); pg.get_by_label('livelli di τ', exact=True).uncheck(); pg.wait_for_timeout(300); es_off = shot()
        ch = np.abs(es_on - es_off).sum(axis=2) > 24; P = pos(); yy, xx = np.mgrid[0:ch.shape[0], 0:ch.shape[1]]
        dL, dR = np.hypot(xx - P['cL'][0], yy - P['cL'][1]), np.hypot(xx - P['cR'][0], yy - P['cR'][1])
        inside = (dL < R) | (dR < R); around = ((dL > 1.03 * R) & (dL < 1.18 * R)) | ((dR > 1.03 * R) & (dR < 1.18 * R))      # appena fuori dal bordo, dove non ci sono scritte
        check('nell’Es le curve di livello sono cerchi dentro i due contenitori; fuori la tensione è uniforme e non ce ne sono',
              int((ch & inside).sum()) > 1500 and int((ch & around).sum()) == 0, (int((ch & inside).sum()), int((ch & around).sum())))
        state('Figura del libro')
        im_on = shot(); pg.get_by_label('scritte', exact=True).uncheck(); pg.wait_for_timeout(300); im = shot()
        check('senza le scritte restano i contenitori, le frecce e la stella; il quadro non cambia altezza',
              strong(im_on, 8, 56) > 300 and strong(im, 8, 56) == 0 and count(im[8:56], VIOLET, 40) == 0 and count(im, VIOLET) > 1200 and count(im, RED) > 400 and cv.bounding_box()['height'] == h0,
              (strong(im_on, 8, 56), strong(im, 8, 56)))
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f15_senza_scritte.png')
        pg.get_by_label('scritte', exact=True).check(); pg.wait_for_timeout(200)

        # --- immagine, azzeramento, lingua
        btn('Salva l’immagine ad alta risoluzione').click(); pg.wait_for_timeout(700)
        modal = pg.locator('.ffm-modal'); ok = modal.is_visible()
        if ok:
            w, h = pg.evaluate("() => { const i = document.querySelector('.ffm-modal img'); return [i.naturalWidth, i.naturalHeight]; }")
            bx = cv.bounding_box(); ok = abs(w - 3 * bx['width']) <= 3 and abs(h - 3 * bx['height']) <= 3
            src = pg.evaluate("() => document.querySelector('.ffm-modal img').src.split(',')[1]"); Image.open(io.BytesIO(base64.b64decode(src))).save(f'{out}/f15_esportata.png')
        check('immagine ad alta risoluzione: tre volte il quadro', ok, f'{w} × {h}' if modal.is_visible() else '')
        pg.locator('.ffm-modal .x').click(); pg.wait_for_timeout(200)
        slide('q', 300); slide('th', -120)
        btn('Torna alla figura del libro').click(); pg.wait_for_timeout(1300)
        check('azzeramento: di nuovo la figura del libro', (num('q'), num('th'), num('strength')) == (10, 0, 1))
        pg.locator('.ffm-lang button', has_text='EN').click(); pg.wait_for_timeout(500)
        check('inglese: letture e stati tradotti', ro('the symmetry about the centre') == 'broken: O(4) → Gobj, dim Gobj = 3' and ro('the magnitude') == '1.405 × 0.280 = 0.393' and ro('the direction of') == 'towards xobj, at 0°'
              and btn('Change of object').is_visible(), f"{ro('the symmetry about the centre')} | {ro('the magnitude')} | {ro('the direction of')}")
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f15_en.png')
        check('nessun errore nella console', not logs, logs)
        ctx.close()

        print('TELEFONO (390 px)')
        ctx, pg, logs = open_page(vp=(390, 844), dpr=2, touch=True)
        cv, ro, btn, state, data, num, slide, shot, count, dirs, pos = tools(pg)
        over = pg.evaluate('() => document.documentElement.scrollWidth - window.innerWidth')
        check('la pagina non esce di lato', over <= 0, over)
        clipped = pg.evaluate("() => [...document.querySelectorAll('.ffm-eq, .ffm-ro')].filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > window.innerWidth + 1).length")
        check('nessuna equazione e nessuna lettura è tagliata', clipped == 0, clipped)
        P = pos(); bx = cv.bounding_box()
        check('i due pannelli stanno uno sotto l’altro, e la stella può girare tutt’attorno senza uscire dal quadro',
              data('wide') == '0' and P['cL'][1] < P['cR'][1] - 2 * P['R'] and P['cR'][0] + 2.18 * P['R'] + 9 < bx['width'] and P['cR'][0] - 2.18 * P['R'] - 9 > 0
              and P['cR'][1] + 2.18 * P['R'] + 9 < bx['height'] and P['cR'][1] - 2.18 * P['R'] - 9 > P['cL'][1] + P['R'], P)
        lab = pg.locator('.ffm-ctl .ffm-lab').first
        check('l’etichetta del cursore non è troncata', lab.evaluate('e => e.scrollWidth <= e.clientWidth + 1'))
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f15_telefono.png')
        cv.scroll_into_view_if_needed(); pg.wait_for_timeout(200); bx = cv.bounding_box(); R = P['R']
        sx, sy = bx['x'] + P['star'][0], bx['y'] + P['star'][1]
        tx = bx['x'] + P['cR'][0] + 2.18 * R * math.cos(math.radians(140)); ty = bx['y'] + P['cR'][1] - 2.18 * R * math.sin(math.radians(140))
        pg.mouse.move(sx, sy); pg.mouse.down(); pg.mouse.move(bx['x'] + P['cR'][0] + 1.5 * R, bx['y'] + P['cR'][1] - 1.6 * R, steps=5); pg.mouse.move(tx, ty, steps=6); pg.mouse.up(); pg.wait_for_timeout(300)
        check('la stella si trascina anche qui: l’oggetto va a 140°', abs(num('th') - 140) < 2.5 and abs(num('norm') - NORM) < 1e-4, f"θ = {data('th')}")
        check('la maniglia non lascia scorrere la pagina mentre la si trascina, il resto della figura sì',
              pg.locator('.ffm-grip').evaluate('e => getComputedStyle(e).touchAction') == 'none' and cv.evaluate('e => getComputedStyle(e).touchAction') == 'manipulation')
        slide('q', 0)
        check('al minimo anche qui i due pannelli coincidono', data('found') == '0' and max(off(d, 22.5 * k) for k, d in enumerate(dirs())) <= 0.5)
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f15_telefono_minimo.png')
        check('nessun errore nella console', not logs, logs)
        ctx.close()
        b.close()
finally:
    srv.terminate()
print()
print('TUTTO IN ORDINE' if not bad else f'DA RIVEDERE: {len(bad)} prove fallite')
sys.exit(1 if bad else 0)
