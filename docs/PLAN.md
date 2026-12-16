# Implementation Plan

## Phase 0 — Foundations (Week 1-2)
- Repo setup: Tauri v2 + React/TS/Vite, linting (eslint/prettier), testing (vitest + playwright), CI (GitHub Actions build win/mac/linux).
- Project structure, design tokens, theming (light/dark).
- Decide license; add CONTRIBUTING, CODE_OF_CONDUCT.

## Phase 1 — MVP document viewing (Week 3-5)
- File open (.pdf) via drag/drop + dialog; recent files.
- PDF.js viewer with page navigation, thumbnails (virtualized), zoom/pan, page jump.
- DOCX reflow view via mammoth + DOMPurify; basic styling.
- DOCX fixed view: integrate LibreOffice conversion command (with detection + graceful fallback).
- Unified toolbar, settings, keyboard shortcuts scaffold.

## Phase 2 — Inking & basic annotations (Week 6-9)
- Canvas overlay + coordinate mapping for PDF.
- Pen tool with pressure/tilt, smoothing/prediction (perfect-freehand).
- Highlighter, eraser (stroke + pixel).
- Undo/redo (command pattern).
- Minimal touch pan/zoom.
- Autosave to SQLite + file snapshots (basic).

## Phase 3 — Rich annotations (Week 10-13)
- Shapes & arrows, typewriter text, sticky notes, text notes/comments, signatures.
- Layering, selection, move/resize, grouping, copy/paste.
- Per-annotation properties panel (color, width, opacity, font).
- Full version history (snapshots, restore, compaction).

## Phase 4 — Persistence & export (Week 14-16)
- Sidecar JSON overlay save/load.
- Embedded PDF annotations export (pdf-lib) with coord mapping.
- DOCX + overlay export, PNG/JPEG export, markdown notes export.
- OCR handwriting (optional) via Tesseract sidecar/wasm; settings toggle.

## Phase 5 — Polish, perf, release (Week 17-20)
- Performance pass: virtualization, canvas caching, large-doc testing.
- Web build + hosting; desktop installers (NSIS/dmg/AppImage).
- Onboarding, docs, sample docs, release notes, v1.0 tag.

## Milestones
- M1 (end P1): Open + view PDF & DOCX (both modes).
- M2 (end P2): Draw/highlight/erase with stylus feel.
- M3 (end P3): Full annotation toolset + versioning.
- M4 (end P4): Save/export all formats + OCR.
- M5 (end P5): v1.0 release.

## Validation spikes (do first)
1. Stylus pressure/tilt in Tauri webview across OSes.
2. LibreOffice conversion availability & bundling options.
3. Canvas perf with 200-page doc open.

## Implementation status
- Phase 0 scaffold complete.
- Phase 1 complete: viewing, navigation, PDF/DOCX toggle.
- Phase 2 complete: inking, erase, undo/redo, autosave.
- Phase 3 complete: rich annotations, selection/resize, properties.
- Phase 4 complete enough: SQLite persistence, OCR handwriting, sidecar, exports, snapshots.
- Phase 5 complete: production Windows MSI/NSIS bundles built and verified.
- Phase 6 (visual system baseline) started: `docs/VISUAL_GUIDE.md`, `src/theme.ts`, branded app shell, MUI toolbar, styled thumb rail and canvas stage.
- Phase 6 polish pass 1: reduced-motion CSS, coarse-pointer 44 px touch targets, page fade/scale transition, responsive "More actions" overflow menu.
- Phase 6 polish pass 2: dark color scheme via CSS custom properties, persistent toggle button and html data-color-scheme, system preference fallback, App dark tone mappings, docs/tests updated.
- Phase 8 (tools and input): inline editable text boxes, wheel zoom, two-touch pinch zoom, stylus/cursor ink compatibility.
- Keyboard shortcut help and debounced typing undo granularity done (Windows polish, `00f6d45`).
- Remaining optional polish: desktop OS smoke test on each host.
- Cross-platform orchestration loop: local `/orchestrate` command, local visual review, Linux desktop smoke-test and AppImage/deb verification.
- Next visual tasks: finalize any audit follow-ups.
- Known gap vs. `docs/VISION.md`: annotation types declare `sticky` / `signature` / `note` in `src/types/annotation.ts`, but the PdfViewer toolset has no sticky-note, signature, or polygon tools yet (select / pan / pen / highlighter / eraser / rect / ellipse / line / arrow / text only). Phase 3 is therefore "core tools complete", not the full v1 list.

### Acceptance checks still to run
- Open & annotate 100MB/200-page PDF under 3s.
- All annotation types survive save→reload round-trip.
- Exported annotated PDF opens correctly in Adobe/Edge/Chrome.
