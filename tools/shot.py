"""Fotogrammi di controllo delle pagine (Playwright + Chrome headless con WebGL software).

Uso: python3 tools/shot.py <cartella del sito> <cartella dei fotogrammi>
Serve il sito su 127.0.0.1:8765, apre la tavola a 1280 px e a 390 px, registra errori della console,
fotografa le figure, prova gli stati notevoli e le varianti.
"""
import subprocess, sys, time
from playwright.sync_api import sync_playwright

root, out = sys.argv[1], sys.argv[2]
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765', '--bind', '127.0.0.1'], cwd=root,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        for name, vp, dpr in [('desk', {'width': 1280, 'height': 900}, 1), ('phone', {'width': 390, 'height': 844}, 2)]:
            ctx = b.new_context(viewport=vp, device_scale_factor=dpr, locale='it-IT')
            pg = ctx.new_page()
            logs = []
            pg.on('console', lambda m: logs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
            pg.on('pageerror', lambda e: logs.append(f'PAGEERROR: {e}'))
            pg.goto('http://127.0.0.1:8765/index.html')
            pg.wait_for_timeout(4000)
            pg.screenshot(path=f'{out}/{name}_full.png', full_page=True)
            som = pg.locator('#sombrero .ffm-manip')
            som.screenshot(path=f'{out}/s_{name}_apertura.png')
            for slug, tag in (('piacere-cinematico', 'k'), ('piacere-dinamico', 'd'), ('metrica-conforme', 'm'), ('grafo-contiguita', 'g'), ('condensazione', 'c'), ('pressione-vettore', 'p'), ('valli-secondarie', 'v'), ('attrazione-fissazione', 'f')):
                pg.locator(f'#{slug} .ffm-manip').screenshot(path=f'{out}/{tag}_{name}_apertura.png')
            if name == 'desk':
                pg.locator('#angoscia .ffm-manip').screenshot(path=f'{out}/a_A.png')
                for label, wait, tag in [('Veglia attenta', 5000, 'veglia'), ('Attenzione diffusa', 9000, 'diffusa'),
                                         ('Addormentamento', 7000, 'addorm_a'), (None, 5500, 'addorm_b'),
                                         ('Risveglio', 4500, 'risveglio'), ('Sonno', 3000, 'sonno'),
                                         ('Spostamento radiale', 1500, 'radiale_a'), (None, 2500, 'radiale_b')]:
                    if label:
                        pg.locator('#sombrero').get_by_role('button', name=label, exact=True).click()
                    pg.wait_for_timeout(wait)
                    som.screenshot(path=f'{out}/s_{tag}.png')
                pg.get_by_role('button', name='Segnale d’angoscia').click()
                pg.wait_for_timeout(1600)
                pg.locator('#angoscia .ffm-manip').screenshot(path=f'{out}/a_A_sig.png')
                for v in ['B', 'C']:
                    pg.locator('.ffm-pilot .ffm-btn', has_text=v).first.click()
                    pg.wait_for_timeout(900)
                    pg.locator('#sombrero .ffm-graphics').screenshot(path=f'{out}/s_{v}.png')
                    pg.locator('#angoscia .ffm-graphics').screenshot(path=f'{out}/a_{v}.png')
                    pg.locator('#piacere-cinematico .ffm-graphics').screenshot(path=f'{out}/k_{v}.png')
                    pg.locator('#piacere-dinamico .ffm-graphics').screenshot(path=f'{out}/d_{v}.png')
                    pg.locator('#metrica-conforme .ffm-graphics').screenshot(path=f'{out}/m_{v}.png')
                pg.locator('.ffm-lang button', has_text='EN').click()
                pg.wait_for_timeout(700)
                som.screenshot(path=f'{out}/s_C_en.png')
            else:
                pg.locator('#sombrero').get_by_role('button', name='Attenzione diffusa', exact=True).click()
                pg.wait_for_timeout(6000)
                pg.locator('#sombrero').screenshot(path=f'{out}/s_phone_diffusa.png')
            print(name, 'messaggi:', logs or 'nessuno')
            ctx.close()
        b.close()
finally:
    srv.terminate()
