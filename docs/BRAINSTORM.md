# Brainstorming Session Notes

Date: 2026-11-08 (planning baseline)

## Questions asked & decisions captured

### Q1 Platform
- Decision: Cross-platform (desktop Windows/macOS/Linux + web) from a shared codebase.

### Q2 Tech stack preference
- Decision: Let the AI decide. Proposed: Tauri v2 (Rust backend) + React + TypeScript + Vite, with PDF.js for PDF rendering, and a web build for browser.

### Q3 Target users
- Decision: General consumers / students.

### Q4 DOCX display
- Decision: Both (toggle fixed PDF-like and reflowable views).

### Q5 Annotation persistence/export
- Decision: Both options — embed into PDF annotations AND overlay + sidecar JSON; user chooses at export.

### Q6 Stylus capabilities v1
- Decision: Advanced — pressure, tilt, eraser, low-latency ink with smoothing & prediction.

### Q7 Touch gestures v1
- Decision: Minimal for v1 (basic pan/zoom).

### Q8 Collaboration/sync
- Decision: Offline-first, local only.

### Q9 Document size/perf targets
- Decision: Standard — up to ~100MB / ~200 pages.

### Q10 Annotation tools v1 (all selected)
- Drawing + highlight + erase, text notes/comments, shapes and arrows, typewriter text, signatures, sticky notes.

### Q11 Distribution
- Decision: Desktop installers (plus web build).

### Q12 Business model
- Decision: Free / open-source.

### Q13 Handwriting recognition
- Decision: Both — keep ink AND optional OCR text conversion.

### Q14 Export formats
- Decision: PDF, DOCX + overlay, images (PNG/JPEG), text/markdown notes.

### Q15 Accessibility
- Decision: Defer to v2; basic keyboard only.

### Q16 Versioning
- Decision: Full version history with snapshot restore.

## Alternatives considered
- Electron vs Tauri: Tauri chosen for smaller bundle, Rust-powered PDF/OCR backends, and security. Electron retained as fallback if plugin ecosystem gaps block progress.
- React vs Svelte: React chosen for ecosystem breadth (PDF.js wrappers, drawing libs, Tauri templates).
- PDF rendering: PDF.js (recommended) vs pdfium via Rust. PDF.js for cross-platform consistency in web+desktop; Rust-backed renderer optional for performance if needed.
- DOCX conversion: LibreOffice headless (high fidelity, native) vs mammoth (JS, reflow). Plan uses both: mammoth for reflow view, LibreOffice for fixed-PDF conversion. Risk: external dependency. Mitigate with optional download + documented install; fallback manual.

## Risks
- Cross-platform stylus latency/pressure availability differs by OS/browser; Tauri webview relies on OS webview engine (WebView2/WebKit/GTK). Need early spike to validate pointer pressure/tilt in Tauri webview on Windows/macOS/Linux.
- LibreOffice as a dependency for DOCX→PDF may be heavy/friction for users. Consider Rust crate `docx-rs` + print-to-PDF via tauri? Not mature. Could make fixed-view optional if LibreOffice absent.
- OCR models large; lazy download with progress.
- Full version history storage growth; need compaction/retention policy.

## Open ideas / future (v2+)
- Form filling, audio/video notes, real collaboration, mobile-native, accessibility audit, custom gestures, cloud sync.