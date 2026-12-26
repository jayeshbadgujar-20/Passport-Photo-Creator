import { describe, expect, it } from 'vitest';
import { calculateLayout } from './layout';

describe('calculateLayout', () => {
  it('fits 6 copies of 35x45 mm on 4x6 paper', () => {
    const layout = calculateLayout('4x6', { wMm: 35, hMm: 45 });
    expect(layout.fits).toBe(true);
    expect(layout.maxCopies).toBe(6);
    expect(layout.copies).toBe(6);
    expect(layout.slots).toHaveLength(6);
  });

  it('fits 30 copies of 35x45 mm on A4 paper in portrait orientation', () => {
    const layout = calculateLayout('a4', { wMm: 35, hMm: 45 });
    expect(layout.fits).toBe(true);
    expect(layout.orientation).toBe('portrait');
    expect(layout.cols).toBe(5);
    expect(layout.rows).toBe(6);
    expect(layout.maxCopies).toBe(30);
    expect(layout.slots).toHaveLength(30);
  });

  it('picks landscape orientation when it fits more photos', () => {
    // Wide photo (60 x 35) fits better on landscape 4x6 than portrait 4x6.
    const layout = calculateLayout('4x6', { wMm: 60, hMm: 35 });
    expect(layout.fits).toBe(true);
    expect(layout.orientation).toBe('landscape');
    expect(layout.maxCopies).toBe(4);
  });

  it('clamps requested copies between 1 and maxCopies', () => {
    expect(calculateLayout('4x6', { wMm: 35, hMm: 45 }, 3).copies).toBe(3);
    expect(calculateLayout('4x6', { wMm: 35, hMm: 45 }, 99).copies).toBe(6);
    expect(calculateLayout('4x6', { wMm: 35, hMm: 45 }, 0).copies).toBe(1);
  });

  it('reports fits=false when a custom photo size is too large for the paper', () => {
    const layout = calculateLayout('4x6', { wMm: 150, hMm: 150 });
    expect(layout.fits).toBe(false);
    expect(layout.maxCopies).toBe(0);
    expect(layout.slots).toHaveLength(0);
  });
});
