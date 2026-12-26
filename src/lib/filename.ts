export const DEFAULT_FILENAME = 'passport-photos';

/**
 * Removes illegal filename characters (\ / : * ? " < > |),
 * strips a trailing .pdf extension (case-insensitive),
 * trims whitespace/dots, and falls back to `passport-photos`.
 */
export function sanitizeFileName(raw: string): string {
  const cleaned = raw
    .replace(/[\\/:*?"<>|]/g, '')
    .trim()
    .replace(/\.pdf$/i, '')
    .replace(/[. ]+$/g, '')
    .trim();

  return cleaned.length > 0 ? cleaned : DEFAULT_FILENAME;
}

export function getPdfFileName(raw: string): string {
  return `${sanitizeFileName(raw)}.pdf`;
}
