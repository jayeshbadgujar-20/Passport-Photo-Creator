import { jsPDF } from 'jspdf';
import { getPdfFileName } from './filename';
import type { SheetLayout } from './layout';

export interface GeneratePdfOptions {
  layout: SheetLayout;
  photoDataUrl: string;
  fileName: string;
  showCutLines: boolean;
}

/**
 * Builds a jsPDF document sized in exact millimetres matching the selected paper
 * and orientation, placing each copy of the cropped photo at its computed mm slot.
 */
export function buildPassportSheetPdf(options: GeneratePdfOptions): jsPDF {
  const { layout, photoDataUrl, showCutLines } = options;
  if (!layout.fits || layout.slots.length === 0) {
    throw new Error('The selected photo size does not fit on the chosen paper.');
  }

  const doc = new jsPDF({
    orientation: layout.orientation,
    unit: 'mm',
    format: [layout.paperWMm, layout.paperHMm],
    compress: true,
  });

  // Subtle white page background.
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, layout.paperWMm, layout.paperHMm, 'F');

  for (const slot of layout.slots) {
    doc.addImage(photoDataUrl, 'JPEG', slot.xMm, slot.yMm, slot.wMm, slot.hMm, undefined, 'FAST');

    if (showCutLines) {
      doc.setDrawColor(160, 160, 160);
      doc.setLineWidth(0.15);
      doc.setLineDashPattern([1.2, 1.2], 0);
      doc.rect(slot.xMm, slot.yMm, slot.wMm, slot.hMm, 'S');
    }
  }

  if (showCutLines) {
    doc.setLineDashPattern([], 0);
  }

  return doc;
}

export function downloadPassportSheetPdf(options: GeneratePdfOptions): string {
  const doc = buildPassportSheetPdf(options);
  const safeName = getPdfFileName(options.fileName);
  doc.save(safeName);
  return safeName;
}
