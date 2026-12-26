export interface PhotoSize {
  wMm: number;
  hMm: number;
}

export type PaperSize = '4x6' | 'a4';

export type PaperOrientation = 'portrait' | 'landscape';

export interface Point {
  x: number;
  y: number;
}

export type BackgroundMode = 'floodfill' | 'ai';

export interface Settings {
  size: PhotoSize;
  paper: PaperSize;
  copies: number;
  zoom: number;
  offset: Point;
  background: string | null; // null keeps the original
  tolerance: number;
  fileName: string;
  showCutLines: boolean;
  showFaceGuide: boolean;
  bgMode: BackgroundMode;
  rotationDeg: number; // -45 to +45 straighten + 90-degree turns handled separately via baseRotation
  baseRotationDeg: 0 | 90 | 180 | 270;
  brightness: number; // 50 to 150 (100 = normal)
  contrast: number; // 50 to 150 (100 = normal)
}

export const DEFAULT_SETTINGS: Settings = {
  size: { wMm: 35, hMm: 45 },
  paper: '4x6',
  copies: 6,
  zoom: 1,
  offset: { x: 0, y: 0 },
  background: null,
  tolerance: 38,
  fileName: 'passport-photos',
  showCutLines: true,
  showFaceGuide: true,
  bgMode: 'floodfill',
  rotationDeg: 0,
  baseRotationDeg: 0,
  brightness: 100,
  contrast: 100,
};

export type SupportedImageFormat = 'jpeg' | 'png';

export type ImageValidationErrorCode =
  | 'EMPTY_FILE'
  | 'FILE_TOO_LARGE'
  | 'HEIC_NOT_SUPPORTED'
  | 'UNSUPPORTED_TYPE'
  | 'INVALID_CONTENT'
  | 'DECODE_FAILED';

export interface ImageValidationError {
  code: ImageValidationErrorCode;
  message: string;
}

export interface LoadedImage {
  objectUrl: string;
  fileName: string;
  format: SupportedImageFormat;
  mimeType: string;
  fileSizeBytes: number;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  wasDownscaled: boolean;
}
