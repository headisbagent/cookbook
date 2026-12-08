import assert from 'node:assert/strict';
import test from 'node:test';
import { formatDuration, formatYield, yieldControlLabel } from '../src/lib/formatting';
import { compareCatalogEntries, type CatalogEntry } from '../src/lib/catalog';

test('distinguishes missing timing from an explicitly absent phase and labels real yield units', () => {
  assert.equal(formatDuration(null), '—');
  assert.equal(formatDuration(0), '0 min');
  assert.equal(formatDuration(75), '1 hr 15 min');
  assert.equal(formatYield(1, 'batch'), '1 batch');
  assert.equal(formatYield(2, 'batch'), '2 batches');
  assert.equal(formatYield(2, 'cup'), '2 cups');
  assert.equal(formatYield(3), '3 servings');
  assert.equal(yieldControlLabel('batch'), 'Batches');
});

test('sorts unknown times last without treating them as zero', () => {
  const base: CatalogEntry = { id: 'sample', title: 'Sample', cuisines: [], categories: [], tags: [], equipment: [], ingredients: [], isDemo: false, totalMinutes: null, updatedAt: '' };
  const unknown = { ...base, title: 'A unknown' };
  const known = { ...base, title: 'Z known', totalMinutes: 25 };
  const zero = { ...base, title: 'Z zero', totalMinutes: 0 };
  assert.deepEqual([unknown, known, zero].sort((a, b) => compareCatalogEntries(a, b, 'time')).map(item => item.title), ['Z zero', 'Z known', 'A unknown']);
});
