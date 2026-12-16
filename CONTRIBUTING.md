# Contributing to DocInk

Thanks for your interest in DocInk — a local-first, stylus-first document annotator for PDF and DOCX (Tauri v2 + React/TypeScript).

## Development setup

Prerequisites:

- Node.js 22+
- Rust (stable, via [rustup](https://www.rust-lang.org/tools/install))
- Tauri platform dependencies for your OS — see the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) and `docs/LINUX_SUPPORT.md` for the Debian/Ubuntu package list.

```bash
npm install
npm run lint
npm run typecheck
npm test
npm run dev          # web build in the browser
npm run tauri:dev    # desktop app
npm run tauri:build  # release bundles (MSI/NSIS on Windows, AppImage/deb on Linux, dmg on macOS)
```

All checks (lint, typecheck, tests, builds) must pass before a change is merged; CI runs the same checks plus the Linux bundle build on every push to `master`.

## Branch model

- `master` is the public Windows development line and the release branch.
- Linux-specific parity work lives in a separate local project (see `docs/BRANCHING.md`); please don't mix platform-specific app-source changes into `master` without discussion.

## Code guidelines

- TypeScript strict mode; keep changes focused and consistent with surrounding code.
- Pure logic (rendering, export, search) belongs in `src/lib/` with unit tests in a sibling `*.test.ts`.
- Comments should explain *why*, briefly — not narrate the code.
- No new runtime dependencies without discussion (offline-first is a core constraint; everything must work without network after install, OCR model downloads excepted).

## Reporting issues

Open a GitHub issue with steps to reproduce, expected vs. actual behavior, and your OS/webview. For annotation bugs, note the document type and whether the mark survives save → reload.

## Code of conduct

This project follows the [Contributor Covenant](CODE_OF_CONDUCT.md). By participating you agree to abide by it.
