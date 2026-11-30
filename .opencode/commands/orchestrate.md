---
description: Orchestrate DocInk development with local agents and local visual review
---

Run the DocInk orchestration loop for: $ARGUMENTS

Stay on `opencode` / Big Pickle for the main agent and all coding workers. There is no decision model in this loop. Do not call `scripts/decide.py` or use Ollama System One typed decisions. Use deterministic checks, explicit file scopes, and the escalation criteria below.

## Orchestration levels

1. **Main driver — `opencode` / Big Pickle, active worktree.** Owns the task, edits only when allowed, runs checks, and logs actions.
2. **Workers — `opencode` / Big Pickle, child worktrees.** Read-only by default; if edits are assigned, give an explicit file allowlist. Return `file:line`, exact snippet, why it matters, and confidence.
3. **Reviewers — `opencode2` or `claude`, separate worktree.** Review only; no co-editing the active worktree.
4. **Visual review — local Ollama vision model via `scripts/vision-check.py`.** Default `qwen3.5:9b`; fallback `qwen3-vl:8b`. No cloud or account-based vision service.
5. **User review — explicit approval.** Required for app-source Linux parity patches and the other escalation cases below.

Read `docs/ORCHESTRATION_LOOP.md`, `docs/BRANCHING.md`, `docs/LINUX_SUPPORT.md`, `docs/LOCAL_MODELS.md`, and `docs/VISUAL_VALIDATION.md` before acting.

## Branch and platform scope

- The active branch is `master`, the **Windows development line**. Windows app-source edits in `src/**` and `src-tauri/src/**` are approved for Windows polish (shortcut help, undo granularity, large-document performance, Windows smoke test).
- Linux parity work lives on `linux-parity`. Do not patch Linux parity on `master`, do not merge `linux-parity`, and do not switch branches without an explicit user request.
- Any change that could alter Windows behavior must still be reported with exact evidence and deterministic check results.
- No Git remote is configured. Do not add one or publish code without an explicit user request.

## Autonomous lane

The main agent may continue without asking when the work is limited to:

- Docs, commands, scripts, CI/config, `CREDITS.md`, and `docs/decision-log.jsonl`.
- Deterministic checks: lint, typecheck, build, test, and Tauri build where the host supports them.
- Local visual review through `scripts/vision-check.py`.
- Read-only research in child worktrees.

After any allowed edit, run the applicable deterministic checks and append one JSON line to `docs/decision-log.jsonl` with timestamp, action, evidence, result, and any credits used. Do not append probability scores.

## Stop and ask the user when any of these is true

- The change would touch `src/**` or `src-tauri/src/**` for Linux parity, or would mix Linux parity work into `master`.
- Windows app-source work falls outside the approved Windows polish scope, or the exact files and check results have not been reported.
- Windows bundles, Tauri permissions/CSP, filesystem scope, updater/signing, or telemetry could change.
- A test/build failure is not already explained and fixed by an approved config change.
- A real Linux desktop smoke test is needed but the host is Windows.
- A new dependency, model download, account, hosted service, default-model replacement, or uncertain license/credit is involved.
- A reviewer and worker disagree on a material finding, or an agent reports low confidence on a security/platform issue.

Escalation means: stop editing, report the exact evidence, and ask one direct question.

$ARGUMENTS may be a plain task description or a JSON state object. If JSON is supplied, use its fields as evidence but do not convert them into model probabilities.
