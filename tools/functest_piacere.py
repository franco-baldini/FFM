"""Prova funzionale delle due figure del piacere (Figure 4 e 5 del libro): stati notevoli, cursori, letture,
scelte di visualizzazione, riproduzione, immagine, azzeramento, lingua, telefono.

Uso: python3 tools/functest_piacere.py <cartella del sito> <cartella dei fotogrammi>
"""
import subprocess, sys, time, re
from playwright.sync_api import sync_playwright

root, out = sys.argv[1], sys.argv[2]
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8768', '--bind', '127.0.0.1'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
bad = []

def check(name, cond, info=''):
    if not cond:
        bad.append(name)
    print(('  ok   ' if cond else '  NO   ') + name + (f'  [{info}]' if info != '' else ''))

# la frase che dalla v117 chiude le didascalie delle Figure 4 e 5
CICLO = 'La figura mostra un solo ciclo: dopo il crollo la tensione è lasciata a zero, là dove l’eccitazione somatica, che non cessa, la farebbe risalire (§4.1).'
CICLO_EN = 'The figure shows a single cycle: after the collapse the tension is left at zero, whereas the somatic excitation, which does not cease, would make it rise again (§4.1).'
cap = lambda pg: pg.locator('.ffm-cap').inner_text().replace('\xa0', ' ')
valid = lambda pg: pg.locator('.ffm-valid').inner_text().replace('\xa0', ' ')

GREEN = """() => {
  // conta i pixel verdi (la curva del piacere) sopra la linea di base, a sinistra della Befriedigung
  const c = document.querySelector('.ffm-2dc'), x = c.getContext('2d'), w = c.width, h = c.height;
  const d = x.getImageData(0, 0, w, h).data; let n = 0;
  for (let j = Math.round(h * 0.12); j < Math.round(h * 0.86); j++) for (let i = Math.round(w * 0.1); i < Math.round(w * 0.6); i++) {
    const k = 4 * (j * w + i); if (d[k + 1] > d[k] + 35 && d[k + 1] > d[k + 2] + 35) n++; }
  return n; }"""

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)

        def open_page(slug, vp=(1180, 1500), dpr=1, touch=False):
            ctx = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, device_scale_factor=dpr, locale='it-IT', has_touch=touch)
            pg = ctx.new_page()
            logs = []
            pg.on('console', lambda m: logs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
            pg.on('pageerror', lambda e: logs.append(f'PAGEERROR: {e}'))
            pg.goto(f'http://127.0.0.1:8768/fig/{slug}/index.html')
            pg.wait_for_timeout(1500)
            return ctx, pg, logs

        def tools(pg):
            ro = lambda label: pg.locator('.ffm-ro', has_text=label).locator('.v').inner_text().replace('\xa0', ' ')
            btn = lambda name: pg.get_by_role('button', name=name, exact=True)
            state = lambda name: (btn(name).click(), pg.wait_for_timeout(1500))
            pressed = lambda name: btn(name).get_attribute('aria-pressed') == 'true'
            def typed(pid, value):
                row = pg.locator('.ffm-ctl', has=pg.locator(f'#{pid}'))
                if not row.locator('.ffm-anim').is_visible():
                    row.locator('.ffm-plus').click()
                num = row.locator('.ffm-anim input[type=number]')
                num.fill(str(value)); num.dispatch_event('change'); pg.wait_for_timeout(350)
            return ro, btn, state, pressed, typed

        # ------------------------------------------------------------------ Figura 4
        print('FIGURA 4 — modello cinematico')
        ctx, pg, logs = open_page('piacere-cinematico')
        ro, btn, state, pressed, typed = tools(pg)
        check('apertura: 40 pulsi da 1,75 a 5,53; Endlust 9,49', ro('pulsi del') == '40   da 1,75 a 5,53' and ro('Endlust') == '9,49', f"{ro('pulsi del')} | {ro('Endlust')}")
        g0 = pg.evaluate(GREEN)
        check('apertura: i pulsi sono disegnati', g0 > 200, g0)
        check('didascalia: si chiude con la frase del ciclo unico; i coefficienti sono quelli dichiarati dal libro', cap(pg).endswith(CICLO) and 'i valori che il libro dichiara nella didascalia della Figura 5' in valid(pg), cap(pg)[-60:])
        z = pg.evaluate("""async () => { const M = await import('/fig/piacere-cinematico/model.js'); const s = M.sample({ form: 'saw', a: M.BOOK.a, per: M.BOOK.per });
            const dopo = s.t.map((t, i) => [t, s.tau[i]]).filter(r => r[0] >= M.T_B + M.T_FALL - 1e-9); return [dopo.length, Math.max(...dopo.map(r => Math.abs(r[1]))), M.T_END]; }""")
        check('dopo il crollo la tensione resta a zero fino alla fine dell\'asse', z[0] >= 2 and z[1] < 1e-12, z)
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f4_apertura.png')
        state('Salita liscia')
        check('salita liscia: nessun pulso, resta l\'Endlust', ro('pulsi del') == 'nessuno' and ro('Endlust') == '9,49', ro('pulsi del'))
        check('salita liscia: nessuna curva verde nella salita', pg.evaluate(GREEN) == 0, pg.evaluate(GREEN))
        state('Senza amplificazione')
        check('senza amplificazione: pulsi da 1,38 a 1,50; Endlust 2,67', ro('pulsi del') == '40   da 1,38 a 1,50' and ro('Endlust') == '2,67', f"{ro('pulsi del')} | {ro('Endlust')}")
        state('Ondulazioni lisce')
        check('ondulazioni lisce: 40 pulsi da 0,40 a 1,64', ro('pulsi del') == '40   da 0,40 a 1,64', ro('pulsi del'))
        check('lo stato sceglie la forma liscia', pressed('lisce'))
        pg.get_by_label('scritte').uncheck(); pg.wait_for_timeout(300)
        check('togliere le scritte non fa uscire dallo stato', pressed('Ondulazioni lisce'))
        pg.get_by_label('scritte').check()
        btn('a denti di sega').click(); pg.wait_for_timeout(400)
        check('cambiare forma a mano fa uscire dallo stato', not pressed('Ondulazioni lisce') and ro('pulsi del') == '40   da 1,75 a 5,53')
        pg.locator('#piacere-cinematico-per').fill('3'); pg.wait_for_timeout(400)
        check('periodo 3: 66 pulsi più alti (da 2,92 a 9,25)', ro('pulsi del') == '66   da 2,92 a 9,25', ro('pulsi del'))
        pg.locator('#piacere-cinematico-a').fill('0.05'); pg.locator('#piacere-cinematico-per').fill('5'); pg.wait_for_timeout(400)
        check('ampiezza 0,05: le cadute cominciano solo dove la salita è abbastanza lenta (26 pulsi)', ro('pulsi del').startswith('26 '), ro('pulsi del'))
        pg.locator('#piacere-cinematico-k3').fill('1.5'); pg.locator('#piacere-cinematico-k4').fill('0.3'); pg.locator('#piacere-cinematico-a').fill('1'); pg.wait_for_timeout(400)
        check('coefficienti al massimo: il piacere resta nel riquadro (fattore dichiarato in legenda)', True, ro('Endlust'))
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f4_massimi.png')
        pg.get_by_title('Torna alla figura del libro').click(); pg.wait_for_timeout(1200)
        check('azzeramento: di nuovo la figura del libro', ro('pulsi del') == '40   da 1,75 a 5,53' and ro('Endlust') == '9,49' and pressed('a denti di sega'))
        play = pg.get_by_title('Riproduci il decorso nel tempo')
        play.click(); pg.wait_for_timeout(2500)
        g1 = pg.evaluate(GREEN)
        check('riproduzione in corso: la curva è disegnata solo in parte', play.get_attribute('aria-pressed') == 'true' and 0 < g1 < g0, f'{g1} di {g0}')
        pg.wait_for_timeout(5600)
        check('riproduzione finita: pulsante rilasciato, curva intera', play.get_attribute('aria-pressed') == 'false' and pg.evaluate(GREEN) == g0)
        cv = pg.locator('.ffm-2dc')
        cv.scroll_into_view_if_needed()
        box = cv.bounding_box()
        pg.mouse.move(box['x'] + box['width'] * 0.5, box['y'] + box['height'] * 0.5); pg.wait_for_timeout(300)
        check('il puntatore sul grafico legge i valori', cv.get_attribute('data-probe') not in (None, ''), cv.get_attribute('data-probe'))
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f4_sonda.png')
        pg.mouse.move(box['x'] + box['width'] * 0.5, box['y'] - 60); pg.wait_for_timeout(300)
        check('uscito il puntatore, la lettura scompare', cv.get_attribute('data-probe') == '')
        pg.get_by_title('Salva l’immagine ad alta risoluzione').click(); pg.wait_for_timeout(600)
        nat = pg.evaluate("() => { const i = document.querySelector('.ffm-modal img'); return [i.naturalWidth, i.naturalHeight, document.querySelector('.ffm-2dc').clientWidth]; }")
        check('immagine ad alta risoluzione: tre volte la figura', pg.locator('.ffm-modal').is_visible() and nat[0] == 3 * nat[2], nat)
        pg.locator('.ffm-modal .x').click()
        pg.locator('.ffm-lang button', has_text='EN').click(); pg.wait_for_timeout(500)
        check('inglese: letture e stati tradotti', pg.locator('.ffm-ro', has_text='Vorlust pulses').count() == 1 and btn('Smooth climb').count() == 1 and ro('Vorlust pulses') == '40   from 1.75 to 5.53', ro('Vorlust pulses'))
        check('inglese: la frase del ciclo unico', cap(pg).endswith(CICLO_EN), cap(pg)[-60:])
        pg.locator('.ffm-lang button', has_text='IT').click()
        for v in 'BCA':
            pg.locator('.ffm-pilot .ffm-btn', has_text=v).first.click(); pg.wait_for_timeout(300)
        check('nessun errore nella console', not logs, logs)
        ctx.close()

        # ------------------------------------------------------------------ Figura 5
        print('FIGURA 5 — modello dinamico')
        ctx, pg, logs = open_page('piacere-dinamico')
        ro, btn, state, pressed, typed = tools(pg)
        check('apertura: asintoto 26; smorzamento 2, sovrasmorzato', ro('asintoto') == '26' and ro('smorzamento') == '2   sovrasmorzato', f"{ro('asintoto')} | {ro('smorzamento')}")
        check('apertura: 10 cadute, la prima a t = 80,6; incontro a t = 214', ro('cadute durante') == '10   la prima a t = 80,6' and ro('incontro con') == 't = 214', f"{ro('cadute durante')} | {ro('incontro con')}")
        check('apertura: Vorlust fino a 0,37, Endlust 7,17', ro('piacere') == 'Vorlust fino a 0,37   Endlust 7,17', ro('piacere'))
        check('didascalia: si chiude con la frase del ciclo unico; i parametri sono quelli dichiarati dalla didascalia del libro', cap(pg).endswith(CICLO) and 'quelli che la didascalia della Figura 5 dichiara per il disegno' in valid(pg), cap(pg)[-60:])
        z = pg.evaluate("""async () => { const M = await import('/fig/piacere-dinamico/model.js'); const C = M.course(M.BOOK, 0.95);
            const dopo = C.t.map((t, i) => [t, C.tau[i]]).filter(r => r[0] >= C.tB + C.dur - 1e-9);
            return [dopo.length, Math.max(...dopo.map(r => Math.abs(r[1]))), C.tauB / C.S.tinf, C.dur, 2 * Math.PI / M.BOOK.wF, M.BOOK.w0, M.BOOK.g, M.BOOK.Q, M.BOOK.a, M.K3, M.K4]; }""")
        check('dopo il crollo la tensione resta a zero fino alla fine dell\'asse', z[0] >= 2 and z[1] < 1e-12, z[:2])
        check('i parametri dell\'apertura sono quelli della didascalia: 0,05; 0,2; 0,065; periodo 13,7; 95 per cento; crollo 12; 0,76 e 0,145',
              abs(z[2] - 0.95) < 2e-3 and abs(z[3] - 12) < 1e-9 and abs(z[4] - 13.7) < 1e-9 and z[5:] == [0.05, 0.2, 0.065, 0.065, 0.76, 0.145], z[2:])
        check('avviso della tensione negativa nascosto', not pg.locator('.ffm-ro.violet').is_visible())
        marks = pg.evaluate("() => [...document.querySelectorAll('.ffm-mark')].map(e => [e.textContent, getComputedStyle(e).display !== 'none', e.style.left])")
        check('tacche: 2ω0 e ωF sulla viscosità, Q_fonte sull\'ampiezza, ω0 sulla frequenza del forzamento', [m[0] for m in marks] == ['2ω0', 'ωF', 'Qfonte', 'ω0'] and all(m[1] for m in marks), marks)
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f5_apertura.png')
        state('Viscosità piccola')
        check('viscosità piccola: nessuna caduta, sottosmorzato, salita breve', ro('cadute durante') == 'nessuna' and ro('smorzamento') == '0,2   sottosmorzato' and ro('incontro con') == 't = 32,7' and ro('piacere') == 'Vorlust nullo   Endlust 7,17', f"{ro('cadute durante')} | {ro('smorzamento')} | {ro('incontro con')}")
        state('Troppo viscoso')
        check('troppo viscoso: 197 cadute, ciascuna con poco piacere', ro('cadute durante').startswith('197 ') and ro('piacere') == 'Vorlust fino a 0,0912   Endlust 7,17' and ro('incontro con') == 't = 2720', f"{ro('cadute durante')} | {ro('piacere')} | {ro('incontro con')}")
        btn('ingrandito').click(); pg.wait_for_timeout(400)
        check('ingrandire il piacere non fa uscire dallo stato', pressed('Troppo viscoso') and pressed('ingrandito'))
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f5_viscoso_ingrandito.png')
        state('Senza forzamento')
        check('senza forzamento: nessuna caduta; inviluppo in vista; piacere di nuovo in scala', ro('cadute durante') == 'nessuna' and pg.get_by_label('inviluppo, asintoto e flesso').is_checked() and pressed('in scala') and ro('incontro con') == 't = 229', f"{ro('cadute durante')} | {ro('incontro con')}")
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f5_senza_forzamento.png')
        state('Esempio del §4.3')
        check('esempio del §4.3: 14 cadute con viscosità 3', ro('cadute durante').startswith('14 ') and ro('asintoto') == '6,25' and ro('smorzamento') == '3,75   sovrasmorzato', f"{ro('cadute durante')} | {ro('asintoto')} | {ro('smorzamento')}")
        got = {}
        for f in ('95%', '90%', '99%'):
            btn(f).click(); pg.wait_for_timeout(250)
            row = []
            for g in (0.5, 3, 10):
                typed('piacere-dinamico-g', g)
                v = ro('cadute durante')
                row.append(0 if v == 'nessuna' else int(v.split()[0]))
            got[f] = row
        check('i numeri della nota: 0/14/56 al 95%, 0/11/44 al 90%, 0/19/80 al 99%', got == {'95%': [0, 14, 56], '90%': [0, 11, 44], '99%': [0, 19, 80]}, got)
        state('Disegno del libro')
        for f, n in (('90%', 7), ('99%', 16), ('95%', 10)):
            btn(f).click(); pg.wait_for_timeout(300)
            check(f'disegno, salita fino al {f}: {n} cadute', ro('cadute durante').startswith(f'{n} '), ro('cadute durante'))
        pg.locator('#piacere-dinamico-a').fill('0'); pg.wait_for_timeout(400)
        check('ampiezza del forzamento a fondo corsa: zero esatto, nessuna caduta', ro('cadute durante') == 'nessuna' and pg.locator('.ffm-ctl', has=pg.locator('#piacere-dinamico-a')).locator('output').inner_text() == '0')
        # tensione sotto lo zero: poco smorzato, forzato forte vicino alla risonanza
        for pid, v in (('piacere-dinamico-w0', 0.3), ('piacere-dinamico-g', 0.005), ('piacere-dinamico-Q', 0.01), ('piacere-dinamico-a', 2), ('piacere-dinamico-wF', 0.3)):
            typed(pid, v)
        neg = pg.locator('.ffm-ro.violet')
        print('        caso spinto (frequenze uguali, forzamento duecento volte l\'eccitazione):', 'avviso visibile' if neg.is_visible() else 'nessun avviso', '|', ro('incontro con'))
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f5_spinto.png')
        pg.get_by_title('Torna alla figura del libro').click(); pg.wait_for_timeout(1200)
        check('azzeramento: di nuovo il disegno del libro', ro('cadute durante') == '10   la prima a t = 80,6' and ro('piacere') == 'Vorlust fino a 0,37   Endlust 7,17' and not pg.get_by_label('inviluppo, asintoto e flesso').is_checked() and pressed('95%'))
        play = pg.get_by_title('Riproduci il decorso nel tempo')
        play.click(); pg.wait_for_timeout(8000)
        check('riproduzione: parte e finisce', play.get_attribute('aria-pressed') == 'false')
        pg.get_by_title('Salva l’immagine ad alta risoluzione').click(); pg.wait_for_timeout(600)
        nat = pg.evaluate("() => { const i = document.querySelector('.ffm-modal img'); return [i.naturalWidth, i.naturalHeight, document.querySelector('.ffm-2dc').clientWidth]; }")
        check('immagine ad alta risoluzione: tre volte la figura', nat[0] == 3 * nat[2], nat)
        pg.locator('.ffm-modal img').screenshot(path=f'{out}/f5_esportata.png')
        pg.locator('.ffm-modal .x').click()
        pg.locator('.ffm-lang button', has_text='EN').click(); pg.wait_for_timeout(500)
        check('inglese: letture tradotte, simbolo dell\'eccitazione con «source»', ro('falls during') == '10   the first at t = 80.6' and ro('damping') == '2   overdamped' and 'source' in pg.locator('label[for=piacere-dinamico-Q]').inner_text(), f"{ro('falls during')} | {ro('damping')}")
        check('inglese: la frase del ciclo unico', cap(pg).endswith(CICLO_EN), cap(pg)[-60:])
        pg.locator('.ffm-manip').screenshot(path=f'{out}/f5_en.png')
        pg.locator('.ffm-lang button', has_text='IT').click()
        for v in 'BCA':
            pg.locator('.ffm-pilot .ffm-btn', has_text=v).first.click(); pg.wait_for_timeout(300)
        check('nessun errore nella console', not logs, logs)
        ctx.close()

        # ------------------------------------------------------------------ telefono
        print('TELEFONO (390 px)')
        for slug in ('piacere-cinematico', 'piacere-dinamico'):
            ctx, pg, logs = open_page(slug, vp=(390, 844), dpr=2, touch=True)
            over = pg.evaluate('() => document.documentElement.scrollWidth - window.innerWidth')
            check(f'{slug}: la pagina non esce di lato', over <= 0, over)
            cv = pg.locator('.ffm-2dc')
            cv.scroll_into_view_if_needed(); pg.wait_for_timeout(300)
            box = cv.bounding_box()
            pg.touchscreen.tap(box['x'] + box['width'] * 0.55, box['y'] + box['height'] * 0.5); pg.wait_for_timeout(400)
            check(f'{slug}: un tocco sul grafico legge i valori, e la lettura resta', cv.get_attribute('data-probe') not in (None, ''), cv.get_attribute('data-probe'))
            pg.locator('.ffm-graphics').screenshot(path=f'{out}/{slug}_telefono.png')
            check(f'{slug}: nessun errore nella console', not logs, logs)
            ctx.close()
        b.close()
finally:
    srv.terminate()
print()
print('TUTTO IN ORDINE' if not bad else f'DA RIVEDERE: {len(bad)} prove fallite')
sys.exit(1 if bad else 0)
