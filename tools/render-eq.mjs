// Compone in SVG (MathJax 4, carattere STIX Two) le equazioni di ogni figura.
// Uso: node tools/render-eq.mjs fig/sombrero fig/angoscia
// Legge equations.json e scrive equations.js accanto. Le variabili legate ai cursori si scrivono
// con \class{p-ID}{...}: la pagina le colora come i cursori.
import MathJax from 'mathjax';
import fs from 'node:fs';
import path from 'node:path';

await MathJax.init({
  loader: { load: ['input/tex', 'output/svg', '[tex]/html'] },
  tex: { packages: { '[+]': ['html'] } },
  output: { font: 'mathjax-stix2' },
  svg: { fontCache: 'none' }
});
const dirs = process.argv.slice(2);
if (!dirs.length) { console.error('uso: node tools/render-eq.mjs <cartella-figura> ...'); process.exit(1); }
for (const d of dirs) {
  const src = JSON.parse(fs.readFileSync(path.join(d, 'equations.json'), 'utf8'));
  const out = {};
  for (const [k, tex] of Object.entries(src)) {
    const node = await MathJax.tex2svgPromise(tex, { display: true });
    const html = MathJax.startup.adaptor.innerHTML(node);
    if (/merror|data-mjx-error/.test(html)) throw new Error(`${d}: errore TeX in «${k}»`);
    out[k] = html;
  }
  fs.writeFileSync(path.join(d, 'equations.js'),
    '// Generato da tools/render-eq.mjs a partire da equations.json: non modificare a mano.\nexport default ' + JSON.stringify(out) + ';\n');
  console.log(`${d}: ${Object.keys(out).length} equazioni`);
}
