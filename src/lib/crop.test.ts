import { describe, expect, it } from 'vitest';
import { clampNormalizedOffset, clampOffset, getCoverScale, getRotatedBounds } from './crop';

describe('crop math', () => {
  it('computes minimum cover scale so no empty edge appears', () => {
    expect(getCoverScale(1000, 1000, 350, 450)).toBeCloseTo(0.45, 5);
    expect(getCoverScale(2000, 1000, 350, 450)).toBeCloseTo(0.45, 5);
    expect(getCoverScale(500, 1000, 350, 450)).toBeCloseTo(0.7, 5);
  });

  it('clamps offset to prevent empty edges at zoom=1', () => {
    // 1000x1000 in 350x450 frame -> scale = 0.45 -> drawn 450x450 -> maxOffsetX = 50, maxOffsetY = 0
    expect(
      clampOffset({
        imgWidth: 1000,
        imgHeight: 1000,
        frameWidth: 350,
        frameHeight: 450,
        zoom: 1,
        offset: { x: 200, y: 50 },
      }),
    ).toEqual({ x: 50, y: 0 });

    expect(
      clampOffset({
        imgWidth: 1000,
        imgHeight: 1000,
        frameWidth: 350,
        frameHeight: 450,
        zoom: 1,
        offset: { x: -200, y: -50 },
      }),
    ).toEqual({ x: -50, y: 0 });
  });

  it('allows larger offset range when zoomed in', () => {
    const result = clampOffset({
      imgWidth: 1000,
      imgHeight: 1000,
      frameWidth: 350,
      frameHeight: 450,
      zoom: 2,
      offset: { x: 100, y: 100 },
    });
    expect(result).toEqual({ x: 100, y: 100 });
  });

  it('clamps normalized offset consistently with frame dimensions', () => {
    const clamped = clampNormalizedOffset(1000, 1000, 350, 450, 1, { x: 2, y: 2 });
    expect(clamped.x).toBeCloseTo(50 / 350, 5);
    expect(clamped.y).toBe(0);
  });

  it('swaps dimensions on 90/270 degree rotations', () => {
    expect(getRotatedBounds(800, 600, 0)).toEqual({ width: 800, height: 600 });
    expect(getRotatedBounds(800, 600, 90)).toEqual({ width: 600, height: 800 });
    expect(getRotatedBounds(800, 600, 180)).toEqual({ width: 800, height: 600 });
    expect(getRotatedBounds(800, 600, 270)).toEqual({ width: 600, height: 800 });
  });
});
