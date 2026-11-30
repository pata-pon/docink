# Architecture Decision Records

## ADR-001: Desktop shell = Tauri v2
- Status: Accepted
- Context: Need cross-platform desktop + small bundle + Rust backend for IO/PDF/OCR.
- Decision: Use Tauri v2.
- Consequence: Relies on system webview (pressure/tilt capabilities must be spiked).

## ADR-002: PDF rendering = PDF.js
- Status: Accepted
- Context: Cross-platform consistency; huge ecosystem.
- Decision: pdfjs-dist in renderer; pdf-lib for writing.
- Consequence: Rendering perf for very large docs needs virtualization.

## ADR-003: Ink smoothing = perfect-freehand
- Status: Accepted
- Context: Need pressure-aware, smooth, low-latency strokes.
- Decision: Use perfect-freehand; layered canvas; coalesced pointer events.

## ADR-004: DOCX fixed view via bundled LibreOffice conversion
- Status: Accepted.
- Context: True fixed layout fidelity for docx.
- Decision: Bundle a LibreOffice-based converter into installer; reflow view always available via mammoth.

## ADR-005: Annotation model = JSON scene graph + coords in PDF points
- Status: Accepted.
- Context: Need round-trip safe, exportable, versionable.
- Decision: Page-local JSON scene graph; PDF point coords.

## ADR-006: Storage = SQLite (metadata) + files (snapshots)
- Status: Accepted.

## ADR-007: Handwriting OCR optional (Tesseract)
- Status: Accepted. Lazy download; can be disabled.

## ADR-008: License = Apache-2.0
- Status: Accepted.

## ADR-009: UI kit = Material-UI (MUI)
- Status: Accepted.

## ADR-010: Telemetry = opt-in crash reporting only
- Status: Accepted. Default off. Vendor TBD.