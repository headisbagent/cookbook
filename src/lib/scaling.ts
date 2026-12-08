import type { Ingredient, NumericQuantity, Quantity } from './types';

/** Keep authoritative fractions in the data; convert only for scaling or display. */
export function numericValue(quantity: NumericQuantity): number {
  const value = typeof quantity === 'number' ? quantity : quantity.numerator / quantity.denominator;
  if (!Number.isFinite(value) || value <= 0) throw new RangeError('Quantity must be finite and positive.');
  return value;
}

export function scaleQuantity(quantity: Quantity, factor: number): Quantity {
  if (!Number.isFinite(factor) || factor <= 0) throw new RangeError('Serving factor must be finite and positive.');
  if (typeof quantity === 'object' && 'text' in quantity) return { ...quantity };
  if (typeof quantity === 'object' && 'min' in quantity) {
    return { min: numericValue(quantity.min) * factor, max: numericValue(quantity.max) * factor };
  }
  return numericValue(quantity) * factor;
}

export function scaleIngredient(ingredient: Ingredient, factor: number): Ingredient {
  if (!Number.isFinite(factor) || factor <= 0) throw new RangeError('Serving factor must be finite and positive.');
  return {
    ...ingredient,
    ...(ingredient.quantity !== undefined && ingredient.scalable !== false
      ? { quantity: scaleQuantity(ingredient.quantity, factor) }
      : {}),
    ...(ingredient.alternateQuantities ? {
      alternateQuantities: ingredient.alternateQuantities.map(amount => ({
        ...amount,
        quantity: ingredient.scalable === false ? amount.quantity : scaleQuantity(amount.quantity, factor),
      })),
    } : {}),
  };
}

const fractions: Record<number, string> = { 1: '⅛', 2: '¼', 3: '⅜', 4: '½', 5: '⅝', 6: '¾', 7: '⅞' };

export function formatNumber(value: number): string {
  if (!Number.isFinite(value) || value < 0) throw new RangeError('Display quantity must be finite and nonnegative.');
  const whole = Math.floor(value);
  const fraction = value - whole;
  const eighths = Math.round(fraction * 8);
  if (eighths > 0 && eighths < 8 && Math.abs(fraction - eighths / 8) < 0.00001) {
    return `${whole || ''}${whole ? ' ' : ''}${fractions[eighths]}`;
  }
  for (const [part, glyph] of [[1 / 3, '⅓'], [2 / 3, '⅔']] as const) {
    if (Math.abs(fraction - part) < 0.00001) return `${whole || ''}${whole ? ' ' : ''}${glyph}`;
  }
  // Retain useful precision without converting a tiny positive quantity into zero.
  return new Intl.NumberFormat('en-US', { maximumSignificantDigits: 4, useGrouping: false }).format(value);
}

export function formatQuantity(quantity: Quantity | undefined, factor = 1): string {
  if (quantity === undefined) return '';
  const scaled = scaleQuantity(quantity, factor);
  if (typeof scaled === 'object' && 'text' in scaled) return scaled.text;
  if (typeof scaled === 'object' && 'min' in scaled) return `${formatNumber(numericValue(scaled.min))}–${formatNumber(numericValue(scaled.max))}`;
  return formatNumber(numericValue(scaled));
}
