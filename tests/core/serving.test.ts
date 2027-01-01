import { describe, expect, it } from 'vitest';
import {
  nonnegativeQuantity, scaleKnownAmount, servingAmount,
} from '../../src/core/serving';

describe('serving quantities and measurement', () => {
  it('scales a labeled 28 g, 150 kcal serving to 42 g and 225 kcal for 1.5 servings', () => {
    expect(servingAmount(1.5, { grams: 28 }, 'g')).toBe(42);
    expect(scaleKnownAmount(1.5, 150)).toBe(225);
  });

  it('uses the food-specific volume when available', () => {
    expect(servingAmount(0.5, { grams: 125, milliliters: 100 }, 'mL')).toBe(50);
  });

  it('rejects unknown mass-to-volume relationships', () => {
    expect(() => servingAmount(1, { grams: 28 }, 'mL')).toThrow(/conversion/i);
    expect(() => servingAmount(1, { milliliters: 28 }, 'g')).toThrow(/conversion/i);
  });

  it('keeps a known zero distinct from an unknown amount', () => {
    expect(scaleKnownAmount(1.5, null)).toBeNull();
    expect(scaleKnownAmount(1.5, 0)).toBe(0);
    expect(scaleKnownAmount(0, 15)).toBe(0);
  });

  it.each([-1, NaN, Infinity, -Infinity])('rejects invalid quantity %s', (quantity) => {
    expect(() => nonnegativeQuantity(quantity)).toThrow(RangeError);
    expect(() => scaleKnownAmount(quantity, null)).toThrow(RangeError);
  });

  it('rejects zero, negative and nonfinite conversion factors and overflowed results', () => {
    for (const grams of [0, -1, Infinity, NaN]) {
      expect(() => servingAmount(1, { grams }, 'g')).toThrow(RangeError);
    }
    expect(() => scaleKnownAmount(2, Number.MAX_VALUE)).toThrow(RangeError);
    expect(() => servingAmount(2, { grams: Number.MAX_VALUE }, 'g')).toThrow(RangeError);
  });
});
