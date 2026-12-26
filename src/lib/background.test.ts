import { describe, expect, it } from 'vitest';
import {
  colorDistance,
  compositeWithPersonMask,
  featherMask,
  floodFillBackground,
  parseHexColor,
} from './background';

function makeImage(width: number, height: number, fill: [number, number, number, number]): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    data[i * 4] = fill[0];
    data[i * 4 + 1] = fill[1];
    data[i * 4 + 2] = fill[2];
    data[i * 4 + 3] = fill[3];
  }
  return data;
}

function getPixel(data: Uint8ClampedArray, width: number, x: number, y: number): [number, number, number, number] {
  const off = (y * width + x) * 4;
  return [data[off] ?? 0, data[off + 1] ?? 0, data[off + 2] ?? 0, data[off + 3] ?? 0];
}

function setPixel(
  data: Uint8ClampedArray,
  width: number,
  x: number,
  y: number,
  color: [number, number, number, number],
): void {
  const off = (y * width + x) * 4;
  data[off] = color[0];
  data[off + 1] = color[1];
  data[off + 2] = color[2];
  data[off + 3] = color[3];
}

describe('background helpers', () => {
  it('parses 3-digit and 6-digit hex colors', () => {
    expect(parseHexColor('#fff')).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseHexColor('#d8e8f8')).toEqual({ r: 216, g: 232, b: 248 });
    expect(parseHexColor('invalid')).toBeNull();
  });

  it('computes Euclidean RGB color distance', () => {
    expect(colorDistance(0, 0, 0, 0, 0, 0)).toBe(0);
    expect(colorDistance(0, 0, 0, 3, 4, 0)).toBe(5);
  });

  it('replaces connected edge wall pixels while preserving center subject', () => {
    const w = 5;
    const h = 5;
    const img = makeImage(w, h, [230, 230, 230, 255]); // light gray wall
    // Put a dark square "person" in the center (2,2), (3,2), (2,3)
    setPixel(img, w, 2, 2, [40, 30, 25, 255]);
    setPixel(img, w, 3, 2, [40, 30, 25, 255]);
    setPixel(img, w, 2, 3, [40, 30, 25, 255]);

    const result = floodFillBackground(img, w, h, '#ffffff', 25);

    // Top-left wall pixel changed to pure white
    expect(getPixel(result, w, 0, 0)).toEqual([255, 255, 255, 255]);
    // Top-right wall pixel changed to pure white
    expect(getPixel(result, w, 4, 0)).toEqual([255, 255, 255, 255]);
    // Subject center pixel preserved
    expect(getPixel(result, w, 2, 2)).toEqual([40, 30, 25, 255]);
    expect(getPixel(result, w, 2, 3)).toEqual([40, 30, 25, 255]);
  });

  it('composites transparent PNG edge pixels onto the target background color', () => {
    const w = 3;
    const h = 3;
    const img = makeImage(w, h, [0, 0, 0, 0]);
    setPixel(img, w, 1, 1, [20, 40, 60, 255]);

    const result = floodFillBackground(img, w, h, '#d8e8f8', 10);
    expect(getPixel(result, w, 0, 0)).toEqual([216, 232, 248, 255]);
    expect(getPixel(result, w, 1, 1)).toEqual([20, 40, 60, 255]);
  });

  it('blends foreground and background cleanly with a v2 person mask', () => {
    const w = 2;
    const h = 1;
    const img = makeImage(w, h, [100, 100, 100, 255]);
    const mask = new Float32Array([0, 1]); // left = background, right = person
    const result = compositeWithPersonMask(img, mask, w, h, '#ffffff');
    expect(getPixel(result, w, 0, 0)).toEqual([255, 255, 255, 255]);
    expect(getPixel(result, w, 1, 0)).toEqual([100, 100, 100, 255]);
  });

  it('feathers a hard mask using a 3x3 box blur', () => {
    const mask = new Float32Array([0, 0, 0, 0, 1, 0, 0, 0, 0]);
    const out = featherMask(mask, 3, 3);
    expect(out[4]).toBeCloseTo(1 / 9, 5);
    expect(out[0]).toBeCloseTo(1 / 4, 5);
  });
});
