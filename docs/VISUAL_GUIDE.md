# DocInk Visual Guide

This document is the contract for all visual work on DocInk. It exists so
that implementation can continue without a vision model: every value below
is exact (hex, px, font-weight, timing) and every layout is given as a
diagram + property table.

Targets: desktop (Tauri) + web; stylus/touch first. MUI v6 + Emotion.

---

## 1. Design intent

- **Tone**: quiet paper-and-ink. Warm-neutral surfaces, a single dominant
  ultramarine brand accent, amber for highlighter. Never neon, never pure
  black on pure white.
- **Density**: compact but readable. Toolbar 48 px, app bar 56 px, control
  36 px.
- **Hierarchy**: the document canvas is the largest element. Every chrome
  surface exists to serve it and must recede (neutral, low contrast).
- **Touch-first**: no pixel smaller than 9 px in chrome; touch targets
  40 px minimum (44 preferred on touch devices).
- **Accessibility basics**: visible focus ring (2 px brand outline,
  2 px offset), hover states distinct from selected states, WCAG-AA text.

---

## 2. Color tokens

Source of truth: `src/theme.ts` (`tokens.color`). Values never go inline
in components except canvas/selection colors.

### 2.1 Ink scale (neutrals)

| Token | Hex | Use |
|---|---|---|
| `ink950` | `#0B0F14` | canvas pen default, darkest text |
| `ink900` | `#141A21` | primary text, tooltips bg, scrollbar thumb hover |
| `ink800` | `#1E2731` | icon on dark |
| `ink700` | `#33404D` | secondary headings |
| `ink600` | `#4C5A69` | icon color (rest), secondary text |
| `ink500` | `#6B7A8C` | tertiary text, captions, dividers emphasis |
| `ink400` | `#94A1B0` | disabled text/icons, placeholder |
| `ink300` | `#BFC8D3` | borders (strong), thumbnail hover |
| `ink200` | `#DCE3EA` | borders, input field borders, empty dots |
| `ink100` | `#EDF1F5` | hover bg (icon buttons), focus tints, active-chip bg |
| `ink50`  | `#F6F8FA` | app background, striped surfaces |

### 2.2 Brand / accent

| Token | Hex | Use |
|---|---|---|
| `brand500` | `#2E4FD7` | primary actions, active tool, selected borders, focus ring |
| `brand400` | `#4E6BEA` | brand gradient mid |
| `brand300` | `#7C93F4` | tag/highlight emphasis |
| `brand100` | `#E7ECFD` | brand tint bg (active tool, selection bar) |
| `brand50`  | `#F2F5FE` | menu selected row bg, light brand tint |

### 2.3 Highlighter (amber family)

- `amber500`: `#F2B705` — primary highlighter stroke, secondary accent
- `amber300`: `#FFD54F` — highlighter hover/light
- `amber100`: `#FFF4CC` — highlighter tint bg

### 2.4 Semantic

| Token | Hex | Use |
|---|---|---|
| `green500` | `#2E7D5B` | autosave dot, success |
| `green100` | `#E3F3EC` | success tint |
| `red500`   | `#C33B3B` | PDF badge, destructive actions, error text |
| `red100`   | `#FBEAEA` | PDF badge bg, error tint |
| `orange500`| `#B26A00` | warning text |

### 2.5 Surfaces

- `paper`: `#FFFFFF` — cards, panels, menu, canvas behind page
- `desk`: `#E9EDF2` — canvas backdrop, DOCX preview bg
- `divider`: `#E2E8EF` — borders, dividers
- `scrim`: `rgba(11,15,20,0.45)` — modal overlays

### 2.6 Rules

- Page canvas is never pure white on `desk`; page has `1 px` border
  `divider` and shadow `page`.
- Hover backgrounds always `ink100`; selected always `brand100` with
  brand icon.
- Destructive only `red500`, and only on hover/active of the specific
  destructive control.
- Never mix blue (`brand500`) with amber `amber500` in the same toolbar
  group unless one is the tool color preview.

---

## 3. Typography

Family: `Inter`, then `Segoe UI Variable Text`, `Segoe UI`, system-ui,
-apple-system, Helvetica Neue, Arial, sans-serif.
Mono: `Cascadia Code`, `SF Mono`, `Consolas`, `Liberation Mono`, monospace.

Spacing scale 4 px. Type scale:

| Style | size | weight | line-height | tracking | usage |
|---|---|---|---|---|---|
| Display | 28 | 700 | 1.20 | -0.02 em | empty-state headline (`h2` in MUI uses 22; landing only) |
| h2 | 22 | 650 | 1.25 | -0.015 em | section titles |
| h3 | 18 | 650 | 1.30 | -0.01 em | panel headers |
| h4 | 16 | 650 | 1.35 | -0.005 em | sub-headers |
| subtitle1 | 14 | 600 | 1.40 | normal | nav labels with emphasis |
| body1 | 14 | 400 | 1.55 | normal | primary reading text |
| body2 | 13 | 400 | 1.50 | normal | captions, secondary |
| button | 13 | 600 | 1 | 0 | button labels, no uppercase |
| subtitle2 | 11 | 600 | 1.40 | 0.06 em, uppercase | group labels, field labels |
| caption | 11 | 500 | 1.40 | normal | meta text, file paths |
| overline | 10 | 700 | 1 | 0.08 em | badge-only |

Rules:
- No `textTransform: uppercase` except `subtitle2` already.
- MUI `Typography variant="button"` renders no case-transform (theme sets
  `textTransform: 'none'`); use for toolbar labels.
- Tabular figures: `fontVariantNumeric: 'tabular-nums'` for page numbers
  and zoom percentages.

---

## 4. Spacing, radius, elevation

Spacing base = `4 px` (MUI `spacing(1) = 4px`). All margins/paddings are
multiples of 4 unless table says otherwise.

Radius scale:

| Token | px | Use |
|---|---|---|
| xs | 4 | thumbnails canvas, dense pills |
| sm | 6 | icon inputs, tooltips |
| md | 8 | buttons, icon buttons, inputs, menus items |
| lg | 12 | panels, menu paper, popover |
| xl | 16 | drop-zone, modal |
| pill | 999 | chips, document identity chip, page number badges |

Elevation tokens (exact CSS):

- `raised`: `0 1px 2px rgba(11,15,20,.06), 0 1px 3px rgba(11,15,20,.08)`
- `floating`: `0 2px 6px rgba(11,15,20,.08), 0 8px 24px rgba(11,15,20,.06)`
- `page`: `0 1px 2px rgba(11,15,20,.10), 0 10px 30px rgba(11,15,20,.14)`
- `popover`: `0 8px 32px rgba(11,15,20,.18)`

Usage:
- App bar: no shadow; `1 px` bottom border.
- Panels (thumb rail, PDF page): `raised` at rest, `floating` on hover when
  interactive.
- Page canvas: `page` shadow + `1 px` border `divider`.
- Menus/popovers: `popover`.
- Canvas backdrops get a subtle dot grid (`radial-gradient(ink300 1px, transparent 1px)`, 24 px) for the empty desk area.

---

## 5. Z-index

| Layer | z-index |
|---|---|
| Base canvas | 0 |
| Overlay (pointer canvas) | 2 |
| Floating canvas page (host) | 10 |
| Thumb rail / toolbars | 20 |
| Menus/popovers | 1300 |
| Modals/dialogs | 1400 |
| Tooltip | 1500 |

---

## 6. Motion

Duration: 100 ms (micro), 120 ms (controls), 140 ms (surface), 200 ms (panel).
Easing: `cubic-bezier(0.2, 0, 0, 1)` for entrances, `ease-out` for hovers.
- Hover: background/box-shadow change only, 120 ms.
- Active tool selection: background 140 ms + scale 0.98 on press.
- Page load: fade + scale 0.985 -> 1, 200 ms (optional).
No animations for data changes (icons, page switches): instant.

---

## 7. Touch targets & density

| Control | size | Use |
|---|---|---|
| `ToolButton` medium | 36 x 36 | toolbars, all primary actions |
| `ToolButton` small | 30 x 30 | dense secondary, thumbnails scrubber |
| `IconButton` medium | 36 x 36 | app bar close etc. |
| Button | min height 34 | text buttons |
| Touch override (primary device touch detected) | min 44 x 44 | use CSS media query `(pointer: coarse)` to scale tool buttons |

Rule: every clickable region must extend at least 8 px beyond visible glyph.

---

## 8. Layout shells

### 8.1 Application root

```
┌────────────────────────────────────────────────────────────────┐  100vh
│ AppBar (56)                                                    │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  main (flex:1, overflow hidden, bg desk)                      │
│   ├ EmptyState  (grid centered, max width 540)                 │
│   └ Document viewer / DOCX viewer                             │
│                                                                │
├────────────────────────────────────────────────────────────────┤
│ Footer (26)                                                    │
└────────────────────────────────────────────────────────────────┘
```

- Root: `display:flex; flexDirection:column; height:100vh; overflow:hidden`.
- AppBar: position static, height 56, bg `rgba(paper,.9)` + `backdrop-blur(12px)`, bottom border `divider`.
- Footer: 26 px, `paper` bg, top border, flex between.

### 8.2 App bar (signed-in state)

```
[ brand (30 icon + "DocInk" ) | document chip (max 420) | flex | Recent btn | Open btn (contained) | close icon ]
   30 gap1.25 divider gap  24icon name(max260) path(max220, md+) 1+8  history folder  primary 24
```

Heights: app bar 56. Divider between brand and chip: vertical, `my: 1.75` (7 px
top/bottom), color `divider`.

### 8.3 Empty state (no document)

```
┌──────────────────────── center on ink50 w/ 22px dot grid ────────────────────────┐
│                                                                                 │
│                     ┌─────── 64 icon disc ───────┐                             │
│                     │  ink-on-paper glyph       │                             │
│                     └───────────────────────────┘                             │
│                          Your documents, inked.                                │
│         Open a PDF or DOCX to read, annotate and export — entirely on this device│
│                                                                                 │
│   ┌─────────── drop-zone dashed rounded-xl padding 3 ───────────┐              │
│   │          upload icon 26                                     │              │
│   │        Drop a document here (or "Drop to open" when dragging) │              │
│   │        PDF, DOCX — up to 100 MB                             │              │
│   │   [ Open document (contained) ]  [ Recent (text) ]          │              │
│   └──────────────────────────────────────────────────────────────┘              │
│                                                                                 │
│          chips: PDF · DOCX · reflow · DOCX · fixed layout                       │
│                   Local-first · Nothing is uploaded · Autosave on                │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────┘
```

Container: `maxWidth 540`, centered, `padding 3`.
Upload disc: 64 x 64, radius 20, bg paper, 1 px border, shadow raised.
Drop-zone: dashed 1.5 px, radius xl, p 3, bg transparent paper 72% (dragging:
brand border + brand50 bg). Background transition 140 ms.

### 8.4 PDF viewer shell (horizontal split)

```
┌───────── thumb rail (208) ──────┬────────── viewer body (flex:1) ─────────────┐
│  header: "Pages" subtitle2       │  toolbar 48  (scroll x when needed)        │
│          filename (caption)      ├────────────────────────────────────────────┤
│  ┌─── thumbnail list (flex) ───┐ │ selected-props bar (40, brand50, optional) │
│  │  canvas 3px padding          │ ├────────────────────────────────────────────┤
│  │                             │ │  canvas stage (desk + 24px dot grid)        │
│  │  page number pill bottom-right│ │  page: paper surface, shadow page, border   │
│  └─────────────────────────────┘ │                                               │
│  footer: dot green + caption     │                                               │
│  "Autosaved locally"             │                                               │
└──────────────────────────────────┴───────────────────────────────────────────────┘
```

Thumb rail: 208 px, `paper` bg, right border.
Thumbnail: radius md, 1.5 px border (brand500 if selected with 3 px brand100
halo via box-shadow; else divider; hover ink300 + raised shadow). Canvas
100% width, 4 px inner radius, ink100 bg while unloaded. Page number
pill bottom-right 16 px tall, brand500 bg if selected else `rgba(11,15,20,.62)`,
white 9.5 / 700, tabular.

Canvas stage:
- bg desk + 24 px dot grid (`ink300` dots).
- padding 24 px (p 3).
- Page surface: `position: relative`, radius 4, `page` shadow, 1 px `divider`
  border, paper bg for base canvas.
- Base canvas `display:block`; overlay canvas absolute, `touch-action:none`,
  cursor `grab` if pan else `crosshair`.

### 8.5 DOCX viewer shell

```
┌──────────────── header bar (paper, 1px bottom) ─────────────────┐
│  [ Reflow view | Fixed view ]  caption: "Fixed view requires… │
├──────────────────────────────────────────────────────────────────┤
│  content area (flex:1, p 2, desk bg, scroll)                    │
│     ┌── reflow body (paper card, max 820, p 4/5) ──┐           │
│     │ styled headings/paragraphs                       │       │
│     └──────────────────────────────────────────────┘           │
│     or iframe 100% height (rounded raised)                     │
└────────────────────────────────────────────────────────────────┘
```

Reflow body typography remapped (h1 22/700, h2 17/650, p 14/1.6), links brand500.

---

## 9. Toolbar design (PDF)

Header toolbar (48 px tall):
- Horizontally scrollable (`overflowX: auto`, hidden scrollbar) so
  it never wraps and never overflows the viewport.
- Elements, in order, grouped by thin vertical divider (1 px, 20 px tall,
  `divider` color, 4 px margin sides):
  1. Navigation: Prev (arrow-left), page input + `/ {numPages}`, Next.
  2. Zoom: Out (-), percentage (reset-to-100% button, min-width 52), In (+).
  3. Tools: Select, Pen, Highlighter, Eraser, Text, Pan, plus a
     combined "Shape" button that opens a menu with Rectangle / Ellipse
     / Line / Arrow.
  4. Ink style: palette button opens popover; OCR handwriting switch icon.
  5. History: Undo, Redo.
  6. (spacer)
  7. Snapshots button + count chip.
  8. Export (contained primary) with dropdown caret.

All `ToolButton`s 36 x 36 medium. Toggle semantics via `aria-pressed` and
selected bg `brand100`.

### 9.1 Ink style popover (256 px wide, p 2)

```
 Ink style  (subtitle2, secondary)
 Pen color  (caption disabled)
 [ swatch x 8 + custom color circle ]
 Highlighter color
 [ swatch x 6 ]
 Stroke width   ---------- slider ----------   {n}px
 OCR handwriting                             [switch]
```

- Swatches 24 x 24 circles, 2 px selected ring `brand500`, inset
  `1 px rgba(11,15,20,.12)` ring at rest, hover `scale(1.08)`.
- Custom swatch opens native color input.
- Slider min 1 max 20.

### 9.2 Selection property bar (40 px, brand50 bg)

When an annotation is selected:
- Left: `Chip` (kind, capitalized) + "Selected" caption.
- Shapes/lines: color swatch (circle label input) + (none for now).
- Text: color swatch + size label + slider (min 8 max 48) + value.
- Right: "Delete" button (error, startIcon delete).

---

## 10. Icon mapping (default → Material Symbols Rounded)

Use `@mui/icons-material`. Prefer `Rounded` variants.

| Concept | Icon |
|---|---|
| App brand | inline SVG (two ink strokes) |
| Open | `FolderOpenRounded` |
| Recent | `HistoryRounded` |
| Close | `CloseRounded` |
| Previous page | `KeyboardArrowLeftRounded` |
| Next page | `KeyboardArrowRightRounded` |
| Zoom out | `RemoveRounded` |
| Zoom in | `AddRounded` |
| Select | `NearMeRounded` |
| Pen | `EditRounded` |
| Highlighter | `BorderColorRounded` |
| Eraser | `AutoFixOffRounded` |
| Shape tools | `InterestsRounded` (button), `CropSquareRounded`, `RadioButtonUnchecked` (CircleOutlined), `HorizontalRuleRounded`, `ArrowRightAltRounded` |
| Text | `TextFieldsRounded` |
| Pan | `PanToolRounded` |
| Ink style / palette | `PaletteRounded` |
| OCR | `DocumentScannerRounded` |
| Undo / Redo | `UndoRounded` / `RedoRounded` |
| Snapshots | `CameraAltRounded` |
| Restore | `RestoreRounded` |
| Clear | `DeleteSweepRounded` |
| Export | `FileDownloadRounded` |
| PDF | `PictureAsPdfRounded` |
| Image/PNG | `ImageRounded` |
| Markdown/article | `ArticleRounded` |
| Save sidecar | `SaveRounded` |
| Load sidecar | `FolderOpenRounded` |
| Delete annotation | `DeleteOutlineRounded` |
| Touch target / drag | `UploadFileRounded` |
| Autosave dot | (6 px circle) |

Notes: In file, `CircleOutlined` (MUI) is `RadioButtonUncheckedRounded`? Implementation
used `CircleOutlined` which renders 24 px. Both acceptable; prefer
`RadioButtonUncheckedRounded` for consistent rounding.

---

## 11. Forms and field styling

- All inputs radius md, 1 px `ink200` border (hover `ink300`).
- `InputBase` font size 13 px, padding 6 px vertical.
- Color picker: circular swatch 24 px with invisible native `<input type="color">` overlaid.
- Sliders: small, 14 px thumb, raised shadow, track `desk`.
- Switches: brand-checked.
- Chips: pill, 24 tx height (26 in theme? theme 24), lowercase by default except captions.

---

## 12. Menus & popovers

- Paper radius lg, 1 px divider border, `popover` shadow, min width 220 (menus), p 4 inner.
- MenuItem min height 34, gap 10, corner radius sm; selected bg brand50.
- Divider between logical groups; never between single items.
- Transition 120 ms.

---

## 13. Scrollbars & text selection

- WebKit scrollbar: 10 px, track transparent, thumb `ink300` rounded pill with
  2 px transparent border (content-box clip), hover `ink400`.
- ::selection: `brand100`.
- Overscroll-behavior none on body.

---

## 14. States

### 14.1 Disabled
Opacity not allowed → keep color `ink400`, pointer-events none via MUI disabled.

### 14.2 Loading
CircularProgress (26 px, thickness 4) centered with `body2` caption below.

### 14.3 Empty (within a panel)
Centered icon 26 px + body2 secondary; CTA contained button + text link.

### 14.4 Drag-over
Dashed border switches from `ink300` (1.5 px dashed) to solid `brand500`; bg to
`brand50`; icon color and label transition 140 ms.

### 14.5 Error
Text `red500`, body2; avoid full-width red rows; place inside a 420 px
centered box.

---

## 15. Responsive breakpoints

- Use MUI defaults: xs 0, sm 600, md 900, lg 1200, xl 1536.
- Below `md` (900): app bar document chip collapses path; toolbars horizontally
  scroll; thumb rail stays 208 (no auto-collapse in v1).
- Touch devices (`pointer: coarse`): all ToolButtons min 40 x 40 via
  `[data-touch="true"]` or CSS media query on `IconButton`.

---

## 16. File map (what is implemented)

- `src/theme.ts` — tokens + `createTheme` (complete).
- `src/App.tsx` — app shell, app bar, empty state, footer, brand, web drop.
- `src/components/ui/toolbar.tsx` — `ToolButton`, `ToolbarDivider`,
  `ToolbarSpacer`, `Swatch`.
- `src/features/document/PdfViewer.tsx` — viewer, toolbar, thumb rail, status dot.
- `src/features/document/DocxViewer.tsx` — matching header with view toggle.
- `docs/VISUAL_GUIDE.md` — this file.

---

## 17. Non-vision model continuation rules

When adding UI:
1. Import `tokens` from `../../theme`; never hard-code hex.
2. Use `spacing` units (1 = 4 px), not raw px except in `sx` decimals
   (e.g. `gap: 0.5` = 2 px) — this is intentional.
3. Reuse `ToolButton`, `ToolbarDivider`, `Swatch` from
   `components/ui/toolbar.tsx`.
4. Keep touch targets ≥ 40 px; do not shrink icons below `fontSize="small"`.
5. Preserve all `data-testid`/`aria-label` on new controls (currently
   none exist; add `aria-label` always).
6. Run `npm run lint && npm run typecheck && npm run build` after changes;
   max warnings is 0.
7. Do not introduce new dependencies for visual work; MUI + icons only.
8. If adding canvas annotations to the visual layer, respect `strokeColor`
   vs `color` fields (see `annotation.ts`).

### 17.1 Open visual tasks for the model
- [ ] Page-level toolbar overflow menu on viewport `< 900 px`.
- [ ] Theme dark mode (palette mode switch + desk tone adjustments).
- [ ] Animated page transition on Prev/Next.
- [ ] Refactor remaining inline `<canvas>` styles in `annotationRender.ts`
  to use tokens via injected style.
- [ ] Reduced-motion support (`@media (prefers-reduced-motion: reduce)`).
- [ ] Touch-target scaling with pointer:coarse media query.

### 17.2 Explicit non-goals (v1)
- Custom branding themes beyond light palette.
- Full drag-to-reorder toolbar.
- Web-font delivery (offline-first).

---

## 18. Verification commands

```sh
npm run lint        # 0 warnings
npm run typecheck   # 0 errors
npm run build       # success
npm run tauri build # installers produced (when changing Rust)
```
