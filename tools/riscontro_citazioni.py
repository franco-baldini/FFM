# -*- coding: utf-8 -*-
"""Riscontro sul manoscritto dei passi citati: tutti i passi fra caporali nei testi italiani delle pagine sono
cercati alla lettera nel manoscritto (le stesse parole nello stesso ordine, a meno di punteggiatura, marcatori e
formule). Quelli che non si trovano sono elencati: devono essere soltanto i nomi propri della pagina (stati,
pulsanti, titoli di sezione), mai passi del libro.

Uso: pandoc manoscritto.docx -t markdown --wrap=none -o manoscritto.md
     python3 tools/riscontro_citazioni.py <cartella del sito> manoscritto.md
"""
import glob, os, re, sys

SITE, MD = sys.argv[1], sys.argv[2]
md = open(MD, encoding='utf-8').read().replace('’', "'").lower()
# i nomi che le pagine mettono fra caporali e che non vengono dal libro
PROPRI = {'Una spinta uguale', 'Catena e triangolo', 'mette o toglie un arco', 'Una gola sul cammino', 'Ingrandito',
          'Che cosa la figura non disegna'}
tot = found = bad = 0
for f in sorted(glob.glob(SITE + '/fig/*/figure.js')) + [SITE + '/index.html']:
    js = open(f, encoding='utf-8').read()
    its = re.findall(r"\bit: `((?:[^`\\]|\\.)*)`", js, flags=re.S) + re.findall(r"\bit: '((?:[^'\\]|\\.)*)'", js, flags=re.S)
    seen, miss = [], []
    for t in its:
        for q in re.findall(r'«([^»]+)»', t):
            if q in seen:
                continue
            seen.append(q)
            plain = re.sub(r'<i>τ</i>\(<i>x</i>\)', ' § ', q)                # τ(x): nel manoscritto è una formula
            plain = re.sub(r'\$\{[^}]+\}', ' § ', plain)                      # i simboli composti dalla pagina
            plain = re.sub(r'<[^>]+>', ' ', plain).replace('’', "'").lower()
            words = re.findall(r"[a-zà-ù']+|§", plain)
            if not words:
                continue
            rx = r'[^a-zà-ù]{0,40}'.join(r'.{0,40}?' if w == '§' else re.escape(w) for w in words)
            if not re.search(rx, md, flags=re.S):
                miss.append(q)
    tot += len(seen)
    found += len(seen) - len(miss)
    print('%-38s passi fra caporali: %2d; nel manoscritto alla lettera: %2d' % (os.path.relpath(f, SITE), len(seen), len(seen) - len(miss)))
    for q in miss:
        proprio = q in PROPRI
        bad += 0 if proprio else 1
        print('      %s «%s»' % ('nome della pagina:' if proprio else 'NON NEL LIBRO:   ', q[:150]))
print('in tutto: %d passi, %d nel manoscritto alla lettera, %d nomi delle pagine' % (tot, found, tot - found - bad))
print('TUTTO IN ORDINE' if not bad else 'DA RIVEDERE: %d passi non trovati' % bad)
sys.exit(1 if bad else 0)
