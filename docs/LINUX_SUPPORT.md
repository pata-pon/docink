# Linux desktop support

DocInk is a Tauri v2 app, and `src-tauri/tauri.conf.json` already sets `bundle.targets` to `all`. Linux support therefore needs verification and documentation rather than a shell rewrite.

## Prerequisites on a Debian/Ubuntu-style desktop

```bash
sudo apt update
sudo apt install -y build-essential curl wget file \
  libwebkit2gtk-4.1-dev libayatana-appindicator3-dev \
  librsvg2-dev libssl-dev libxdo-dev
```

Install Node.js and Rust with rustup if they are not already present, then:

```bash
npm install
npm run lint
npm run typecheck
npm run build
npm test
npm run tauri build -- --target x86_64-unknown-linux-gnu
```

Expected artifacts include an AppImage and/or `.deb` under `src-tauri/target/x86_64-unknown-linux-gnu/release/bundle/` when building with `--target x86_64-unknown-linux-gnu` (or `src-tauri/target/release/bundle/` for a native targetless build), depending on the host toolchain.

## Smoke-test checklist

- App launches from the built bundle, not only `npm run dev`.
- PDF opens, pages render, thumbnails navigate, zoom and pan work.
- DOCX reflow view renders; fixed view either converts via detected LibreOffice or falls back gracefully.
- Pen, highlighter, eraser, text tool, shapes, undo/redo, save/reload round-trip.
- Export to annotated PDF, JPEG, and markdown notes.
- Dark/light theme toggle and reduced-motion behavior.
- Stylus/pointer pressure and two-touch pinch zoom in WebKitGTK.
- Keyboard shortcuts and coarse-pointer touch targets.
- Large-document check: 100 MB / 200-page PDF under 3 seconds if feasible.

## Platform-specific risk areas

| Area | Risk | Decision-model check |
|---|---|---|
| Pointer/stylus events | WebKitGTK may differ from Windows WebView2 | `noul`: "Does this change rely on Windows-only pointer behavior?" |
| LibreOffice converter | Bundling path and detection differ | `noul`: "Is the Linux converter path unresolved?" |
| SQLite plugin | Path and permissions differ | `noul`: "Could this change break cross-platform storage?" |
| Bundle targets | Icons/dependencies vary by distro | `choice`: AppImage, deb, both, none |
| Exports | Fonts and PDF rendering differ | `score`: low / medium / high parity risk |

## Decision gates

Before patching Linux-specific code, require:

- `risk_of_editing_now.true` < 0.35
- `linux_risk.true` < 0.35
- Deterministic checks passed on the current branch

If either risk is high, delegate read-only research or ask the user. Do not let probability alone approve a platform-specific patch.
