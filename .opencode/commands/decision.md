---
description: Continuous DocInk decision loop with autonomy gates and user-review escalation
---

Run the DocInk autonomous decision loop for: $ARGUMENTS

Stay on `opencode` / Big Pickle. Use local `d1-omni` via `scripts/decide.py` for typed decisions and local `qwen3-vl:8b` via `scripts/vision-check.py` when visual validation is required. No accounts, API keys, hosted decision/vision models, or model switches without user approval.

Read `docs/DECISION_MODEL_LOOP.md`, `docs/LINUX_SUPPORT.md`, `docs/LOCAL_MODELS.md`, and `docs/VISUAL_VALIDATION.md` before acting.

## Each loop

1. Gather evidence: target OS, current diff, `file:line` snippets, and last lint/typecheck/build/test/tauri results.
2. Run `scripts/decide.py --stdin` with `state` and bounded `next_action`, `risk_of_editing_now`, `linux_risk`, and `validation_target` questions. Remember raw `noul` is `P(true)`.
3. Act only if **all** hold: top action probability >= 0.65, top confidence >= 0.60, `P(risk_of_editing_now = true)` < 0.35, and for Linux/platform work `P(linux_risk = true)` < 0.35.
4. Work only in the safe lane: docs, commands, scripts, CI/config, `CREDITS.md`, `docs/decision-log.jsonl`, deterministic checks, and read-only research in child worktrees.
5. After edits run lint, typecheck, build, test, and Tauri build where the host supports them. Append one JSON line to `docs/decision-log.jsonl` and credit any new model/tool/work in `CREDITS.md`.
6. Repeat until the task is done or an escalation criterion is hit.

## Stop and ask the user when any of these is true

- Any gate above fails, or confidence < 0.60.
- Two decision passes disagree, unless the user already overrode them.
- The change would touch app source (`src/**` or `src-tauri/src/**`) for Linux parity. Explicit user approval is still required.
- Windows behavior, bundles, Tauri permissions/CSP, file-system scope, updater/signing, or telemetry could change.
- A test/build failure is not already explained and fixed by an approved config change.
- A real Linux desktop smoke test is needed but the host is Windows.
- A new dependency, model download, account, hosted service, default-model replacement, or uncertain license/credit is involved.

Escalation means: stop editing, report the exact evidence/probabilities, and ask one direct question. Do not guess through a failed gate.

$ARGUMENTS may be a plain task description or a JSON `state`/`questions` object. If it is JSON, pass it directly to `scripts/decide.py --stdin`.
