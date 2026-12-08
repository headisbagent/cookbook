import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile, mkdtemp, mkdir, writeFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { validateDataset, validateRecipe } from '../src/lib/validation';
import { importRecipe } from '../scripts/import-recipe';
import type { Collection, Recipe } from '../src/lib/types';

async function example(): Promise<Recipe> {
  const recipe = JSON.parse(await readFile(new URL('../data/recipes/demo/demo-lemon-pasta.json', import.meta.url), 'utf8')) as Recipe;
  recipe.id = 'test-pasta';
  recipe.isDemo = false;
  recipe.source = { type: 'original', name: 'Test fixture' };
  recipe.photos = [];
  return recipe;
}

test('valid recipe and matching collection pass; duplicate IDs and dangling references fail', async () => {
  const recipe = await example();
  const collection: Collection = { schemaVersion: 1, id: 'weeknight', title: 'Weeknight', description: 'Test collection', isDemo: false, recipeIds: [recipe.id] };
  assert.deepEqual(validateDataset([recipe], [collection]), []);
  assert.match(validateDataset([recipe, recipe]).join('\n'), /Duplicate recipe ID/);
  collection.recipeIds = ['missing'];
  assert.match(validateDataset([recipe], [collection]).join('\n'), /unknown recipe ID/);
  collection.recipeIds = [recipe.id];
  assert.match(validateDataset([recipe], [collection, collection]).join('\n'), /Duplicate collection ID/);
});

test('rejects schema drift, unsafe IDs, invalid dates, bad fractions and incorrect ranges', async () => {
  const recipe = await example();
  assert.ok(validateRecipe({ ...recipe, schemaVersion: 2 }).length);
  assert.ok(validateRecipe({ ...recipe, servings: 2.5 }).length, 'Serving counts must be whole numbers.');
  assert.ok(validateRecipe({ ...recipe, id: '../escape' }).length);
  assert.ok(validateRecipe({ ...recipe, extra: true }).length);
  recipe.revisions[0].date = '2026-02-30';
  assert.match(validateRecipe(recipe).join('\n'), /Invalid revision date/);
  recipe.revisions[0].date = '2026-12-06';
  recipe.ingredientGroups[0].ingredients[0].quantity = { numerator: 1, denominator: 0 };
  assert.ok(validateRecipe(recipe).length);
  recipe.ingredientGroups[0].ingredients[0].quantity = { min: 2, max: 1 };
  assert.match(validateRecipe(recipe).join('\n'), /minimum exceeds maximum/);
});

test('validates grouped IDs, timing, demonstration isolation, and required fields', async () => {
  const recipe = await example();
  recipe.ingredientGroups[0].ingredients.push({ ...recipe.ingredientGroups[0].ingredients[0] });
  assert.match(validateRecipe(recipe).join('\n'), /Duplicate ingredient ID/);
  recipe.ingredientGroups[0].ingredients.pop();
  recipe.instructionGroups[0].steps.push({ ...recipe.instructionGroups[0].steps[0] });
  assert.match(validateRecipe(recipe).join('\n'), /Duplicate step ID/);
  recipe.instructionGroups[0].steps.pop();
  recipe.timing.totalMinutes = recipe.timing.totalMinutes! + 1;
  assert.match(validateRecipe(recipe).join('\n'), /Total time/);
  recipe.timing.totalMinutes = recipe.timing.totalMinutes! - 1;
  recipe.isDemo = true;
  assert.match(validateRecipe(recipe).join('\n'), /Demonstration marker/);
  const incomplete = { ...recipe } as Partial<Recipe>;
  delete incomplete.servings;
  assert.ok(validateRecipe(incomplete).length);
});

test('import validates before writing, creates canonical JSON, and refuses duplicate overwrites', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'cookbook-import-'));
  try {
    const source = path.join(root, 'input.json');
    const recipe = await example();
    await writeFile(source, JSON.stringify({ ...recipe, id: '../../escape' }));
    await assert.rejects(importRecipe(source, { root }), /Invalid recipe/);
    assert.deepEqual((await readdir(root)).sort(), ['input.json']);
    await writeFile(source, JSON.stringify(recipe));
    const destination = await importRecipe(source, { root });
    assert.equal(destination, path.join(root, 'data', 'recipes', 'personal', 'test-pasta.json'));
    const original = await readFile(destination, 'utf8');
    recipe.title = 'Changed title';
    await writeFile(source, JSON.stringify(recipe));
    await assert.rejects(importRecipe(source, { root }), /Duplicate recipe ID/);
    assert.equal(await readFile(destination, 'utf8'), original);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('import rejects demo data without explicit flag and missing local photographs', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'cookbook-import-'));
  try {
    const source = path.join(root, 'input.json');
    const recipe = await example();
    recipe.id = 'demo-test'; recipe.isDemo = true; recipe.source.type = 'demonstration';
    await writeFile(source, JSON.stringify(recipe));
    await assert.rejects(importRecipe(source, { root }), /Use --demo/);
    recipe.photos = [{ src: '/images/missing.jpg', alt: 'Missing image' }];
    await writeFile(source, JSON.stringify(recipe));
    await assert.rejects(importRecipe(source, { root, demo: true }), /Copy the photograph/);
    recipe.photos = [];
    await writeFile(source, JSON.stringify(recipe));
    assert.match(await importRecipe(source, { root, demo: true }), /demo-test.json$/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('import refuses an already invalid dataset without adding files', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'cookbook-import-'));
  try {
    const directory = path.join(root, 'data', 'recipes', 'personal');
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, 'broken.json'), '{');
    const source = path.join(root, 'input.json');
    await writeFile(source, JSON.stringify(await example()));
    await assert.rejects(importRecipe(source, { root }), /Fix existing recipe data/);
    assert.deepEqual(await readdir(directory), ['broken.json']);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('concurrent imports publish one complete file and clean up temporary files', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'cookbook-import-'));
  try {
    const source = path.join(root, 'input.json');
    const recipe = await example();
    await writeFile(source, JSON.stringify(recipe));
    const results = await Promise.allSettled([importRecipe(source, { root }), importRecipe(source, { root })]);
    assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
    assert.equal(results.filter(result => result.status === 'rejected').length, 1);
    const directory = path.join(root, 'data', 'recipes', 'personal');
    assert.deepEqual(await readdir(directory), ['test-pasta.json']);
    assert.deepEqual(JSON.parse(await readFile(path.join(directory, 'test-pasta.json'), 'utf8')), recipe);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('accepts cited batch yields and unknown timing without treating unknown phases as zero', async () => {
  const recipe = await example();
  recipe.servings = 1;
  recipe.yieldUnit = 'batch';
  recipe.timing = { prepMinutes: null, cookMinutes: null, restMinutes: null, totalMinutes: null, note: 'Chill overnight.' };
  recipe.source.references = [{ name: 'Additional source', url: 'https://example.com/recipe' }];
  recipe.ingredientGroups[0].ingredients[0].alternateQuantities = [{ quantity: 112, unit: 'g' }];
  assert.deepEqual(validateRecipe(recipe), []);
  recipe.source.references[0].url = 'javascript:alert(1)';
  assert.ok(validateRecipe(recipe).length);
  recipe.source.references[0].url = 'https://example.com/recipe';
  recipe.ingredientGroups[0].ingredients[0].alternateQuantities[0].quantity = { min: 2, max: 1 };
  assert.match(validateRecipe(recipe).join('\n'), /minimum exceeds maximum/);
  recipe.ingredientGroups[0].ingredients[0].alternateQuantities[0].quantity = { numerator: 1, denominator: 0 };
  assert.ok(validateRecipe(recipe).length);
  recipe.ingredientGroups[0].ingredients[0].alternateQuantities = undefined;
  recipe.timing = { prepMinutes: 15, cookMinutes: null, restMinutes: 60, totalMinutes: 20 };
  assert.match(validateRecipe(recipe).join('\n'), /shorter than/);
});

test('preserves ranged source yields without inventing an exact serving count', async () => {
  const recipe = await example();
  recipe.servings = 1;
  recipe.yieldUnit = 'batch';
  recipe.yieldNote = '6–8 side-dish servings';
  assert.deepEqual(validateRecipe(recipe), []);
  recipe.yieldNote = '   ';
  assert.ok(validateRecipe(recipe).length);
});
