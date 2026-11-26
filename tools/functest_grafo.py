"""Prova funzionale della figura «grafo-contiguita» (Figura 13 del libro): apertura, stati notevoli, scelta delle
tracce, archi tolti e messi, crescita dell'aperto, immagine, azzeramento, lingua, telefono.

Uso: python3 tools/functest_grafo.py <cartella del sito> <cartella dei fotogrammi>
"""
import base64, io, json, subprocess, sys, time
from PIL import Image
from playwright.sync_api import sync_playwright

root, out = sys.argv[1], sys.argv[2]
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8773', '--bind', '127.0.0.1'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
bad = []
def check(name, cond, info=''):
    if not cond: bad.append(name)
    print(('  ok   ' if cond else '  NO   ') + name + (f'  [{info}]' if info != '' else ''))

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        def open_page(vp=(1180, 1400), dpr=1, touch=False):
            ctx = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, device_scale_factor=dpr, locale='it-IT', has_touch=touch)
            pg = ctx.new_page(); logs = []
            pg.on('console', lambda m: logs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
            pg.on('pageerror', lambda e: logs.append(f'PAGEERROR: {e}'))
            pg.goto('http://127.0.0.1:8773/fig/grafo-contiguita/index.html'); pg.wait_for_timeout(1500)
            return ctx, pg, logs
        def tools(pg):
            cv = pg.locator('.ffm-2dc')
            def ro(label):
                e = pg.locator('.ffm-ro', has_text=label).first
                return e.locator('.v').inner_text().replace('\xa0', ' ').replace(' ', ' ').strip() if e.is_visible() else None
            btn = lambda name: pg.get_by_role('button', name=name, exact=True)
            state = lambda name, wait=1500: (btn(name).click(), pg.wait_for_timeout(wait))
            data = lambda k: cv.get_attribute(f'data-{k}')
            def click(n, wait=350):
                cv.scroll_into_view_if_needed(); bx = cv.bounding_box(); x, y = json.loads(data('pos'))[n]
                pg.mouse.click(bx['x'] + x, bx['y'] + y); pg.wait_for_timeout(wait)
            return cv, ro, btn, state, data, click

        print('FIGURA 13 — grafo di contiguità')
        ctx, pg, logs = open_page()
        cv, ro, btn, state, data, click = tools(pg)
        check('apertura: x = a, y = b; la zona rossa è il vicinato chiuso N[a], la blu N[b], come nella stampa', (data('x'), data('y'), data('k')) == ('a', 'b', '1') and data('edges') == 'ab,ac,ad,bc,be,ce,cf,dg,dh'
              and (data('red'), data('blue')) == ('abcd', 'abce'), f"{data('red')} | {data('blue')}")
        check('apertura: a e b contigue, nessun aperto le separa, distanza uno, una sola componente',
              ro('le due tracce') == 'a ∼ b: contigue' and ro('aperti disgiunti') == 'nessuno' and ro('distanza di cammino') == '1' and ro('stesso vicinato') == 'no'
              and ro('la topologia') == 'non-Hausdorff · 1 componente' and ro('intorno minimo aperto') == 'di a: {a, b, c, d, e, f, g, h}',
              f"{ro('le due tracce')} | {ro('aperti disgiunti')} | {ro('distanza di cammino')} | {ro('la topologia')} | {ro('intorno minimo aperto')}")
        im = Image.open(io.BytesIO(cv.screenshot())).convert('RGB'); px = [im.getpixel((i, j)) for j in range(0, im.height, 1) for i in range(0, im.width, 1)]
        red = sum(1 for r, g, b2 in px if r > 180 and g < 80 and b2 < 80); blue = sum(1 for r, g, b2 in px if r < 60 and 80 < g < 130 and b2 > 170); dark = sum(1 for r, g, b2 in px if r < 60 and g < 70 and b2 < 80)
        check('apertura: nodi, zona rossa e zona blu sono disegnati', red > 400 and blue > 300 and dark > 3000, (red, blue, dark))
        check('apertura: i due riquadri di testo della figura a stampa ci sono (la regola degli aperti e l’inseparabilità di a e b)', data('boxes') == '2', data('boxes'))
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f13_apertura.png')
        h_on = cv.bounding_box()['height']
        pg.get_by_label('scritte', exact=True).uncheck(); pg.wait_for_timeout(300)
        h_off = cv.bounding_box()['height']
        check('senza le scritte i riquadri spariscono e il quadro si accorcia', data('boxes') == '0' and h_off < h_on - 40, f'{h_on:.0f} → {h_off:.0f}')
        pg.get_by_label('scritte', exact=True).check(); pg.wait_for_timeout(300)

        state('L’intorno minimo aperto', 600)
        k_mid = float(data('k')); pg.wait_for_timeout(3600)
        check('l’intorno minimo aperto: da g la zona cresce per quattro passi fino all’intera componente', 0 < k_mid < 4 and (data('x'), data('y'), data('k')) == ('g', '', '4')
              and ro('intorno minimo aperto') == 'di g: {a, b, c, d, e, f, g, h}' and ro('le due tracce') is None, f"a metà {k_mid}, alla fine {data('k')}")
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f13_aperto.png')

        state('Non-transitività')
        check('non-transitività: a e e non contigue, a distanza due, inseparabili; il riquadro rosso, che vale per le tracce contigue, non c’è', ro('le due tracce') == 'a ≁ e: non contigue' and ro('distanza di cammino') == '2'
              and ro('aperti disgiunti') == 'nessuno' and data('boxes') == '1', f"{ro('le due tracce')} | {ro('distanza di cammino')} | riquadri {data('boxes')}")
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f13_nontransitiva.png')

        state('Il primo arco')
        check('il primo arco: sette componenti, a e b inseparabili', ro('la topologia') == 'non-Hausdorff · 7 componenti' and ro('aperti disgiunti') == 'nessuno', ro('la topologia'))
        btn('mette o toglie un arco').click(); pg.wait_for_timeout(200)
        pos = json.loads(data('pos')); bx = cv.bounding_box()
        pg.mouse.click(bx['x'] + (pos['a'][0] + pos['b'][0]) / 2, bx['y'] + (pos['a'][1] + pos['b'][1]) / 2); pg.wait_for_timeout(400)
        check('tolto il primo arco con un clic: la topologia è discreta, di Hausdorff, e a e b si separano', data('edges') == '' and ro('la topologia') == 'discreta, di Hausdorff · 8 componenti' and ro('aperti disgiunti') == 'sì'
              and ro('distanza di cammino') == '∞', f"{data('edges')!r} | {ro('la topologia')} | {ro('aperti disgiunti')}")
        click('g'); click('h')
        check('due clic su due tracce mettono l’arco fra loro', data('edges') == 'gh' and ro('la topologia') == 'non-Hausdorff · 7 componenti', data('edges'))
        click('g'); click('h')
        check('e altri due lo tolgono', data('edges') == '', data('edges'))

        state('Due componenti')
        check('due componenti: d e a sono separate da aperti disgiunti, la distanza è infinita', ro('aperti disgiunti') == 'sì' and ro('distanza di cammino') == '∞' and ro('la topologia') == 'non-Hausdorff · 2 componenti'
              and ro('intorno minimo aperto') == 'di d: {d, g, h}' and btn('sceglie le tracce').get_attribute('aria-pressed') == 'true', f"{ro('aperti disgiunti')} | {ro('distanza di cammino')} | {ro('intorno minimo aperto')}")
        check('due componenti: le due zone, cresciute, sono le due componenti, disgiunte', (data('red'), data('blue')) == ('dgh', 'abcef'), f"{data('red')} | {data('blue')}")
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f13_due.png')

        state('Catena e triangolo')
        check('catena e triangolo: g e a hanno lo stesso vicinato, e non sono contigue', ro('stesso vicinato') == 'sì: N(g) = N(a) = {d}' and ro('le due tracce') == 'g ≁ a: non contigue'
              and (data('red'), data('blue')) == ('dg', 'ad') and ro('la topologia') == 'non-Hausdorff · 4 componenti', f"{ro('stesso vicinato')} | {data('red')} | {data('blue')} | {ro('la topologia')}")
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f13_catena.png')
        click('b', 900); click('c', 1500)
        check('nel triangolo b e c sono contigue e non condensabili; le due zone, cresciute, coincidono', (data('x'), data('y')) == ('b', 'c') and ro('stesso vicinato') == 'no' and ro('le due tracce') == 'b ∼ c: contigue'
              and ro('intorno minimo aperto') == 'di b: {b, c, e}' and (data('red'), data('blue')) == ('bce', 'bce'), f"{ro('intorno minimo aperto')} | {data('red')} | {data('blue')}")
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f13_triangolo.png')

        state('Figura del libro')
        click('f', 250)
        k0 = float(data('k')); pg.wait_for_timeout(2600)
        check('un clic su una traccia la sceglie come x e fa ripartire la zona rossa da lei', k0 < 1 and (data('x'), data('y'), data('k')) == ('f', '', '4'), f'subito {k0}, poi {data("k")}')
        click('g', 200)
        k2 = float(data('k')); pg.wait_for_timeout(2700)
        check('un secondo clic sceglie y, e le due zone ripartono insieme: g e f, a distanza quattro, non hanno aperti che le separino', k2 < 1 and (data('x'), data('y')) == ('f', 'g') and ro('distanza di cammino') == '4'
              and ro('aperti disgiunti') == 'nessuno' and (data('red'), data('blue')) == ('abcdefgh', 'abcdefgh'), f"subito {k2}; {data('red')} | {data('blue')}")
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f13_lontane.png')
        btn('Fa crescere ciò che ogni aperto di x, e di y, deve contenere').click(); pg.wait_for_timeout(200)
        k1 = float(data('k')); pg.wait_for_timeout(2700)
        check('il pulsante di avvio rifà la crescita', k1 < 1 and data('k') == '4', f'{k1} → {data("k")}')

        btn('Salva l’immagine ad alta risoluzione').click(); pg.wait_for_timeout(700)
        size = pg.evaluate("() => { const i = document.querySelector('.ffm-modal img'); return i ? [i.naturalWidth, i.naturalHeight] : null; }")
        cw = pg.evaluate("() => document.querySelector('.ffm-2dc').clientWidth")
        check('immagine: tre volte la risoluzione del quadro', bool(size) and size[0] == cw * 3, f'{size}, quadro largo {cw}')
        if size:
            src = pg.evaluate("() => document.querySelector('.ffm-modal img').src.split(',')[1]"); Image.open(io.BytesIO(base64.b64decode(src))).save(f'{out}/f13_esportata.png')
        pg.locator('.ffm-modal .x').click(); pg.wait_for_timeout(200)

        btn('Torna alla figura del libro').click(); pg.wait_for_timeout(1300)
        check('azzeramento: di nuovo la figura del libro', (data('x'), data('y'), data('k')) == ('a', 'b', '1') and data('edges') == 'ab,ac,ad,bc,be,ce,cf,dg,dh')
        pg.locator('.ffm-lang button', has_text='EN').click(); pg.wait_for_timeout(500)
        check('inglese: letture tradotte', ro('the two traces') == 'a ∼ b: contiguous' and ro('the topology') == 'non-Hausdorff · 1 component', f"{ro('the two traces')} | {ro('the topology')}")
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f13_en.png')
        check('nessun errore nella console', not logs, logs)
        ctx.close()

        print('TELEFONO (390 px)')
        ctx, pg, logs = open_page(vp=(390, 844), dpr=2, touch=True)
        cv, ro, btn, state, data, click = tools(pg)
        over = pg.evaluate('() => document.documentElement.scrollWidth - window.innerWidth')
        check('la pagina non esce di lato', over <= 0, over)
        clipped = pg.evaluate("() => [...document.querySelectorAll('.ffm-eq, .ffm-ro')].filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > window.innerWidth + 1).length")
        check('nessuna equazione e nessuna lettura è tagliata', clipped == 0, clipped)
        cv.scroll_into_view_if_needed(); pg.wait_for_timeout(300)
        bx = cv.bounding_box(); x, y = json.loads(data('pos'))['h']
        pg.touchscreen.tap(bx['x'] + x, bx['y'] + y); pg.wait_for_timeout(2600)
        check('un tocco su una traccia la sceglie, e la zona rossa cresce da lei', (data('x'), data('y')) == ('h', '') and data('k') == '4', f"{data('x')} {data('k')}")
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f13_telefono.png')
        check('nessun errore nella console', not logs, logs)
        ctx.close()
        b.close()
finally:
    srv.terminate()
print()
print('TUTTO IN ORDINE' if not bad else f'DA RIVEDERE: {len(bad)} prove fallite')
sys.exit(1 if bad else 0)
