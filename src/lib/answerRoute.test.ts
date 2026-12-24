import { test } from 'node:test';
import assert from 'node:assert';
import { answerRoute } from './answerRoute.ts';

const ids = new Set(['di_cereales_trigo_eu', 'di_cereales_trigo_us']);
test('un precio abre su ficha en la app', () => {
  assert.deepStrictEqual(answerRoute('producto.html?p=cereales%3Atrigo', ids), { web: 'https://dehesaindex.com/producto.html?p=cereales%3Atrigo' });
  assert.deepStrictEqual(answerRoute('producto.html?p=trigo:eu', ids), { app: { pathname: '/serie/[id]', params: { id: 'di_cereales_trigo_eu' } } });
});
test('país, comercio y región van a sus pantallas', () => {
  assert.deepStrictEqual(answerRoute('comercio-pais.html?c=ES&p=0203', ids), { app: { pathname: '/comercio/[cc]', params: { cc: 'ES' } } });
  assert.deepStrictEqual(answerRoute('region.html?c=FR&r=FRH0', ids), { app: { pathname: '/region', params: { cc: 'FR', r: 'FRH0' } } });
  assert.deepStrictEqual(answerRoute('paises.html?c=IT&g=partners', ids), { app: { pathname: '/pais/[code]', params: { code: 'IT' } } });
});
test('lo que no tiene pantalla abre la web y nada más que la web', () => {
  assert.deepStrictEqual(answerRoute('clima.html', ids), { web: 'https://dehesaindex.com/clima.html' });
  assert.strictEqual(answerRoute('javascript:alert(1)', ids), null);
  assert.strictEqual(answerRoute('//otro.sitio/x', ids), null);
  assert.strictEqual(answerRoute('', ids), null);
});
