import { MAX_PHOTO_MM, MIN_PHOTO_MM, PHOTO_SIZE_PRESETS } from '../lib/units';
import type { PhotoSize } from '../types';

export interface SizePickerProps {
  size: PhotoSize;
  onChange: (size: PhotoSize) => void;
}

export function SizePicker({ size, onChange }: SizePickerProps) {
  const isPresetActive = (presetSize: PhotoSize) =>
    Math.abs(presetSize.wMm - size.wMm) < 0.05 && Math.abs(presetSize.hMm - size.hMm) < 0.05;

  const handleDimensionChange = (field: 'wMm' | 'hMm', rawValue: string) => {
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) return;
    onChange({
      ...size,
      [field]: parsed,
    });
  };

  const wOutOfRange = size.wMm < MIN_PHOTO_MM || size.wMm > MAX_PHOTO_MM;
  const hOutOfRange = size.hMm < MIN_PHOTO_MM || size.hMm > MAX_PHOTO_MM;

  return (
    <div aria-label="Photo size" className="space-y-4">
      <div className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Standard Presets
        </p>
        <div className="grid grid-cols-2 gap-2">
          {PHOTO_SIZE_PRESETS.map((preset) => {
            const active = isPresetActive(preset.size);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange({ ...preset.size })}
                aria-pressed={active}
                className={`rounded-xl border px-3 py-2.5 text-left text-xs transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                  active
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-950 ring-1 ring-indigo-600/20'
                    : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:border-indigo-300 hover:bg-white'
                }`}
              >
                <div className="font-semibold">{preset.label}</div>
                <div className={`mt-0.5 text-[11px] ${active ? 'text-indigo-700' : 'text-slate-500'}`}>
                  {preset.region}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2.5 border-t border-slate-100 pt-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Custom Size (mm)
        </p>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs font-medium text-slate-700">
            Width
            <input
              type="number"
              min={MIN_PHOTO_MM}
              max={MAX_PHOTO_MM}
              step="0.5"
              value={size.wMm}
              onChange={(e) => handleDimensionChange('wMm', e.target.value)}
              aria-invalid={wOutOfRange}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 transition-colors focus-visible:border-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-600"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Height
            <input
              type="number"
              min={MIN_PHOTO_MM}
              max={MAX_PHOTO_MM}
              step="0.5"
              value={size.hMm}
              onChange={(e) => handleDimensionChange('hMm', e.target.value)}
              aria-invalid={hOutOfRange}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 transition-colors focus-visible:border-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-600"
            />
          </label>
        </div>

        {(wOutOfRange || hOutOfRange) && (
          <p
            role="alert"
            className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700"
          >
            Dimensions must be between {MIN_PHOTO_MM} mm and {MAX_PHOTO_MM} mm.
          </p>
        )}
      </div>
    </div>
  );
}
