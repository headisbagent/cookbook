import type { Collection, Recipe } from './types';
import { validateDataset } from './validation';

const recipeModules = import.meta.glob<Recipe>('../../data/recipes/**/*.json', { eager: true, import: 'default' });
const collectionModules = import.meta.glob<Collection>('../../data/collections/**/*.json', { eager: true, import: 'default' });
const recipes = Object.values(recipeModules);
const collections = Object.values(collectionModules);
const errors = validateDataset(recipes, collections);
if (errors.length) throw new Error(`Recipe data validation failed:\n${errors.join('\n')}`);

export function getRecipes(): Recipe[] { return [...recipes]; }
export function getCollections(): Collection[] { return [...collections]; }

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return `${hours} hr${remainder ? ` ${remainder} min` : ''}`;
}

/** Local paths respect a future subdirectory deployment; external image URLs remain untouched. */
export function assetUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${path.replace(/^\//, '')}`;
}
