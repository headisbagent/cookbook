import type { Recipe } from './types';

export function formatDuration(minutes: number | null): string {
  if (minutes === null) return '—';
  if (minutes < 60) return minutes + ' min';
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return hours + ' hr' + (remainder ? ' ' + remainder + ' min' : '');
}

export function formatYield(amount: number, unit: Recipe['yieldUnit'] = 'serving'): string {
  return amount + ' ' + unit + (amount === 1 ? '' : unit === 'batch' ? 'es' : 's');
}

export function yieldControlLabel(unit: Recipe['yieldUnit']): string {
  if (unit === 'batch') return 'Batches';
  if (unit === 'cup') return 'Yield (cups)';
  if (unit === 'cookie') return 'Cookies';
  return 'Servings';
}
