# Passport Photo Sheet Maker: Implementation Plan

## Goal
Turn any photo into a printable passport-photo sheet in the browser. No backend; photos never leave the device.

## Features
| Version | Features |
|---|---|
| v1 | Upload, size presets and custom size, drag and zoom crop, face guide, background colour (original, white, light blue, custom), 4×6 or A4, copy count, cut lines, custom PDF name, download |
| v2 | AI background removal, auto face centering, rotate and straighten, brightness and contrast |
| v3 | Several people on one sheet, JPG export, user presets, PWA |

## Stack
React, TypeScript, Vite, Tailwind CSS, jsPDF, Vitest. v2 adds `@mediapipe/tasks-vision`.

## Folders
```
src/
  components/  Uploader CropEditor SizePicker BackgroundPicker SheetPreview DownloadBar
  lib/         units.ts layout.ts crop.ts background.ts pdf.ts filename.ts
  hooks/       useImage.ts
  types.ts
public/models/   (v2 model files, self-hosted)
```

## State
```ts
interface Settings {
  size: { wMm: number; hMm: number };
  paper: '4x6' | 'a4';
  copies: number;
  zoom: number;
  offset: { x: number; y: number };
  background: string | null; // null keeps the original
  tolerance: number;
  fileName: string;
}
```

## Key logic
- **Pixels:** `px = Math.round(mm * 300 / 25.4)`.
- **Layout:** 4 mm margin, 2 mm gap; try both paper orientations and keep the one that fits more.
- **Crop:** minimum scale covers the frame; clamp offsets so no empty edge appears.
- **Background, v1:** flood fill from the top and side edges by colour distance. Plain walls only.
- **Background, v2:** MediaPipe Image Segmenter gives a person mask; feather the edge and composite over the chosen colour. Run it once per photo, not on every drag.
- **File name:** remove `\ / : * ? " < > |`, strip a trailing `.pdf`, fall back to `passport-photos`.

## Phases
| Phase | Work | Done when |
|---|---|---|
| 1 | Setup, upload, validation | JPG and PNG load; bad files show an error |
| 2 | Units, crop editor, sizes | Crop works with mouse and touch |
| 3 | Layout and preview | 35×45 gives 6 on 4×6 and 30 on A4 |
| 4 | PDF, cut lines, file name | Printed photo measures correctly at 100% |
| 5 | Background colour (v1) | Plain-wall photo changes cleanly |
| 6 | Mobile, accessibility, deploy | Usable at 360 px and by keyboard |
| 7 | v2 AI features | Works on hair and uneven walls in test photos |

## Edge cases
Very large photos (downscale first), HEIC files, rotated phone photos, transparent PNG, clothing close to the wall colour, custom size too big for the paper, empty file name.

## Tests
- **Unit:** unit conversion, layout counts, offset clamping, file name cleanup, background fill on a small synthetic image.
- **Manual:** Android Chrome, iOS Safari, desktop; print one sheet and measure it with a ruler.

## Prompt for the AI
```text
Act as a senior frontend engineer. Read PASSPORT_PHOTO_PLAN.md.
Implement only Phase 1. Show the plan first and wait for approval.
Use strict TypeScript, write Vitest tests, run type check, tests and build,
and report the real output and anything you could not test.
```
