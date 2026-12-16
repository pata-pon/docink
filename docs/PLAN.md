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
- Missing v1 tools now implemented (lead resumption): polygon (click-to-place, Enter/double-click/first-point finish), sticky notes (inline editor, wrapped rendering), signature capture dialog — all with hit-test/move/erase, selection rendering, properties panel, markdown export, and vector-PDF embedded export. Remaining gap vs. `docs/VISION.md`: threaded text notes/comments anchored to annotations (sticky notes cover the basic note case).

- Manual-trial rollout (Model 3 Owners manual, 263 pp / 8.1 MiB): fixed toolbar divider stretching to full width (tools off-screen), cross-page ink bleed (page-transition race; write-back now files by each annotation's own pageNumber, load/persist dedupe by id), document-switch carry-over (PdfViewer keyed by path), OCR wrong-page completion, dark-mode contrast (tooltips/chips/menu icons/page-number/wordmark), literal page colors (no CSS-var canvas colors). Added: quick preset color strip with selection halo + `1–8` keys, fit-width/fit-height (`F`/`Shift+F`), single/two-page spread (`B`), Ctrl+wheel zoom with plain-wheel pan + overscroll page turn, drag-pan tool, signature drag-to-size placement box with move/resize.

### Acceptance checks
- [x] 200-page PDF load: pdfjs `getDocument` 17–64 ms, pdf-lib `load` 73–98 ms (18.9 MiB / 200-page generated fixture, Node timing; GUI open-and-annotate under 3s still to confirm by hand).
- [x] Real manual trial: 263-page Tesla manual opens in ~70 ms (pdfjs), pages/thumbnails render, session restores page/zoom/ink across restart.
- [x] Text/sticky editor focus fix verified in GUI: editor appears and stays focused after canvas click (pointerdown preventDefault + refocus effect; previously blur-on-mount deleted the empty annotation instantly). Typed-text landing observed via focused editor + properties panel; full typing confirmation left to interactive use.
- [x] Spread mode, fit-to-width/height, quick-color strip rendered correctly in GUI screenshots; color swatches no longer flex-compress (flexShrink 0).
- [x] All annotation kinds survive JSON save→reload round-trip (unit test simulating the SQLite `data` column shape).
- [x] Vector export with every kind embedded re-opens as a valid PDF (unit test via pdf-lib).
- [ ] Exported annotated PDF opened in Adobe/Edge/Chrome (manual check; pdf-lib re-open verified by unit test, Edge headless screenshot inconclusive — PDF plugin blanks headless).
- [x] Linux CI: `.github/workflows/linux.yml` green on public `master` (a94ce88) — lint/typecheck/test/frontend/Tauri bundle all pass; AppImage (83.9 MB) + .deb (5.6 MB) artifacts verified by download.
- [x] Windows desktop smoke: rebuilt `docink.exe` launches, window responds (6 s), MSI + NSIS bundles rebuilt; local visual check confirms the empty state renders (document-toolbar capture with a document open still pending manual check).
