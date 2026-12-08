import assert from 'node:assert/strict';
import test from 'node:test';
import { formatNumber, formatQuantity, numericValue, scaleIngredient, scaleQuantity } from '../src/lib/scaling';

test('scales fractions and ranges without changing source values', () => {
  const fraction = { numerator: 3, denominator: 4 };
  assert.equal(scaleQuantity(fraction, 2), 1.5);
  assert.equal(formatQuantity(fraction, 2), '1 ½');
  assert.deepEqual(fraction, { numerator: 3, denominator: 4 });
  assert.equal(formatQuantity({ min: { numerator: 1, denominator: 2 }, max: 1 }, 3), '1 ½–3');
  assert.equal(formatQuantity({ numerator: 1, denominator: 3 }, 2), '⅔');
});

test('leaves text quantities, fixed ingredients and omitted quantities intact', () => {
  assert.equal(formatQuantity({ text: 'to taste' }, 3), 'to taste');
  assert.equal(formatQuantity(undefined), '');
  const ingredient = { id: 'pan-grease', name: 'oil for the pan', quantity: 1, unit: 'tsp', scalable: false };
  assert.deepEqual(scaleIngredient(ingredient, 4), ingredient);
  assert.deepEqual(scaleIngredient({ id: 'herbs', name: 'herbs', optional: true }, 2), { id: 'herbs', name: 'herbs', optional: true });
});

test('handles decimal quantities without aggressive fraction rounding or rounding tiny amounts to zero', () => {
  assert.equal(formatQuantity(0.2), '0.2');
  assert.equal(formatNumber(0.00001), '0.00001');
  assert.equal(formatQuantity(2.5, 0.5), '1 ¼');
  assert.equal(numericValue({ numerator: 5, denominator: 2 }), 2.5);
});

test('rejects invalid serving factors and quantities', () => {
  for (const factor of [0, -1, NaN, Infinity]) assert.throws(() => scaleQuantity(1, factor), RangeError);
  assert.throws(() => numericValue({ numerator: 1, denominator: 0 }), RangeError);
  assert.throws(() => scaleIngredient({ id: 'oil', name: 'oil' }, 0), RangeError);
});

test('scales alternate measurements together and preserves fixed ingredient equivalents', () => {
  const ingredient = { id: 'sugar', name: 'sugar', quantity: { numerator: 1, denominator: 2 }, unit: 'cup', alternateQuantities: [{ quantity: 112, unit: 'g' }] };
  const scaled = scaleIngredient(ingredient, 2);
  assert.equal(scaled.quantity, 1);
  assert.equal(scaled.alternateQuantities?.[0].quantity, 224);
  assert.equal(ingredient.alternateQuantities[0].quantity, 112);
  const fixed = { ...ingredient, scalable: false };
  assert.deepEqual(scaleIngredient(fixed, 3), fixed);
});
