import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent, WheelEvent } from 'react';
import { clampNormalizedOffset, MAX_ZOOM, MIN_ZOOM, renderCroppedPhotoToCanvas } from '../lib/crop';
import type { PhotoSize, Point } from '../types';

export interface CropCanvasProps {
  sourceCanvas: HTMLCanvasElement | HTMLImageElement | null;
  sourceWidth: number;
  sourceHeight: number;
  photoSize: PhotoSize;
  zoom: number;
  offset: Point;
  showFaceGuide: boolean;
  baseRotationDeg: 0 | 90 | 180 | 270;
  rotationDeg: number;
  brightness: number;
  contrast: number;
  background: string | null;
  onChangeZoom: (zoom: number) => void;
  onChangeOffset: (offset: Point) => void;
}

export function CropCanvas({
  sourceCanvas,
  sourceWidth,
  sourceHeight,
  photoSize,
  zoom,
  offset,
  showFaceGuide,
  baseRotationDeg,
  rotationDeg,
  brightness,
  contrast,
  background,
  onChangeZoom,
  onChangeOffset,
}: CropCanvasProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startOffset: Point;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const aspectRatio = photoSize.wMm > 0 && photoSize.hMm > 0 ? photoSize.wMm / photoSize.hMm : 35 / 45;

  useEffect(() => {
    const targetCanvas = previewCanvasRef.current;
    if (!targetCanvas || !sourceCanvas || sourceWidth <= 0 || sourceHeight <= 0) return;

    const previewW = 480;
    const previewH = Math.max(1, Math.round(previewW / aspectRatio));
    targetCanvas.width = previewW;
    targetCanvas.height = previewH;

    const ctx = targetCanvas.getContext('2d');
    if (!ctx) return;

    const rendered = renderCroppedPhotoToCanvas({
      source: sourceCanvas,
      sourceWidth,
      sourceHeight,
      photoSize,
      zoom,
      normalizedOffset: offset,
      baseRotationDeg,
      rotationDeg,
      brightness,
      contrast,
      background,
      outputWidthPx: previewW,
      outputHeightPx: previewH,
    });

    ctx.clearRect(0, 0, previewW, previewH);
    ctx.drawImage(rendered, 0, 0);
  }, [
    sourceCanvas,
    sourceWidth,
    sourceHeight,
    photoSize,
    aspectRatio,
    zoom,
    offset,
    baseRotationDeg,
    rotationDeg,
    brightness,
    contrast,
    background,
  ]);

  const applyOffset = (next: Point) => {
    const rect = frameRef.current?.getBoundingClientRect();
    const frameW = rect?.width && rect.width > 0 ? rect.width : 320;
    const frameH = rect?.height && rect.height > 0 ? rect.height : frameW / aspectRatio;
    const effectiveW = baseRotationDeg === 90 || baseRotationDeg === 270 ? sourceHeight : sourceWidth;
    const effectiveH = baseRotationDeg === 90 || baseRotationDeg === 270 ? sourceWidth : sourceHeight;
    onChangeOffset(clampNormalizedOffset(effectiveW, effectiveH, frameW, frameH, zoom, next));
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startOffset: offset,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (!state || state.pointerId !== event.pointerId) return;
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;

    const dx = (event.clientX - state.startX) / rect.width;
    const dy = (event.clientY - state.startY) / rect.height;
    applyOffset({ x: state.startOffset.x + dx, y: state.startOffset.y + dy });
  };

  const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (state && state.pointerId === event.pointerId) {
      dragStateRef.current = null;
      setIsDragging(false);
    }
  };

  const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const delta = event.deltaY < 0 ? 0.1 : -0.1;
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((zoom + delta).toFixed(2))));
    onChangeZoom(nextZoom);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 0.05 : 0.02;
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        applyOffset({ x: offset.x - step, y: offset.y });
        break;
      case 'ArrowRight':
        event.preventDefault();
        applyOffset({ x: offset.x + step, y: offset.y });
        break;
      case 'ArrowUp':
        event.preventDefault();
        applyOffset({ x: offset.x, y: offset.y - step });
        break;
      case 'ArrowDown':
        event.preventDefault();
        applyOffset({ x: offset.x, y: offset.y + step });
        break;
      case '+':
      case '=':
        event.preventDefault();
        onChangeZoom(Math.min(MAX_ZOOM, Number((zoom + 0.1).toFixed(2))));
        break;
      case '-':
        event.preventDefault();
        onChangeZoom(Math.max(MIN_ZOOM, Number((zoom - 0.1).toFixed(2))));
        break;
      default:
        break;
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        ref={frameRef}
        role="application"
        tabIndex={0}
        aria-label="Drag or use arrow keys to position the photo. Use plus and minus keys to zoom."
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onWheel={handleWheel}
        onKeyDown={handleKeyDown}
        style={{ aspectRatio: `${aspectRatio}` }}
        className={`relative w-full max-w-[340px] touch-none select-none overflow-hidden rounded-lg bg-white shadow-2xl shadow-slate-900/15 ring-1 ring-slate-300/80 transition-shadow focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600 ${
          isDragging ? 'cursor-grabbing ring-2 ring-indigo-500' : 'cursor-grab'
        }`}
      >
        <canvas ref={previewCanvasRef} className="h-full w-full" />

        {showFaceGuide && (
          <svg
            aria-hidden="true"
            viewBox="0 0 100 130"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <ellipse
              cx="50"
              cy="55"
              rx="26"
              ry="34"
              fill="none"
              stroke="rgba(79, 70, 229, 0.85)"
              strokeWidth="1.15"
              strokeDasharray="3 2"
            />
            <line
              x1="15"
              y1="52"
              x2="85"
              y2="52"
              stroke="rgba(79, 70, 229, 0.55)"
              strokeWidth="0.85"
              strokeDasharray="2 2"
            />
            <line
              x1="50"
              y1="10"
              x2="50"
              y2="120"
              stroke="rgba(79, 70, 229, 0.35)"
              strokeWidth="0.65"
              strokeDasharray="2 2"
            />
          </svg>
        )}
      </div>

      <p className="text-xs text-slate-500">
        Drag to reposition · Scroll to zoom · Arrow keys to nudge
      </p>
    </div>
  );
}

export interface CropControlsProps {
  zoom: number;
  showFaceGuide: boolean;
  baseRotationDeg: 0 | 90 | 180 | 270;
  rotationDeg: number;
  brightness: number;
  contrast: number;
  onChangeZoom: (zoom: number) => void;
  onToggleFaceGuide: (show: boolean) => void;
  onRotate90: () => void;
  onChangeRotationDeg: (deg: number) => void;
  onChangeBrightness: (val: number) => void;
  onChangeContrast: (val: number) => void;
  onResetAdjustments: () => void;
}

export function CropControls({
  zoom,
  showFaceGuide,
  baseRotationDeg,
  rotationDeg,
  brightness,
  contrast,
  onChangeZoom,
  onToggleFaceGuide,
  onRotate90,
  onChangeRotationDeg,
  onChangeBrightness,
  onChangeContrast,
  onResetAdjustments,
}: CropControlsProps) {
  return (
    <div className="space-y-5">
      <div className="space-y-4">
        <label className="block text-xs font-medium text-slate-700">
          <span className="mb-1.5 flex items-center justify-between">
            <span>Zoom</span>
            <span className="tabular-nums font-semibold text-indigo-700">{zoom.toFixed(2)}×</span>
          </span>
          <input
            type="range"
            min={MIN_ZOOM}
            max={MAX_ZOOM}
            step={0.05}
            value={zoom}
            onChange={(e) => onChangeZoom(Number(e.target.value))}
            className="w-full accent-indigo-600"
          />
        </label>

        <label className="block text-xs font-medium text-slate-700">
          <span className="mb-1.5 flex items-center justify-between">
            <span>Straighten</span>
            <span className="tabular-nums font-semibold text-slate-600">{rotationDeg}°</span>
          </span>
          <input
            type="range"
            min={-45}
            max={45}
            step={1}
            value={rotationDeg}
            onChange={(e) => onChangeRotationDeg(Number(e.target.value))}
            className="w-full accent-indigo-600"
          />
        </label>
      </div>

      <div className="flex items-center justify-between gap-2 border-y border-slate-100 py-3.5">
        <button
          type="button"
          onClick={onRotate90}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-600"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M15.312 11.424a5.5 5.5 0 0 1-9.201 2.466l-.312-.311h2.433a.75.75 0 0 0 0-1.5H3.989a.75.75 0 0 0-.75.75v4.242a.75.75 0 0 0 1.5 0v-2.43l.31.31a7 7 0 0 0 11.712-3.138.75.75 0 0 0-1.449-.39Zm1.23-3.723a.75.75 0 0 0 .219-.53V2.929a.75.75 0 0 0-1.5 0V5.36l-.31-.31A7 7 0 0 0 3.239 8.188a.75.75 0 1 0 1.448.389A5.5 5.5 0 0 1 13.89 6.11l.311.31h-2.432a.75.75 0 0 0 0 1.5h4.243a.75.75 0 0 0 .53-.219Z"
              clipRule="evenodd"
            />
          </svg>
          Rotate 90° ({baseRotationDeg}°)
        </button>

        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={showFaceGuide}
            onChange={(e) => onToggleFaceGuide(e.target.checked)}
            className="h-3.5 w-3.5 rounded accent-indigo-600"
          />
          Face guide
        </label>
      </div>

      <div className="space-y-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Lighting
        </p>

        <label className="block text-xs font-medium text-slate-700">
          <span className="mb-1.5 flex items-center justify-between">
            <span>Brightness</span>
            <span className="tabular-nums text-slate-500">{brightness}%</span>
          </span>
          <input
            type="range"
            min={50}
            max={150}
            step={1}
            value={brightness}
            onChange={(e) => onChangeBrightness(Number(e.target.value))}
            className="w-full accent-indigo-600"
          />
        </label>

        <label className="block text-xs font-medium text-slate-700">
          <span className="mb-1.5 flex items-center justify-between">
            <span>Contrast</span>
            <span className="tabular-nums text-slate-500">{contrast}%</span>
          </span>
          <input
            type="range"
            min={50}
            max={150}
            step={1}
            value={contrast}
            onChange={(e) => onChangeContrast(Number(e.target.value))}
            className="w-full accent-indigo-600"
          />
        </label>
      </div>

      <button
        type="button"
        onClick={onResetAdjustments}
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
      >
        Reset all adjustments
      </button>
    </div>
  );
}
