export interface ServingConversion {
  grams?: number;
  milliliters?: number;
}

export function nonnegativeQuantity(value: number): number {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError('Quantity must be finite and nonnegative.');
  }
  return value === 0 ? 0 : value;
}

export function servingAmount(
  servings: number,
  conversion: ServingConversion,
  unit: 'g' | 'mL',
): number {
  const perServing = unit === 'g' ? conversion.grams : conversion.milliliters;
  if (perServing === undefined || !Number.isFinite(perServing) || perServing <= 0) {
    throw new RangeError(`A positive food-specific conversion to ${unit} is required.`);
  }
  return nonnegativeQuantity(nonnegativeQuantity(servings) * perServing);
}

export function scaleKnownAmount(servings: number, perServing: number | null): number | null {
  const quantity = nonnegativeQuantity(servings);
  if (perServing === null) return null;
  return nonnegativeQuantity(quantity * nonnegativeQuantity(perServing));
}
