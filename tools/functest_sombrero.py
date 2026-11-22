"""Prova funzionale della figura del sombrero: comandi, stati, piastra, lingua, immagine, azzeramento."""
import subprocess, sys, time, re
from playwright.sync_api import sync_playwright
root, out = sys.argv[1], sys.argv[2]
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8767', '--bind', '127.0.0.1'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
ok = True
def check(name, cond, info=''):
    global ok
    ok = ok and bool(cond)
    print(('  ok   ' if cond else '  NO   ') + name + (f'  [{info}]' if info != '' else ''))
num = lambda s: float(re.sub(r'[^0-9,.\-−∞]', '', s).replace('−', '-').replace(',', '.')) if re.search(r'\d', s) else None
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        ctx = b.new_context(viewport={'width': 1180, 'height': 1500}, locale='it-IT')
        pg = ctx.new_page()
        logs = []
        pg.on('console', lambda m: logs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        pg.on('pageerror', lambda e: logs.append(f'PAGEERROR: {e}'))
        pg.goto('http://127.0.0.1:8767/fig/sombrero/index.html')
        pg.wait_for_timeout(3000)
        ro = lambda i: pg.locator('.ffm-ro .v').nth(i).inner_text()
        vis = lambda sel: pg.locator(sel).is_visible()
        eqvis = lambda: [e.is_visible() for e in pg.locator('.ffm-eqs > .ffm-eq:not(.ffm-ro)').all()]
        slider = pg.locator('#sombrero-q')
        btn = lambda name: pg.get_by_role('button', name=name, exact=True)

        print('Apertura')
        check('eccedenza 0,67', abs(num(ro(0)) - 0.67) < 1e-9, ro(0))
        check('intervallo 1,49', abs(num(ro(1)) - 1.49) < 1e-9, ro(1))
        check('ΔV = 0,000', num(ro(2)) == 0, ro(2))
        check('lavoro viscoso 0 w', ro(3).startswith('0'), ro(3))
        check('riga della veglia visibile, quella del sonno no', eqvis()[3] and not eqvis()[4], eqvis())
        check('flusso fermo', btn('❚❚ fermo').get_attribute('aria-pressed') == 'true')

        print('Scorre')
        btn('▶ scorre').click()
        pg.wait_for_timeout(4000)
        n1 = num(ro(3))
        check('i passi si contano', n1 and n1 >= 5, ro(3))
        check('ΔV resta 0,000 mentre scorre', num(ro(2)) == 0, ro(2))
        btn('❚❚ fermo').click()
        pg.wait_for_timeout(600)
        n2 = num(ro(3)); pg.wait_for_timeout(1200); n3 = num(ro(3))
        check('fermo: nessun passo in più', n2 == n3, f'{n2} {n3}')

        print('Cursore sotto la soglia e di nuovo sopra')
        slider.fill('0.6'); pg.wait_for_timeout(1300)
        check('sotto la soglia: riga del sonno', eqvis()[4] and not eqvis()[3], eqvis())
        check('intervallo e ΔV senza valore', ro(1) == '—' and ro(2) == '—', f'{ro(1)} {ro(2)}')
        check('piastra spenta', pg.locator('.ffm-pad').get_attribute('aria-disabled') == 'true')
        slider.fill('1'); pg.wait_for_timeout(900)
        check('alla soglia: intervallo infinito, selezione presente', ro(1) == '∞' and eqvis()[3], ro(1))
        slider.fill('2'); pg.wait_for_timeout(900)
        check('sopra: intervallo 1,00', abs(num(ro(1)) - 1.0) < 1e-9, ro(1))
        check('nuova veglia: lavoro azzerato', ro(3).startswith('0'), ro(3))

        print('Piastra: lungo la valle e fuori')
        box = pg.locator('.ffm-pad').bounding_box()
        cx, cy, R = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2, box['width'] / 2
        # punto sulla valle (raggio 1 su 1,6) a 30 gradi
        import math
        vx, vy = cx + R * (1 / 1.6) * math.cos(math.radians(30)), cy - R * (1 / 1.6) * math.sin(math.radians(30))
        pg.mouse.move(vx, vy); pg.mouse.down(); pg.wait_for_timeout(300)
        dv_valley = num(ro(2))
        pg.mouse.up(); pg.wait_for_timeout(1200)
        check('sulla valle ΔV ≈ 0 e resta dove lo si lascia', dv_valley is not None and dv_valley < 0.01, f'{ro(2)}  {pg.locator(".ffm-padside output").inner_text()}')
        ox, oy = cx + R * (1.38 / 1.6) * math.cos(math.radians(30)), cy - R * (1.38 / 1.6) * math.sin(math.radians(30))
        pg.mouse.move(vx, vy); pg.mouse.down(); pg.mouse.move(ox, oy, steps=6); pg.wait_for_timeout(400)
        dv_out = num(ro(2))
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f_piastra_fuori.png')
        check('verso l’esterno ΔV cresce', dv_out is not None and dv_out > 0.2, ro(2))
        pg.mouse.up(); pg.wait_for_timeout(2200)
        check('rilasciato torna nella valle', num(ro(2)) < 0.002, ro(2))
        # verso il cocuzzolo
        pg.mouse.move(cx + 6, cy - 3); pg.mouse.down(); pg.wait_for_timeout(300)
        dv_top = num(ro(2))
        check('vicino al cocuzzolo ΔV ≈ 1', dv_top is not None and abs(dv_top - 1) < 0.08, ro(2))
        pg.mouse.up(); pg.wait_for_timeout(4500)
        check('dal cocuzzolo rotola nella valle', num(ro(2)) < 0.002, ro(2))

        print('Stati notevoli')
        btn('Addormentamento').click(); pg.wait_for_timeout(2500)
        d = pg.locator('.ffm-ro.violet .v').all()
        vv = [x.inner_text() for x in d if x.is_visible()]
        check('discesa: letture di δ e dei campionamenti che restano', len(vv) == 2 and all(num(x) is not None for x in vv), vv)
        if len(vv) == 2:
            check('restano = 1/(2δ)', abs(num(vv[1]) - 1 / (2 * num(vv[0]))) / num(vv[1]) < 0.06, f'{vv}')
        pg.wait_for_timeout(11000)
        check('dopo la discesa: sonno', eqvis()[4] and abs(float(slider.input_value()) - 0.25) < 1e-9, slider.input_value())
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f_sonno.png')
        btn('Risveglio').click(); pg.wait_for_timeout(2500)
        check('risveglio: atterra a 1,67 e campiona', abs(float(slider.input_value()) - 1.67) < 1e-9 and num(ro(3)) >= 1, f'{slider.input_value()} {ro(3)}')

        print('Lingua, immagine, azzeramento')
        pg.locator('.ffm-lang button', has_text='EN').click(); pg.wait_for_timeout(700)
        check('inglese: titoli e stati tradotti', pg.get_by_role('button', name='Falling asleep', exact=True).is_visible() and 'flow of consciousness' in pg.locator('.ffm-title').inner_text())
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f_en.png')
        pg.locator('.ffm-lang button', has_text='IT').click(); pg.wait_for_timeout(500)
        pg.locator('.ffm-tools button[title^="Salva"]').click(); pg.wait_for_timeout(2500)
        t = pg.locator('.ffm-modal .t').inner_text()
        m = re.search(r'\((\d+) × (\d+) px\)', t)
        check('immagine ad alta risoluzione', m and int(m.group(1)) >= 3000, t)
        src = pg.locator('.ffm-modal img').get_attribute('src')
        import base64
        open(f'{out}/f_export.png', 'wb').write(base64.b64decode(src.split(',')[1]))
        pg.locator('.ffm-modal .x').click()
        pg.locator('.ffm-tools button[title^="Torna"]').click(); pg.wait_for_timeout(2200)
        check('azzeramento: figura del libro', abs(float(slider.input_value()) - 1.67) < 1e-9 and ro(3).startswith('0') and btn('❚❚ fermo').get_attribute('aria-pressed') == 'true', f'{slider.input_value()} {ro(3)}')
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f_reset.png')
        print('messaggi della console:', logs or 'nessuno')
        check('nessun errore in console', not logs)
        b.close()
finally:
    srv.terminate()
print('ESITO:', 'tutto bene' if ok else 'da rivedere')
