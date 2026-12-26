// Copia al teléfono el motor de respuestas del buscador de la web (js/answers*.js y lo que necesita), sin tocar su código.
// Uso: npm run sync-search [ruta del repo de la web]   (por defecto ../dehesa-index). Los DATOS no se copian: se leen en vivo de dehesaindex.com.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const WEB = path.resolve(process.argv[2] || path.join(ROOT, '../dehesa-index'));
const OUT = path.join(ROOT, 'src/engine/web');
const FILES = ['answers.js', 'answers-lang.js', 'answers-eu.js', 'answers-more.js', 'answers-world.js', 'answers-data.js', 'answers-extra.js', 'answers-farm.js', 'region-names.js', 'usda-calendar.js', 'label-tl.js'];
const HEAD = '// COPIA de la web (js/{f}). No editar aquí: cambia la web y ejecuta `npm run sync-search`.\n';

fs.mkdirSync(OUT, { recursive: true });
for (const f of FILES) fs.writeFileSync(path.join(OUT, f), HEAD.replace('{f}', f) + fs.readFileSync(path.join(WEB, 'js', f), 'utf8'));

// puntuación de palabras (erratas, plurales): sale de js/search.js, que en la web es además la interfaz y no se puede cargar en el teléfono
const search = fs.readFileSync(path.join(WEB, 'js/search.js'), 'utf8');
const a = search.indexOf('  function lev('), b = search.indexOf('  function prep(');
if (a < 0 || b < a) throw new Error('js/search.js ha cambiado: no encuentro lev()/tokScore()');
fs.writeFileSync(path.join(OUT, 'tokScore.js'), HEAD.replace('{f}', 'search.js, solo lev() y tokScore()') + search.slice(a, b) + 'module.exports = tokScore;\n');

// El motor de JavaScript del teléfono (Hermes) no trae Intl.DisplayNames: los nombres de país se generan aquí
const names = {}, AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
for (const lang of ['es', 'en', 'fr', 'it']) {
  const dn = new Intl.DisplayNames([lang], { type: 'region' });
  names[lang] = {};
  for (const x of AZ) for (const y of AZ) { const n = dn.of(x + y); if (n && n !== x + y) names[lang][x + y] = n; }
}
fs.writeFileSync(path.join(OUT, 'country-names.json'), JSON.stringify(names) + '\n');
console.log('Motor del buscador copiado desde ' + WEB);
