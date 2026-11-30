# DocInk decision-model loop

This project uses a local Ollama System One decision model as a **checkpoint policy engine**. It does not write code and it is not a correctness guarantee. The main agent researches, edits, and runs deterministic checks; the model chooses among bounded options at checkpoints.

## Why this shape

- No account, API key, sign-in, or hosted service.
- Works on Windows and Linux through `scripts/decide.py`.
- The main agent model (currently Big Pickle in Orca) is separate from the local decision model (`d1-omni`).
- Probabilities are prioritization signals. Below ~0.6, treat an answer as weak and ask the user.

## The loop

```text
evidence → /decide → chosen bounded action → agent/subagents execute → deterministic checks → decision log → repeat
```

1. **Gather evidence:** file paths, snippets, last diff, lint/typecheck/test/build results, target OS.
2. **Ask typed questions:** `delegation_action`, `parallelism`, `next_action`, `risk_of_editing_now`, `linux_risk`, `validation_target`.
3. **Act only inside thresholds:** top answer >= 0.65, top answer `confidence` >= 0.60, `P(risk_of_editing_now = true)` < 0.35, and for platform work `P(linux_risk = true)` < 0.35. Raw `noul` is `P(true)`, not `P(false)`.
4. **Delegate if chosen:** subagents are read-only and return `file:line`, exact snippet, why it matters, confidence.
5. **Verify deterministically:** lint, typecheck, build, test, Tauri build, then desktop smoke test.
6. **Log:** append one JSON line per decision to `docs/decision-log.jsonl`.

## Copy-paste example

```text
/docink-decide {
  "state": {
    "target_os": "both",
    "task": "Prepare DocInk for a Linux desktop smoke test without breaking Windows behavior",
    "last_checks": {
      "lint": "pass",
      "typecheck": "pass",
      "build": "pass",
      "test": "pass (1 file, 1 test)",
      "tauri_build": "pass on Windows; Linux not yet run"
    },
    "platform_concerns": [
      "WebKitGTK pointer/stylus events",
      "LibreOffice converter detection and bundling",
      "SQLite plugin path handling",
      "AppImage/deb bundle targets"
    ],
    "evidence": {
      "status": "Phase 8 complete; Windows bundles built; Linux support requested",
      "files_seen": "docs/PLAN.md, src-tauri/tauri.conf.json, package.json, README.md"
    }
  },
  "questions": {
    "delegation_action": {
      "type": "choice",
      "instructions": "Should the main agent fan out research to subagents?",
      "criteria": {
        "fan_out_all_threads": "Delegate WebKitGTK input, LibreOffice, SQLite/path, and bundle targets",
        "focus_webkit_and_bundles": "Delegate only WebKitGTK pointer events and Linux bundles",
        "do_self_search": "Main agent searches directly",
        "ask_user": "Need user clarification",
        "none": "No useful delegation"
      }
    },
    "next_action": {
      "type": "choice",
      "instructions": "What should happen next?",
      "criteria": {
        "spawn_subagents": "Delegate according to delegation_action",
        "add_linux_build_doc": "Write the Linux prerequisites and smoke-test checklist",
        "add_linux_ci": "Add a Linux GitHub Actions build workflow",
        "patch_platform_code": "Change code for Linux parity",
        "validate_current_build": "Run deterministic checks only",
        "ask_user": "Need user clarification",
        "none": "No safe next step"
      }
    },
    "risk_of_editing_now": {
      "type": "noul",
      "instructions": "Is editing premature before Linux-specific evidence is gathered?",
      "criteria": {
        "true": "Research first; do not edit",
        "false": "A safe minimal edit can be made now"
      }
    },
    "linux_risk": {
      "type": "noul",
      "instructions": "Would the chosen next action harm Linux/Windows parity?",
      "criteria": {
        "true": "Parity risk is significant",
        "false": "Parity risk is low"
      }
    }
  }
}
```

## Helper invocation

Windows PowerShell — pipe a here-string to `--stdin` so JSON quotes survive native argument passing:

```powershell
@'
{"state":"...","questions":{...}}
'@ | python "scripts/decide.py" --stdin
```

Linux/macOS:

```bash
python3 scripts/decide.py --request-json '{"state":"...","questions":{...}}'
# or
./scripts/decide.sh --stdin < request.json
```

Set `DECIDE_MODEL` or include `"model": "laya"` in the request to try another locally installed decision model. Set `DECIDE_ENDPOINT` only if Ollama is not on the default local endpoint.

## Recommended local agents for DocInk

Orca reports these installed agents: `opencode`, `opencode2`, `claude`, `pi`, `hermes`, `copilot`. The no-account guarantee applies to the local `d1-omni` decision model; these coding agents may have their own account requirements.

| Role | Agent | Use it for | Guardrail |
|---|---|---|---|
| Main driver | `opencode` (Big Pickle) | Owns the decision loop, edits, deterministic checks, and the decision log | Keep it as the only agent editing the active worktree |
| Fast read-only research | `pi` | Grep/file:line scans, Linux risk evidence, quick summaries | No edits; return `file:line`, snippet, why it matters, confidence |
| Independent reviewer | `opencode2` | Second opinion on a patch before merge, in a separate worktree | Review only; do not co-edit the main checkout |
| Architecture / ADR review | `claude` | Cross-platform design review, ADR-001/ADR-004 implications, export/persistence tradeoffs | Ask for critique, not silent rewrites |
| CI and PR helper | `copilot` | Draft/fix `.github/workflows/linux.yml`, PR description, release notes | Only if already signed in; verify generated YAML locally |
| Automation / bot handoff | `hermes` | Long-running checks, scheduled smoke tests, bot-style handoffs | Use only when a durable worker is actually needed |

Preferred pattern: keep `opencode` as main, spawn read-only research subagents inside the loop, and use `opencode2` or `claude` as a separate review pass after the decision model approves a patch. Avoid two agents editing the same worktree at once.

## Autonomous action and review-escalation criteria

The Orca agent may continue **autonomously** only inside the safe lane below. It must stay on `opencode` / Big Pickle, use local `d1-omni` for decisions and local `qwen3-vl:8b` for visual checks, and keep every model/tool contribution in `CREDITS.md`.

### Safe autonomous lane

- Docs, command files, scripts, CI/config, `CREDITS.md`, and `docs/decision-log.jsonl` edits that do not change app behavior.
- Deterministic checks: lint, typecheck, build, test, and Tauri build where the host supports them.
- Read-only research in child worktrees, returning `file:line`, snippet, why it matters, and confidence.
- Local model invocations through `scripts/decide.py` and `scripts/vision-check.py`.

### Required before acting without asking

1. Top action probability >= 0.65.
2. Top answer confidence >= 0.60.
3. `P(risk_of_editing_now = true)` < 0.35.
4. For Linux/platform work, `P(linux_risk = true)` < 0.35.
5. Lint, typecheck, build, and test pass on the affected worktree.
6. The edit stays in the safe lane, and CREDITS/log are updated.

### Escalate to the user instead

Stop editing, report evidence and probabilities, and ask a direct question when **any** of these is true:

- Any decision gate in the list above fails, or confidence is below 0.60.
- Two decision passes disagree, unless the user has already explicitly overridden them.
- The proposed change touches app source (`src/**` or `src-tauri/src/**`) for Linux parity. That still needs explicit user approval.
- A change could alter Windows behavior, existing bundles, Tauri permissions/CSP, file-system scope, updater/signing, or telemetry.
- A test or build fails for a reason that is not already explained and fixed by an approved config change.
- A real Linux desktop smoke test is required but the available host is Windows.
- A new dependency, model download, or hosted/account-based service is proposed.
- Replacing the default decision model or visual model is proposed, even if a benchmark looks better.
- A license, source, or credit entry is uncertain.

Use `/decision` in Orca to start this autonomous policy loop. `/docink-decide` remains the lower-level, single-pass decision command.
