import { describe, expect, it } from 'vitest';
import { isValidPhotoSize, mmToPx, pxToMm } from './units';

describe('units', () => {
  it('converts millimetres to 300 DPI pixels using Math.round(mm * 300 / 25.4)', () => {
    expect(mmToPx(25.4)).toBe(300);
    expect(mmToPx(35)).toBe(413);
    expect(mmToPx(45)).toBe(531);
    expect(mmToPx(50.8)).toBe(600);
    expect(mmToPx(0)).toBe(0);
  });

  it('converts pixels back to millimetres', () => {
    expect(pxToMm(300)).toBeCloseTo(25.4, 5);
    expect(pxToMm(600)).toBeCloseTo(50.8, 5);
  });

  it('validates photo size bounds', () => {
    expect(isValidPhotoSize({ wMm: 35, hMm: 45 })).toBe(true);
    expect(isValidPhotoSize({ wMm: 10, hMm: 45 })).toBe(false);
    expect(isValidPhotoSize({ wMm: 35, hMm: 200 })).toBe(false);
    expect(isValidPhotoSize({ wMm: Number.NaN, hMm: 45 })).toBe(false);
  });
});
