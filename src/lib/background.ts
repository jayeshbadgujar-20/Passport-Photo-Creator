export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export const BACKGROUND_PRESETS: readonly { id: string; label: string; color: string | null }[] = [
  { id: 'original', label: 'Original', color: null },
  { id: 'white', label: 'White', color: '#ffffff' },
  { id: 'light-blue', label: 'Light Blue', color: '#d8e8f8' },
  { id: 'light-gray', label: 'Light Gray', color: '#e5e7eb' },
] as const;

export function parseHexColor(hex: string): RgbColor | null {
  const normalized = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(normalized)) {
    const r = parseInt(normalized.charAt(0).repeat(2), 16);
    const g = parseInt(normalized.charAt(1).repeat(2), 16);
    const b = parseInt(normalized.charAt(2).repeat(2), 16);
    return { r, g, b };
  }
  if (/^[0-9a-fA-F]{6}$/.test(normalized)) {
    const r = parseInt(normalized.slice(0, 2), 16);
    const g = parseInt(normalized.slice(2, 4), 16);
    const b = parseInt(normalized.slice(4, 6), 16);
    return { r, g, b };
  }
  return null;
}

export function colorDistance(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number,
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * v1 background replacement: flood-fills pixels connected to the top, left,
 * and right edges that are within Euclidean RGB `tolerance` of the seed color,
 * replacing them with `targetHex`. Returns a new Uint8ClampedArray (pure).
 */
export function floodFillBackground(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  targetHex: string,
  tolerance: number,
): Uint8ClampedArray {
  const target = parseHexColor(targetHex);
  const out = new Uint8ClampedArray(data);
  if (!target || width <= 0 || height <= 0) {
    return out;
  }

  const totalPixels = width * height;
  const visited = new Uint8Array(totalPixels);
  const queue = new Int32Array(totalPixels);
  let head = 0;
  let tail = 0;

  // Estimate background reference color from the average of top/left/right edge corners & midpoints.
  const seedIndices: number[] = [];
  for (let x = 0; x < width; x += 1) {
    seedIndices.push(x); // top edge
  }
  const sideMaxY = Math.max(1, Math.floor(height * 0.85));
  for (let y = 1; y < sideMaxY; y += 1) {
    seedIndices.push(y * width); // left edge
    if (width > 1) {
      seedIndices.push(y * width + (width - 1)); // right edge
    }
  }

  const tryEnqueue = (pixelIndex: number, refR: number, refG: number, refB: number) => {
    if (visited[pixelIndex]) return;
    const off = pixelIndex * 4;
    const r = data[off] ?? 0;
    const g = data[off + 1] ?? 0;
    const b = data[off + 2] ?? 0;
    const a = data[off + 3] ?? 255;

    // Transparent pixels are always replaced by background color.
    if (a < 20 || colorDistance(r, g, b, refR, refG, refB) <= tolerance) {
      visited[pixelIndex] = 1;
      queue[tail] = pixelIndex;
      tail += 1;
    }
  };

  for (const idx of seedIndices) {
    if (visited[idx]) continue;
    const off = idx * 4;
    const seedR = data[off] ?? 0;
    const seedG = data[off + 1] ?? 0;
    const seedB = data[off + 2] ?? 0;

    visited[idx] = 1;
    queue[tail] = idx;
    tail += 1;

    while (head < tail) {
      const curr = queue[head] ?? 0;
      head += 1;

      const x = curr % width;
      const y = (curr - x) / width;

      const cOff = curr * 4;
      const cR = data[cOff] ?? 0;
      const cG = data[cOff + 1] ?? 0;
      const cB = data[cOff + 2] ?? 0;
      const cA = data[cOff + 3] ?? 255;

      // Replace pixel with target background color.
      out[cOff] = target.r;
      out[cOff + 1] = target.g;
      out[cOff + 2] = target.b;
      out[cOff + 3] = 255;

      // Use seed color when comparing to prevent color-drift across clothing/skin.
      const refR = cA < 20 ? seedR : seedR * 0.75 + cR * 0.25;
      const refG = cA < 20 ? seedG : seedG * 0.75 + cG * 0.25;
      const refB = cA < 20 ? seedB : seedB * 0.75 + cB * 0.25;

      if (x > 0) tryEnqueue(curr - 1, refR, refG, refB);
      if (x < width - 1) tryEnqueue(curr + 1, refR, refG, refB);
      if (y > 0) tryEnqueue(curr - width, refR, refG, refB);
      if (y < height - 1) tryEnqueue(curr + width, refR, refG, refB);
    }
  }

  return out;
}

/**
 * v2 compositing helper: blends foreground image over target solid color using
 * a per-pixel person mask (0 = background, 1 = person) with optional feathering.
 */
export function compositeWithPersonMask(
  data: Uint8ClampedArray,
  personMask: Float32Array,
  width: number,
  height: number,
  targetHex: string,
): Uint8ClampedArray {
  const target = parseHexColor(targetHex);
  const out = new Uint8ClampedArray(data);
  if (!target || width <= 0 || height <= 0 || personMask.length < width * height) {
    return out;
  }

  const totalPixels = width * height;
  for (let i = 0; i < totalPixels; i += 1) {
    const off = i * 4;
    const rawAlpha = personMask[i] ?? 0;
    const fgAlpha = Math.max(0, Math.min(1, rawAlpha)) * ((data[off + 3] ?? 255) / 255);
    const inv = 1 - fgAlpha;

    out[off] = Math.round((data[off] ?? 0) * fgAlpha + target.r * inv);
    out[off + 1] = Math.round((data[off + 1] ?? 0) * fgAlpha + target.g * inv);
    out[off + 2] = Math.round((data[off + 2] ?? 0) * fgAlpha + target.b * inv);
    out[off + 3] = 255;
  }

  return out;
}

/**
 * Fast 3x3 box blur to feather a binary/soft person mask for cleaner hair edges.
 */
export function featherMask(mask: Float32Array, width: number, height: number): Float32Array {
  const out = new Float32Array(mask.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        const ny = y + dy;
        if (ny < 0 || ny >= height) continue;
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = x + dx;
          if (nx < 0 || nx >= width) continue;
          sum += mask[ny * width + nx] ?? 0;
          count += 1;
        }
      }
      out[y * width + x] = count > 0 ? sum / count : 0;
    }
  }
  return out;
}
