/** Recipe JSON is authoritative; keep this contract aligned with schemas/recipe.schema.json. */
export type NumericQuantity = number | { numerator: number; denominator: number };
export type Quantity = NumericQuantity | { min: NumericQuantity; max: NumericQuantity } | { text: string };
export interface Ingredient {
  id: string;
  name: string;
  quantity?: Quantity;
  unit?: string;
  preparation?: string;
  optional?: boolean;
  scalable?: boolean;
}
export interface Instruction {
  id: string;
  text: string;
  timer?: { seconds: number; label: string };
  temperature?: { value: number; unit: 'C' | 'F'; target: 'oven' | 'food' | 'pan' };
}
export interface Recipe {
  schemaVersion: 1;
  id: string;
  title: string;
  description: string;
  cuisines: string[];
  categories: string[];
  tags: string[];
  servings: number;
  timing: { prepMinutes: number; cookMinutes: number; restMinutes: number; totalMinutes: number };
  ingredientGroups: { title: string; ingredients: Ingredient[] }[];
  instructionGroups: { title: string; steps: Instruction[] }[];
  equipment: string[];
  notes: string[];
  techniques: { title: string; text: string }[];
  substitutions: { ingredient: string; substitute: string }[];
  makeAhead: string[];
  storage: string[];
  status: 'draft' | 'tested' | 'favorite' | 'archived';
  isDemo: boolean;
  source: { name: string; url?: string; author?: string; type: 'original' | 'adapted' | 'conversation' | 'demonstration' };
  photos: { src: string; alt: string; credit?: string; sourceUrl?: string }[];
  revisions: { date: string; summary: string }[];
}
export interface Collection {
  schemaVersion: 1;
  id: string;
  title: string;
  description: string;
  isDemo: boolean;
  recipeIds: string[];
}
