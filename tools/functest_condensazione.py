"""Prova funzionale della figura «condensazione» (Figura 14 del libro): apertura, stati notevoli, co-percezioni
aggiunte con due clic, la traccia nuova, immagine, azzeramento, lingua, telefono.

Uso: python3 tools/functest_condensazione.py <cartella del sito> <cartella dei fotogrammi>
"""
import base64, io, json, subprocess, sys, time
from PIL import Image
from playwright.sync_api import sync_playwright

root, out = sys.argv[1], sys.argv[2]
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8774', '--bind', '127.0.0.1'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
bad = []
def check(name, cond, info=''):
    if not cond: bad.append(name)
    print(('  ok   ' if cond else '  NO   ') + name + (f'  [{info}]' if info != '' else ''))
BOOK = 'ab,ac,ad,ax,ay,bc,bd,bx,by,cd,cx,cy,dx,dy'

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        def open_page(vp=(1180, 1400), dpr=1, touch=False):
            ctx = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, device_scale_factor=dpr, locale='it-IT', has_touch=touch)
            pg = ctx.new_page(); logs = []
            pg.on('console', lambda m: logs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
            pg.on('pageerror', lambda e: logs.append(f'PAGEERROR: {e}'))
            pg.goto('http://127.0.0.1:8774/fig/condensazione/index.html'); pg.wait_for_timeout(1500)
            return ctx, pg, logs
        def tools(pg):
            cv = pg.locator('.ffm-2dc')
            def ro(label):
                e = pg.locator('.ffm-ro', has_text=label).first
                return e.locator('.v').inner_text().replace('\xa0', ' ').replace(' ', ' ').strip() if e.is_visible() else None
            btn = lambda name: pg.get_by_role('button', name=name, exact=True)
            state = lambda name, wait=1500: (btn(name).click(), pg.wait_for_timeout(wait))
            data = lambda k: cv.get_attribute(f'data-{k}')
            def click(n, wait=350, touch=False):
                cv.scroll_into_view_if_needed(); bx = cv.bounding_box(); x, y = json.loads(data('pos'))[n]
                (pg.touchscreen.tap if touch else pg.mouse.click)(bx['x'] + x, bx['y'] + y); pg.wait_for_timeout(wait)
            return cv, ro, btn, state, data, click

        print('FIGURA 14 — condensazione')
        ctx, pg, logs = open_page()
        cv, ro, btn, state, data, click = tools(pg)
        check('apertura: il grafo è quello della figura del libro, x ≡ y, fuse nel terzo pannello',
              data('edges') == BOOK and (data('cond'), data('why'), data('sep'), data('f')) == ('1', 'cond', '0', '1') and data('classes') == 'xy a b c d', f"{data('edges')} | {data('classes')} | f = {data('f')}")
        check('apertura: stesso vicinato, non contigue, inseparabili, condensabili, cinque figure manifeste da sei tracce',
              ro('i vicinati') == 'N(x) = {a, b, c, d}, N(y) = {a, b, c, d}' and ro('le due tracce') == 'x ≁ y: non contigue' and ro('aperti disgiunti') == 'nessuno'
              and ro('condensabili') == 'sì: x ≡ y' and ro('figure manifeste') == '5, da 6 tracce', f"{ro('i vicinati')} | {ro('le due tracce')} | {ro('aperti disgiunti')} | {ro('condensabili')} | {ro('figure manifeste')}")
        im = Image.open(io.BytesIO(cv.screenshot())).convert('RGB')
        px = [im.getpixel((i, j)) for j in range(0, im.height, 2) for i in range(0, im.width, 2)]
        blue = sum(1 for r, g, b2 in px if abs(r - 49) < 14 and abs(g - 130) < 14 and abs(b2 - 186) < 14); red = sum(1 for r, g, b2 in px if abs(r - 202) < 14 and abs(g - 57) < 14 and abs(b2 - 57) < 14)
        fill = sum(1 for r, g, b2 in px if (r, g, b2) == (227, 240, 250)); dark = sum(1 for r, g, b2 in px if abs(r - 38) < 8 and abs(g - 50) < 8 and abs(b2 - 56) < 8)
        check('apertura: x, y, i vicini e il disco dell’aperto U sono disegnati', blue > 300 and red > 250 and fill > 8000 and dark > 1500, (blue, red, fill, dark))
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f14_apertura.png')
        h_on = cv.bounding_box()['height']
        pg.get_by_label('scritte', exact=True).uncheck(); pg.wait_for_timeout(300)
        h_off = cv.bounding_box()['height']
        check('senza le scritte il quadro si accorcia', h_off < h_on - 40, f'{h_on:.0f} → {h_off:.0f}')
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f14_senza_scritte.png')
        pg.get_by_label('scritte', exact=True).check(); pg.wait_for_timeout(300)

        state('Una co-percezione nuova')
        check('una co-percezione nuova (e contigua a x): vicinati diversi, la classe si spezza, restano inseparabili; sette figure da sette tracce',
              data('edges') == BOOK.replace('dy', 'dy,ex') and (data('cond'), data('why'), data('sep'), data('f')) == ('0', 'diff', '0', '0') and data('classes') == 'x y a b c d e'
              and ro('i vicinati') == 'N(x) = {a, b, c, d, e}, N(y) = {a, b, c, d}' and ro('condensabili') == 'no: vicinati diversi' and ro('aperti disgiunti') == 'nessuno' and ro('figure manifeste') == '7, da 7 tracce',
              f"{data('edges')} | {ro('i vicinati')} | {ro('condensabili')} | {ro('figure manifeste')}")
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f14_nuova.png')
        click('y'); pend = data('pend'); click('e', 900)
        check('legata e anche a y con due clic: i vicinati tornano a coincidere, x ≡ y di nuovo, e si rifondono', pend == 'y' and (data('cond'), data('f')) == ('1', '1') and data('classes') == 'xy a b c d e'
              and ro('i vicinati') == 'N(x) = {a, b, c, d, e}, N(y) = {a, b, c, d, e}' and ro('figure manifeste') == '6, da 7 tracce', f"{pend} | {data('classes')} | f = {data('f')} | {ro('figure manifeste')}")
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f14_riacquistata.png')

        state('Una scena con entrambe')
        check('una scena con entrambe: x ∼ y, contigue, il corollario le esclude', data('edges') == BOOK.replace('dy', 'dy,xy') and (data('cond'), data('why'), data('sep'), data('f')) == ('0', 'contig', '0', '0')
              and ro('le due tracce') == 'x ∼ y: contigue' and ro('condensabili') == 'no: sono contigue' and ro('figure manifeste') == '6, da 6 tracce', f"{data('edges')} | {ro('le due tracce')} | {ro('condensabili')}")
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f14_insieme.png')

        state('Tracce isolate')
        check('tracce isolate: vicinato vuoto, non condensabili, separate da aperti disgiunti', data('edges') == 'ab,ac,ad,bc,bd,cd' and (data('cond'), data('why'), data('sep')) == ('0', 'empty', '1')
              and ro('i vicinati') == 'N(x) = ∅, N(y) = ∅' and ro('condensabili') == 'no: il vicinato è vuoto' and ro('aperti disgiunti') == 'sì', f"{ro('i vicinati')} | {ro('condensabili')} | {ro('aperti disgiunti')}")
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f14_isolate.png')
        click('x'); click('a', 800)
        check('da lì, x legata ad a: x entra nella componente dei vicini, y resta isolata e separabile', data('edges') == 'ab,ac,ad,ax,bc,bd,cd' and (data('why'), data('sep')) == ('diff', '1') and ro('i vicinati') == 'N(x) = {a}, N(y) = ∅', f"{data('edges')} | {ro('i vicinati')}")
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f14_isolate_xa.png')
        click('y'); click('a', 800)
        check('e y legata alla stessa a: stesso vicinato {a}, non vuoto: di nuovo condensabili', (data('cond'), data('sep'), data('f')) == ('1', '0', '1') and ro('i vicinati') == 'N(x) = {a}, N(y) = {a}' and ro('condensabili') == 'sì: x ≡ y', f"{ro('i vicinati')} | {ro('condensabili')} | f = {data('f')}")

        state('Figura del libro')
        click('a'); ghost = data('ghost'); click('b', 400)
        hint = pg.locator('.ffm-hint').inner_text()
        check('due tracce già contigue: non si aggiunge nulla, e la figura lo dice', ghost == '1' and data('edges') == BOOK and 'già contigue' in hint, f'{ghost} | {hint}')
        click('x'); click('x', 300)
        check('un secondo clic sulla stessa traccia annulla la scelta', data('pend') == '' and data('edges') == BOOK)
        click('x'); g1 = data('ghost'); click('e', 900)
        check('x e poi la traccia nuova e: la co-percezione si aggiunge, e la coppia non è più condensabile', g1 == '1' and data('edges') == BOOK.replace('dy', 'dy,ex') and (data('cond'), data('f')) == ('0', '0') and data('ghost') == '0', f"{data('edges')} | f = {data('f')}")
        click('x'); click('y', 900)
        check('x e poi y: ora sono anche contigue', data('edges') == BOOK.replace('dy', 'dy,ex,xy') and ro('le due tracce') == 'x ∼ y: contigue' and ro('condensabili') == 'no: sono contigue', f"{data('edges')} | {ro('condensabili')}")
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f14_clic.png')

        btn('Salva l’immagine ad alta risoluzione').click(); pg.wait_for_timeout(700)
        size = pg.evaluate("() => { const i = document.querySelector('.ffm-modal img'); return i ? [i.naturalWidth, i.naturalHeight] : null; }")
        cw = pg.evaluate("() => document.querySelector('.ffm-2dc').clientWidth")
        check('immagine: tre volte la risoluzione del quadro', bool(size) and size[0] == cw * 3, f'{size}, quadro largo {cw}')
        if size:
            src = pg.evaluate("() => document.querySelector('.ffm-modal img').src.split(',')[1]"); Image.open(io.BytesIO(base64.b64decode(src))).save(f'{out}/f14_esportata.png')
        pg.locator('.ffm-modal .x').click(); pg.wait_for_timeout(200)

        btn('Torna alla figura del libro').click(); pg.wait_for_timeout(1300)
        check('azzeramento: di nuovo la figura del libro', data('edges') == BOOK and (data('cond'), data('f'), data('pend')) == ('1', '1', ''), f"{data('edges')} | f = {data('f')}")
        pg.locator('.ffm-lang button', has_text='EN').click(); pg.wait_for_timeout(500)
        check('inglese: letture tradotte', ro('the two traces') == 'x ≁ y: not contiguous' and ro('condensable') == 'yes: x ≡ y' and ro('manifest figures') == '5, from 6 traces', f"{ro('the two traces')} | {ro('condensable')} | {ro('manifest figures')}")
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f14_en.png')
        check('nessun errore nella console', not logs, logs)
        ctx.close()

        print('TELEFONO (390 px)')
        ctx, pg, logs = open_page(vp=(390, 844), dpr=2, touch=True)
        cv, ro, btn, state, data, click = tools(pg)
        over = pg.evaluate('() => document.documentElement.scrollWidth - window.innerWidth')
        check('la pagina non esce di lato', over <= 0, over)
        clipped = pg.evaluate("() => [...document.querySelectorAll('.ffm-eq, .ffm-ro')].filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > window.innerWidth + 1).length")
        check('nessuna equazione e nessuna lettura è tagliata', clipped == 0, clipped)
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f14_telefono.png')
        click('x', 350, touch=True); click('e', 900, touch=True)
        check('due tocchi, x e poi la traccia nuova: la classe si spezza', data('edges') == BOOK.replace('dy', 'dy,ex') and data('cond') == '0' and ro('condensabili') == 'no: vicinati diversi', f"{data('edges')} | {ro('condensabili')}")
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f14_telefono_nuova.png')
        check('nessun errore nella console', not logs, logs)
        ctx.close()
        b.close()
finally:
    srv.terminate()
print()
print('TUTTO IN ORDINE' if not bad else f'DA RIVEDERE: {len(bad)} prove fallite')
sys.exit(1 if bad else 0)
