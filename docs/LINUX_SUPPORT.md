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

DocInk probes `PATH`, common system install locations, and Flatpak for LibreOffice. Set `DOCINK_LIBREOFFICE` to a specific executable for an AppImage or other custom install. DOCX conversion uses a per-run temporary directory and an isolated LibreOffice profile.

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

| Area                  | Risk                                          | Deterministic check                                                              |
| --------------------- | --------------------------------------------- | -------------------------------------------------------------------------------- |
| Pointer/stylus events | WebKitGTK may differ from Windows WebView2    | Real Linux smoke test of pen pressure, coalesced events, and pinch zoom          |
| LibreOffice converter | PATH-only detection and shared temp/profile   | Verify detection on AppImage/Flatpak/system installs and use an isolated profile |
| SQLite plugin / paths | `file://` strings and absolute keys may break | Inspect `file_path` handling and use normalized document IDs                     |
| Bundle targets        | Icons/dependencies vary by distro             | CI artifact check for AppImage and `.deb`                                        |
| Exports               | Fonts and PDF rendering differ                | Font-fallback export test on a Linux runner                                      |

## Escalation criteria

There is no decision model and no probability gate. Stop and ask the user before any Linux-specific app-source patch. Continue autonomously only for docs, CI/config, scripts, deterministic checks, and read-only research.

Escalate when:

- The change would touch `src/**` or `src-tauri/src/**`.
- Windows behavior or existing bundles could change.
- A real Linux desktop smoke test is needed but the host is Windows; defer to CI.
- A test/build failure is not already explained and fixed by an approved config change.
- A new dependency, model download, account, hosted service, or uncertain license/credit is involved.

See `docs/ORCHESTRATION_LOOP.md` for the full loop.
