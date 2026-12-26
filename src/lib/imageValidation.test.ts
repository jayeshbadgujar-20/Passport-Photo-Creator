import { describe, expect, it } from 'vitest';
import {
  calculateDownscaledDimensions,
  detectDeclaredFormat,
  detectFormatFromBytes,
  formatFileSize,
  MAX_FILE_SIZE_BYTES,
  MAX_IMAGE_DIMENSION_PX,
  validateFileMetadata,
  validateImageFile,
} from './imageValidation';

const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
const TEXT_BYTES = new Uint8Array([0x68, 0x65, 0x6c, 0x6c, 0x6f, 0x20, 0x77, 0x6f, 0x72, 0x6c, 0x64]);

function makeFile(bytes: Uint8Array<ArrayBuffer>, name: string, type: string): File {
  return new File([bytes], name, { type });
}

describe('detectDeclaredFormat', () => {
  it('recognizes JPEG and PNG MIME types', () => {
    expect(detectDeclaredFormat({ name: 'photo.jpg', type: 'image/jpeg' })).toBe('jpeg');
    expect(detectDeclaredFormat({ name: 'photo.png', type: 'image/png' })).toBe('png');
  });

  it('falls back to extension when MIME type is empty', () => {
    expect(detectDeclaredFormat({ name: 'PHOTO.JPG', type: '' })).toBe('jpeg');
    expect(detectDeclaredFormat({ name: 'photo.jpeg', type: '' })).toBe('jpeg');
    expect(detectDeclaredFormat({ name: 'portrait.PNG', type: '' })).toBe('png');
  });

  it('returns null for unsupported formats', () => {
    expect(detectDeclaredFormat({ name: 'photo.webp', type: 'image/webp' })).toBeNull();
    expect(detectDeclaredFormat({ name: 'doc.pdf', type: 'application/pdf' })).toBeNull();
    expect(detectDeclaredFormat({ name: 'photo.gif', type: 'image/gif' })).toBeNull();
  });
});

describe('detectFormatFromBytes', () => {
  it('detects JPEG and PNG signatures', () => {
    expect(detectFormatFromBytes(JPEG_BYTES)).toBe('jpeg');
    expect(detectFormatFromBytes(PNG_BYTES)).toBe('png');
  });

  it('rejects unknown or truncated signatures', () => {
    expect(detectFormatFromBytes(TEXT_BYTES)).toBeNull();
    expect(detectFormatFromBytes(new Uint8Array([0xff, 0xd8]))).toBeNull();
    expect(detectFormatFromBytes(new Uint8Array([]))).toBeNull();
  });
});

describe('validateFileMetadata', () => {
  it('accepts valid JPEG and PNG metadata', () => {
    expect(validateFileMetadata({ name: 'a.jpg', type: 'image/jpeg', size: 1024 })).toEqual({
      ok: true,
      format: 'jpeg',
    });
    expect(validateFileMetadata({ name: 'b.png', type: 'image/png', size: 2048 })).toEqual({
      ok: true,
      format: 'png',
    });
  });

  it('rejects empty files', () => {
    const result = validateFileMetadata({ name: 'empty.jpg', type: 'image/jpeg', size: 0 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('EMPTY_FILE');
  });

  it('rejects HEIC and HEIF files with a specific error', () => {
    const byExt = validateFileMetadata({ name: 'iphone.HEIC', type: '', size: 1000 });
    expect(byExt.ok).toBe(false);
    if (!byExt.ok) {
      expect(byExt.error.code).toBe('HEIC_NOT_SUPPORTED');
      expect(byExt.error.message).toMatch(/HEIC/i);
    }

    const byMime = validateFileMetadata({ name: 'photo.bin', type: 'image/heif', size: 1000 });
    expect(byMime.ok).toBe(false);
    if (!byMime.ok) expect(byMime.error.code).toBe('HEIC_NOT_SUPPORTED');
  });

  it('rejects files exceeding the max size limit', () => {
    const result = validateFileMetadata({
      name: 'huge.jpg',
      type: 'image/jpeg',
      size: MAX_FILE_SIZE_BYTES + 1,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('FILE_TOO_LARGE');
  });

  it('rejects unsupported MIME types like SVG, WebP, and PDF', () => {
    for (const [name, type] of [
      ['anim.webp', 'image/webp'],
      ['vector.svg', 'image/svg+xml'],
      ['scan.pdf', 'application/pdf'],
      ['note.txt', 'text/plain'],
    ] as const) {
      const result = validateFileMetadata({ name, type, size: 512 });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('UNSUPPORTED_TYPE');
    }
  });
});

describe('validateImageFile', () => {
  it('accepts valid JPEG and PNG files matching magic bytes', async () => {
    const jpg = makeFile(JPEG_BYTES, 'passport.jpg', 'image/jpeg');
    const png = makeFile(PNG_BYTES, 'passport.png', 'image/png');

    expect(await validateImageFile(jpg)).toEqual({ ok: true, format: 'jpeg' });
    expect(await validateImageFile(png)).toEqual({ ok: true, format: 'png' });
  });

  it('rejects renamed non-image files with spoofed extension/MIME type', async () => {
    const spoofedJpg = makeFile(TEXT_BYTES, 'fake.jpg', 'image/jpeg');
    const result = await validateImageFile(spoofedJpg);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('INVALID_CONTENT');
  });

  it('trusts valid magic bytes even if extension was swapped', async () => {
    const pngNamedJpg = makeFile(PNG_BYTES, 'actually-png.jpg', 'image/jpeg');
    expect(await validateImageFile(pngNamedJpg)).toEqual({ ok: true, format: 'png' });
  });
});

describe('calculateDownscaledDimensions', () => {
  it('leaves images within max dimension unchanged', () => {
    expect(calculateDownscaledDimensions(1200, 1600)).toEqual({
      width: 1200,
      height: 1600,
      wasDownscaled: false,
    });
    expect(calculateDownscaledDimensions(MAX_IMAGE_DIMENSION_PX, 2000)).toEqual({
      width: MAX_IMAGE_DIMENSION_PX,
      height: 2000,
      wasDownscaled: false,
    });
  });

  it('downscales oversized landscape and portrait images proportionally', () => {
    expect(calculateDownscaledDimensions(8192, 4096, 4096)).toEqual({
      width: 4096,
      height: 2048,
      wasDownscaled: true,
    });
    expect(calculateDownscaledDimensions(3000, 6000, 4096)).toEqual({
      width: 2048,
      height: 4096,
      wasDownscaled: true,
    });
  });

  it('handles non-positive dimensions safely', () => {
    expect(calculateDownscaledDimensions(0, 100)).toEqual({
      width: 0,
      height: 0,
      wasDownscaled: false,
    });
  });
});

describe('formatFileSize', () => {
  it('formats bytes, KB, and MB cleanly', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(150 * 1024)).toBe('150 KB');
    expect(formatFileSize(2.5 * 1024 * 1024)).toBe('2.5 MB');
  });
});
