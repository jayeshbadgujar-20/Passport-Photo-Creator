import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { CropCanvas, CropControls } from './components/CropEditor';
import { DownloadBar } from './components/DownloadBar';
import { SheetPreview } from './components/SheetPreview';
import { SizePicker } from './components/SizePicker';
import { Toaster } from './components/Toaster';
import type { ToastItem, ToastType } from './components/Toaster';
import { Uploader } from './components/Uploader';
import { useImage } from './hooks/useImage';
import { clampNormalizedOffset, renderCroppedPhotoToCanvas } from './lib/crop';
import { calculateLayout } from './lib/layout';
import { downloadPassportSheetPdf } from './lib/pdf';
import { isValidPhotoSize, mmToPx } from './lib/units';
import type { PaperSize, PhotoSize, Point, Settings } from './types';
import { DEFAULT_SETTINGS } from './types';

type InspectorTab = 'crop' | 'size' | 'sheet';
type CanvasView = 'crop' | 'sheet';

export function App() {
  const { image, error, isLoading, selectFile, clearImage } = useImage();
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [activeTab, setActiveTab] = useState<InspectorTab>('crop');
  const [canvasView, setCanvasView] = useState<CanvasView>('crop');
  const [sourceImgEl, setSourceImgEl] = useState<HTMLImageElement | null>(null);
  const [processedCanvas, setProcessedCanvas] = useState<HTMLCanvasElement | null>(null);
  const [sheetPhotoUrl, setSheetPhotoUrl] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const toastCounterRef = useRef(0);
  const lastErrorRef = useRef<string | null>(null);
  const lastLoadedUrlRef = useRef<string | null>(null);

  const addToast = useCallback((type: ToastType, title: string, description?: string) => {
    toastCounterRef.current += 1;
    const id = `toast-${toastCounterRef.current}`;
    setToasts((prev) => {
      const next: ToastItem = description ? { id, type, title, description } : { id, type, title };
      return [...prev.slice(-3), next];
    });
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Trigger error toast whenever a new validation/decode error arrives.
  useEffect(() => {
    if (!error) {
      lastErrorRef.current = null;
      return;
    }
    if (lastErrorRef.current !== error.message) {
      lastErrorRef.current = error.message;
      addToast('error', 'Unable to load photo', error.message);
    }
  }, [error, addToast]);

  // Load HTMLImageElement whenever the uploaded object URL changes.
  useEffect(() => {
    setActionError(null);

    if (!image) {
      setSourceImgEl(null);
      setProcessedCanvas(null);
      setSheetPhotoUrl(null);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!cancelled) {
        setSourceImgEl(img);
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        const msg = 'Could not render this image into the editor canvas.';
        setActionError(msg);
        addToast('error', 'Image render error', msg);
      }
    };
    img.src = image.objectUrl;

    return () => {
      cancelled = true;
    };
  }, [image, addToast]);

  // Show success toast when a new image is loaded.
  useEffect(() => {
    if (!image) {
      lastLoadedUrlRef.current = null;
      return;
    }
    if (lastLoadedUrlRef.current !== image.objectUrl) {
      lastLoadedUrlRef.current = image.objectUrl;
      setActiveTab('crop');
      setCanvasView('crop');
      if (image.wasDownscaled) {
        addToast(
          'warning',
          'Photo loaded & downscaled',
          `${image.width} × ${image.height} px (resized from ${image.originalWidth} × ${image.originalHeight} px).`,
        );
      } else {
        addToast(
          'success',
          'Photo loaded',
          `${image.fileName} (${image.width} × ${image.height} px)`,
        );
      }
    }
  }, [image, addToast]);

  // Prepare working canvas whenever the uploaded image changes.
  useEffect(() => {
    if (!sourceImgEl || !image) {
      setProcessedCanvas(null);
      return;
    }

    const workW = Math.min(sourceImgEl.naturalWidth || image.width, 1200);
    const scale = workW / Math.max(1, sourceImgEl.naturalWidth || image.width);
    const workH = Math.max(1, Math.round((sourceImgEl.naturalHeight || image.height) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = workW;
    canvas.height = workH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(sourceImgEl, 0, 0, workW, workH);
    setProcessedCanvas(canvas);
  }, [sourceImgEl, image]);

  const validSize = isValidPhotoSize(settings.size);

  const layout = useMemo(() => {
    if (!validSize) {
      return calculateLayout(settings.paper, { wMm: 999, hMm: 999 }, 0);
    }
    return calculateLayout(settings.paper, settings.size, settings.copies);
  }, [validSize, settings.paper, settings.size, settings.copies]);

  // Keep cropped preview thumbnail data URL updated for the SheetPreview tiles.
  useEffect(() => {
    if (!processedCanvas || !image || !validSize) {
      setSheetPhotoUrl(null);
      return;
    }

    try {
      const thumbW = Math.max(120, Math.min(360, mmToPx(settings.size.wMm, 150)));
      const thumbH = Math.max(120, Math.round((thumbW * settings.size.hMm) / settings.size.wMm));
      const cropped = renderCroppedPhotoToCanvas({
        source: processedCanvas,
        sourceWidth: processedCanvas.width,
        sourceHeight: processedCanvas.height,
        photoSize: settings.size,
        zoom: settings.zoom,
        normalizedOffset: settings.offset,
        baseRotationDeg: settings.baseRotationDeg,
        rotationDeg: settings.rotationDeg,
        brightness: settings.brightness,
        contrast: settings.contrast,
        background: settings.background,
        outputWidthPx: thumbW,
        outputHeightPx: thumbH,
      });
      setSheetPhotoUrl(cropped.toDataURL('image/jpeg', 0.85));
    } catch {
      setSheetPhotoUrl(image.objectUrl);
    }
  }, [
    processedCanvas,
    image,
    validSize,
    settings.size,
    settings.zoom,
    settings.offset,
    settings.baseRotationDeg,
    settings.rotationDeg,
    settings.brightness,
    settings.contrast,
    settings.background,
  ]);

  const handleReplaceFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      void selectFile(file);
    }
  };

  const handleTabChange = (tab: InspectorTab) => {
    setActiveTab(tab);
    // Auto-sync canvas view when jumping to Sheet tab so user sees the live layout immediately.
    if (tab === 'sheet') {
      setCanvasView('sheet');
    } else if (tab === 'crop') {
      setCanvasView('crop');
    }
  };

  const handleSizeChange = (nextSize: PhotoSize) => {
    setSettings((prev) => {
      const nextLayout = isValidPhotoSize(nextSize) ? calculateLayout(prev.paper, nextSize) : null;
      return {
        ...prev,
        size: nextSize,
        copies: nextLayout?.fits ? nextLayout.maxCopies : prev.copies,
        offset: { x: 0, y: 0 },
      };
    });
  };

  const handlePaperChange = (paper: PaperSize) => {
    setSettings((prev) => {
      const nextLayout = isValidPhotoSize(prev.size) ? calculateLayout(paper, prev.size) : null;
      return {
        ...prev,
        paper,
        copies: nextLayout?.fits ? nextLayout.maxCopies : prev.copies,
      };
    });
  };

  const handleZoomChange = (zoom: number) => {
    setSettings((prev) => {
      if (!processedCanvas) return { ...prev, zoom };
      const effectiveW =
        prev.baseRotationDeg === 90 || prev.baseRotationDeg === 270
          ? processedCanvas.height
          : processedCanvas.width;
      const effectiveH =
        prev.baseRotationDeg === 90 || prev.baseRotationDeg === 270
          ? processedCanvas.width
          : processedCanvas.height;
      const clamped = clampNormalizedOffset(
        effectiveW,
        effectiveH,
        prev.size.wMm,
        prev.size.hMm,
        zoom,
        prev.offset,
      );
      return { ...prev, zoom, offset: clamped };
    });
  };

  const handleOffsetChange = (offset: Point) => {
    setSettings((prev) => ({ ...prev, offset }));
  };

  const handleRotate90 = () => {
    setSettings((prev) => ({
      ...prev,
      baseRotationDeg: ((prev.baseRotationDeg + 90) % 360) as 0 | 90 | 180 | 270,
      offset: { x: 0, y: 0 },
    }));
  };

  const handleResetAdjustments = () => {
    setSettings((prev) => ({
      ...prev,
      zoom: 1,
      offset: { x: 0, y: 0 },
      rotationDeg: 0,
      baseRotationDeg: 0,
      brightness: 100,
      contrast: 100,
    }));
    addToast('info', 'Adjustments reset', 'Crop, zoom, rotation, and lighting restored.');
  };

  const handleClearImage = () => {
    clearImage();
    setSettings((prev) => ({
      ...prev,
      zoom: 1,
      offset: { x: 0, y: 0 },
      rotationDeg: 0,
      baseRotationDeg: 0,
      brightness: 100,
      contrast: 100,
      background: null,
    }));
    addToast('info', 'Photo removed', 'Upload a new JPG or PNG photo to continue.');
  };

  const handleDownloadPdf = () => {
    if (!processedCanvas || !layout.fits || !validSize) return;
    setActionError(null);
    setIsGeneratingPdf(true);

    try {
      const highResCanvas = renderCroppedPhotoToCanvas({
        source: processedCanvas,
        sourceWidth: processedCanvas.width,
        sourceHeight: processedCanvas.height,
        photoSize: settings.size,
        zoom: settings.zoom,
        normalizedOffset: settings.offset,
        baseRotationDeg: settings.baseRotationDeg,
        rotationDeg: settings.rotationDeg,
        brightness: settings.brightness,
        contrast: settings.contrast,
        background: settings.background,
      });
      const highResDataUrl = highResCanvas.toDataURL('image/jpeg', 0.94);

      const savedName = downloadPassportSheetPdf({
        layout,
        photoDataUrl: highResDataUrl,
        fileName: settings.fileName,
        showCutLines: settings.showCutLines,
      });
      addToast(
        'success',
        'PDF downloaded',
        `Saved ${savedName} (${layout.copies} copies on ${layout.paper.toUpperCase()}).`,
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to generate the PDF file. Please try again.';
      setActionError(message);
      addToast('error', 'PDF export failed', message);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const canDownload = Boolean(processedCanvas) && validSize && layout.fits && !isGeneratingPdf;

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f5f8] text-slate-900">
      {/* Hidden input used by the header Replace button */}
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/jpeg,image/png,.jpg,.jpeg,.png"
        onChange={handleReplaceFileChange}
        className="sr-only"
        aria-label="Replace photo"
      />

      {/* Unified Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm shadow-indigo-600/20">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-4.5 w-4.5"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="8" height="8" rx="1.5" />
                <rect x="13" y="3" width="8" height="8" rx="1.5" />
                <rect x="3" y="13" width="8" height="8" rx="1.5" />
                <rect x="13" y="13" width="8" height="8" rx="1.5" />
              </svg>
            </div>
            <h1 className="truncate text-sm font-bold tracking-tight text-slate-900 sm:text-base">
              Passport Photo Studio
            </h1>
            {image && (
              <span
                className="hidden max-w-[200px] truncate rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 md:inline-block"
                title={image.fileName}
              >
                {image.fileName}
              </span>
            )}
          </div>

          {!image ? (
            <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              100% Private · On-Device
            </span>
          ) : (
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => replaceInputRef.current?.click()}
                disabled={isLoading}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={handleClearImage}
                disabled={isLoading}
                className="rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
              >
                Remove
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={!canDownload}
                className="hidden items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-300 sm:inline-flex"
              >
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5" aria-hidden="true">
                  <path d="M10.75 2.75a.75.75 0 0 0-1.5 0v8.614L6.295 8.235a.75.75 0 1 0-1.09 1.03l4.25 4.5a.75.75 0 0 0 1.09 0l4.25-4.5a.75.75 0 0 0-1.09-1.03l-2.955 3.129V2.75Z" />
                  <path d="M3.5 12.75a.75.75 0 0 0-1.5 0v2.5A2.75 2.75 0 0 0 4.75 18h10.5A2.75 2.75 0 0 0 18 15.25v-2.5a.75.75 0 0 0-1.5 0v2.5c0 .69-.56 1.25-1.25 1.25H4.75c-.69 0-1.25-.56-1.25-1.25v-2.5Z" />
                </svg>
                {isGeneratingPdf ? 'Exporting…' : 'Download PDF'}
              </button>
            </div>
          )}
        </div>
      </header>

      {actionError && (
        <div
          role="alert"
          className="mx-auto mt-3 w-full max-w-[1440px] px-4"
        >
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
            {actionError}
          </div>
        </div>
      )}

      {!image ? (
        <>
          <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:py-14">
            <div className="space-y-6">
              <div className="text-center">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Turn any photo into a printable sheet
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Upload a JPG or PNG, crop to exact passport dimensions, and download a 300 DPI PDF
                  with optional cut lines.
                </p>
              </div>

              <Uploader
                image={image}
                error={error}
                isLoading={isLoading}
                onSelectFile={selectFile}
                onClear={handleClearImage}
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { title: 'Exact mm sizing', desc: 'Presets for India, EU, UK, US, Canada & custom' },
                  { title: '300 DPI PDF export', desc: 'Auto-orients 4×6 or A4 for maximum copies' },
                  { title: 'Zero uploads', desc: 'All processing runs privately in your browser' },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-xl border border-slate-200/80 bg-white px-4 py-3 text-center shadow-xs"
                  >
                    <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </main>

          <footer className="border-t border-slate-200/70 bg-white/60 py-4 text-center text-xs text-slate-500">
            Passport Photo Studio · Processed locally in your browser · Print at 100% scale
          </footer>
        </>
      ) : (
        /* Clean Two-Pane Studio Workspace */
        <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col lg:min-h-[calc(100vh-3.5rem)] lg:flex-row-reverse">
          {/* Dominant Canvas Stage (Top on mobile, Right on desktop) */}
          <section
            aria-label="Workspace canvas"
            className="studio-mat flex min-w-0 flex-1 flex-col items-center justify-between gap-6 px-4 py-6 sm:p-8"
          >
            {/* Centered View Switcher Pill */}
            <div
              role="tablist"
              aria-label="Canvas view"
              className="inline-flex rounded-xl border border-slate-200/90 bg-white/95 p-1 shadow-sm backdrop-blur"
            >
              <button
                type="button"
                role="tab"
                aria-selected={canvasView === 'crop'}
                onClick={() => setCanvasView('crop')}
                className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-600 ${
                  canvasView === 'crop'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Crop Photo
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={canvasView === 'sheet'}
                onClick={() => setCanvasView('sheet')}
                className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-600 ${
                  canvasView === 'sheet'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sheet Preview ({layout.fits ? layout.copies : 0})
              </button>
            </div>

            {/* Active Focused Canvas */}
            <div className="flex w-full flex-1 items-center justify-center">
              {canvasView === 'crop' ? (
                <CropCanvas
                  sourceCanvas={processedCanvas}
                  sourceWidth={processedCanvas?.width ?? image.width}
                  sourceHeight={processedCanvas?.height ?? image.height}
                  photoSize={settings.size}
                  zoom={settings.zoom}
                  offset={settings.offset}
                  showFaceGuide={settings.showFaceGuide}
                  baseRotationDeg={settings.baseRotationDeg}
                  rotationDeg={settings.rotationDeg}
                  brightness={settings.brightness}
                  contrast={settings.contrast}
                  background={settings.background}
                  onChangeZoom={handleZoomChange}
                  onChangeOffset={handleOffsetChange}
                />
              ) : (
                <SheetPreview
                  layout={layout}
                  photoPreviewUrl={sheetPhotoUrl}
                  showCutLines={settings.showCutLines}
                />
              )}
            </div>

            {/* Subtle Metadata Status Strip */}
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-medium text-slate-500">
              <span>
                {image.format.toUpperCase()} · {image.width} × {image.height} px
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {settings.size.wMm} × {settings.size.hMm} mm
              </span>
              <span aria-hidden="true">·</span>
              <span className="uppercase">
                {layout.paper} ({layout.orientation})
              </span>
            </div>
          </section>

          {/* Calm Single Inspector Sidebar (Bottom on mobile, Left on desktop) */}
          <aside
            aria-label="Editor controls"
            className="flex w-full shrink-0 flex-col border-t border-slate-200/90 bg-white lg:w-[360px] lg:border-r lg:border-t-0"
          >
            {/* Inspector Tab Bar */}
            <div
              role="tablist"
              aria-label="Control sections"
              className="grid grid-cols-3 border-b border-slate-200/80 px-2 pt-2"
            >
              {(
                [
                  { id: 'crop', label: 'Crop' },
                  { id: 'size', label: 'Size' },
                  { id: 'sheet', label: 'Sheet' },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleTabChange(tab.id)}
                    className={`border-b-2 pb-2.5 pt-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-indigo-600 ${
                      active
                        ? 'border-indigo-600 text-indigo-700'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Active Tab Body */}
            <div className="flex-1 overflow-y-auto p-5">
              {activeTab === 'crop' && (
                <CropControls
                  zoom={settings.zoom}
                  showFaceGuide={settings.showFaceGuide}
                  baseRotationDeg={settings.baseRotationDeg}
                  rotationDeg={settings.rotationDeg}
                  brightness={settings.brightness}
                  contrast={settings.contrast}
                  onChangeZoom={handleZoomChange}
                  onToggleFaceGuide={(showFaceGuide) =>
                    setSettings((p) => ({ ...p, showFaceGuide }))
                  }
                  onRotate90={handleRotate90}
                  onChangeRotationDeg={(rotationDeg) =>
                    setSettings((p) => ({ ...p, rotationDeg }))
                  }
                  onChangeBrightness={(brightness) =>
                    setSettings((p) => ({ ...p, brightness }))
                  }
                  onChangeContrast={(contrast) => setSettings((p) => ({ ...p, contrast }))}
                  onResetAdjustments={handleResetAdjustments}
                />
              )}

              {activeTab === 'size' && (
                <SizePicker size={settings.size} onChange={handleSizeChange} />
              )}

              {activeTab === 'sheet' && (
                <DownloadBar
                  paper={settings.paper}
                  layout={layout}
                  copies={layout.copies}
                  showCutLines={settings.showCutLines}
                  fileName={settings.fileName}
                  canDownload={Boolean(processedCanvas) && validSize}
                  isGenerating={isGeneratingPdf}
                  onChangePaper={handlePaperChange}
                  onChangeCopies={(copies) => setSettings((p) => ({ ...p, copies }))}
                  onToggleCutLines={(showCutLines) =>
                    setSettings((p) => ({ ...p, showCutLines }))
                  }
                  onChangeFileName={(fileName) => setSettings((p) => ({ ...p, fileName }))}
                  onDownload={handleDownloadPdf}
                />
              )}
            </div>

            {/* Mobile bottom sticky info/privacy footer */}
            <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-center text-[11px] text-slate-500">
              All edits stay private in your browser · Print PDF at 100% scale
            </div>
          </aside>
        </main>
      )}

      <Toaster toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
