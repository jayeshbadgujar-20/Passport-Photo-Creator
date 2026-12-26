import type { PaperOrientation, PaperSize, PhotoSize } from '../types';
import { PAPER_SIZES } from './units';

export const MARGIN_MM = 4;
export const GAP_MM = 2;

export interface SlotMm {
  xMm: number;
  yMm: number;
  wMm: number;
  hMm: number;
}

export interface SheetLayout {
  paper: PaperSize;
  orientation: PaperOrientation;
  paperWMm: number;
  paperHMm: number;
  cols: number;
  rows: number;
  maxCopies: number;
  copies: number;
  slots: SlotMm[];
  fits: boolean;
}

function fitCount(usableMm: number, itemMm: number, gapMm: number): number {
  if (itemMm <= 0 || usableMm < itemMm) return 0;
  return Math.floor((usableMm + gapMm) / (itemMm + gapMm));
}

function computeForOrientation(
  paper: PaperSize,
  orientation: PaperOrientation,
  photo: PhotoSize,
  marginMm: number,
  gapMm: number,
): Omit<SheetLayout, 'copies' | 'slots' | 'fits'> {
  const base = PAPER_SIZES[paper];
  const paperWMm = orientation === 'portrait' ? Math.min(base.wMm, base.hMm) : Math.max(base.wMm, base.hMm);
  const paperHMm = orientation === 'portrait' ? Math.max(base.wMm, base.hMm) : Math.min(base.wMm, base.hMm);

  const usableW = paperWMm - marginMm * 2;
  const usableH = paperHMm - marginMm * 2;

  const cols = fitCount(usableW, photo.wMm, gapMm);
  const rows = fitCount(usableH, photo.hMm, gapMm);

  return {
    paper,
    orientation,
    paperWMm,
    paperHMm,
    cols,
    rows,
    maxCopies: cols * rows,
  };
}

export function calculateLayout(
  paper: PaperSize,
  photo: PhotoSize,
  requestedCopies?: number,
  marginMm: number = MARGIN_MM,
  gapMm: number = GAP_MM,
): SheetLayout {
  const portrait = computeForOrientation(paper, 'portrait', photo, marginMm, gapMm);
  const landscape = computeForOrientation(paper, 'landscape', photo, marginMm, gapMm);

  // Prefer portrait on tie (e.g., 4x6 gives 6 either way).
  const best = landscape.maxCopies > portrait.maxCopies ? landscape : portrait;
  const fits = best.maxCopies > 0;

  const copies = fits
    ? Math.max(1, Math.min(best.maxCopies, Math.round(requestedCopies ?? best.maxCopies)))
    : 0;

  const slots: SlotMm[] = [];
  if (fits) {
    const gridW = best.cols * photo.wMm + (best.cols - 1) * gapMm;
    const gridH = best.rows * photo.hMm + (best.rows - 1) * gapMm;
    const startX = (best.paperWMm - gridW) / 2;
    const startY = (best.paperHMm - gridH) / 2;

    for (let i = 0; i < copies; i += 1) {
      const col = i % best.cols;
      const row = Math.floor(i / best.cols);
      slots.push({
        xMm: startX + col * (photo.wMm + gapMm),
        yMm: startY + row * (photo.hMm + gapMm),
        wMm: photo.wMm,
        hMm: photo.hMm,
      });
    }
  }

  return {
    ...best,
    copies,
    slots,
    fits,
  };
}
