<img src="src-tauri/icons/icon.png" alt="DocInk" width="96" height="96" />

# DocInk

A cross-platform, open-source application for annotating, drawing, and highlighting documents.
Version 1.0 (planning baseline).

## Status
Implementation in progress (v0.1.0). Phases 0–5 of [docs/PLAN.md](docs/PLAN.md) are built and verified on Windows (lint / typecheck / test / frontend + Tauri MSI/NSIS builds pass); Phase 6 visual polish is underway. The `master` branch is the Windows line; the Linux line lives in a separate local-only project (see [docs/BRANCHING.md](docs/BRANCHING.md)). Public repo: https://github.com/pata-pon/docink

See:
- [docs/VISION.md](docs/VISION.md) — goals and scope
- [docs/BRAINSTORM.md](docs/BRAINSTORM.md) — brainstorming session notes
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — proposed technical architecture
- [docs/PLAN.md](docs/PLAN.md) — phased implementation plan
- [docs/DECISIONS.md](docs/DECISIONS.md) — architecture decision records
- [docs/OPEN_QUESTIONS.md](docs/OPEN_QUESTIONS.md) — unresolved items
- [docs/ORCHESTRATION_LOOP.md](docs/ORCHESTRATION_LOOP.md) — local agent orchestration loop
- [docs/BRANCHING.md](docs/BRANCHING.md) — local Windows/Linux split and offline transfer commands
- [docs/LOCAL_MODELS.md](docs/LOCAL_MODELS.md) — local model roles and replacement policy
- [docs/LINUX_SUPPORT.md](docs/LINUX_SUPPORT.md) — Linux desktop prerequisites and smoke tests
- [docs/VISUAL_VALIDATION.md](docs/VISUAL_VALIDATION.md) — local visual-validation protocol
- [CREDITS.md](CREDITS.md) — credits for works used during generation

## One-line summary
"DocInk: an open-source, stylus-first desktop + web document annotator for PDF and DOCX with advanced ink, rich annotation tools, OCR handwriting, full version history, and broad export support."