# Local model plan

Hardware: Ryzen 9 7900, 64 GB RAM, AMD Radeon RX 9070 XT 16 GB. No hardware changes are assumed.

## Current roles

| Role | Model | Installed size | Why |
|---|---|---:|---|
| Typed decisions | `d1-omni:latest` | 849 MB | Already installed, supports `/v1/systemone`, `decision,vision` |
| Visual validation | `qwen3-vl:8b` | 6.2 GB | Local vision-language model; use for screenshots, UI captures, and rendered page checks |
| General local fallback | `qwen3.5:9b` / `mimo-v2.6:9b` | ~6.6 GB each | Fit comfortably in 16 GB VRAM; useful for non-decision reasoning if needed |
| Efficient large local | `nemotron-3.5-bolt:e4b` | 7.9 GB | Fits VRAM; benchmark before assigning a role |
| Heavy local | `gemma4:31b` | 20 GB | Exceeds 16 GB VRAM; only use with RAM offload and accept latency |
| Cloud | `beam:cloud`, `nemotron-3-ultra:cloud`, `gemma4:31b-cloud` | — | Excluded from no-account local helpers |

## Visual validation rule

When a task requires looking at an image — screenshot, rendered PDF page, theme comparison, icon, or UI regression — use the local vision model:

```powershell
python scripts\vision-check.py --image "path\to\screenshot.png" --prompt "Describe any visual regression in this DocInk toolbar."
```

or Linux/macOS:

```bash
python3 scripts/vision-check.py --image path/to/screenshot.png --prompt "Describe the layout and any clipped controls."
```

Default model: `qwen3-vl:8b`. Override with `VISION_MODEL` or `--model`.

`d1-omni` also reports vision capability, but it is optimized for typed decisions. Prefer `qwen3-vl:8b` for free-form visual inspection and keep `d1-omni` for `noul`/`choice`/`score` decisions.

## Decision-model replacement candidates

Do not replace `d1-omni` until a candidate is benchmarked on the same DocInk decision suites.

| Candidate | Size | When to try |
|---|---:|---|
| `laya` | ~421M | Faster routing loops; lower latency, likely lower nuance |
| `nimble` | ~9B | Higher-quality routing/classification if latency is acceptable |
| `tev1:0.8b` / `tev1:4b` | ~0.8–4.5 GB | Mid-size alternatives for typed decisions |
| `clef` / `clef-flash` | varies | Multimodal decision option if visual+typed decisions converge |

Commands:

```bash
ollama pull laya
ollama pull nimble
ollama pull clef-flash
```

Benchmark each with the same `state`/`questions` JSON used for DocInk, compare confidence calibration and latency, and record the result in `docs/decision-log.jsonl`.

## Replacement policy

- Keep `d1-omni` as the default until a replacement wins a head-to-head benchmark.
- Never pull a cloud model into the no-account workflow.
- Prefer models that fit in 16 GB VRAM unless offloading is explicitly accepted.
- Any model that actually contributes to a generation turn must be credited in `CREDITS.md`.
