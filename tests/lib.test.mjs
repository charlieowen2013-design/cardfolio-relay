import test from 'node:test';
import assert from 'node:assert/strict';
import { slimGuide, slimProducts, sampleFromSnippet, GUIDE_FIELDS } from '../scripts/lib.mjs';

const guide = {
  version: 1,
  createdAt: '2026-10-22T02:44:58+0200',
  priceGuides: [
    { idProduct: 5465, idCategory: 1, avg: 152900, low: 57500, trend: 33768.474, avg1: 15800, avg7: 24192.86, avg30: 11535.95,
      'avg-foil': null, 'low-foil': 1, 'trend-foil': 2.5, 'avg1-foil': null, 'avg7-foil': null, 'avg30-foil': 3 },
    { idProduct: 7, avg: null, low: null, trend: null, avg1: null, avg7: null, avg30: null },
    { idProduct: 8, avg: 1, low: 0.5, trend: 0.9, avg1: 1, avg7: 1, avg30: 1 },
  ],
};

test('slimGuide maps fields, rounds, keeps foil, drops empty rows', () => {
  const s = slimGuide(guide);
  assert.deepEqual(s.fields, GUIDE_FIELDS);
  assert.equal(s.rows.length, 2);
  const r = Object.fromEntries(GUIDE_FIELDS.map((f, i) => [f, s.rows[0][i]]));
  assert.equal(r.idProduct, 5465);
  assert.equal(r.trend, 33768.47);
  assert.equal(r.avg30, 11535.95);
  assert.equal(r.trendFoil, 2.5);
  assert.equal(r.avg30Foil, 3);
  assert.equal(r.avgFoil, null);
});

test('slimGuide accepts holo naming and a bare array', () => {
  const s = slimGuide([{ idProduct: 1, trend: 2, 'trend-holo': 9, avg30Holo: 4 }]);
  const r = Object.fromEntries(GUIDE_FIELDS.map((f, i) => [f, s.rows[0][i]]));
  assert.equal(r.trendFoil, 9);
  assert.equal(r.avg30Foil, 4);
});

test('slimGuide throws on an unexpected shape and names the keys', () => {
  assert.throws(() => slimGuide({ items: [{ id: 1, price: 2 }] }), /Sample keys: id, price/);
});

test('slimProducts extracts id, name, expansion, category', () => {
  const s = slimProducts({ products: [
    { idProduct: 10, name: 'Charlotte Pudding (OP08-067)', idCategory: 51, categoryName: 'X', idExpansion: 1585 },
    { idProduct: 11, name: 'Broken' , idCategory: 51 },
    { name: 'No id' },
  ] });
  assert.equal(s.rows.length, 2);
  assert.deepEqual(s.rows[0], [10, 'Charlotte Pudding (OP08-067)', 1585, 51]);
  assert.deepEqual(s.rows[1], [11, 'Broken', 0, 51]);
});

test('slimProducts throws when nothing usable', () => {
  assert.throws(() => slimProducts([{ foo: 1 }]), /Unexpected product catalogue shape/);
});

test('sampleFromSnippet reads category and first name from a truncated file', () => {
  const t = '{"version":1,"products":[{"idProduct":1,"name":"Alpha Card","idCategory":51,"categoryName":"One Piece Single","idExpansion"';
  assert.deepEqual(sampleFromSnippet(t), { category: 'One Piece Single', name: 'Alpha Card' });
});
