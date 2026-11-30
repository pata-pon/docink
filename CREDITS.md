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
| `d1-omni:latest` (audit invocation) | Decision model | Typed `noul`/`choice`/`score` probabilities for Linux parity risk and research priority via `scripts/decide.py --stdin` | Local Ollama library (`d1-omni`) | See model card | 2026-11-29 | `opencode` (Big Pickle) |
| `scripts/decide.py` | Tool | Local typed-decision helper; two `--stdin` requests produced the reported probabilities | Repository script `scripts/decide.py` | Project source (Apache-2.0) | 2026-11-29 | `opencode` (Big Pickle) |
| Ollama local runtime | Tool | Served `d1-omni` at `http://127.0.0.1:11434/v1/systemone`; no hosted service | Local `ollama` daemon | See upstream | 2026-11-29 | `opencode` (Big Pickle) |
| Python 3 standard library | Tool/runtime | Executed `scripts/decide.py` with `urllib`/`json` for local HTTP requests | Python standard library | See upstream | 2026-11-29 | `opencode` (Big Pickle) |
| `tauri-plugin-sql` 2.6.0 | Dependency/source | Local crate source `wrapper.rs:90-99,365-378` verified that `sqlite:docink.db` resolves under `app_config_dir` | Cargo registry crate `tauri-plugin-sql` | See upstream | 2026-11-29 | `opencode` (Big Pickle) |
| `tauri-plugin-fs` 2.7.1 | Dependency/source | Local crate source `file_path.rs:110-117` verified that `FilePath::Display` can emit a `file://` URL, informing save-path risk | Cargo registry crate `tauri-plugin-fs` | See upstream | 2026-11-29 | `opencode` (Big Pickle) |
| Git worktrees | Tool | Merged three worker branches, preserved append-only credits/log, and committed the worktree-safe test fix | Local `git` installation | See upstream | 2026-11-29 | `opencode` (Big Pickle) |
| Vitest 3 | Tool | Deterministic test runner used to verify the worktree-safe setup-file resolution and nested-worktree exclusion | npm `vitest` | MIT | 2026-11-29 | `opencode` (Big Pickle) |
| `qwen3.5:9b` | Vision-language model | Selected as the new default local visual-review model after head-to-head benchmark on this host; 9B, 262144 context, Q4_K_M, vision/tools/thinking, 6.6 GB | Ollama library (`qwen3.5`) | Apache-2.0 | 2026-11-29 | `opencode` (Big Pickle) |
| `mimo-v2.6:9b` | Vision-language model | Benchmarked as a fast local vision alternative for the default-model recommendation | Ollama library (`mimo-v2.6`) | See model card | 2026-11-29 | `opencode` (Big Pickle) |
| `gemma4:12b` | Vision-language model | Benchmarked as a local vision alternative for the default-model recommendation | Ollama library (`gemma4`) | See model card | 2026-11-29 | `opencode` (Big Pickle) |
| PowerShell + System.Drawing screen capture | Tool | Captured the UI screenshot used in the local vision-model benchmark | Windows PowerShell 5.1 / .NET `System.Drawing` | See upstream | 2026-11-29 | `opencode` (Big Pickle) |
| "Local Vision LLM Benchmark 2026" (`yourprivacysw.com`) | Documentation | Cross-checked local VLM latency ranking before recommending `qwen3.5:9b` | https://yourprivacysw.com/knowledge/llm_quality_performance_benchmark | See upstream | 2026-11-29 | `opencode` (Big Pickle) |
| "Local Vision LLMs Worth Running in 2026" (`sumguy.com`) | Documentation | Cross-checked 16 GB-VRAM VLM suitability before recommending `qwen3.5:9b` | https://sumguy.com/multimodal-llms-pixtral-llava-qwen-vl | See upstream | 2026-11-29 | `opencode` (Big Pickle) |
| GitHub (private repository) | Hosting/tool | Private Git remote `pata-pon/docink` for the Windows/Linux development split; not used for decisions or visual review | https://github.com/pata-pon/docink | GitHub Terms of Service | 2026-11-29 | `opencode` (Big Pickle) |
| GitHub CLI 2.102.0 | Tool | Created the private repository and configured the `origin` remote | `cli.github.com` | MIT | 2026-11-29 | `opencode` (Big Pickle) |

## Notes

- The app source code and earlier DocInk phases were produced by a prior agent run; those entries are grouped as `prior DocInk work` until individual work items are identified.
- Cloud models such as `beam:cloud` are not used by the local decision/vision helpers and should only be credited if actually invoked.
