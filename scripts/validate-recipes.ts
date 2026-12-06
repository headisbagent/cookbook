import { readDataset } from './data-store';

try {
  const { recipes, collections, errors } = await readDataset();
  if (errors.length) {
    console.error(`Recipe validation failed:\n${errors.map(error => `  • ${error}`).join('\n')}`);
    process.exitCode = 1;
  } else {
    console.log(`Validated ${recipes.length} recipes and ${collections.length} collections. All IDs and references are valid.`);
  }
} catch (error) {
  console.error(`Recipe validation failed: ${(error as Error).message}`);
  process.exitCode = 1;
}
