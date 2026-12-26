import test from 'node:test';
import assert from 'node:assert/strict';
import { priceView } from './priceView.ts';
import { mainMonths, runs } from './cropCal.ts';

const weekly = (n: number, f: (i: number) => number): [string, number][] =>
  Array.from({ length: n }, (_, i) => [new Date(Date.UTC(2026, 11, 20) - (n - 1 - i) * 7 * 864e5).toISOString().slice(0, 10), f(i)]);

test('sin historico suficiente no hay vistas', () => {
  assert.deepEqual(priceView(weekly(8, i => i)), { range: null, year: null });
});
test('subida continua: en lo mas alto y con cambio anual', () => {
  const v = priceView(weekly(280, i => 100 + i));
  assert.equal(v.range?.verdict, 'highest');
  assert.equal(v.range?.full, true);
  assert.ok((v.year?.change ?? 0) > 0);
});
test('menos de 5 anos se avisa y un hueco parte la linea', () => {
  const pts = weekly(130, i => 10 + (i % 5)).filter((_, i) => i < 100 || i > 110);
  const v = priceView(pts);
  assert.equal(v.range?.full, false);
  assert.equal(v.year?.segments.length, 2);
});
test('meses principales y tramos', () => {
  assert.deepEqual(runs(mainMonths({ '1': 30, '2': 12, '3': 2, '11': 16, '12': 40 })), [[1, 2], [11, 12]]);
});
