import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, KeyboardEvent } from 'react';
import { formatFileSize, MAX_FILE_SIZE_BYTES } from '../lib/imageValidation';
import type { ImageValidationError, LoadedImage } from '../types';

export interface UploaderProps {
  image: LoadedImage | null;
  error: ImageValidationError | null;
  isLoading: boolean;
  onSelectFile: (file: File) => void | Promise<void>;
  onClear: () => void;
}

export function Uploader({ image, error, isLoading, onSelectFile, onClear }: UploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const openFilePicker = () => {
    inputRef.current?.click();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Reset so selecting the exact same file again still triggers onChange.
    event.target.value = '';
    if (file) {
      void onSelectFile(file);
    }
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void onSelectFile(file);
    }
  };

  const handleDropzoneKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openFilePicker();
    }
  };

  return (
    <section aria-label="Photo upload" className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,.jpg,.jpeg,.png"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Upload a JPG or PNG photo"
        data-testid="photo-file-input"
      />

      {error && (
        <div
          role="alert"
          aria-live="polite"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <svg
            viewBox="0 0 20 20"
            fill="currentColor"
            className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM8.28 7.22a.75.75 0 0 0-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 1 0 1.06 1.06L10 11.06l1.72 1.72a.75.75 0 1 0 1.06-1.06L11.06 10l1.72-1.72a.75.75 0 0 0-1.06-1.06L10 8.94 8.28 7.22Z"
              clipRule="evenodd"
            />
          </svg>
          <div>
            <p className="font-semibold">Unable to load photo</p>
            <p className="mt-0.5 text-xs leading-relaxed text-rose-700">{error.message}</p>
          </div>
        </div>
      )}

      {!image ? (
        <div
          role="button"
          tabIndex={0}
          onClick={openFilePicker}
          onKeyDown={handleDropzoneKeyDown}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          aria-busy={isLoading}
          className={`group flex min-h-72 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
            isDragging
              ? 'border-indigo-500 bg-indigo-50/70 shadow-sm'
              : 'border-slate-300 bg-white hover:border-indigo-400 hover:bg-indigo-50/25'
          }`}
        >
          <div
            className={`mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border transition-colors ${
              isDragging
                ? 'border-indigo-200 bg-indigo-100 text-indigo-700'
                : 'border-slate-200 bg-slate-50 text-indigo-600 group-hover:border-indigo-200 group-hover:bg-indigo-50'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              className="h-7 w-7"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 16V4m0 0-4 4m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
              />
            </svg>
          </div>

          <p className="text-base font-semibold text-slate-900">
            {isLoading ? 'Loading photo…' : 'Drop your photo here, or click to browse'}
          </p>
          <p className="mt-1.5 text-sm text-slate-500">
            JPG or PNG · Up to {formatFileSize(MAX_FILE_SIZE_BYTES)}
          </p>
          <div className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
            <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M10 1a4.5 4.5 0 0 0-4.5 4.5V9H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-.5V5.5A4.5 4.5 0 0 0 10 1Zm3 8V5.5a3 3 0 1 0-6 0V9h6Z"
                clipRule="evenodd"
              />
            </svg>
            Your photo stays on this device and is never uploaded
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={image.objectUrl}
              alt={`Uploaded photo: ${image.fileName}`}
              className="h-14 w-14 shrink-0 rounded-xl border border-slate-200 bg-slate-100 object-cover"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900" title={image.fileName}>
                {image.fileName}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {image.format.toUpperCase()} · {image.width} × {image.height} px ·{' '}
                {formatFileSize(image.fileSizeBytes)}
              </p>
              {image.wasDownscaled && (
                <p className="mt-0.5 text-[11px] font-medium text-amber-700">
                  Downscaled from {image.originalWidth} × {image.originalHeight} px for smooth
                  editing.
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={openFilePicker}
              disabled={isLoading}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-50"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={onClear}
              disabled={isLoading}
              className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:opacity-50"
            >
              Remove
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
