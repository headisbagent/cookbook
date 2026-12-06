import { mkdir, readFile, writeFile, realpath, lstat, link, unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateDataset, validateRecipe } from '../src/lib/validation';
import type { Recipe } from '../src/lib/types';
import { readDataset } from './data-store';

/** Validate the whole candidate dataset, then create a new canonical file exclusively. Never overwrite. */
export async function importRecipe(sourceFile: string, options: { root?: string; demo?: boolean } = {}): Promise<string> {
  const root = path.resolve(options.root ?? process.cwd());
  const value: unknown = JSON.parse(await readFile(sourceFile, 'utf8'));
  const recipeErrors = validateRecipe(value);
  if (recipeErrors.length) throw new Error(`Invalid recipe:\n${recipeErrors.join('\n')}`);
  const recipe = value as Recipe;
  if (recipe.isDemo !== (options.demo === true)) throw new Error('Use --demo only for demonstration recipes. Personal imports require isDemo: false.');
  const dataset = await readDataset(root);
  if (dataset.errors.length) throw new Error(`Fix existing recipe data before importing:\n${dataset.errors.join('\n')}`);
  const errors = validateDataset([...dataset.recipes, recipe], dataset.collections);
  if (errors.length) throw new Error(`Import rejected:\n${errors.join('\n')}`);
  for (const photo of recipe.photos) {
    if (!photo.src.startsWith('/')) continue;
    const target = path.resolve(root, 'public', `.${photo.src}`);
    const publicRoot = path.resolve(root, 'public');
    let resolvedPhoto: string;
    try {
      resolvedPhoto = await realpath(target);
      if (!(await lstat(target)).isFile()) throw new Error('Not a regular photograph file.');
    }
    catch { throw new Error(`Copy the photograph into public first: ${photo.src}`); }
    const resolvedPublic = await realpath(publicRoot);
    if (!resolvedPhoto.startsWith(`${resolvedPublic}${path.sep}`)) throw new Error('Photograph must stay inside public/.');
  }
  const directory = path.join(root, 'data', 'recipes', recipe.isDemo ? 'demo' : 'personal');
  await mkdir(directory, { recursive: true });
  const resolvedDirectory = await realpath(directory);
  const resolvedRoot = await realpath(root);
  if (!resolvedDirectory.startsWith(`${resolvedRoot}${path.sep}`)) throw new Error('Recipe destination must stay inside the cookbook.');
  const destination = path.join(directory, `${recipe.id}.json`);
  const temporary = path.join(directory, `.import-${randomUUID()}.tmp`);
  try {
    await writeFile(temporary, `${JSON.stringify(recipe, null, 2)}\n`, { flag: 'wx' });
    // A hard link publishes the complete file atomically and fails if the target already exists.
    await link(temporary, destination);
  } finally {
    await unlink(temporary).catch(error => { if (error.code !== 'ENOENT') throw error; });
  }
  return destination;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const demo = args.includes('--demo');
  const files = args.filter(argument => argument !== '--demo');
  if (files.length !== 1 || files[0].startsWith('--')) {
    console.error('Usage: npm run import:recipe -- path/to/recipe.json [--demo]');
    process.exitCode = 1;
  } else {
    try { console.log(`Imported ${await importRecipe(files[0], { demo })}`); }
    catch (error) { console.error(`Import failed: ${(error as Error).message}`); process.exitCode = 1; }
  }
}
