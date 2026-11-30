# DocInk visual validation protocol

Local-only protocol for tasks where correctness depends on what an image actually looks like. No account, API key, or cloud vision model is involved. The default local vision model is `qwen3-vl:8b`; the local decision model `d1-omni` stays in its typed-decision role.

## 1. When to use visual validation

Use visual validation when a claim cannot be settled by reading code or logs:

- UI regressions: clipped or overlapping toolbar controls, theme/contrast problems, broken layout after a change.
- Rendered documents: PDF/DOCX page rendering, ink alignment, highlight placement, annotation export appearing on the wrong page.
- Icon and asset review, including existing assets such as `src-tauri/icons/icon.png`.
- Cross-platform parity checks: Windows WebView2 versus Linux WebKitGTK rendering, pointer/stylus UI state, dialogs and file pickers.
- Any screenshot comparison where the deliverable is a visual result rather than a text result.

Do not use it for pure logic, config, or documentation edits with no visual surface. Run deterministic checks (lint, typecheck, test, build) first; visual validation supplements them, it does not replace them.

## 2. Decide first with the local decision helper

Use `scripts/decide.py` (or `scripts/decide.sh` on Linux/macOS) before reaching for a vision model. On Windows, pipe a here-string to `--stdin` so JSON quotes survive native argument passing:

```powershell
@'
{
  "state": {
    "target_os": "both",
    "task": "Check whether a DocInk UI change needs visual validation and pick the local vision model",
    "evidence": {
      "screenshots": "path/to/capture.png",
      "constraints": "local models only, no accounts, no app source edits"
    }
  },
  "questions": {
    "visual_validation_required": {
      "type": "noul",
      "instructions": "Does this task require image-based visual validation?",
      "criteria": {"true": "An image must be inspected", "false": "Text-only review is sufficient"}
    },
    "vision_model": {
      "type": "choice",
      "instructions": "Which local model should inspect the image?",
      "criteria": {
        "qwen3-vl:8b": "Default local vision-language model",
        "d1-omni": "Typed decisions only; not the free-form visual default",
        "benchmark_other_local": "Only after a logged head-to-head local benchmark"
      }
    },
    "risk_of_editing_now": {
      "type": "noul",
      "instructions": "Is editing premature before the visual evidence is gathered?",
      "criteria": {"true": "Look first, edit later", "false": "Safe to edit now"}
    }
  }
}
'@ | python "scripts/decide.py" --stdin
```

Reading the output:

- For a `noul` question the reply is a scalar named `noul`. It is the probability of the **true** branch; use `P(true) = noul` and `P(false) = 1 - noul`. For example `noul: 0.1050` means `P(visual_validation_required) = 0.1050`.
- For a `choice` question, use the top `probabilities` entry and the separate `confidence` value. A `confidence` below ~0.6 or a top probability below 0.65 is a weak signal, not a correctness guarantee.
- Act automatically only when the top answer is >= 0.65, `confidence` >= 0.6, and `P(risk_of_editing_now = true)` < 0.35. Otherwise ask the coordinator/user or record the explicit override that authorized proceeding.

Worked example from the setup of this protocol (`d1-omni`, 2026-11-29):

| Question                                      | Result     | Probability                  |
| --------------------------------------------- | ---------- | ---------------------------- |
| `visual_validation_required` (`noul: 0.1050`) | false      | 0.8950 (`P(true)=0.1050`)    |
| `vision_model.qwen3-vl:8b`                    | chosen     | 0.6042 (`confidence` 0.4723) |
| `vision_model.benchmark_other_local`          | not chosen | 0.1976                       |
| `vision_model.d1-omni`                        | not chosen | 0.1653                       |
| `vision_model.no_vision_needed`               | not chosen | 0.0329                       |
| `risk_of_editing_now` (`noul: 0.5945`)        | true       | 0.5945 (`P(false)=0.4055`)   |
| `next_action.verify_then_document`            | chosen     | 0.6282 (`confidence` 0.5043) |

The choice confidences were weak and the corrected `noul` values put both gates near or above threshold, so the explicit task directive (verify the helper, then document, with docs-only edits) controlled the action; the probabilities were still logged.

> Correction (2026-11-29): earlier drafts of this protocol treated `noul` as `P(false)`. The System One API defines `noul` as `P(true)`; the table above now uses `P(true) = noul`.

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

- For a browser-only check, run the Vite dev server and use a Playwright screenshot (or the browser devtools capture) at a fixed viewport, e.g. `npx playwright screenshot --viewport-size="1280,800" http://localhost:5173 "$env:TEMP\docink-web.png"`.

### Linux

- X11, full screen: `import -window root /tmp/docink-screen.png` (ImageMagick) or `scrot /tmp/docink-screen.png`.
- X11, focused window: `scrot -u /tmp/docink-window.png`.
- GNOME: `gnome-screenshot -f /tmp/docink-screen.png`.
- Wayland: `grim -g "$(slurp)" /tmp/docink-region.png` or `spectacle -b -o /tmp/docink-screen.png`.
- For a browser-only check, use Playwright as above with a fixed viewport; note the display server and scaling factor in the log entry.

## 4. Call the local vision helper

Windows PowerShell (from the repository root):

```powershell
python scripts\vision-check.py --image "src-tauri\icons\icon.png" --prompt "Describe this app icon in one short sentence."
```

Linux/macOS:

```bash
python3 scripts/vision-check.py --image /tmp/docink-screen.png --prompt "Describe the layout and any clipped controls."
```

- Repeat `--image` to compare several captures; list them in the order the prompt refers to them (for example "first image" / "second image").
- The model defaults to `qwen3-vl:8b`. `VISION_MODEL` or `--model` can select another **local** model; `OLLAMA_HOST` or `--endpoint` only change the local Ollama endpoint. Requests time out after 300 seconds.
- Success is a non-empty description on stdout and exit code 0. Any stderr message, non-zero exit, wrong model, or missing image is a failed validation — report it, do not guess the visual result.

Verification record, 2026-11-29 (worktree `docink-visual-check`, model `qwen3-vl:8b`, exit code 0):

> This app icon features intertwined yellow and blue curved arcs with two circular dots against a black background, creating a modern minimalist design.

## 5. Record results in `docs/decision-log.jsonl`

Append exactly one JSON object per line; never rewrite earlier lines. Include a timestamp, the question, the answer, its probability, the action taken, and the result. Include the full probability map for a `choice` decision and the raw `noul` value plus its `P(true)` interpretation for a `noul` decision. Keep image paths short and do not embed base64 image data or screenshots in the log.

Example (single line):

```json
{
  "ts": "2026-11-29T19:41:00-05:00",
  "question": "vision_check_verification",
  "answer": "success",
  "p": 1.0,
  "action_taken": "python scripts/vision-check.py --image src-tauri/icons/icon.png with qwen3-vl:8b",
  "result": "Exit 0; icon described as yellow and blue curved arcs with two dots on black; no app source edits"
}
```

Use `result` for the observed evidence, including failed gates, overrides, and exact failure messages. If a local model contributed to the answer, also append its usage to `CREDITS.md` (the file is append-only).

## 6. Model rule and exceptions

- Visual validation **must** use local `qwen3-vl:8b` by default.
- Replace it only if another **local** vision model is benchmarked on the same DocInk image set (toolbar, rendered PDF page, dark/light theme, icon), wins on accuracy and latency, is recorded in `docs/decision-log.jsonl` with the comparison probabilities, and is credited in `CREDITS.md`. Name the benchmark and the winning model in the log entry.
- `d1-omni` may report vision capability, but keep it for `noul` / `choice` / `score` decisions; it is not the free-form visual default.
- No cloud vision models, accounts, or hosted services. If the local model is unavailable, stop and report the blocker rather than silently switching models or skipping validation.
