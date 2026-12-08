import Ajv from 'ajv';
import recipeSchema from '../../schemas/recipe.schema.json';
import collectionSchema from '../../schemas/collection.schema.json';
import type { Collection, Recipe } from './types';
import { numericValue } from './scaling';

const ajv = new Ajv({ allErrors: true, strict: true });
const recipeValidator = ajv.compile<Recipe>(recipeSchema);
const collectionValidator = ajv.compile<Collection>(collectionSchema);

export function validateRecipe(value: unknown): string[] {
  if (!recipeValidator(value)) return (recipeValidator.errors ?? []).map(error => `${error.instancePath || '/'} ${error.message}`);
  const errors: string[] = [];
  const recipe = value;
  const ingredientIds = new Set<string>();
  for (const group of recipe.ingredientGroups) for (const ingredient of group.ingredients) {
    if (ingredientIds.has(ingredient.id)) errors.push(`Duplicate ingredient ID: ${ingredient.id}`);
    ingredientIds.add(ingredient.id);
    const quantities = [ingredient.quantity, ...(ingredient.alternateQuantities ?? []).map(amount => amount.quantity)];
    for (const quantity of quantities) {
      if (typeof quantity === 'object' && 'min' in quantity && numericValue(quantity.min) > numericValue(quantity.max)) {
        errors.push('Ingredient ' + ingredient.id + ': quantity minimum exceeds maximum.');
      }
    }
  }
  const stepIds = new Set<string>();
  for (const group of recipe.instructionGroups) for (const step of group.steps) {
    if (stepIds.has(step.id)) errors.push(`Duplicate step ID: ${step.id}`);
    stepIds.add(step.id);
  }
  const timing = recipe.timing;
  const phases = [timing.prepMinutes, timing.cookMinutes, timing.restMinutes];
  const knownTime = phases.reduce<number>((sum, minutes) => sum + (minutes ?? 0), 0);
  if (timing.totalMinutes !== null) {
    if (phases.every(minutes => minutes !== null) && Math.abs(timing.totalMinutes - knownTime) > 0.00001) {
      errors.push('Total time must equal prep + cook + rest time. Record overlapping work in one phase.');
    } else if (timing.totalMinutes < knownTime - 0.00001) {
      errors.push('Total time cannot be shorter than the known timing phases.');
    }
  }
  if (recipe.isDemo !== (recipe.source.type === 'demonstration')) errors.push('Demonstration marker and source type must agree.');
  if (recipe.isDemo && (!recipe.id.startsWith('demo-') || recipe.status !== 'draft' || recipe.notes.length > 0)) {
    errors.push('Demonstrations require a demo- ID, draft status, and no personal notes.');
  }
  if (!recipe.isDemo && recipe.id.startsWith('demo-')) errors.push('Personal recipes cannot use the reserved demo- ID prefix.');
  for (const revision of recipe.revisions) {
    const date = new Date(`${revision.date}T00:00:00Z`);
    if (!Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== revision.date) errors.push(`Invalid revision date: ${revision.date}`);
  }
  for (let i = 1; i < recipe.revisions.length; i++) {
    if (recipe.revisions[i].date < recipe.revisions[i - 1].date) errors.push('Revisions must be ordered oldest to newest.');
  }
  for (const photo of recipe.photos) {
    if (photo.src.startsWith('/') && (photo.src.split('/').includes('..') || photo.src.includes('\\') || /[?#]/.test(photo.src))) {
      errors.push('Local photograph paths must not contain traversal, query, or fragment characters.');
    }
  }
  return errors;
}

export function validateDataset(recipes: unknown[], collections: unknown[] = []): string[] {
  const errors: string[] = [];
  const recipeIds = new Map<string, Recipe>();
  for (const [index, value] of recipes.entries()) {
    const recipeErrors = validateRecipe(value);
    const label = typeof value === 'object' && value !== null && 'id' in value ? String(value.id) : `recipe ${index + 1}`;
    errors.push(...recipeErrors.map(error => `${label}: ${error}`));
    if (recipeErrors.length) continue;
    const recipe = value as Recipe;
    if (recipeIds.has(recipe.id)) errors.push(`Duplicate recipe ID: ${recipe.id}`);
    recipeIds.set(recipe.id, recipe);
  }
  const collectionIds = new Set<string>();
  for (const [index, value] of collections.entries()) {
    if (!collectionValidator(value)) {
      errors.push(...(collectionValidator.errors ?? []).map(error => `collection ${index + 1}${error.instancePath}: ${error.message}`));
      continue;
    }
    const collection: Collection = value;
    if (collectionIds.has(collection.id)) errors.push(`Duplicate collection ID: ${collection.id}`);
    collectionIds.add(collection.id);
    if (collection.isDemo !== collection.id.startsWith('demo-')) errors.push(`${collection.id}: demonstration collection marker and demo- ID must agree.`);
    for (const id of collection.recipeIds) {
      const recipe = recipeIds.get(id);
      if (!recipe) errors.push(`${collection.id}: unknown recipe ID ${id}`);
      else if (recipe.isDemo !== collection.isDemo) errors.push(`${collection.id}: demonstration and personal recipes must stay in separate collections.`);
    }
  }
  return errors;
}
