import type { PhotoSize, Point } from '../types';
import { mmToPx } from './units';

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

export interface CropParams {
  imgWidth: number;
  imgHeight: number;
  frameWidth: number;
  frameHeight: number;
  zoom: number;
  offset: Point;
}

export interface EffectiveDimensions {
  width: number;
  height: number;
}

/**
 * Computes effective bounding dimensions after a 0/90/180/270 base rotation.
 */
export function getRotatedBounds(
  imgWidth: number,
  imgHeight: number,
  baseRotationDeg: 0 | 90 | 180 | 270,
): EffectiveDimensions {
  if (baseRotationDeg === 90 || baseRotationDeg === 270) {
    return { width: imgHeight, height: imgWidth };
  }
  return { width: imgWidth, height: imgHeight };
}

/**
 * Minimum scale so the image fully covers the target frame (no empty edges).
 */
export function getCoverScale(
  imgWidth: number,
  imgHeight: number,
  frameWidth: number,
  frameHeight: number,
): number {
  if (imgWidth <= 0 || imgHeight <= 0 || frameWidth <= 0 || frameHeight <= 0) {
    return 1;
  }
  return Math.max(frameWidth / imgWidth, frameHeight / imgHeight);
}

/**
 * Clamps offset in frame-normalized pixels so the scaled image always covers the frame.
 */
export function clampOffset(params: Omit<CropParams, 'offset'> & { offset: Point }): Point {
  const { imgWidth, imgHeight, frameWidth, frameHeight } = params;
  const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, params.zoom));
  const scale = getCoverScale(imgWidth, imgHeight, frameWidth, frameHeight) * zoom;

  const drawnW = imgWidth * scale;
  const drawnH = imgHeight * scale;

  const maxOffsetX = Math.max(0, (drawnW - frameWidth) / 2);
  const maxOffsetY = Math.max(0, (drawnH - frameHeight) / 2);

  return {
    x: clampNumber(params.offset.x, -maxOffsetX, maxOffsetX),
    y: clampNumber(params.offset.y, -maxOffsetY, maxOffsetY),
  };
}

/**
 * Normalized offset conversion helpers so the same crop matches preview and 300 DPI export.
 * Normalized offset stores shift as a fraction of the frame's max possible shift or frame size.
 * Here offset is stored as fraction of frameWidth / frameHeight (e.g. 0.1 = 10% of frame).
 */
export function clampNormalizedOffset(
  imgWidth: number,
  imgHeight: number,
  frameWidth: number,
  frameHeight: number,
  zoom: number,
  normalizedOffset: Point,
): Point {
  if (frameWidth <= 0 || frameHeight <= 0) return { x: 0, y: 0 };
  const clampedPx = clampOffset({
    imgWidth,
    imgHeight,
    frameWidth,
    frameHeight,
    zoom,
    offset: {
      x: normalizedOffset.x * frameWidth,
      y: normalizedOffset.y * frameHeight,
    },
  });
  return {
    x: clampedPx.x / frameWidth,
    y: clampedPx.y / frameHeight,
  };
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return 0;
  const clamped = Math.max(min, Math.min(max, value));
  return clamped === 0 ? 0 : clamped;
}

export interface RenderCropOptions {
  source: CanvasImageSource;
  sourceWidth: number;
  sourceHeight: number;
  photoSize: PhotoSize;
  zoom: number;
  normalizedOffset: Point;
  baseRotationDeg: 0 | 90 | 180 | 270;
  rotationDeg: number;
  brightness: number;
  contrast: number;
  background: string | null;
  outputWidthPx?: number;
  outputHeightPx?: number;
}

/**
 * Renders the cropped, rotated, color-adjusted passport photo onto a canvas.
 */
export function renderCroppedPhotoToCanvas(options: RenderCropOptions): HTMLCanvasElement {
  const frameWidth = options.outputWidthPx ?? Math.max(1, mmToPx(options.photoSize.wMm));
  const frameHeight = options.outputHeightPx ?? Math.max(1, mmToPx(options.photoSize.hMm));

  const canvas = document.createElement('canvas');
  canvas.width = frameWidth;
  canvas.height = frameHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context.');
  }

  // Paint solid background underneath (handles transparent PNGs cleanly).
  ctx.fillStyle = options.background ?? '#ffffff';
  ctx.fillRect(0, 0, frameWidth, frameHeight);

  const bounds = getRotatedBounds(
    options.sourceWidth,
    options.sourceHeight,
    options.baseRotationDeg,
  );
  const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, options.zoom));
  const coverScale = getCoverScale(bounds.width, bounds.height, frameWidth, frameHeight);

  // When straightening slightly, boost scale slightly so rotated corners stay covered.
  const fineRad = (options.rotationDeg * Math.PI) / 180;
  const cos = Math.abs(Math.cos(fineRad));
  const sin = Math.abs(Math.sin(fineRad));
  const extraScale =
    options.rotationDeg !== 0
      ? Math.max(
          (frameWidth * cos + frameHeight * sin) / frameWidth,
          (frameWidth * sin + frameHeight * cos) / frameHeight,
        )
      : 1;

  const totalScale = coverScale * zoom * extraScale;
  const clampedOffset = clampNormalizedOffset(
    bounds.width,
    bounds.height,
    frameWidth,
    frameHeight,
    zoom,
    options.normalizedOffset,
  );

  ctx.save();
  ctx.translate(
    frameWidth / 2 + clampedOffset.x * frameWidth,
    frameHeight / 2 + clampedOffset.y * frameHeight,
  );
  ctx.rotate(((options.baseRotationDeg + options.rotationDeg) * Math.PI) / 180);
  ctx.filter = `brightness(${options.brightness}%) contrast(${options.contrast}%)`;
  ctx.scale(totalScale, totalScale);
  ctx.drawImage(
    options.source,
    -options.sourceWidth / 2,
    -options.sourceHeight / 2,
    options.sourceWidth,
    options.sourceHeight,
  );
  ctx.restore();

  return canvas;
}
