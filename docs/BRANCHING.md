# Branches and platform split

The public remote is `origin` → https://github.com/pata-pon/docink (`master` is pushed and built by CI, including the Linux workflow). Development is local on each machine; push only `master` unless asked:

| Branch | Purpose | Host |
|---|---|---|
| `master` | Windows development line. Windows app-source polish is approved here. | Windows PC |
| `linux-parity` | Snapshot of the cross-platform hardening work from `b566e71`; reference only. | Windows PC (local archive) |
| new Linux-only repo | The annotator developed for Linux on the Omarchy machine. | Linux PC |

## Rules

- Do not patch Linux parity on `master`.
- Do not merge `linux-parity` into `master`.
- The Linux PC is a **separate local project**, not a clone of this one. Keep `CREDITS.md` and `docs/decision-log.jsonl` append-only there too.
- Visual review stays local on the host that owns the code. Default model: `qwen3.5:9b`; fallback: `qwen3-vl:8b`.

## Windows (this machine)

```powershell
cd "C:\Dev\Document Annotator"
git status --short --branch

npm run lint
npm run typecheck
npm run build
npm test
npm run tauri build
```

## Linux PC (Omarchy)

Install Orca, OpenCode, Ollama, and the Tauri prerequisites (see the setup answer in the conversation), then create a fresh local repo:

```bash
mkdir -p ~/Projects/docink-linux
cd ~/Projects/docink-linux
git init -b main
git config user.name "Your Name"
git config user.email "you@localhost"
```

Copy in the source files you want to start from, then:

```bash
npm install
npm run lint
npm run typecheck
npm run build
npm test
npm run tauri build -- --target x86_64-unknown-linux-gnu
```

Local visual review on Wayland:

```bash
sudo pacman -S grim slurp
grim -g "$(slurp)" /tmp/docink-screen.png
python3 scripts/vision-check.py --image /tmp/docink-screen.png --prompt "Describe the layout and any clipped controls."
```

## Offline transfer, if you want the existing history

For machines without GitHub access, use a Git bundle on a USB stick or local network share:

```powershell
git bundle create docink-linux.bundle linux-parity
```

```bash
git clone docink-linux.bundle docink-linux
cd docink-linux
git checkout -b linux-parity origin/linux-parity
```
