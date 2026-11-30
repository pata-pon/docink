# Vision & Scope

## Product
DocInk — an open-source, stylus-first, cross-platform application that lets users
annotate, draw, and highlight any document. v1 supports `.pdf` and `.docx`.

## Target audience
General consumers / students (simple UX, but room to grow for pros later).

## Platforms (v1)
- Desktop: Windows, macOS, Linux (installers).
- Web: browser build from the same codebase (hosted or self-served).
- Touchscreen + stylus is a first-class input modality (not an afterthought).

## Distribution & business model
- Free / open-source.
- Desktop installers primary; web build also published.

## v1 feature set (in scope)

### Documents
- Open local `.pdf` and `.docx`.
- `.pdf`: render pages (PDF.js), navigate (page list / thumbnails), zoom, search text (later phase).
- `.docx`: BOTH fixed layout (rendered as PDF) AND reflowable view (HTML via mammoth) with a toggle.
- Standard size target: up to ~100MB / ~200 pages.
- Offline-first; all work is local; no cloud sync/collaboration in v1.

### Annotation tools (all in v1)
- Freehand drawing (pen/pencil) with advanced strokes (smoothing, prediction).
- Highlighter.
- Eraser (stroke + pixel).
- Shapes & arrows (rect, ellipse, line, arrow, polygon).
- Typewriter text input (in-place typed text overlays).
- Sticky notes.
- Text notes / comments (threaded attachments to annotations or page).
- Signatures (capture, save, reuse).

### Input & ink
- Touchscreen + stylus first-class.
- Stylus: pressure, tilt, palm rejection, hover, hardware eraser — advanced v1.
- Low-latency ink with smoothing (perfect-freehand) and stroke prediction.
- Optional handwriting → text (OCR), keep ink + optional conversion.
- Minimal touch gestures v1: basic pan/zoom via pointer + wheel; no rich custom gestures.

### Persistence & versioning
- Autosave + Full version history with snapshot restore.
- Save annotated copy in two ways:
  - Embedded into PDF (standard PDF annotations where possible).
  - Overlay + sidecar JSON (keeps original untouched).
- User can choose at export time.

### Exports
- PDF (flattened or annotated).
- DOCX + annotation overlay (sidecar JSON).
- Images (PNG/JPEG per page or selection).
- Text/markdown of notes.

### Accessibility
- Deferred to v2; basic keyboard navigation only in v1.

## Out of scope (v1)
- Real-time collaboration / multi-user.
- Cloud sync / account system.
- Mobile-native (iOS/Android) apps (web build can run on mobile browsers but not optimized).
- Advanced accessibility (screen-reader parity, WCAG audit) — v2.
- Rich custom gesture editor.
- Form filling (AcroForms) — candidate v2.
- Audio/video annotations — candidate v2.
- Real-time co-editing — v2+.

## Non-functional
- Open source (license TBD, likely MIT or Apache-2.0).
- Offline capable; no required network after install (OCR models may be lazy-downloaded).
- Performance: smooth inking at 60fps for docs up to 100MB/200 pages.