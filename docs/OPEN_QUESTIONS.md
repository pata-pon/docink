# Open Questions

Resolved decisions (2026-11-08):
1. License: Apache-2.0.
2. Product name: DocInk.
3. UI framework: Material-UI (MUI).
4. LibreOffice handling: bundle converter into installer.
5. Telemetry: opt-in crash reporting only.
6. Accessibility: deferred to v2 (basic keyboard in v1).

Still open:
1. Auto-update mechanism (Tauri updater with signed binaries) — recommended yes.
2. Keyboard shortcut scheme (Adobe-inspired vs. minimal) — TBD during Phase 2.
3. Crash reporting vendor (Sentry? self-hosted?) — TBD.
4. Test coverage targets and e2e harness on Windows (WebDriver for Tauri) — TBD Phase 0.
5. Page-level minimap / reading mode — candidate v1.5.
6. OCR models shipping: bundled vs lazy-downloaded — recommended lazy, with offline bundle option.