# FFM — figure dinamiche

Sito di accompagnamento di *Foundations of Formal Metapsychology* / *Fondamenti di metapsicologia formale* di Franco Baldini: le figure del libro rese dinamiche, in 3D dove l’oggetto è una superficie o uno spazio, con cursori, stati notevoli ed equazioni in evidenza, in italiano e in inglese.

Ogni figura calcola dal vivo le equazioni del libro con i parametri del libro; all’apertura coincide con la figura stampata.

## Struttura

- `index.html` — la pagina d’ingresso (per ora la tavola di prova con le due figure pilota).
- `assets/` — il motore comune: `ffm.css` (stile), `ffm-ui.js` (pannello alla Manipulate), `ffm-3d.js` (vista 3D), `ffm-2d.js` (grafici 2D), `ffm-colors.js` (palette), `site.js` (testi comuni e avvio), `fonts/` (STIX Two Text e Arimo, licenza OFL).
- `vendor/three/` — Three.js r187 (licenza MIT).
- `fig/<nome>/` — una figura: `index.html` (pagina autonoma), `figure.js` (pannello e disegno), `model.js` (le equazioni del libro), `equations.json` e il generato `equations.js` (formule composte in SVG).
- `tools/` — `render-eq.mjs` (compone le formule con MathJax 4 in STIX Two), `check-models.mjs` e `verify_models.py` (verifica dei modelli contro un calcolo indipendente e i numeri del libro), `verify_book_goldstone.py` (rifà da capo i conti del libro sul campionamento della coscienza: §13.3.2, §13.3.3, §22, note 882 e 883), `shot.py` (fotogrammi di controllo in Chrome senza schermo), `functest_sombrero.py` (prova funzionale della figura del sombrero).

## Comandi

```
cd tools && npm install && cd ..
node tools/render-eq.mjs fig/sombrero fig/angoscia
node tools/check-models.mjs > /tmp/js.json && python3 tools/verify_models.py /tmp/js.json
python3 tools/verify_book_goldstone.py
python3 tools/shot.py . /tmp/shots
python3 tools/functest_sombrero.py . /tmp/shots
```

## Indirizzi

Ogni figura ha un nome stabile (`fig/sombrero/`, `fig/angoscia/`), indipendente dal numero della figura nel libro, che cambia fra le edizioni: gli indirizzi finiscono nei QR della stampa e non devono cambiare.
