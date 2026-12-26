import { describe, expect, it } from 'vitest';
import { getPdfFileName, sanitizeFileName } from './filename';

describe('filename sanitization', () => {
  it('removes illegal Windows/macOS/Linux filename characters', () => {
    expect(sanitizeFileName('my\\photo/sheet:*?"<>|2026')).toBe('myphotosheet2026');
  });

  it('strips trailing .pdf extension case-insensitively', () => {
    expect(sanitizeFileName('visa-sheet.pdf')).toBe('visa-sheet');
    expect(sanitizeFileName('visa-sheet.PDF')).toBe('visa-sheet');
  });

  it('falls back to passport-photos when empty or only illegal chars', () => {
    expect(sanitizeFileName('')).toBe('passport-photos');
    expect(sanitizeFileName('   ')).toBe('passport-photos');
    expect(sanitizeFileName('/*?:"<>|')).toBe('passport-photos');
    expect(sanitizeFileName('.pdf')).toBe('passport-photos');
  });

  it('appends .pdf extension once', () => {
    expect(getPdfFileName('john-passport.pdf')).toBe('john-passport.pdf');
    expect(getPdfFileName('  ')).toBe('passport-photos.pdf');
  });
});
