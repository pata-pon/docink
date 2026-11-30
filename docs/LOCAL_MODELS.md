# Local model plan

Hardware: Ryzen 9 7900, 64 GB RAM, AMD Radeon RX 9070 XT 16 GB. No hardware changes are assumed. All active roles are local; no account, API key, or hosted service is used.

## Active roles

| Role | Model | Installed size | Why |
|---|---|---:|---|
| Visual review (default) | `qwen3.5:9b` | 6.6 GB | Best local benchmark result on this host; same quality tier as `qwen3-vl:8b` but faster |
| Visual review (fallback) | `qwen3-vl:8b` | 6.2 GB | Strong screen/UI and document OCR model; use when `qwen3.5:9b` misses UI detail |
| Visual review (document OCR option) | `glm-ocr` | not installed | OCR specialist if precise text extraction is needed; install only when required |
| General local | `mimo-v2.6:9b` | 6.6 GB | Fast local VLM, useful second opinion |
| Heavy local | `gemma4:31b` | 20 GB | Exceeds 16 GB VRAM; offload-only, not default |
| Cloud | `beam:cloud`, `nemotron-3-ultra:cloud`, `gemma4:31b-cloud` | — | Excluded from the workflow |

**Retired from the DocInk workflow:** `d1-omni:latest`. It remains installed and historically credited, but this project no longer calls `/v1/systemone` or uses typed decision probabilities.

## Local benchmark, 2026-11-29

Same image and prompt through `scripts/vision-check.py`, with thinking disabled:

| Model | App-icon check | UI screenshot check | Result |
|---|---:|---:|---|
| `qwen3-vl:8b` | 15.04 s | 31.02 s | Accurate, but slowest |
| `qwen3.5:9b` | 9.75 s | 15.70 s | Accurate and detailed; selected as default |
| `mimo-v2.6:9b` | 9.44 s | 15.42 s | Fast and accurate, slightly less structured |
| `gemma4:12b` | 11.98 s | not run | Accurate but less detailed |

`qwen3.5:9b` is already installed, fits comfortably in 16 GB VRAM, supports vision/tools/thinking, and is Apache-2.0. No new download was needed. Keep `qwen3-vl:8b` as the fallback for screen/UI and document-OCR cases.

## Visual validation rule

When a task requires looking at an image — screenshot, rendered PDF page, theme comparison, icon, or UI regression — use the local vision model:

```powershell
python scripts\vision-check.py --image "path\to\screenshot.png" --prompt "Describe any visual regression in this DocInk toolbar."
```

or Linux/macOS:

```bash
python3 scripts/vision-check.py --image path/to/screenshot.png --prompt "Describe the layout and any clipped controls."
```

Default model: `qwen3.5:9b`. Override with `VISION_MODEL` or `--model`. Add `--think` only when deeper reasoning is needed; it is disabled by default for speed.

## Replacement policy

- Keep `qwen3.5:9b` as the default until another local model wins a head-to-head benchmark on this host.
- Prefer models that fit in 16 GB VRAM unless offloading is explicitly accepted.
- Never pull a cloud model into the local workflow.
- Any model that actually contributes to a generation turn must be credited in `CREDITS.md`.
