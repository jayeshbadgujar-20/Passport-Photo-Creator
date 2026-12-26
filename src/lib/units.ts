import type { PaperSize, PhotoSize } from '../types';

export const DPI = 300;
export const MM_PER_INCH = 25.4;

export const MIN_PHOTO_MM = 15;
export const MAX_PHOTO_MM = 150;

export interface PaperDimensionsMm {
  id: PaperSize;
  label: string;
  wMm: number;
  hMm: number;
}

export const PAPER_SIZES: Record<PaperSize, PaperDimensionsMm> = {
  '4x6': {
    id: '4x6',
    label: '4 × 6 in (102 × 152 mm)',
    wMm: 101.6,
    hMm: 152.4,
  },
  a4: {
    id: 'a4',
    label: 'A4 (210 × 297 mm)',
    wMm: 210,
    hMm: 297,
  },
};

export interface PhotoSizePreset {
  id: string;
  label: string;
  region: string;
  size: PhotoSize;
}

export const PHOTO_SIZE_PRESETS: readonly PhotoSizePreset[] = [
  { id: 'eu-india-uk', label: '35 × 45 mm', region: 'India / EU / UK', size: { wMm: 35, hMm: 45 } },
  { id: 'us-2x2', label: '51 × 51 mm (2 × 2 in)', region: 'USA / India Visa', size: { wMm: 50.8, hMm: 50.8 } },
  { id: 'square-35', label: '35 × 35 mm', region: 'Square ID', size: { wMm: 35, hMm: 35 } },
  { id: 'china', label: '33 × 48 mm', region: 'China', size: { wMm: 33, hMm: 48 } },
  { id: 'japan-40x50', label: '40 × 50 mm', region: 'ID / Resume', size: { wMm: 40, hMm: 50 } },
  { id: 'canada', label: '50 × 70 mm', region: 'Canada', size: { wMm: 50, hMm: 70 } },
] as const;

export function mmToPx(mm: number, dpi: number = DPI): number {
  return Math.round((mm * dpi) / MM_PER_INCH);
}

export function pxToMm(px: number, dpi: number = DPI): number {
  return (px * MM_PER_INCH) / dpi;
}

export function isValidPhotoSize(size: PhotoSize): boolean {
  return (
    Number.isFinite(size.wMm) &&
    Number.isFinite(size.hMm) &&
    size.wMm >= MIN_PHOTO_MM &&
    size.hMm >= MIN_PHOTO_MM &&
    size.wMm <= MAX_PHOTO_MM &&
    size.hMm <= MAX_PHOTO_MM
  );
}
