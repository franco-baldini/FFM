"""Prova funzionale della figura «metrica-conforme» (Figura 11 del libro): apertura, stati notevoli, cursori,
mappa da trascinare, viste, passaggio dallo spazio piatto a quello deformato, immagine, azzeramento, lingua,
varianti, telefono.

Uso: python3 tools/functest_metrica.py <cartella del sito> <cartella dei fotogrammi>
"""
import io, subprocess, sys, time
from PIL import Image
from playwright.sync_api import sync_playwright

root, out = sys.argv[1], sys.argv[2]
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8769', '--bind', '127.0.0.1'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
bad = []

def check(name, cond, info=''):
    if not cond:
        bad.append(name)
    print(('  ok   ' if cond else '  NO   ') + name + (f'  [{info}]' if info != '' else ''))

def ink(png):
    """Quanti pixel del quadro hanno il rosso del percorso, il blu scuro dei nodi, un colore qualsiasi."""
    im = Image.open(io.BytesIO(png)).convert('RGB'); px = im.load(); w, h = im.size
    red = navy = any_ = 0
    for j in range(0, h, 2):
        for i in range(0, w, 2):
            r, g, b = px[i, j]
            if r > 150 and g < 90 and b < 90: red += 1
            if r < 70 and g < 80 and 40 < b < 110 and b > r: navy += 1
            if min(r, g, b) < 235: any_ += 1
    return red, navy, any_

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)

        def open_page(vp=(1180, 1500), dpr=1, touch=False):
            ctx = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, device_scale_factor=dpr, locale='it-IT', has_touch=touch)
            pg = ctx.new_page()
            logs = []
            pg.on('console', lambda m: logs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
            pg.on('pageerror', lambda e: logs.append(f'PAGEERROR: {e}'))
            pg.goto('http://127.0.0.1:8769/fig/metrica-conforme/index.html')
            pg.wait_for_timeout(1700)
            return ctx, pg, logs

        def tools(pg):
            ro = lambda label: pg.locator('.ffm-ro', has_text=label).first.locator('.v').inner_text().replace('\xa0', ' ').replace(' ', '').strip()
            btn = lambda name: pg.get_by_role('button', name=name, exact=True)
            state = lambda name, wait=1500: (btn(name).click(), pg.wait_for_timeout(wait))
            pressed = lambda name: btn(name).get_attribute('aria-pressed') == 'true'
            def typed(pid, value):
                row = pg.locator('.ffm-ctl', has=pg.locator(f'#metrica-conforme-{pid}'))
                if not row.locator('.ffm-anim').is_visible():
                    row.locator('.ffm-plus').click()
                num = row.locator('.ffm-anim input[type=number]')
                num.fill(str(value)); num.dispatch_event('change'); pg.wait_for_timeout(400)
            return ro, btn, state, pressed, typed

        print('FIGURA 11 — metrica conforme')
        ctx, pg, logs = open_page()
        ro, btn, state, pressed, typed = tools(pg)
        costs = lambda: (ro('nello spazio piatto'), ro('nello spazio deformato'), pg.locator('.ffm-ro').nth(2).locator('.v').inner_text().strip())
        view = pg.locator('.ffm-3d')
        check('apertura: il percorso rosso costa 6,0 nello spazio piatto e 3,1 in quello deformato, come a stampa', costs() == ('6,0', '3,1', '0,51'), costs())
        check('apertura: elemento di lunghezza da 0,27 a 1', ro('elemento di lunghezza') == 'da 0,27 a 1', ro('elemento di lunghezza'))
        red, navy, any_ = ink(view.screenshot())
        check('apertura: la superficie, la rete e il percorso rosso sono disegnati', red > 300 and navy > 150 and any_ > 20000, (red, navy, any_))
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f11_apertura.png')
        pad = pg.locator('.ffm-pad')
        check('apertura: la zona investita sta in (0,8; −0,9)', pg.locator('.ffm-padside output').inner_text() == '(0,8; −0,9)', pg.locator('.ffm-padside output').inner_text())

        state('Spazio piatto')
        check('spazio piatto: i due costi coincidono, 6,0', costs() == ('6,0', '6,0', '1,0') and ro('elemento di lunghezza') == '= 1', f"{costs()} | {ro('elemento di lunghezza')}")
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f11_piatto.png')
        state('Spazio deformato', 400)
        mid = costs()[1]
        pg.wait_for_timeout(2900)
        check('da piatto a deformato la superficie si incava per gradi, fino a 3,1', mid not in ('6,0', '3,1') and costs() == ('6,0', '3,1', '0,51'), f'a metà {mid}, alla fine {costs()}')

        state('Investimento raddoppiato')
        check('investimento raddoppiato: il costo si dimezza, 1,5; il piano di riferimento è in vista', costs() == ('6,0', '1,5', '0,26') and pg.get_by_label('spazio piatto di riferimento').is_checked()
              and pg.locator('#metrica-conforme-lam').locator('xpath=ancestor::*[contains(@class,"ffm-ctl")]').locator('.ffm-val').inner_text() == '2', costs())
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f11_raddoppiato.png')

        state('Una gola sul cammino')
        check('gola: la distanza vale nove volte quella piatta; investimento ai due capi; la mappa non si trascina', costs() == ('6,0', '54,3', '9,0') and pressed('ai due capi del percorso')
              and pad.get_attribute('aria-disabled') == 'true' and ro('elemento di lunghezza') == 'da 0,1 a 10', f"{costs()} | {ro('elemento di lunghezza')}")
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f11_gola.png')

        state('Investimento fuori dal cammino')
        check('investimento fuori dal cammino: 5,8 contro 6,0', costs() == ('6,0', '5,8', '0,96') and pressed('in una zona') and pg.locator('.ffm-padside output').inner_text() == '(2,6; 2,1)',
              f"{costs()} | {pg.locator('.ffm-padside output').inner_text()}")

        # cursori
        state('Spazio deformato')
        typed('lam', 4)
        check('λ = 4: le distanze si riducono a un quarto, 0,77', costs()[1:] == ('0,77', '0,13'), costs())
        typed('lam', 1); typed('qa', 1)
        check('Q alto = 1 con fondo 1: lo spazio torna piatto', costs() == ('6,0', '6,0', '1,0'), costs())
        typed('qa', 3.7); typed('qb', 0.5)
        v_qb = costs()[1]
        typed('qb', 1); typed('s', 3)
        v_s = costs()[1]
        check('fondo più basso: il percorso costa di più; zona più larga: costa di meno', float(v_qb.replace(',', '.')) > 3.1 and float(v_s.replace(',', '.')) < 3.1, f'fondo 0,5: {v_qb}; larghezza 3: {v_s}')
        typed('s', 1.2)
        check('i cursori riportati ai valori del libro ridanno 3,1', costs() == ('6,0', '3,1', '0,51'), costs())

        # la mappa: si trascina la zona investita
        pad.scroll_into_view_if_needed()
        bx = pad.bounding_box()
        at = lambda x, y: (bx['x'] + (x + 3) / 6 * bx['width'], bx['y'] + (3 - y) / 6 * bx['height'])
        pg.mouse.move(*at(0.8, -0.9)); pg.mouse.down(); pg.mouse.move(*at(-1.0, 1.0), steps=6); pg.mouse.move(*at(-2.4, 2.9), steps=6); pg.mouse.up(); pg.wait_for_timeout(400)
        txt = pg.locator('.ffm-padside output').inner_text()
        check('la zona trascinata oltre il bordo si ferma al bordo della sezione', txt == '(−2,4; 2,5)', txt)
        pg.mouse.click(*at(-0.94, 0.4)); pg.wait_for_timeout(400)
        on_path = costs()[1]
        check('la zona portata sul percorso rosso ne abbassa il costo', pg.locator('.ffm-padside output').inner_text() == '(−0,9; 0,4)' and float(on_path.replace(',', '.')) < 3.1, f"{pg.locator('.ffm-padside output').inner_text()} | {on_path}")
        pad.focus(); pg.keyboard.press('ArrowRight'); pg.keyboard.press('ArrowDown'); pg.wait_for_timeout(300)
        check('la zona si sposta anche con le frecce della tastiera', pg.locator('.ffm-padside output').inner_text() == '(−0,8; 0,3)', pg.locator('.ffm-padside output').inner_text())

        # viste e passaggio animato
        before = view.screenshot()
        btn('Vista dall’alto').click(); pg.wait_for_timeout(700)
        top = view.screenshot()
        check('vista dall’alto: il quadro cambia', top != before)
        Image.open(io.BytesIO(top)).save(f'{out}/f11_alto.png')
        pg.locator('.ffm-3d canvas').first.dblclick(); pg.wait_for_timeout(500)
        btn('Rotazione automatica').click(); pg.wait_for_timeout(250)
        a1 = view.screenshot(); pg.wait_for_timeout(700); a2 = view.screenshot()
        check('rotazione automatica: il quadro gira, e si ferma', a1 != a2 and pressed('Rotazione automatica'))
        btn('Rotazione automatica').click(); pg.wait_for_timeout(300)
        btn('Dallo spazio piatto a quello deformato').click(); pg.wait_for_timeout(150)
        start = costs()[1]
        pg.wait_for_timeout(3100)
        check('il pulsante di avvio rifà il passaggio dallo spazio piatto a quello deformato', start.startswith(('6,0', '5,9', '5,8')) and costs() == ('6,0', '3,1', '0,51') and pressed('Spazio deformato'), f'inizio {start}, fine {costs()}')

        # immagine ad alta risoluzione
        pg.locator('.ffm-3d canvas').first.dblclick(); pg.wait_for_timeout(500)
        btn('Salva l’immagine ad alta risoluzione').click(); pg.wait_for_timeout(900)
        size = pg.evaluate("() => { const i = document.querySelector('.ffm-modal img'); return i ? [i.naturalWidth, i.naturalHeight, i.src.length] : null; }")
        cw = pg.evaluate("() => document.querySelector('.ffm-3d').clientWidth")
        check('immagine: tre volte la risoluzione del quadro, con il costo del percorso scritto sotto', bool(size) and size[0] == cw * 3 and size[2] > 50000, f'{size}, quadro largo {cw}')
        if size:
            data = pg.evaluate("() => document.querySelector('.ffm-modal img').src.split(',')[1]")
            import base64
            im = Image.open(io.BytesIO(base64.b64decode(data))).convert('RGB'); im.save(f'{out}/f11_esportata.png')
            strip = im.crop((0, im.height - 34 * 3, im.width, im.height)).convert('L'); dark = sum(strip.histogram()[:100])
            check('immagine: la riga del costo è scritta', dark > 400, dark)
        pg.locator('.ffm-modal .x').click(); pg.wait_for_timeout(200)

        # azzeramento
        state('Una gola sul cammino')
        btn('Torna alla figura del libro').click(); pg.wait_for_timeout(1300)
        check('azzeramento: di nuovo la figura del libro', costs() == ('6,0', '3,1', '0,51') and pressed('in una zona') and not pg.get_by_label('spazio piatto di riferimento').is_checked()
              and pg.locator('.ffm-padside output').inner_text() == '(0,8; −0,9)', costs())

        # inglese e varianti
        pg.locator('.ffm-lang button', has_text='EN').click(); pg.wait_for_timeout(500)
        en = pg.locator('.ffm-ro', has_text='in flat space').first.locator('.v').inner_text().strip()
        check('inglese: letture e nomi tradotti', en == '6.0' and 'high' in pg.locator('label[for=metrica-conforme-qa]').inner_text() and ro('length element') == 'from 0.27 to 1', f"{en} | {pg.locator('label[for=metrica-conforme-qa]').inner_text()} | {ro('length element')}")
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f11_en.png')
        pg.locator('.ffm-lang button', has_text='IT').click()
        for v in 'BCA':
            pg.locator('.ffm-pilot .ffm-btn', has_text=v).first.click(); pg.wait_for_timeout(500)
            if v == 'C':
                pg.locator('.ffm-manip').screenshot(path=f'{out}/f11_C.png')
                r2, n2, _ = ink(view.screenshot())
                check('variante C: la superficie va dal giallo al rosso, come nel libro', r2 > red * 2, (r2, red))
        check('nessun errore nella console', not logs, logs)
        ctx.close()

        print('TELEFONO (390 px)')
        ctx, pg, logs = open_page(vp=(390, 844), dpr=2, touch=True)
        ro, btn, state, pressed, typed = tools(pg)
        over = pg.evaluate('() => document.documentElement.scrollWidth - window.innerWidth')
        check('la pagina non esce di lato', over <= 0, over)
        clipped = pg.evaluate("() => [...document.querySelectorAll('.ffm-ro')].filter(e => e.scrollWidth > e.clientWidth + 1).length")
        check('nessuna lettura è tagliata', clipped == 0, clipped)
        pad = pg.locator('.ffm-pad'); pad.scroll_into_view_if_needed(); pg.wait_for_timeout(300)
        bx = pad.bounding_box()
        pg.touchscreen.tap(bx['x'] + (2.6 + 3) / 6 * bx['width'], bx['y'] + (3 - 2.1) / 6 * bx['height']); pg.wait_for_timeout(500)
        v = ro('nello spazio deformato')
        check('un tocco sulla mappa sposta la zona investita', v == '5,8', v)
        view = pg.locator('.ffm-3d'); view.scroll_into_view_if_needed(); pg.wait_for_timeout(500)
        red, navy, any_ = ink(view.screenshot())
        check('il quadro a tre dimensioni è disegnato', red > 150 and navy > 80 and any_ > 15000, (red, navy, any_))
        pg.locator('.ffm-graphics').screenshot(path=f'{out}/f11_telefono.png')
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f11_telefono_tutto.png')
        check('nessun errore nella console', not logs, logs)
        ctx.close()
        b.close()
finally:
    srv.terminate()
print()
print('TUTTO IN ORDINE' if not bad else f'DA RIVEDERE: {len(bad)} prove fallite')
sys.exit(1 if bad else 0)
