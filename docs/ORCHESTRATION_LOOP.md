# DocInk orchestration loop

DocInk uses a deterministic, local-only orchestration loop. There is **no decision model** in this workflow: no `d1-omni`, no `/v1/systemone`, no probability gates, and no typed `noul`/`choice`/`score` calls. The main agent plans and edits; deterministic checks and explicit escalation criteria decide when to continue or ask the user.

## Why this shape

- No account, API key, sign-in, or hosted service.
- Main agent and workers stay on `opencode` / Big Pickle.
- Visual review stays local through `scripts/vision-check.py`.
- Probabilities are no longer used; evidence, file scopes, and reproducible checks govern the loop.

## The levels

| Level | Owner | Worktree | Allowed actions |
|---|---|---|---|
| 1. Main driver | `opencode` / Big Pickle | Active checkout | Owns task, edits only in the safe lane, runs checks, logs actions |
| 2. Workers | `opencode` / Big Pickle | Child worktrees | Read-only by default; edits only with explicit file allowlist |
| 3. Reviewers | `opencode2` or `claude` | Separate worktree | Review only, no co-editing |
| 4. Visual review | Local Ollama vision model | No worktree | `scripts/vision-check.py`, default `qwen3.5:9b` |
| 5. User review | You | — | Explicit approval for app-source parity patches and other escalation cases |

Research workers must return `file:line`, exact snippet, why it matters, and confidence. Reviewers return findings only. The main agent merges findings and re-runs deterministic checks.

## Branches

| Branch | Purpose | Host |
|---|---|---|
| `master` | Windows development line; Windows app-source polish is approved | Windows |
| `linux-parity` | Snapshot of cross-platform work from `b566e71`; local archive only | Windows PC |

See `docs/BRANCHING.md` for local build and offline-transfer commands. The public remote is `origin` (github.com/pata-pon/docink); push only when asked. Do not patch Linux parity on `master` or merge the two branches; the Linux PC is a separate local project.

## Safe autonomous lane

Continue without asking when the work is limited to:

- Docs, commands, scripts, CI/config, `CREDITS.md`, and `docs/decision-log.jsonl`.
- Deterministic checks: lint, typecheck, build, test, and Tauri build where the host supports them.
- Local visual review through `scripts/vision-check.py`.
- Read-only research in child worktrees.

After any allowed edit:

1. Run the applicable deterministic checks.
2. Append one JSON line to `docs/decision-log.jsonl` with timestamp, action, evidence, result, and credits used. Do not append probability scores.
3. Credit any new model/tool/work in `CREDITS.md` using the append-only protocol.

## Escalation criteria

Stop editing and ask the user when any of these is true:

- The change would touch `src/**` or `src-tauri/src/**` for Linux parity, or would mix Linux parity work into `master`.
- Windows app-source work falls outside the approved Windows polish scope, or the exact files and check results have not been reported.
- Windows bundles, Tauri permissions/CSP, filesystem scope, updater/signing, or telemetry could change.
- A test/build failure is not already explained and fixed by an approved config change.
- A real Linux desktop smoke test is needed but the host is Windows.
- A new dependency, model download, account, hosted service, default-model replacement, or uncertain license/credit is involved.
- A reviewer and worker disagree on a material finding, or an agent reports low confidence on a security/platform issue.

Escalation means: report exact evidence and ask one direct question. Do not guess.

## Use

In the DocInk Orca terminal:

```text
/orchestrate Continue the Linux parity review packet, read-only. Do not patch app source.
```

On Linux or Windows, local visual review:

```bash
python3 scripts/vision-check.py --image path/to/screenshot.png --prompt "Describe any clipped controls."
```

```powershell
python scripts\vision-check.py --image "path\to\screenshot.png" --prompt "Describe any clipped controls."
```

Default vision model: `qwen3.5:9b`. Override with `VISION_MODEL` or `--model`.
