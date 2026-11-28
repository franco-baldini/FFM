# -*- coding: utf-8 -*-
"""Riscontro sul manoscritto delle didascalie: la didascalia italiana di ogni pagina è messa accanto a quella del
libro. Per le Figure 13–17 la pagina deve contenere per intero la didascalia del libro, parola per parola e
nell'ordine; per le altre (4, 5, 7, 11, 23 e 37), che la adattano, lo script dice quanta parte coincide e, con
«dettaglio», dove no.

Uso: pandoc manoscritto.docx -t markdown --wrap=none -o manoscritto.md
     python3 tools/riscontro_didascalie.py <cartella del sito> manoscritto.md [dettaglio]
"""
import difflib, html, re, sys

SITE, MD = sys.argv[1], sys.argv[2]
DET = len(sys.argv) > 3
lines = open(MD, encoding='utf-8').read().split('\n')
book = {}
for i, l in enumerate(lines):
    m = re.match(r'Figura (\d+) (?:--|–|-) ', l)
    if m and int(m.group(1)) not in book:
        j = i + 1
        while j < len(lines) and not lines[j].strip():
            j += 1
        book[int(m.group(1))] = lines[j]
FIG = {'piacere-cinematico': [4], 'piacere-dinamico': [5], 'angoscia': [7], 'metrica-conforme': [11], 'grafo-contiguita': [13],
       'condensazione': [14], 'pressione-vettore': [15], 'valli-secondarie': [16], 'attrazione-fissazione': [17], 'sombrero': [23, 37]}
INTERE = {13, 14, 15, 16, 17}
WORD = r"[a-zà-ùA-ZÀ-Ù’]+|§[A0-9.]+|\d+(?:,\d+)?"


def parole_pagina(s):
    s = re.sub(r'\$\{FLAT\[v\]\.it\}', ' (azzurro chiaro)', s)            # il colore della superficie, scritto dalla variante
    s = re.sub(r'\$\{[^}]*\}', ' ', s)                                    # i simboli composti dalla pagina
    s = re.sub(r'<sub>.*?</sub>|<sup>.*?</sup>', ' ', s)
    s = re.sub(r'<b>F</b>', ' ', s)
    s = re.sub(r'<i>[^<]{1,4}</i>', ' ', s)                               # τ, Q, γ, x: nel manoscritto sono formule
    s = html.unescape(re.sub(r'<[^>]+>', ' ', s)).replace("'", '’')
    return re.findall(WORD, s.replace('→ ∞', ' '))


def parole_libro(s):
    s = re.sub(r'\$[^$]*\$', ' ', s)                                      # le formule
    s = re.sub(r'[\U0001D400-\U0001D7FF]', ' ', s)                        # i simboli in alfabeto matematico
    s = s.replace('\\[', '[').replace('\\]', ']').replace("'", '’').replace('*', '')
    return re.findall(WORD, s)


bad = 0
for slug, nums in FIG.items():
    js = open('%s/fig/%s/figure.js' % (SITE, slug), encoding='utf-8').read()
    m = re.search(r"caption:[^\n]*\n?\s*it: ([`'])((?:(?!\1)[^\\]|\\.)*)\1", js, flags=re.S)
    A = parole_pagina(m.group(2)) if m else []
    B = [w for n in nums for w in parole_libro(book.get(n, ''))]
    sm = difflib.SequenceMatcher(None, A, B, autojunk=False)
    ops = sm.get_opcodes()
    same = sum(i2 - i1 for tag, i1, i2, j1, j2 in ops if tag == 'equal')
    intera = same == len(B)
    stretta = bool(set(nums) & INTERE)
    if stretta and not intera:
        bad += 1
    print('%-22s Figura %-6s pagina %3d parole, libro %3d, comuni %3d  %s' % (
        slug, ' e '.join(map(str, nums)), len(A), len(B), same,
        ('contiene per intero la didascalia del libro' if intera else 'NON CONTIENE PER INTERO LA DIDASCALIA DEL LIBRO') if stretta
        else 'adattata (%.0f%% della didascalia del libro)' % (100 * same / max(1, len(B)))))
    if DET or (stretta and not intera):
        for tag, i1, i2, j1, j2 in ops:
            if tag != 'equal' and (j2 > j1 or not stretta):
                print('      pagina: «%s» | libro: «%s»' % (' '.join(A[i1:i2])[:200], ' '.join(B[j1:j2])[:200]))
print('TUTTO IN ORDINE' if not bad else 'DA RIVEDERE: %d didascalie' % bad)
sys.exit(1 if bad else 0)
