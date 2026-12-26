import { getPdfFileName } from '../lib/filename';
import type { SheetLayout } from '../lib/layout';
import { PAPER_SIZES } from '../lib/units';
import type { PaperSize } from '../types';

export interface DownloadBarProps {
  paper: PaperSize;
  layout: SheetLayout;
  copies: number;
  showCutLines: boolean;
  fileName: string;
  canDownload: boolean;
  isGenerating: boolean;
  onChangePaper: (paper: PaperSize) => void;
  onChangeCopies: (copies: number) => void;
  onToggleCutLines: (show: boolean) => void;
  onChangeFileName: (name: string) => void;
  onDownload: () => void;
}

export function DownloadBar({
  paper,
  layout,
  copies,
  showCutLines,
  fileName,
  canDownload,
  isGenerating,
  onChangePaper,
  onChangeCopies,
  onToggleCutLines,
  onChangeFileName,
  onDownload,
}: DownloadBarProps) {
  const safeFileName = getPdfFileName(fileName);

  return (
    <div aria-label="Paper and download settings" className="space-y-5">
      <div className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Paper Size
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(['4x6', 'a4'] as const).map((paperId) => {
            const active = paper === paperId;
            return (
              <button
                key={paperId}
                type="button"
                onClick={() => onChangePaper(paperId)}
                aria-pressed={active}
                className={`rounded-xl border px-3 py-2.5 text-left text-xs transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                  active
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-950 ring-1 ring-indigo-600/20'
                    : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:border-indigo-300 hover:bg-white'
                }`}
              >
                <div className="font-bold uppercase tracking-wide">{paperId}</div>
                <div className={`mt-0.5 text-[11px] ${active ? 'text-indigo-700' : 'text-slate-500'}`}>
                  {PAPER_SIZES[paperId].label}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3 border-t border-slate-100 pt-4">
        <label className="block text-xs font-medium text-slate-700">
          <span className="mb-1 flex justify-between">
            <span>Copies on sheet</span>
            <span className="tabular-nums font-semibold text-indigo-700">
              {layout.fits ? `${copies} / ${layout.maxCopies}` : '0'}
            </span>
          </span>
          <input
            type="number"
            min={layout.fits ? 1 : 0}
            max={layout.maxCopies}
            value={layout.fits ? copies : 0}
            disabled={!layout.fits}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (Number.isFinite(val)) {
                onChangeCopies(Math.max(1, Math.min(layout.maxCopies, Math.round(val))));
              }
            }}
            className="block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 focus-visible:border-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-600 disabled:bg-slate-100"
          />
        </label>

        <label className="block text-xs font-medium text-slate-700">
          <span className="mb-1 block">PDF file name</span>
          <input
            type="text"
            value={fileName}
            onChange={(e) => onChangeFileName(e.target.value)}
            placeholder="passport-photos"
            className="block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 focus-visible:border-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-600"
          />
          <span className="mt-1.5 inline-block max-w-full truncate rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-normal text-slate-600">
            Output: <code className="font-semibold text-slate-800">{safeFileName}</code>
          </span>
        </label>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100/70">
          <input
            type="checkbox"
            checked={showCutLines}
            onChange={(e) => onToggleCutLines(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
          />
          Include dashed cut lines
        </label>
      </div>

      <button
        type="button"
        onClick={onDownload}
        disabled={!canDownload || !layout.fits || isGenerating}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-indigo-700 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
          <path d="M10.75 2.75a.75.75 0 0 0-1.5 0v8.614L6.295 8.235a.75.75 0 1 0-1.09 1.03l4.25 4.5a.75.75 0 0 0 1.09 0l4.25-4.5a.75.75 0 0 0-1.09-1.03l-2.955 3.129V2.75Z" />
          <path d="M3.5 12.75a.75.75 0 0 0-1.5 0v2.5A2.75 2.75 0 0 0 4.75 18h10.5A2.75 2.75 0 0 0 18 15.25v-2.5a.75.75 0 0 0-1.5 0v2.5c0 .69-.56 1.25-1.25 1.25H4.75c-.69 0-1.25-.56-1.25-1.25v-2.5Z" />
        </svg>
        {isGenerating ? 'Generating PDF…' : 'Download PDF'}
      </button>
    </div>
  );
}
