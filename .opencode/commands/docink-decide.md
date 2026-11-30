---
description: DocInk-specific decision loop with cross-platform/Linux support
---

Use the DocInk decision loop for: $ARGUMENTS

Project facts:
- Repo: `C:\Dev\Document Annotator`
- Stack: Tauri v2 + React/TypeScript/Vite, MUI, PDF.js, pdf-lib, SQLite plugin
- Current status: Phase 8 tools/input complete; Windows MSI/NSIS bundles built. Remaining optional polish includes desktop OS smoke test, keyboard shortcut help, undo granularity for typing, large-document performance, and Linux desktop support.
- Main agent model may be Big Pickle; this does not change the local decision model.

Read `docs/DECISION_MODEL_LOOP.md` and `docs/LINUX_SUPPORT.md` before starting. Use the repo-local cross-platform helper `scripts/decide.py` (or `scripts/decide.sh` on Linux/macOS, `scripts/decide.cmd` on Windows). It calls local Ollama System One with `d1-omni` by default. No account, API key, or hosted service.

Always include in `state`:
- `target_os`: `windows`, `linux`, or `both`
- `last_checks`: results of `npm run lint`, `npm run typecheck`, `npm run build`, `npm test`, and `npm run tauri build`
- `platform_concerns`: webview pointer/stylus behavior, LibreOffice converter bundling, SQLite plugin, file dialogs, bundle targets, icons
- `evidence`: current file paths, snippets, logs, or diff

Recommended questions:
- `delegation_action` (`choice`): fan out read-only research to subagents; include `do_self_search`, `ask_user`, and `none`
- `parallelism` (`score`): `["1", "2", "4"]`
- `next_action` (`choice`): include `spawn_subagents`, research targets, patch, validate, `ask_user`, `none`
- `risk_of_editing_now` (`noul`): editing premature?
- `linux_risk` (`noul`): would this change harm Linux parity?
- `validation_target` (`choice`): lint/typecheck/build/test/webview smoke/tauri bundle

Delegation clause: subagents are read-only and must return `file:line`, exact snippet, why it matters, and confidence. The main agent merges findings, then re-runs `/decide`. Do not edit during research loops. Raw `noul` is `P(true)`. Proceed automatically only when top probability >= 0.65, top confidence >= 0.60, `P(risk_of_editing_now = true)` < 0.35, and for platform work `P(linux_risk = true)` < 0.35; otherwise ask the user.

After every edit, run deterministic checks and append one line to `docs/decision-log.jsonl` with timestamp, question, answer, probability, action taken, and result. Probabilities below 0.6 are weak signals, not correctness guarantees.

For continuous autonomous operation, use `/decision`. It applies the safe-lane and escalation criteria in `docs/DECISION_MODEL_LOOP.md`; app-source Linux parity patches always require explicit user approval.
