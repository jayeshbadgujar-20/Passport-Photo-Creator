import type { SheetLayout } from '../lib/layout';

export interface SheetPreviewProps {
  layout: SheetLayout;
  photoPreviewUrl: string | null;
  showCutLines: boolean;
}

export function SheetPreview({ layout, photoPreviewUrl, showCutLines }: SheetPreviewProps) {
  if (!layout.fits) {
    return (
      <div
        role="status"
        className="max-w-md rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center text-sm text-amber-900 shadow-sm"
      >
        <h2 className="font-semibold">Photo too large for {layout.paper.toUpperCase()}</h2>
        <p className="mt-1.5 text-xs leading-relaxed text-amber-800">
          This custom photo size does not fit with a 4 mm margin. Switch to A4 paper or reduce the
          photo dimensions in the Size tab.
        </p>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase text-slate-700 shadow-xs ring-1 ring-slate-200">
          {layout.paper} · {layout.orientation}
        </span>
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold tabular-nums text-indigo-700 ring-1 ring-indigo-200/80">
          {layout.copies} / {layout.maxCopies} photos ({layout.cols} × {layout.rows})
        </span>
      </div>

      <div
        className="relative w-full max-w-[460px] overflow-hidden rounded bg-white shadow-2xl shadow-slate-900/15 ring-1 ring-slate-300/80"
        style={{ aspectRatio: `${layout.paperWMm} / ${layout.paperHMm}` }}
        data-testid="sheet-paper-canvas"
      >
        {layout.slots.map((slot, index) => (
          <div
            key={index}
            className={`absolute overflow-hidden bg-slate-200 ${
              showCutLines ? 'outline outline-1 outline-dashed outline-slate-400' : ''
            }`}
            style={{
              left: `${(slot.xMm / layout.paperWMm) * 100}%`,
              top: `${(slot.yMm / layout.paperHMm) * 100}%`,
              width: `${(slot.wMm / layout.paperWMm) * 100}%`,
              height: `${(slot.hMm / layout.paperHMm) * 100}%`,
            }}
            data-testid="sheet-slot"
          >
            {photoPreviewUrl && (
              <img
                src={photoPreviewUrl}
                alt=""
                aria-hidden="true"
                className="h-full w-full object-cover"
                draggable={false}
              />
            )}
          </div>
        ))}
      </div>

      <p className="text-center text-xs text-slate-500">
        Print at <strong className="text-slate-700">100% / Actual size</strong> (disable &ldquo;Fit
        to page&rdquo;) for exact ruler accuracy.
      </p>
    </div>
  );
}
