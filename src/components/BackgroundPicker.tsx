import { BACKGROUND_PRESETS } from '../lib/background';
import type { AiSegmentationStatus } from '../lib/aiBackground';
import type { BackgroundMode } from '../types';

export interface BackgroundPickerProps {
  background: string | null;
  tolerance: number;
  bgMode: BackgroundMode;
  aiStatus: AiSegmentationStatus;
  onChangeBackground: (color: string | null) => void;
  onChangeTolerance: (tolerance: number) => void;
  onChangeMode: (mode: BackgroundMode) => void;
}

export function BackgroundPicker({
  background,
  tolerance,
  bgMode,
  aiStatus,
  onChangeBackground,
  onChangeTolerance,
  onChangeMode,
}: BackgroundPickerProps) {
  const customValue = background ?? '#ffffff';

  return (
    <section
      aria-label="Background colour"
      className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <h2 className="text-sm font-semibold text-slate-900">2. Background</h2>

      <div className="flex flex-wrap gap-2">
        {BACKGROUND_PRESETS.map((preset) => {
          const active = background === preset.color;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChangeBackground(preset.color)}
              aria-pressed={active}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                active
                  ? 'border-blue-600 bg-blue-50 text-blue-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {preset.color ? (
                <span
                  aria-hidden="true"
                  className="inline-block h-3.5 w-3.5 rounded-full border border-slate-300"
                  style={{ backgroundColor: preset.color }}
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="inline-block h-3.5 w-3.5 rounded-full border border-slate-300 bg-gradient-to-br from-slate-200 to-slate-400"
                />
              )}
              {preset.label}
            </button>
          );
        })}

        <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
          <input
            type="color"
            value={customValue}
            onChange={(e) => onChangeBackground(e.target.value)}
            aria-label="Custom background colour"
            className="h-4 w-4 cursor-pointer rounded border-0 bg-transparent p-0"
          />
          Custom
        </label>
      </div>

      {background !== null && (
        <div className="space-y-3 border-t border-slate-100 pt-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-700">Method:</span>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => onChangeMode('floodfill')}
                aria-pressed={bgMode === 'floodfill'}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                  bgMode === 'floodfill'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Plain wall (v1)
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('ai')}
                aria-pressed={bgMode === 'ai'}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                  bgMode === 'ai'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                AI cutout (v2)
              </button>
            </div>
          </div>

          {bgMode === 'floodfill' && (
            <label className="block text-xs font-medium text-slate-700">
              <span className="flex justify-between">
                <span>Edge sensitivity (tolerance)</span>
                <span className="tabular-nums text-slate-500">{tolerance}</span>
              </span>
              <input
                type="range"
                min={5}
                max={120}
                value={tolerance}
                onChange={(e) => onChangeTolerance(Number(e.target.value))}
                className="mt-1 w-full accent-blue-600"
              />
              <span className="mt-0.5 block text-[11px] font-normal text-slate-500">
                Best for plain walls. Lower it if clothing blends with the background.
              </span>
            </label>
          )}

          {bgMode === 'ai' && (
            <div className="text-xs text-slate-600">
              {aiStatus.state === 'loading' && <p>Running AI segmentation model locally…</p>}
              {aiStatus.state === 'ready' && (
                <p className="text-emerald-700">AI person mask cached for this photo.</p>
              )}
              {aiStatus.state === 'unavailable' && (
                <p role="status" className="rounded-md bg-amber-50 p-2 text-amber-800">
                  {aiStatus.reason}
                </p>
              )}
              {aiStatus.state === 'idle' && (
                <p>Runs locally in your browser using self-hosted MediaPipe model files.</p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
