# -*- coding: utf-8 -*-
"""Prova funzionale della figura dell'angoscia (Figura 7 del libro): apertura, testi in italiano e in inglese,
la condizione doppia del §4.5 fatta con i cursori (durata al minimo, quantità sotto la soglia a tensione ferma,
la stessa quantità immessa dall'Io mentre la tensione sale), telefono.

Uso: python3 tools/functest_angoscia.py <cartella del sito> <cartella dei fotogrammi>
"""
import subprocess, sys, time, os
from playwright.sync_api import sync_playwright
root, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
PORT = '8771'
srv = subprocess.Popen([sys.executable, '-m', 'http.server', PORT, '--bind', '127.0.0.1'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
bad = []
def check(name, cond, info=''):
    if not cond: bad.append(name)
    print(('  ok   ' if cond else '  NO   ') + name + (f'  [{info}]' if info != '' else ''))
num = lambda s: float(s.split()[0].replace(',', '.').replace('−', '-'))
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        def open_page(slug, vp=(1180, 1700), lang='it-IT', touch=False, dpr=1):
            ctx = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, locale=lang, has_touch=touch, device_scale_factor=dpr)
            pg = ctx.new_page(); logs = []
            pg.on('console', lambda m: logs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
            pg.on('pageerror', lambda e: logs.append(f'PAGEERROR: {e}'))
            pg.goto(f'http://127.0.0.1:{PORT}/fig/{slug}/index.html'); pg.wait_for_timeout(1600)
            return ctx, pg, logs
        txt = lambda pg, sel: pg.locator(sel).inner_text().replace('\xa0', ' ')
        def set_lang(pg, code):
            pg.evaluate("c => { const b = [...document.querySelectorAll('button, a')].find(x => x.textContent.trim().toUpperCase() === c); if (b) b.click(); }", code)
            pg.wait_for_timeout(500)

        print('angoscia')
        ctx, pg, logs = open_page('angoscia')
        cap = txt(pg, '.ffm-cap'); val = txt(pg, '.ffm-valid'); obs = pg.locator('.ffm-text ul li').all_inner_texts()
        check('didascalia: «purché la quantità basti», nell’ordine del libro', 'ma il tempo in cui lo è; purché la quantità basti: accorciando il tempo la derivata non cresce senza fine' in cap)
        check('didascalia: l’immissione aggiunge la quantità e non di più; a tensione ferma, e dove la tensione sta già salendo', 'sotto il tempo di legame 1/γ l’immissione le aggiunge la quantità stessa e non di più. A tensione ferma, dunque, una quantità minore della soglia non basta in nessun tempo; dove la tensione sta già salendo ne basta meno: al limite, quanto alla derivata manca per toccare la soglia. La stessa quantità in un tempo breve porta la derivata sopra la soglia' in cap)
        check('che cosa osservare: cinque voci, la seconda è la condizione doppia, la terza il caso in cui la tensione sta già salendo', len(obs) == 5 and 'È la condizione doppia di Freud: un incremento forte e un lasso di tempo breve.' in obs[1] and 'Dove la tensione sale ne basta meno' in obs[2], str(len(obs)))
        check('didascalia: «l’Io immette una piccola quantità», com’era', 'l’Io immette una piccola quantità nel più breve tempo possibile e la derivata supera la soglia per un istante.' in cap)
        check('validità: il valore limite e il pavimento', 'Il valore limite Q/γ esiste soltanto nel regime sovrasmorzato' in val and 'ha per pavimento il prodotto della frequenza naturale per il valore critico (§4.5)' in val)
        ro = lambda label: pg.locator('.ffm-ro', has_text=label).first.locator('.v').inner_text().replace('\xa0', ' ')
        r0 = ro('picco')
        check('all’apertura il picco è 1,83 = 3,7 × soglia', r0.startswith('1,83') and '3,7' in r0, r0)
        # la voce nuova: durata al minimo, poi quantità sotto la soglia
        res = pg.evaluate("""async () => {
            const M = await import('/fig/angoscia/model.js');
            const pk = (q, T, g) => M.metrics(M.simulate({ src: 'exc', prof: 'rect', q, T, g }, 14), 0.5).peak;
            return { minT: pk(5.4, 0.2, 3), smallQ: pk(0.4, 0.2, 3), lim: 0.4 / 0.2 / 3 }; }""")
        check('durata al minimo (0,2): il picco cresce ma resta sotto la quantità 5,4', 1.83 < res['minT'] < 5.4, f"{res['minT']:.3f}")
        check('quantità 0,4 sotto la soglia 0,5, durata al minimo: la derivata non la supera, benché il valore limite sia più alto', res['smallQ'] < 0.4 < 0.5 < res['lim'], f"picco {res['smallQ']:.3f}; valore limite {res['lim']:.3f}")
        # con i cursori veri: T al minimo e q al minimo
        def slide(sym_id, value):
            return pg.evaluate("""([id, v]) => { const inp = [...document.querySelectorAll('.ffm-manip input[type=range]')];
                const el = inp.find(e => (e.dataset.id || e.id || e.name || '').endsWith(id)) || null;
                if (!el) return inp.map(e => e.dataset.id || e.id || e.name || '?');
                el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return 'ok'; }""", [sym_id, value])
        a = slide('T', 0.2); pg.wait_for_timeout(400)
        if a != 'ok': print('     cursori:', a)
        r1 = ro('picco'); 
        check('cursore T al minimo: il picco letto è 4,06', a == 'ok' and r1.startswith('4,06'), r1)
        a = slide('q', 0.4); pg.wait_for_timeout(400)
        r2 = ro('picco'); ab = ro('sopra soglia per')
        check('cursore q a 0,4: il picco letto è 0,30 e il tempo sopra soglia è zero', a == 'ok' and r2.startswith('0,30') and num(ab) == 0, f'{r2} · {ab}')
        pg.screenshot(path=f'{out}/angoscia_q_sotto_soglia.png', full_page=True)
        # la stessa quantità, ma dall'Io: l'impulso arriva mentre la tensione sta già salendo
        pg.locator('.ffm-manip .ffm-setter .ffm-btn', has_text='dall’Io (segnale)').click(); pg.wait_for_timeout(600)
        r3 = ro('picco'); ab = ro('sopra soglia per')
        check('afflusso dall’Io con q = 0,4: la derivata supera la soglia (0,57), benché la quantità sia minore', r3.startswith('0,57') and num(ab) > 0, f'{r3} · {ab}')
        pg.screenshot(path=f'{out}/angoscia_segnale_q_sotto_soglia.png', full_page=True)
        pg.locator('.ffm-manip .ffm-setter .ffm-btn', has_text='dall’eccitazione').click(); pg.wait_for_timeout(400)
        set_lang(pg, 'EN')
        cap = txt(pg, '.ffm-cap'); obs = pg.locator('.ffm-text ul li').all_inner_texts(); val = txt(pg, '.ffm-valid')
        check('inglese: didascalia', 'provided the quantity suffices: shortening the time does not make the derivative grow without end' in cap and 'what is let in adds its own quantity to it and no more. When the tension is steady, therefore, a quantity smaller than the threshold is not enough, however short the time; where the tension is already rising, less is enough: in the limit, what the derivative still lacks to reach the threshold.' in cap)
        check('inglese: che cosa osservare', len(obs) == 5 and 'Freud’s double condition: a strong increase and a short lapse of time.' in obs[1] and 'with the tension steady' in obs[1] and 'Where the tension is rising less is enough' in obs[2])
        check('inglese: validità', 'The limit value Q/γ exists only in the overdamped regime' in val and 'has as its floor' in val)
        check('nessun errore in console', not logs, '; '.join(logs)[:200])
        ctx.close()
        # telefono
        ctx, pg, logs = open_page('angoscia', vp=(390, 844), touch=True, dpr=2)
        w = pg.evaluate('() => [document.documentElement.scrollWidth, window.innerWidth]')
        check('telefono: nessuno scorrimento orizzontale', w[0] <= w[1] + 1, str(w))
        pg.screenshot(path=f'{out}/angoscia_telefono.png', full_page=True)
        check('telefono: nessun errore in console', not logs, '; '.join(logs)[:200])
        ctx.close()
        b.close()
finally:
    srv.terminate()
print('\nTUTTO IN ORDINE' if not bad else f'\nDA RIVEDERE: {len(bad)}: ' + '; '.join(bad))
sys.exit(1 if bad else 0)
