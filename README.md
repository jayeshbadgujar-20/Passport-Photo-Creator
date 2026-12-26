# Passport Photo Studio

A fast, privacy-first web app that turns any JPG or PNG photo into a print-ready **4×6** or **A4** passport photo sheet in the browser. All image validation, cropping, layout calculation, and 300 DPI PDF generation run **100% on-device** — photos never leave your computer or phone.

## Features

- **Photo Upload & Validation:** Supports JPG and PNG via click-to-browse or drag-and-drop. Validates MIME types, extensions, empty files, size limits (20 MB), HEIC/HEIF detection, and JPEG/PNG magic bytes. Very large photos (> 4096 px) are automatically downscaled while preserving aspect ratio.
- **Two-Pane Studio Editor:** Clean top toolbar with active file badge, Replace/Remove actions, and one-click PDF export, paired with a tabbed inspector (`Crop`, `Size`, `Sheet`) and a focused canvas stage.
- **Crop & Adjustments:** Drag with mouse or touch, scroll or slide to zoom, nudge with arrow keys (`+`/`-` to zoom), toggle the oval face guide overlay, rotate in 90° steps, straighten (`-45°` to `+45°`), adjust brightness & contrast (`50–150%`), or reset in one click.
- **Photo Size Presets & Custom Sizing:** Presets for India/EU/UK (`35 × 45 mm`), USA/India Visa (`50.8 × 50.8 mm`), Square ID (`35 × 35 mm`), China (`33 × 48 mm`), ID/Resume (`40 × 50 mm`), and Canada (`50 × 70 mm`), plus validated custom dimensions (`15–150 mm`).
- **Auto-Oriented Sheet Layout:** Uses a `4 mm` margin and `2 mm` gap, automatically evaluating portrait and landscape paper orientations to fit the maximum number of copies (`35 × 45 mm` fits **6** on 4×6 and **30** on A4).
- **300 DPI PDF Export:** Generates exact-millimetre PDFs with `jsPDF`, optional dashed cut lines, custom copy counts, and sanitized file names (strips illegal characters, deduplicates `.pdf`, falls back to `passport-photos`).
- **Toast Notifications:** Accessible status toasts for uploads, downscaling, errors, resets, and PDF downloads.
- **Responsive & Keyboard Accessible:** Usable down to `360 px` mobile width with ARIA labels, live regions, and clear focus states.

## Tech Stack

- **UI:** React 19, TypeScript (`strict` mode), Tailwind CSS v4
- **Build & Dev:** Vite 6
- **PDF Generation:** jsPDF (300 DPI export)
- **Testing:** Vitest, Testing Library, jsdom

## Project Structure

```text
src/
  components/
    CropEditor.tsx       # CropCanvas & CropControls (drag, zoom, rotate, lighting, face guide)
    DownloadBar.tsx      # Paper size, copy count, filename, cut lines, PDF download
    SheetPreview.tsx     # Aspect-accurate 4×6 / A4 sheet preview
    SizePicker.tsx       # Standard presets & custom mm inputs
    Toaster.tsx          # Accessible auto-dismiss toast notifications
    Uploader.tsx         # Accessible dropzone & file validation feedback
  hooks/
    useImage.ts          # Validation, orientation-aware decode, downscaling, URL cleanup
  lib/
    crop.ts              # Cover scale, offset clamping, rotation & canvas rendering
    filename.ts          # Cross-platform filename sanitization
    imageValidation.ts   # MIME, extension, HEIC, size & magic-byte checks
    layout.ts            # Margin/gap packing & best-orientation solver
    pdf.ts               # Exact-mm jsPDF sheet builder
    units.ts             # mm ↔ 300 DPI px conversions & presets
  types.ts               # Shared TypeScript interfaces & defaults
  App.tsx                # Two-pane studio workspace shell
```

> **Note:** Background replacement helper modules (`src/lib/background.ts`, `src/lib/aiBackground.ts`, `src/components/BackgroundPicker.tsx`) remain in the repository unused by the current UI.

## Getting Started

```bash
npm install
npm run dev
```

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the local Vite dev server |
| `npm run typecheck` | Run strict TypeScript type checking (`tsc --noEmit`) |
| `npm test` | Run the Vitest unit and component test suite |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build locally |

## Printing Tip

When printing the exported PDF, select **100% / Actual size** in your printer dialog and disable **"Fit to page"** so every photo measures accurately with a ruler.

## License

Private / Unspecified. Add a `LICENSE` file if you plan to distribute publicly.
