import type { ImageValidationError, SupportedImageFormat } from '../types';

export const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB
export const MAX_IMAGE_DIMENSION_PX = 4096;

export const ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/png'] as const;
export const ACCEPTED_EXTENSIONS = ['.jpg', '.jpeg', '.png'] as const;
const HEIC_MIME_TYPES = ['image/heic', 'image/heif', 'image/heic-sequence', 'image/heif-sequence'];
const HEIC_EXTENSIONS = ['.heic', '.heif'];

const JPEG_SIGNATURE = [0xff, 0xd8, 0xff] as const;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;

export type ValidationResult =
  | { ok: true; format: SupportedImageFormat }
  | { ok: false; error: ImageValidationError };

export interface Dimensions {
  width: number;
  height: number;
}

function getFileExtension(fileName: string): string {
  const lastDot = fileName.lastIndexOf('.');
  if (lastDot < 0) return '';
  return fileName.slice(lastDot).toLowerCase();
}

export function isHeicFile(file: Pick<File, 'name' | 'type'>): boolean {
  const mime = file.type.toLowerCase();
  const ext = getFileExtension(file.name);
  return HEIC_MIME_TYPES.includes(mime) || HEIC_EXTENSIONS.includes(ext);
}

export function detectDeclaredFormat(file: Pick<File, 'name' | 'type'>): SupportedImageFormat | null {
  const mime = file.type.toLowerCase();
  const ext = getFileExtension(file.name);

  if (mime === 'image/jpeg') return 'jpeg';
  if (mime === 'image/png') return 'png';

  // Some browsers or drag sources leave file.type empty; fall back to extension.
  if (mime === '') {
    if (ext === '.jpg' || ext === '.jpeg') return 'jpeg';
    if (ext === '.png') return 'png';
  }

  return null;
}

function matchesSignature(bytes: Uint8Array, signature: readonly number[]): boolean {
  if (bytes.length < signature.length) return false;
  for (let i = 0; i < signature.length; i += 1) {
    if (bytes[i] !== signature[i]) return false;
  }
  return true;
}

export function detectFormatFromBytes(bytes: Uint8Array): SupportedImageFormat | null {
  if (matchesSignature(bytes, JPEG_SIGNATURE)) return 'jpeg';
  if (matchesSignature(bytes, PNG_SIGNATURE)) return 'png';
  return null;
}

export function validateFileMetadata(file: Pick<File, 'name' | 'type' | 'size'>): ValidationResult {
  if (file.size === 0) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_FILE',
        message: 'This file is empty. Please choose a valid JPG or PNG photo.',
      },
    };
  }

  if (isHeicFile(file)) {
    return {
      ok: false,
      error: {
        code: 'HEIC_NOT_SUPPORTED',
        message:
          'HEIC/HEIF photos are not supported in this browser. Please convert your photo to JPG or PNG and try again.',
      },
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      ok: false,
      error: {
        code: 'FILE_TOO_LARGE',
        message: `This file is too large (${formatFileSize(file.size)}). Please choose a JPG or PNG under ${formatFileSize(MAX_FILE_SIZE_BYTES)}.`,
      },
    };
  }

  const declaredFormat = detectDeclaredFormat(file);
  if (!declaredFormat) {
    return {
      ok: false,
      error: {
        code: 'UNSUPPORTED_TYPE',
        message: 'Unsupported file format. Please upload a JPG or PNG image.',
      },
    };
  }

  return { ok: true, format: declaredFormat };
}

export async function readHeaderBytes(file: Blob, length = 12): Promise<Uint8Array> {
  const slice = file.slice(0, length);
  if (typeof slice.arrayBuffer === 'function') {
    const buffer = await slice.arrayBuffer();
    return new Uint8Array(buffer);
  }

  // Fallback for environments where Blob.prototype.arrayBuffer is unavailable.
  return new Promise<Uint8Array>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(new Uint8Array(reader.result));
      } else {
        reject(new Error('Could not read file header bytes.'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('Could not read file header bytes.'));
    reader.readAsArrayBuffer(slice);
  });
}

export async function validateImageFile(file: File): Promise<ValidationResult> {
  const metadataResult = validateFileMetadata(file);
  if (!metadataResult.ok) {
    return metadataResult;
  }

  let headerBytes: Uint8Array;
  try {
    headerBytes = await readHeaderBytes(file, 12);
  } catch {
    return {
      ok: false,
      error: {
        code: 'INVALID_CONTENT',
        message: 'Could not read this file. Please try selecting it again.',
      },
    };
  }

  const actualFormat = detectFormatFromBytes(headerBytes);
  if (!actualFormat) {
    return {
      ok: false,
      error: {
        code: 'INVALID_CONTENT',
        message:
          'This file does not appear to be a valid JPG or PNG image. Please check the file and try again.',
      },
    };
  }

  return { ok: true, format: actualFormat };
}

export function calculateDownscaledDimensions(
  width: number,
  height: number,
  maxDimension: number = MAX_IMAGE_DIMENSION_PX,
): Dimensions & { wasDownscaled: boolean } {
  if (width <= 0 || height <= 0) {
    return { width: 0, height: 0, wasDownscaled: false };
  }

  const largest = Math.max(width, height);
  if (largest <= maxDimension) {
    return { width, height, wasDownscaled: false };
  }

  const scale = maxDimension / largest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    wasDownscaled: true,
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(mb >= 100 ? 0 : 1)} MB`;
}
