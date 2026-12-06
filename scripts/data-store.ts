import { readdir, readFile, lstat } from 'node:fs/promises';
import path from 'node:path';
import { validateDataset } from '../src/lib/validation';
import type { Collection, Recipe } from '../src/lib/types';

async function jsonFiles(directory: string): Promise<string[]> {
  let entries;
  try { entries = await readdir(directory, { withFileTypes: true }); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
  const files: string[] = [];
  for (const entry of entries) {
    const target = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Data directories cannot contain symbolic links: ${target}`);
    if (entry.isDirectory()) files.push(...await jsonFiles(target));
    else if (entry.isFile() && entry.name.endsWith('.json')) files.push(target);
  }
  return files.sort();
}

export interface Dataset {
  recipes: Recipe[];
  collections: Collection[];
  errors: string[];
}

export async function readDataset(root = process.cwd()): Promise<Dataset> {
  const recipes: Recipe[] = [];
  const collections: Collection[] = [];
  const errors: string[] = [];
  for (const [kind, records] of [['recipes', recipes], ['collections', collections]] as const) {
    const directory = path.resolve(root, 'data', kind);
    for (const file of await jsonFiles(directory)) {
      let value;
      try { value = JSON.parse(await readFile(file, 'utf8')); }
      catch (error) { errors.push(`${path.relative(root, file)}: invalid JSON (${(error as Error).message})`); continue; }
      records.push(value);
      if (value && typeof value === 'object') {
        const expected = path.join(directory, value.isDemo === true ? 'demo' : 'personal', `${value.id}.json`);
        if (file !== expected) errors.push(`${path.relative(root, file)}: use data/${kind}/${value.isDemo === true ? 'demo' : 'personal'}/${value.id}.json`);
      }
    }
  }
  errors.push(...validateDataset(recipes, collections));
  for (const recipe of recipes) {
    if (!recipe || !Array.isArray(recipe.photos)) continue;
    for (const photo of recipe.photos) {
      if (typeof photo?.src !== 'string' || !photo.src.startsWith('/') || photo.src.includes('..') || photo.src.includes('\\')) continue;
      const image = path.resolve(root, 'public', `.${photo.src}`);
      try { if (!(await lstat(image)).isFile()) errors.push(`${recipe.id}: photograph is not a file: ${photo.src}`); }
      catch { errors.push(`${recipe.id}: missing local photograph ${photo.src}`); }
    }
  }
  return { recipes, collections, errors };
}
