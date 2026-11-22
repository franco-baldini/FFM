"""Fotogrammi di controllo delle pagine (Playwright + Chrome headless con WebGL software).

Uso: python3 tools/shot.py <cartella del sito> <cartella dei fotogrammi>
Serve il sito su 127.0.0.1:8765, apre la tavola a 1280 px e a 390 px, registra errori della console,
fotografa le figure, prova uno stato notevole e le varianti.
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
            if name == 'desk':
                pg.locator('#sombrero .ffm-manip').screenshot(path=f'{out}/s_A.png')
                pg.locator('#angoscia .ffm-manip').screenshot(path=f'{out}/a_A.png')
                pg.get_by_role('button', name='Bacini discreti').click()
                pg.wait_for_timeout(1800)
                pg.locator('#sombrero .ffm-manip').screenshot(path=f'{out}/s_A_disc.png')
                pg.get_by_role('button', name='Segnale d’angoscia').click()
                pg.wait_for_timeout(1600)
                pg.locator('#angoscia .ffm-manip').screenshot(path=f'{out}/a_A_sig.png')
                for v in ['B', 'C']:
                    pg.locator('.ffm-pilot .ffm-btn', has_text=v).first.click()
                    pg.wait_for_timeout(900)
                    pg.locator('#sombrero .ffm-graphics').screenshot(path=f'{out}/s_{v}.png')
                    pg.locator('#angoscia .ffm-graphics').screenshot(path=f'{out}/a_{v}.png')
                pg.locator('.ffm-lang button', has_text='EN').click()
                pg.wait_for_timeout(700)
                pg.locator('#angoscia .ffm-manip').screenshot(path=f'{out}/a_C_en.png')
            print(name, 'messaggi:', logs or 'nessuno')
            ctx.close()
        b.close()
finally:
    srv.terminate()
