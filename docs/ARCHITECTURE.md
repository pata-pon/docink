# Architecture (proposed)

## Stack
- Desktop shell: Tauri v2 (Rust backend + system webview).
- Frontend: React + TypeScript + Vite + Material-UI (MUI).
- UI kit: Material-UI (MUI) for components; styling via Emotion/MUI sx system.
- State: Zustand (stores) + React Query (async IO).
- Persistence: SQLite (tauri-plugin-sql) for metadata/version index; files in app-data dir for snapshots & assets.
- Rendering:
  - PDF: pdfjs-dist (text layer + canvas), with our canvas overlay for ink.
  - DOCX reflow: mammoth (docx -> HTML) sanitized with DOMPurify.
  - DOCX fixed: convert to PDF via LibreOffice headless (Tauri command), then render as PDF.
- Ink: Pointer Events + perfect-freehand for smooth strokes; HTML5 Canvas 2D with layered canvases.
- Annotations model: JSON scene graph per page (typed objects), serialized to SQLite + optional sidecar JSON.
- PDF export with embedded standard annotations: pdf-lib (write) + pdf.js coords mapping.
- OCR: optional Tesseract (tesseract.js wasm in web; native tesseract via sidecar in desktop) run lazily.
- Search: PDF.js find controller (phase 2).

## Process model
- Renderer (webview) handles UI, rendering, inking.
- Rust commands handle: file IO, SQLite, LibreOffice conversion, export heavy tasks, OCR sidecar.
- Web build replaces Rust commands with browser APIs + a small conversion service (optional).

## Data model (high level)
- Project { id, name, sourceFile, sourceType (pdf|docx), createdAt, modifiedAt }
- Document { projectId, pageCount, pageSizes[] }
- AnnotationPage { projectId, pageNumber, annotations: Annotation[] }
- Annotation base: { id, type, pageNumber, bbox, rotation?, zIndex, created, modified, author }
  - InkStroke { points (x,y,pressure,tiltX,tiltY,time), color, width, tool }
  - Highlight { rect/quads, color, opacity }
  - Shape { kind, geometry, stroke/fill }
  - TextNote { text, anchor }
  - StickyNote { position, content }
  - TypewriterText { position, text, font, size }
  - Signature { image, vector? }
- VersionSnapshot { id, projectId, timestamp, diff/full, note }

## Coordinate system
- Page-local coordinates in PDF points (72 dpi) for PDFs.
- For DOCX reflow, anchor annotations to text ranges / DOM coordinates converted to normalized page coordinates; fixed view uses PDF coords.

## Inking pipeline
1. Pointer events (pointerdown/move/up) captured with coalesced events.
2. Points normalized to page space, pressure/tilt captured.
3. Live preview via perfect-freehand path on overlay canvas (requestAnimationFrame).
4. On pointerup: commit stroke to scene graph, redraw.
5. Palm rejection: ignore touch pointers when a pen is active (within time window); touch-action: none on canvas while pen tool active.

## Performance
- Virtualized page rendering (only visible + 1 neighbor).
- Offscreen canvases cached; LRU eviction.
- Debounced autosave; background snapshots.

## Security
- Tauri allowlist: only required commands; fs scoped to app data + user-selected files.
- Sanitize docx HTML. Validate file types by magic bytes.