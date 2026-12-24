// El motor copiado de la web, cargado como en el teléfono: sin Intl.DisplayNames (Hermes no lo trae).
// Los datos salen del repo de la web si está al lado; si no, estas pruebas se saltan.
import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const here = path.dirname(new URL(import.meta.url).pathname);
const DATA = path.resolve(here, '../../../dehesa-index/data');
const skip = !fs.existsSync(DATA) && 'no está el repo de la web';
delete Intl.DisplayNames;
const { answers, tokScore } = createRequire(import.meta.url)('./engine.js');

async function ask(q, lang) {
  const json = async p => JSON.parse(fs.readFileSync(path.join(DATA, p), 'utf8'));
  const idx = await json('search-index.json');
  return answers.answer(q, lang, { products: answers.productsFrom(idx.entries), tokScore, href: u => u, provider: { json } });
}

test('nombres de país sin Intl.DisplayNames del teléfono', () => {
  assert.strictEqual(new Intl.DisplayNames(['es'], { type: 'region' }).of('ES'), 'España');
});
test('responde precio, comercio, región y lluvia', { skip }, async () => {
  for (const [q, lang] of [['precio del trigo', 'es'], ['cerdo de España a China', 'es'], ['vacas en Bretaña', 'es'], ['rainfall in Seville', 'en'], ['prix du blé', 'fr'], ['a chi vende l’Italia il vino', 'it']]) {
    const a = await ask(q, lang);
    assert.ok(a && a.cards.length, 'sin respuesta: ' + q);
    for (const c of a.cards) assert.ok(c.source || c.src || c.sid, 'sin fuente: ' + q);
  }
});
test('lo que no entiende no lo responde', { skip }, async () => {
  assert.strictEqual(await ask('receta de tortilla', 'es'), null);
});
