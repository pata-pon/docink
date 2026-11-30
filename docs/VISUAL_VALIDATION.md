# DocInk visual validation protocol

Local-only protocol for tasks where correctness depends on what an image actually looks like. No account, API key, hosted vision service, or decision model is involved. The default local vision model is `qwen3.5:9b`; `qwen3-vl:8b` is the fallback for screen/UI and document-OCR cases.

## 1. When to use visual validation

Use visual validation when a claim cannot be settled by reading code or logs:

- UI regressions: clipped or overlapping toolbar controls, theme/contrast problems, broken layout after a change.
- Rendered documents: PDF/DOCX page rendering, ink alignment, highlight placement, annotation export appearing on the wrong page.
- Icon and asset review, including existing assets such as `src-tauri/icons/icon.png`.
- Cross-platform parity checks: Windows WebView2 versus Linux WebKitGTK rendering, pointer/stylus UI state, dialogs and file pickers.
- Any screenshot comparison where the deliverable is a visual result rather than a text result.

Do not use it for pure logic, config, or documentation edits with no visual surface. Run deterministic checks (lint, typecheck, build, test) first, then use visual validation only for the remaining visual claim.

There is no typed decision step. The orchestrating agent decides directly whether the claim is visual, records the reason, and calls the local helper.

## 2. Call the local vision helper

Windows PowerShell (from the repository root):

```powershell
python scripts\vision-check.py --image "src-tauri\icons\icon.png" --prompt "Describe this app icon in one short sentence."
```

Linux/macOS:

```bash
python3 scripts/vision-check.py --image /tmp/docink-screen.png --prompt "Describe the layout and any clipped controls."
```

- Repeat `--image` to compare several captures; list them in the order the prompt refers to them.
- The model defaults to `qwen3.5:9b`. `VISION_MODEL` or `--model` can select another **local** model; `OLLAMA_HOST` or `--endpoint` only change the local Ollama endpoint.
- Thinking is disabled by default for speed. Add `--think` only when deeper visual reasoning is needed.
- Requests time out after 300 seconds.
- Success is a non-empty description on stdout and exit code 0. Any stderr message, non-zero exit, wrong model, or missing image is a failed validation — report it, do not guess the visual result.

## 3. Capture screenshots

Save captures outside the repository (for example `%TEMP%` on Windows or `/tmp` on Linux) so screenshots are not committed by accident. Capture at a readable resolution, avoid notifications/overlays, and keep the exact UI state that is under review.

### Windows

- Interactive window or region: `Win + Shift + S` (Snipping Tool), then save as PNG.
- Full primary screen from PowerShell:

```powershell
Add-Type -AssemblyName System.Windows.Forms,System.Drawing
$bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$bitmap = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
$bitmap.Save("$env:TEMP\docink-screen.png", [System.Drawing.Imaging.ImageFormat]::Png)
$graphics.Dispose(); $bitmap.Dispose()
```

- For a browser-only check, run the Vite dev server and use Playwright screenshot at a fixed viewport, e.g. `npx playwright screenshot --viewport-size="1280,800" http://localhost:5173 "$env:TEMP\docink-web.png"`.

### Linux

- X11, full screen: `import -window root /tmp/docink-screen.png` or `scrot /tmp/docink-screen.png`.
- X11, focused window: `scrot -u /tmp/docink-window.png`.
- GNOME: `gnome-screenshot -f /tmp/docink-screen.png`.
- Wayland: `grim -g "$(slurp)" /tmp/docink-region.png` or `spectacle -b -o /tmp/docink-screen.png`.
- Note the display server and scaling factor in the log entry.

## 4. Record results in `docs/decision-log.jsonl`

Append exactly one JSON object per line; never rewrite earlier lines. Include a timestamp, the action, the model used, and the observed result. Do not append model probability scores; the decision model is no longer used. Keep image paths short and do not embed base64 image data or screenshots in the log.

Example (single line):

```json
{"ts":"2026-11-29T20:15:00Z","action":"vision_check","model":"qwen3.5:9b","image":"src-tauri/icons/icon.png","result":"Exit 0; icon described as yellow and cyan arcs with two matching dots on black; no app source edits"}
```

If a local model contributed to the answer, also append its usage to `CREDITS.md` using the append-only protocol.

## 5. Model rule and exceptions

- Visual validation **must** use a local model. Default: `qwen3.5:9b`. Fallback: `qwen3-vl:8b`.
- Replace the default only if another **local** vision model is benchmarked on the same DocInk image set (toolbar, rendered PDF page, dark/light theme, icon), wins on accuracy and latency, is recorded in `docs/decision-log.jsonl` with the comparison, and is credited in `CREDITS.md`.
- No cloud vision models, accounts, or hosted services. If the local model is unavailable, stop and report the blocker rather than silently switching models or skipping validation.

## 6. Local benchmark used for the current default

Measured on this host with thinking disabled, same prompt and image path through `scripts/vision-check.py`:

| Model | App icon | UI screenshot | Notes |
|---|---:|---:|---|
| `qwen3-vl:8b` | 15.04 s | 31.02 s | Accurate, slowest |
| `qwen3.5:9b` | 9.75 s | 15.70 s | Accurate and detailed; default |
| `mimo-v2.6:9b` | 9.44 s | 15.42 s | Fast, slightly less structured |
| `gemma4:12b` | 11.98 s | — | Accurate but less detailed |

`qwen3.5:9b` was already installed, fits in 16 GB VRAM, and is Apache-2.0. No new download was needed.
