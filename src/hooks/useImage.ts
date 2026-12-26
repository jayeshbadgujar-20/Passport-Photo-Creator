import { useCallback, useEffect, useRef, useState } from 'react';
import {
  calculateDownscaledDimensions,
  MAX_IMAGE_DIMENSION_PX,
  validateImageFile,
} from '../lib/imageValidation';
import type { ImageValidationError, LoadedImage, SupportedImageFormat } from '../types';

export interface UseImageResult {
  image: LoadedImage | null;
  error: ImageValidationError | null;
  isLoading: boolean;
  selectFile: (file: File) => Promise<void>;
  clearImage: () => void;
  clearError: () => void;
}

interface DecodedImage {
  objectUrl: string;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  wasDownscaled: boolean;
}

function getMimeType(format: SupportedImageFormat): string {
  return format === 'jpeg' ? 'image/jpeg' : 'image/png';
}

function loadHtmlImage(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image decode failed.'));
    img.src = objectUrl;
  });
}

async function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode resized image.'));
      },
      mimeType,
      0.92,
    );
  });
}

async function downscaleIfNeeded(
  source: ImageBitmap | HTMLImageElement,
  originalWidth: number,
  originalHeight: number,
  format: SupportedImageFormat,
  originalObjectUrl: string,
): Promise<DecodedImage> {
  const target = calculateDownscaledDimensions(
    originalWidth,
    originalHeight,
    MAX_IMAGE_DIMENSION_PX,
  );

  if (!target.wasDownscaled) {
    return {
      objectUrl: originalObjectUrl,
      width: originalWidth,
      height: originalHeight,
      originalWidth,
      originalHeight,
      wasDownscaled: false,
    };
  }

  const canvas = document.createElement('canvas');
  canvas.width = target.width;
  canvas.height = target.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize canvas for downscaling.');
  }

  ctx.drawImage(source, 0, 0, target.width, target.height);
  const blob = await canvasToBlob(canvas, getMimeType(format));
  const resizedUrl = URL.createObjectURL(blob);
  URL.revokeObjectURL(originalObjectUrl);

  return {
    objectUrl: resizedUrl,
    width: target.width,
    height: target.height,
    originalWidth,
    originalHeight,
    wasDownscaled: true,
  };
}

async function decodeImage(file: File, format: SupportedImageFormat): Promise<DecodedImage> {
  const initialUrl = URL.createObjectURL(file);

  try {
    if (typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      try {
        return await downscaleIfNeeded(bitmap, bitmap.width, bitmap.height, format, initialUrl);
      } finally {
        bitmap.close();
      }
    }

    const img = await loadHtmlImage(initialUrl);
    return await downscaleIfNeeded(img, img.naturalWidth, img.naturalHeight, format, initialUrl);
  } catch (err) {
    URL.revokeObjectURL(initialUrl);
    throw err;
  }
}

export function useImage(): UseImageResult {
  const [image, setImage] = useState<LoadedImage | null>(null);
  const [error, setError] = useState<ImageValidationError | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const activeUrlRef = useRef<string | null>(null);
  const requestIdRef = useRef(0);

  const revokeActiveUrl = useCallback(() => {
    if (activeUrlRef.current) {
      URL.revokeObjectURL(activeUrlRef.current);
      activeUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      revokeActiveUrl();
    };
  }, [revokeActiveUrl]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const clearImage = useCallback(() => {
    requestIdRef.current += 1;
    revokeActiveUrl();
    setImage(null);
    setError(null);
    setIsLoading(false);
  }, [revokeActiveUrl]);

  const selectFile = useCallback(
    async (file: File) => {
      const currentRequestId = ++requestIdRef.current;
      setIsLoading(true);
      setError(null);

      const validation = await validateImageFile(file);
      if (currentRequestId !== requestIdRef.current) {
        return;
      }

      if (!validation.ok) {
        setError(validation.error);
        setIsLoading(false);
        return;
      }

      try {
        const decoded = await decodeImage(file, validation.format);
        if (currentRequestId !== requestIdRef.current) {
          URL.revokeObjectURL(decoded.objectUrl);
          return;
        }

        if (decoded.width <= 0 || decoded.height <= 0) {
          URL.revokeObjectURL(decoded.objectUrl);
          setError({
            code: 'DECODE_FAILED',
            message: 'This image has invalid dimensions. Please choose another JPG or PNG photo.',
          });
          setIsLoading(false);
          return;
        }

        revokeActiveUrl();
        activeUrlRef.current = decoded.objectUrl;

        setImage({
          objectUrl: decoded.objectUrl,
          fileName: file.name,
          format: validation.format,
          mimeType: getMimeType(validation.format),
          fileSizeBytes: file.size,
          width: decoded.width,
          height: decoded.height,
          originalWidth: decoded.originalWidth,
          originalHeight: decoded.originalHeight,
          wasDownscaled: decoded.wasDownscaled,
        });
      } catch {
        if (currentRequestId !== requestIdRef.current) {
          return;
        }
        setError({
          code: 'DECODE_FAILED',
          message:
            'This image could not be opened. It may be corrupted. Please try a different JPG or PNG photo.',
        });
      } finally {
        if (currentRequestId === requestIdRef.current) {
          setIsLoading(false);
        }
      }
    },
    [revokeActiveUrl],
  );

  return {
    image,
    error,
    isLoading,
    selectFile,
    clearImage,
    clearError,
  };
}
