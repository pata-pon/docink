# Branches and platform split

Private remote: `https://github.com/pata-pon/docink` (private, HTTPS).

| Branch | Purpose | Primary host |
|---|---|---|
| `master` | Windows development line. App-source edits are allowed for Windows polish only. | Windows (local machine) |
| `linux-parity` | Linux parity work, starting from the hardening commit `b566e71`. | Linux machine |

## Rules

- Do **not** patch Linux parity on `master`. Send Linux-specific work to `linux-parity`.
- Do **not** merge `linux-parity` into `master` until the Linux machine has built a bundle and passed a desktop smoke test.
- Keep `CREDITS.md` and `docs/decision-log.jsonl` append-only on both branches.
- Visual review stays local on the host that owns the branch. Default model: `qwen3.5:9b`; fallback: `qwen3-vl:8b`.

## Windows (this machine)

```powershell
cd "C:\Dev\Document Annotator"
git status --short --branch
git pull --ff-only origin master

npm run lint
npm run typecheck
npm run build
npm test
npm run tauri build
```

## Linux machine

The repo is private, so the Linux machine needs GitHub credentials (a PAT with `repo` scope, an SSH key, or a deploy key). No account or cloud service is used by the decision/visual workflow itself.

```bash
git clone https://github.com/pata-pon/docink.git
cd docink
git checkout -b linux-parity origin/linux-parity
```

Install the desktop build prerequisites from `docs/LINUX_SUPPORT.md`, then:

```bash
npm install
npm run lint
npm run typecheck
npm run build
npm test
npm run tauri build -- --target x86_64-unknown-linux-gnu
```

Local visual review on the Linux machine:

```bash
python3 scripts/vision-check.py --image /tmp/docink-screen.png --prompt "Describe the layout and any clipped controls."
```

Artifacts to check: `src-tauri/target/x86_64-unknown-linux-gnu/release/bundle/appimage/*.AppImage` and `*.deb`.

## Pushing work

```powershell
git push origin master
git push origin linux-parity
```

Never force-push either branch without telling the other host first.
