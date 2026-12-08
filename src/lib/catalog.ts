import type { Collection, Recipe } from './types';

/** Only fields needed to search the index are sent to the catalog client. */
export interface CatalogEntry {
  id: string;
  title: string;
  cuisines: string[];
  categories: string[];
  tags: string[];
  equipment: string[];
  ingredients: string[];
  isDemo: boolean;
  totalMinutes: number | null;
  updatedAt: string;
}
export type CatalogCollection = Pick<Collection, 'id' | 'title' | 'recipeIds'>;

export function catalogEntry(recipe: Recipe): CatalogEntry {
  return {
    id: recipe.id,
    title: recipe.title,
    cuisines: recipe.cuisines,
    categories: recipe.categories,
    tags: recipe.tags,
    equipment: recipe.equipment,
    ingredients: recipe.ingredientGroups.flatMap(group => group.ingredients.map(ingredient => ingredient.name)),
    isDemo: recipe.isDemo,
    totalMinutes: recipe.timing.totalMinutes,
    updatedAt: recipe.revisions.at(-1)?.date || '',
  };
}
export function compareCatalogEntries(a: CatalogEntry, b: CatalogEntry, sort: string): number {
  let order = 0;
  if (sort === 'time') {
    if (a.totalMinutes === null) order = Number(b.totalMinutes !== null);
    else if (b.totalMinutes === null) order = -1;
    else order = a.totalMinutes - b.totalMinutes;
  } else if (sort === 'newest') order = b.updatedAt.localeCompare(a.updatedAt);
  return order || a.title.localeCompare(b.title);
}
