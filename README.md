# FFM — figure dinamiche

Sito di accompagnamento di *Foundations of Formal Metapsychology* / *Fondamenti di metapsicologia formale* di Franco Baldini: le figure del libro rese dinamiche, in 3D dove l’oggetto è una superficie o uno spazio, con cursori, stati notevoli ed equazioni in evidenza, in italiano e in inglese.

Ogni figura calcola dal vivo le equazioni del libro con i parametri del libro; all’apertura coincide con la figura stampata.

## Struttura

- `index.html` — la pagina d’ingresso (per ora la tavola di prova con le prime nove figure, nell’ordine del libro).
- `assets/` — il motore comune: `ffm.css` (stile), `ffm-ui.js` (pannello alla Manipulate; i cursori hanno scala lineare, logaritmica o lineare nel reciproco; un cursore lineare può avere l’estremo destro che dipende dagli altri valori, come la durata di un moto, e un’animazione che arriva in fondo e si ferma), `ffm-3d.js` (vista 3D; la figura può disegnare sul piano delle scritte, sotto e sopra di esse, e fissare il punto guardato e il campo visivo), `ffm-2d.js` (grafici 2D), `ffm-colors.js` (palette), `site.js` (testi comuni e avvio), `fonts/` (STIX Two Text e Arimo, licenza OFL).
- `vendor/three/` — Three.js r187 (licenza MIT).
- `fig/<nome>/` — una figura: `index.html` (pagina autonoma), `figure.js` (pannello e disegno), `model.js` (le equazioni del libro), `equations.json` e il generato `equations.js` (formule composte in SVG). Le figure fatte finora: `piacere-cinematico` (Figura 4), `piacere-dinamico` (Figura 5), `angoscia` (Figura 7), `metrica-conforme` (Figura 11), `grafo-contiguita` (Figura 13), `condensazione` (Figura 14), `pressione-vettore` (Figura 15), `valli-secondarie` (Figura 16), `attrazione-fissazione` (Figura 17), `sombrero` (Figura 23).
- `fig/comune/` — i moduli condivisi da più figure; `quadro-piacere.js` è il quadro comune alle due figure del piacere: tensione e piacere in un solo riquadro come a stampa, legenda, scritte, lettura al puntatore, riproduzione nel tempo; `grafo.js` ha le nozioni del capitolo 7 sui grafi di contiguità (vicinato, aperti, componenti, tracce condensabili, quoziente), per ora usate dalla figura della condensazione.
- `tools/` — `render-eq.mjs` (compone le formule con MathJax 4 in STIX Two), `check-models.mjs` e `verify_models.py` (verifica dei modelli contro un calcolo indipendente e i numeri del libro; per la Figura 7 anche le precisazioni che la v117 del manoscritto porta al §4.5 e alla didascalia: il picco oltre tre volte e mezza la soglia, la derivata che tende alla quantità quando il tempo si accorcia, il tetto della derivata e il pavimento della soglia sull’afflusso sotto lo smorzamento critico), `verify_book_goldstone.py` (rifà da capo i conti del libro sul campionamento della coscienza: §13.3.2, §13.3.3, §22, note 882 e 883), `verify_piacere.py` (le due figure del piacere contro un calcolo rifatto da capo, contro i numeri delle note al §4.3 e contro le figure a stampa), `verify_metrica.py` (la metrica conforme contro un calcolo rifatto da capo, contro i numeri della Figura 11 e dei §5.3 e §14.2, e contro la figura a stampa), `verify_grafo.py` (il grafo di contiguità: gli aperti cercati per forza bruta fra tutti i sottoinsiemi con la sola (9), ciò che i §7.2 e §7.4 affermano, e la figura a stampa), `verify_condensazione.py` (la condensazione su tutti i 32768 grafi che la figura può raggiungere, ciò che i §7.3 e §7.4 affermano, compreso il conto dei 147 controesempi su tutti i grafi fino a sette nodi, e la figura a stampa ridisegnata), `verify_pressione.py` (la pressione che diventa vettore: tensione, campo e frecce rifatti da capo con le differenze finite e un integratore adattativo; le (10), (11) e (12), la simmetria dell’Es, quella che resta e quelle che cadono con l’oggetto, la rotazione a modulo fermo; e la figura a stampa), `verify_valli.py` (le valli secondarie: la (13) integrata da capo nella sezione piana con i simboli di Christoffel ricavati dalla metrica, la (2), la (12), la (17) e la (18); la traiettoria conservativa geodetica della metrica di Maupertuis, con le cifre del caso di prova del §A1.7; il flusso di gradiente del regime sovrasmorzato, lo smorzamento critico, la soglia dell’arresto; e la figura a stampa), `verify_attrazione.py` (attrazione normale e fissazione: i campi rifatti da capo con le differenze finite, la norma (10) e la (13) ricavate dalla metrica con i simboli di Christoffel numerici, il moto dei nove punti integrato con LSODA contro l’integratore esponenziale della figura, e così i due punti della prova della spinta, con il fondo dell’imbuto, l’uscita dalla sezione e le spinte che bastano a uscire; la piega del §A1.1 con le sue tre radici, la soglia n* con le cifre 2,299 e 5,461, la deviazione verso l’esterno di venti e di quasi sessanta gradi del §A1.4; e la figura a stampa), `stampa/` (`figura4.json`: le curve misurate sulla Figura 4 del manoscritto; `figura5.py`: il disegno della Figura 5 del libro, fatto con gli stessi numeri della figura dinamica; `figura11.json`: nodi, archi e percorso misurati sulla Figura 11; `figura11_scritte.py`: le tre scritte ritoccate della Figura 11 a stampa, cioè la frase sotto il pannello destro e i titoli dei due pannelli, rifatte nel carattere dell’originale; `figura13.json`: nodi, archi e vicinati chiusi misurati sulla Figura 13; `figura13_legenda.py`: la riga della legenda della Figura 13 a stampa, rifatta con i pezzi dell’originale; `figura14_contesto.py`: la Figura 14 a stampa con i vicini resi contigui fra loro, archi chiari passati sotto il disegno e una riga di legenda; `figura14.json`: tracce, archi e scritte della Figura 14 ridisegnata; `figura15_scritte.py`: le due scritte corrette della Figura 15 a stampa, «Real-Ich definitivo» e «reperimento dell’oggetto», con la scritta rialzata sopra l’asta della freccia; `figura15_misure.py` e `figura15.json`: i contenitori, le sedici frecce, il foro, la freccia rossa, la stella e le freccette misurati sulla Figura 15; `figura16_misure.py` e `figura16.json`: il profilo della tensione, gli assi, i vertici della superficie e i punti rossi misurati sulla Figura 16; `figura17_misure.py` e `figura17.json`: i vertici e i lati della superficie, l’anello rosso, i sette anelli dell’imbuto, le frecce e le scritte misurati sulla Figura 17, con il punto di vista, la valle, il polo e l’imbuto che ne seguono; `figura17_riquadro.py`: le tre righe del riquadro viola della Figura 17 a stampa, rifatte nel carattere dell’originale, con la chiusa della didascalia al posto di «l’attrazione è amplificata da Q»), `riscontro_citazioni.py` e `riscontro_didascalie.py` (i testi delle pagine contro il manoscritto: i passi citati alla lettera, le didascalie parola per parola), `shot.py` (fotogrammi di controllo in Chrome senza schermo), `functest_sombrero.py`, `functest_piacere.py`, `functest_angoscia.py`, `functest_metrica.py`, `functest_grafo.py`, `functest_condensazione.py`, `functest_pressione.py`, `functest_valli.py` e `functest_attrazione.py` (prove funzionali delle figure).

## Comandi

```
cd tools && npm install && cd ..
node tools/render-eq.mjs fig/sombrero fig/angoscia fig/piacere-cinematico fig/piacere-dinamico fig/metrica-conforme fig/grafo-contiguita fig/condensazione fig/pressione-vettore fig/valli-secondarie fig/attrazione-fissazione
node tools/check-models.mjs > /tmp/js.json && python3 tools/verify_models.py /tmp/js.json && python3 tools/verify_piacere.py /tmp/js.json && python3 tools/verify_metrica.py /tmp/js.json && python3 tools/verify_grafo.py /tmp/js.json && python3 tools/verify_condensazione.py /tmp/js.json && python3 tools/verify_pressione.py /tmp/js.json && python3 tools/verify_valli.py /tmp/js.json && python3 tools/verify_attrazione.py /tmp/js.json
python3 tools/verify_book_goldstone.py
python3 tools/shot.py . /tmp/shots
python3 tools/functest_sombrero.py . /tmp/shots
python3 tools/functest_piacere.py . /tmp/shots
python3 tools/functest_angoscia.py . /tmp/shots
python3 tools/functest_metrica.py . /tmp/shots
python3 tools/functest_grafo.py . /tmp/shots
python3 tools/functest_condensazione.py . /tmp/shots
python3 tools/functest_pressione.py . /tmp/shots
python3 tools/functest_valli.py . /tmp/shots
python3 tools/functest_attrazione.py . /tmp/shots
python3 tools/stampa/figura5.py /tmp/figura5.png      # la Figura 5 a stampa
```

## Allineamento al manoscritto

Le pagine citano il libro, e il libro cambia: qui si segna su quale versione ciascuna figura è stata riscontrata.

Stato al 28 novembre 2026: tutte le pagine sono riscontrate sulla v121.

- Dalla v115 alla v121 il manoscritto cambia in 130 capoversi e 10 note: 125 capoversi e tutte le note stanno nella Premessa e nella Parte I, fino al §4.5; gli altri cinque sono isolati (§8.5.2, §10.4, Appendici matematiche 2 e 3). Cambiano anche le immagini delle Figure 3 e 7. Le figure del sito toccate sono dunque le tre del capitolo 4.
- Figure 4, 5 e 7 (`piacere-cinematico`, `piacere-dinamico`, `angoscia`): applicate alla lettera le sei sostituzioni di `sito_allineamento_v117.md` (cartella `revisione/` del Progetto, copia in `FdMF-codice`): la frase del ciclo unico in chiusura delle didascalie delle Figure 4 e 5 e, nella didascalia della Figura 7, la condizione doppia del §4.5 com’è dalla v120. Fuori da quel documento, in più: le note di validità delle tre pagine (i parametri del disegno, che la didascalia della Figura 5 ora dichiara; il valore limite e il pavimento della soglia sull’afflusso) e due voci di «Che cosa osservare» nella Figura 7, che fanno vedere la condizione doppia con i cursori.
- Figure 13–17: la didascalia della pagina contiene per intero quella del libro; per la Figura 17 il riscontro è parola per parola.
- I passi fra caporali citati dal libro stanno tutti alla lettera nella v121.

Per rifare il riscontro su una versione nuova del manoscritto:

```
pandoc FdMF_definitivo_corretto_vNNN.docx -t markdown --wrap=none -o /tmp/manoscritto.md
python3 tools/riscontro_citazioni.py . /tmp/manoscritto.md      # i passi fra caporali, alla lettera
python3 tools/riscontro_didascalie.py . /tmp/manoscritto.md     # le didascalie; con «dettaglio» in coda, dove differiscono
```

## Indirizzi

Ogni figura ha un nome stabile (`fig/sombrero/`, `fig/angoscia/`, `fig/piacere-cinematico/`, `fig/piacere-dinamico/`, `fig/metrica-conforme/`, `fig/grafo-contiguita/`, `fig/condensazione/`, `fig/pressione-vettore/`, `fig/valli-secondarie/`, `fig/attrazione-fissazione/`), indipendente dal numero della figura nel libro, che cambia fra le edizioni: gli indirizzi finiscono nei QR della stampa e non devono cambiare.
