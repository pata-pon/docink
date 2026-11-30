# Credits

This file records works, models, tools, and assets that materially contribute to generating this project. It is **append-only**: agents should add rows rather than rewrite existing ones.

## Credit protocol for agents

Before finishing any turn that used a model, skill, dataset, code sample, image, or other external work, append one row to the **Used works** table with:

- **Work** — name and version/tag
- **Kind** — model, tool, skill, dataset, image, snippet, dependency, or documentation
- **Used for** — the concrete contribution in this generation process
- **Source** — upstream URL, Ollama library name, package name, or local path
- **License/terms** — upstream license, or `see upstream`
- **First used** — date
- **Agent** — agent id and model that used it

Do not claim ownership of upstream work. If a license is uncertain, write `see upstream` instead of guessing.

## Used works

| Work | Kind | Used for | Source | License/terms | First used | Agent |
|---|---|---|---|---|---|---|
| Big Pickle (`opencode/big-pickle`) | Model | Main coding agent and orchestration driver | OpenCode model catalog | OpenCode provider terms | 2026-11-29 | `opencode` |
| OpenCode v2.1.4 | Tool | Harness for commands, tools, and agent turns | `opencode.ai` | See upstream | 2026-11-29 | `opencode` |
| Orca | Tool | Workspaces, terminals, dispatch, and worker orchestration | Orca desktop app | See upstream | 2026-11-29 | `opencode` |
| `d1-omni:latest` | Decision model | Typed decisions via local Ollama `/v1/systemone` | Ollama library (`d1-omni`) | See model card | 2026-11-29 | `opencode` |
| `qwen3-vl:8b` | Vision-language model | Local visual validation of screenshots/UI captures | Ollama library (`qwen3-vl`) | See model card | 2026-11-29 | `opencode` |
| Tauri v2 | Framework | Desktop shell and cross-platform bundling | `tauri.app` | Apache-2.0/MIT | prior DocInk work | prior agent |
| React 19 / TypeScript / Vite | Framework/tooling | Frontend application and build | npm packages | MIT | prior DocInk work | prior agent |
| Material-UI | UI library | Toolbar, theme, and app shell components | npm `@mui/material` | MIT | prior DocInk work | prior agent |
| PDF.js / pdf-lib | Libraries | PDF rendering and annotated PDF export | npm `pdfjs-dist`, `pdf-lib` | Apache-2.0 / MIT | prior DocInk work | prior agent |
| perfect-freehand | Library | Pressure-aware ink smoothing | npm `perfect-freehand` | MIT | prior DocInk work | prior agent |
| Tesseract.js | Library | Optional handwriting OCR | npm `tesseract.js` | Apache-2.0 | prior DocInk work | prior agent |
| mammoth / DOMPurify | Libraries | DOCX reflow rendering and sanitization | npm packages | MIT / Apache-2.0 | prior DocInk work | prior agent |
| `d1-omni:latest` (visual-validation decision pass) | Decision model | Typed `noul`/`choice` decision on whether visual validation was required, which local model to use, and the next action | Ollama library (`d1-omni`) | See model card | 2026-11-29 | `opencode` worker (Big Pickle, `docink-visual-check`) |
| `qwen3-vl:8b` (visual verification run) | Vision-language model | Verified `scripts/vision-check.py` on `src-tauri/icons/icon.png` and established the documented local visual-validation protocol | Ollama library (`qwen3-vl`) | See model card | 2026-11-29 | `opencode` worker (Big Pickle, `docink-visual-check`) |
| Big Pickle (`opencode/big-pickle`) | Model | Verified/improved Linux CI workflow, fixed artifact path defect, ran lint/typecheck/test, updated docs and decision log | OpenCode model catalog | OpenCode provider terms | 2026-11-29 | `opencode` (worker task_4f24f9cd221a) |
| `d1-omni:latest` | Decision model | Typed risk/validation decision before CI edits via local Ollama `/v1/systemone` | Ollama library (`d1-omni`) | See model card | 2026-11-29 | `opencode` (worker task_4f24f9cd221a) |

## Notes

- The app source code and earlier DocInk phases were produced by a prior agent run; those entries are grouped as `prior DocInk work` until individual work items are identified.
- Cloud models such as `beam:cloud` are not used by the local decision/vision helpers and should only be credited if actually invoked.
