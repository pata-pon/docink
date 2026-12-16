import * as dbLib from '../../lib/db';
import { documentKey } from '../../lib/documentKey';
import { useRef, useState, useEffect, useCallback, type ReactNode } from 'react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  InputBase,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Popover,
  Slider,
  Stack,
  Switch,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material';
import {
  AddRounded,
  ArrowRightAltRounded,
  ArticleRounded,
  AutoFixOffRounded,
  BorderColorRounded,
  CameraAltRounded,
  CircleOutlined,
  CloseRounded,
  CropSquareRounded,
  DrawRounded,
  DeleteOutlineRounded,
  DeleteSweepRounded,
  DocumentScannerRounded,
  EditRounded,
  FileDownloadRounded,
  FolderOpenRounded,
  HelpOutlineRounded,
  HorizontalRuleRounded,
  ImageRounded,
  InterestsRounded,
  MoreHorizRounded,
  MoreVertRounded,
  KeyboardArrowLeftRounded,
  KeyboardArrowRightRounded,
  KeyboardArrowUpRounded,
  KeyboardArrowDownRounded,
  NearMeRounded,
  PaletteRounded,
  MenuBookRounded,
  PanToolRounded,
  PentagonRounded,
  PictureAsPdfRounded,
  RedoRounded,
  RemoveRounded,
  RestoreRounded,
  SwapHorizRounded,
  SwapVertRounded,
  SaveRounded,
  SearchRounded,
  StickyNote2Rounded,
  TextFieldsRounded,
  UndoRounded,
} from '@mui/icons-material';
import { ToolButton, ToolbarDivider, ToolbarSpacer, Swatch } from '../../components/ui/toolbar';
import { tokens } from '../../theme';
import { drawAnnotation, pageColor, pointToSegment, stickyBoxHeight, STICKY_WIDTH_PT } from '../../lib/annotationRender';
import { findMatchesInItems, type SearchTextItem, type TextMatch } from '../../lib/search';
import * as exportLib from '../../lib/export';
import { pickSavePath, saveTextFile, saveBinaryFile, pickJsonFile } from '../../lib/tauriCommands';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist/types/src/display/api';
import type { PageViewport } from 'pdfjs-dist/types/src/display/display_utils';
import type { RenderTask } from 'pdfjs-dist/types/src/display/api';
import { getStroke } from 'perfect-freehand';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

// pdfjs-dist and tesseract.js are imported dynamically at point of use below so
// they stay out of the initial bundle chunk.

type Tool = 'select' | 'pan' | 'pen' | 'highlighter' | 'eraser' | 'rect' | 'ellipse' | 'line' | 'arrow' | 'polygon' | 'text' | 'sticky' | 'signature';

type MenuKey = 'shapes' | 'ink' | 'export' | 'snapshots' | 'more';

interface ToolDef {
  tool: Tool;
  label: string;
  shortcut: string;
  icon: ReactNode;
}

const TOOL_DEFS: ToolDef[] = [
  { tool: 'select', label: 'Select', shortcut: 'V', icon: <NearMeRounded fontSize="small" /> },
  { tool: 'pen', label: 'Pen', shortcut: 'P', icon: <EditRounded fontSize="small" /> },
  { tool: 'highlighter', label: 'Highlighter', shortcut: 'H', icon: <BorderColorRounded fontSize="small" /> },
  { tool: 'eraser', label: 'Eraser', shortcut: 'E', icon: <AutoFixOffRounded fontSize="small" /> },
  { tool: 'text', label: 'Text', shortcut: 'T', icon: <TextFieldsRounded fontSize="small" /> },
  { tool: 'sticky', label: 'Sticky note', shortcut: 'N', icon: <StickyNote2Rounded fontSize="small" /> },
  { tool: 'signature', label: 'Signature', shortcut: 'S', icon: <DrawRounded fontSize="small" /> },
  { tool: 'pan', label: 'Pan', shortcut: 'Space', icon: <PanToolRounded fontSize="small" /> },
];

const SHAPE_DEFS: ToolDef[] = [
  { tool: 'rect', label: 'Rectangle', shortcut: 'R', icon: <CropSquareRounded fontSize="small" /> },
  { tool: 'ellipse', label: 'Ellipse', shortcut: 'O', icon: <CircleOutlined fontSize="small" /> },
  { tool: 'line', label: 'Line', shortcut: 'L', icon: <HorizontalRuleRounded fontSize="small" /> },
  { tool: 'arrow', label: 'Arrow', shortcut: 'A', icon: <ArrowRightAltRounded fontSize="small" /> },
  { tool: 'polygon', label: 'Polygon', shortcut: 'G', icon: <PentagonRounded fontSize="small" /> },
];

const TOOL_BY_KEY: Record<string, Tool> = {
  v: 'select',
  p: 'pen',
  h: 'highlighter',
  e: 'eraser',
  t: 'text',
  r: 'rect',
  o: 'ellipse',
  l: 'line',
  a: 'arrow',
  g: 'polygon',
  n: 'sticky',
  s: 'signature',
};

const SHORTCUT_GROUPS: { title: string; items: { label: string; keys: string }[] }[] = [
  {
    title: 'Tools',
    items: [
      { label: 'Select', keys: 'V' },
      { label: 'Pen', keys: 'P' },
      { label: 'Highlighter', keys: 'H' },
      { label: 'Eraser', keys: 'E' },
      { label: 'Text', keys: 'T' },
      { label: 'Sticky note', keys: 'N' },
      { label: 'Signature', keys: 'S' },
      { label: 'Pan (hold)', keys: 'Space' },
      { label: 'Rectangle / Ellipse', keys: 'R / O' },
      { label: 'Line / Arrow', keys: 'L / A' },
      { label: 'Polygon', keys: 'G' },
      { label: 'Ink style', keys: 'I' },
      { label: 'Preset color 1–8 (pen or highlighter)', keys: '1–8' },
    ],
  },
  {
    title: 'Navigation',
    items: [
      { label: 'Previous / next page', keys: '← / →' },
      { label: 'Previous / next page', keys: 'PageUp / PageDown' },
      { label: 'Zoom in / out', keys: '+ / -' },
      { label: 'Actual size', keys: '0' },
      { label: 'Fit width', keys: 'F' },
      { label: 'Fit height', keys: 'Shift+F' },
      { label: 'Single / two-page view', keys: 'B' },
      { label: 'Zoom (wheel)', keys: 'Ctrl + wheel' },
      { label: 'Search document', keys: 'Ctrl+F' },
      { label: 'Next / previous match', keys: 'Enter / Shift+Enter' },
      { label: 'Wheel zoom', keys: 'Mouse wheel' },
    ],
  },
  {
    title: 'Editing',
    items: [
      { label: 'Undo', keys: 'Ctrl+Z' },
      { label: 'Redo', keys: 'Ctrl+Y / Ctrl+Shift+Z' },
      { label: 'Delete selected annotation', keys: 'Delete / Backspace' },
      { label: 'Finish text box', keys: 'Enter' },
      { label: 'New line in text box', keys: 'Shift+Enter' },
      { label: 'Finish polygon', keys: 'Enter / double-click' },
      { label: 'Cancel text edit / polygon', keys: 'Esc' },
    ],
  },
  {
    title: 'Help',
    items: [{ label: 'Keyboard shortcuts', keys: '? / F1' }],
  },
];

function isEditableTarget(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  if (!element) return false;
  return (
    element.tagName === 'INPUT' ||
    element.tagName === 'TEXTAREA' ||
    element.tagName === 'SELECT' ||
    element.isContentEditable
  );
}


interface Pt { x: number; y: number; pressure: number }

interface BaseAnn {
  id: string;
  pageNumber: number;
  kind: string;
}

interface InkAnn extends BaseAnn {
  kind: 'ink';
  tool: 'pen' | 'highlighter';
  color: string;
  width: number; // page units
  opacity: number;
  points: { x: number; y: number; pressure: number }[];
}

interface ShapeAnn extends BaseAnn {
  kind: 'rect' | 'ellipse';
  bbox: [number, number, number, number]; // x,y,w,h (page units)
  strokeColor: string;
  fillColor: string | null;
  width: number; // page units
  opacity: number;
}

interface LineAnn extends BaseAnn {
  kind: 'line' | 'arrow';
  start: { x: number; y: number };
  end: { x: number; y: number };
  color: string;
  width: number; // page units
  opacity: number;
}

interface TextAnn extends BaseAnn {
  kind: 'text';
  position: { x: number; y: number }; // page units
  text: string;
  color: string;
  fontSize: number; // page units
}

interface PolygonAnn extends BaseAnn {
  kind: 'polygon';
  points: { x: number; y: number }[]; // page units, closed implicitly
  strokeColor: string;
  fillColor: string | null;
  width: number; // page units
  opacity: number;
}

interface StickyAnn extends BaseAnn {
  kind: 'sticky';
  position: { x: number; y: number }; // page units, top-left corner of the note box
  text: string;
  color: string; // note background
  fontSize: number; // page units
}

interface SignatureAnn extends BaseAnn {
  kind: 'signature';
  tool: 'pen';
  color: string;
  width: number; // page units
  opacity: number;
  points: { x: number; y: number; pressure: number }[]; // page units
}

type PdfAnnotation = InkAnn | ShapeAnn | LineAnn | TextAnn | PolygonAnn | StickyAnn | SignatureAnn;

type EditableTextAnn = TextAnn | StickyAnn;

interface PdfViewerProps {
  fileUrl: string;
  fileName: string;
  documentPath?: string;
}

export type { PdfAnnotation };

export function PdfViewer({ fileUrl, fileName, documentPath }: PdfViewerProps) {
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [spread, setSpread] = useState(() => localStorage.getItem('docink.spread') === 'true');
  const spreadRef = useRef(spread);
  useEffect(() => {
    spreadRef.current = spread;
    localStorage.setItem('docink.spread', String(spread));
  }, [spread]);
  const numPagesRef = useRef(0);
  useEffect(() => { numPagesRef.current = numPages; }, [numPages]);
  // Anchor (left) page of the current view; annotations state holds the visible pages' lists.
  const currentAnchorRef = useRef(1);
  // Page currently being drawn/dragged on (anchor or second spread page).
  const activePageRef = useRef(1);
  const polygonPageRef = useRef(1);
  const sigPageRef = useRef(1);
  const [scale, setScale] = useState(1.2);
  const [renderScale, setRenderScale] = useState(scale);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tool, setTool] = useState<Tool>('select');
  // Literal page color (not a theme CSS var): annotation colors must render on a
  // white page in both schemes, and canvas fillStyle cannot resolve var().
  const [color, setColor] = useState<string>('#111111');
  const [width, setWidth] = useState(4);
  const [highlightColor, setHighlightColor] = useState<string>(tokens.color.amber500);
  const [ocrEnabled, setOcrEnabled] = useState(() => localStorage.getItem('docink.ocr') === 'true');
  useEffect(() => { localStorage.setItem('docink.ocr', String(ocrEnabled)); }, [ocrEnabled]);

  // Debounce expensive PDF page re-renders while zooming.
  useEffect(() => {
    const id = window.setTimeout(() => setRenderScale(scale), 120);
    return () => window.clearTimeout(id);
  }, [scale]);

  // annotations for current page
  const annotationsByPageRef = useRef<Map<number, PdfAnnotation[]>>(new Map());
  const [annotations, setAnnotations] = useState<PdfAnnotation[]>([]);
  const annotationsRef = useRef(annotations);
  useEffect(() => { annotationsRef.current = annotations; }, [annotations]);
  // Page that annotationsRef.current belongs to; guards against writing the outgoing
  // page's annotations into the incoming page's slot during a page transition.
  const annotationsPageRef = useRef(1);

  // Visible pages for an anchor page (two in spread mode). Annotations state holds
  // the union of the visible pages' lists; write-back always files each annotation
  // under its own pageNumber, so page transitions cannot clone ink across pages.
  const visiblePagesFor = useCallback((anchor: number, total: number): number[] => {
    return spreadRef.current && anchor < total ? [anchor, anchor + 1] : [anchor];
  }, []);
  const flushVisibleToMap = useCallback((anns: PdfAnnotation[]) => {
    const map = annotationsByPageRef.current;
    for (const pg of visiblePagesFor(currentAnchorRef.current, numPagesRef.current)) {
      map.set(pg, anns.filter((a) => a.pageNumber === pg));
    }
  }, [visiblePagesFor]);
  const selectedIdRef = useRef<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchMatches, setSearchMatches] = useState<TextMatch[]>([]);
  const [matchIndex, setMatchIndex] = useState(0);
  const [searching, setSearching] = useState(false);
  const lastScannedQueryRef = useRef('');
  const pageTextCacheRef = useRef<Map<number, SearchTextItem[]>>(new Map());
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const textEditSnapshotRef = useRef<PdfAnnotation[] | null>(null);
  const textEditTimerRef = useRef<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  interface VersionSnapshot { id: string; createdAt: string; annotations: PdfAnnotation[] }
  const [versions, setVersions] = useState<VersionSnapshot[]>([]);
  const [exporting, setExporting] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<{ key: MenuKey; el: HTMLElement } | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const compact = useMediaQuery('(max-width:899px)');
  const openMenu = (key: MenuKey) => (event: { currentTarget: HTMLElement }) => setMenuAnchor({ key, el: event.currentTarget });
  const closeMenu = () => setMenuAnchor(null);

  const historyPastRef = useRef<PdfAnnotation[][]>([]);
  const historyFutureRef = useRef<PdfAnnotation[][]>([]);
  const dragSnapshotRef = useRef<PdfAnnotation[] | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const canvas2Ref = useRef<HTMLCanvasElement>(null);
  const overlay2Ref = useRef<HTMLCanvasElement>(null);
  const viewport2Ref = useRef<PageViewport | null>(null);
  const renderTask2Ref = useRef<RenderTask | null>(null);
  const pageRef = useRef<PDFPageProxy | null>(null);
  const viewportRef = useRef<PageViewport | null>(null);
  const renderTaskRef = useRef<RenderTask | null>(null);
  const loadTaskRef = useRef<{ destroy: () => Promise<void> } | null>(null);

  const toolRef = useRef(tool);
  const toolBeforeSpaceRef = useRef<Tool | null>(null);
  const colorRef = useRef(color);
  const widthRef = useRef(width);
  const highlightColorRef = useRef(highlightColor);
  const scaleRef = useRef(scale);
  const touchPointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchDistanceRef = useRef<number | null>(null);
  const pinchScaleRef = useRef<number | null>(null);
  const isPinchingRef = useRef(false);
  const penActiveUntilRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  // pan drag (scroll container)
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const panRef = useRef<{ active: boolean; startX: number; startY: number; scrollLeft: number; scrollTop: number }>({
    active: false, startX: 0, startY: 0, scrollLeft: 0, scrollTop: 0,
  });

  // drawing creation
  const drawingRef = useRef(false);
  const activeStartRef = useRef<{ x: number; y: number } | null>(null); // pdf/page
  const activeEndRef = useRef<{ x: number; y: number } | null>(null);


  // activeScreenEnd removed
  const activeInkRef = useRef<Pt[]>([]); // screen points
  const activeInkPdfRef = useRef<Pt[]>([]);

  // selection drag
  const dragModeRef = useRef<'none' | 'move' | 'resize'>('none');
  const dragHandleRef = useRef<string | null>(null);
  const dragStartPdfRef = useRef<{ x: number; y: number } | null>(null);
  const dragOrigAnnRef = useRef<PdfAnnotation | null>(null);

  useEffect(() => { toolRef.current = tool; }, [tool]);
  useEffect(() => { colorRef.current = color; }, [color]);
  useEffect(() => { widthRef.current = width; }, [width]);
  highlightColorRef.current = highlightColor;
  useEffect(() => { scaleRef.current = scale; }, [scale]);
  useEffect(() => { selectedIdRef.current = selectedId; }, [selectedId]);

  const commitAnnotations = useCallback((next: PdfAnnotation[], prevOverride?: PdfAnnotation[]) => {
    const prev = prevOverride ?? annotations;
    historyPastRef.current = [...historyPastRef.current, prev].slice(-50);
    historyFutureRef.current = [];
    setAnnotations(next);
  }, [annotations]);

  // polygon in-progress state (click-to-place vertices, page units)
  const polygonPointsRef = useRef<{ x: number; y: number }[]>([]);
  const polygonCursorRef = useRef<{ x: number; y: number } | null>(null);
  const [polygonActive, setPolygonActive] = useState(false);
  const cancelPolygon = useCallback(() => {
    polygonPointsRef.current = [];
    polygonCursorRef.current = null;
    setPolygonActive(false);
  }, []);
  const finishPolygon = useCallback(() => {
    const pts = polygonPointsRef.current;
    if (pts.length < 3) { cancelPolygon(); return; }
    const ann: PolygonAnn = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      pageNumber: polygonPageRef.current,
      kind: 'polygon',
      points: pts.map((p) => ({ ...p })),
      strokeColor: colorRef.current,
      fillColor: null,
      width: widthRef.current / (scaleRef.current || 1),
      opacity: 1,
    };
    const current = annotationsRef.current;
    cancelPolygon();
    commitAnnotations([...current, ann], current);
    setSelectedId(ann.id);
  }, [cancelPolygon, commitAnnotations]);

  // Cancel an unfinished polygon when leaving the polygon tool or changing page.
  useEffect(() => { if (tool !== 'polygon') cancelPolygon(); }, [tool, cancelPolygon]);
  useEffect(() => { cancelPolygon(); }, [pageNumber, cancelPolygon]);

  // signature capture dialog state
  const [sigAnchor, setSigAnchor] = useState<{ x: number; y: number } | null>(null);
  // Placement box dragged on the page (PDF units; y = bottom edge). Signature is fitted into it.
  const sigBoxRef = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sigPointsRef = useRef<{ x: number; y: number }[]>([]);
  const sigDrawingRef = useRef(false);
  const [sigHasInk, setSigHasInk] = useState(false);

  const redrawSignatureCanvas = useCallback(() => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = colorRef.current;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const pts = sigPointsRef.current;
    if (pts.length > 1) {
      ctx.beginPath();
      pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(16, canvas.height - 28);
    ctx.lineTo(canvas.width - 16, canvas.height - 28);
    ctx.stroke();
  }, []);

  const insertSignature = useCallback(() => {
    if (!sigAnchor) return;
    const pts = sigPointsRef.current;
    if (pts.length < 2) return;
    const xs = pts.map((p) => p.x); const ys = pts.map((p) => p.y);
    const minX = Math.min(...xs); const maxX = Math.max(...xs);
    const minY = Math.min(...ys); const maxY = Math.max(...ys);
    const box = sigBoxRef.current ?? { x: sigAnchor.x, y: sigAnchor.y - 64, w: 190, h: 64 };
    const scaleFit = Math.min(box.w / Math.max(1, maxX - minX), box.h / Math.max(1, maxY - minY));
    const pagePoints = pts.map((p) => ({
      x: box.x + (p.x - minX) * scaleFit,
      // dialog y grows downward; PDF/page y grows upward. Box top = y + h.
      y: box.y + box.h - (p.y - minY) * scaleFit,
      pressure: 0.6,
    }));
    const ann: SignatureAnn = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      pageNumber: sigPageRef.current,
      kind: 'signature',
      tool: 'pen',
      color: colorRef.current,
      width: widthRef.current / (scaleRef.current || 1),
      opacity: 1,
      points: pagePoints,
    };
    const current = annotationsRef.current;
    commitAnnotations([...current, ann], current);
    setSelectedId(ann.id);
    setSigAnchor(null);
    sigPointsRef.current = [];
    setSigHasInk(false);
  }, [sigAnchor, commitAnnotations]);

  const cancelSignature = useCallback(() => {
    setSigAnchor(null);
    sigBoxRef.current = null;
    sigPointsRef.current = [];
    sigDrawingRef.current = false;
    setSigHasInk(false);
  }, []);

  useEffect(() => {
    if (!sigAnchor) return;
    const id = requestAnimationFrame(() => redrawSignatureCanvas());
    return () => cancelAnimationFrame(id);
  }, [sigAnchor, redrawSignatureCanvas]);

  const undo = useCallback(() => {
    const past = historyPastRef.current;
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    historyPastRef.current = past.slice(0, -1);
    historyFutureRef.current = [annotations, ...historyFutureRef.current];
    setAnnotations(prev);
  }, [annotations]);

  const redo = useCallback(() => {
    const future = historyFutureRef.current;
    if (future.length === 0) return;
    const next = future[0];
    historyFutureRef.current = future.slice(1);
    historyPastRef.current = [...historyPastRef.current, annotations];
    setAnnotations(next);
  }, [annotations]);

  // load pdf (pdf.js imported lazily so it stays out of the initial chunk)
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    pageTextCacheRef.current.clear();
    setSearchMatches([]);
    lastScannedQueryRef.current = '';
    void (async () => {
      let pdfjsLib: typeof import('pdfjs-dist');
      try {
        pdfjsLib = await import('pdfjs-dist');
      } catch (e) {
        if (!cancelled) { setError(String(e)); setLoading(false); }
        return;
      }
      if (cancelled) return;
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
      const loadingTask = pdfjsLib.getDocument({
        url: fileUrl,
        disableAutoFetch: true,
        disableStream: true,
      });
      loadTaskRef.current = loadingTask;
      loadingTask.promise.then((doc) => {
      if (cancelled) return;
      setPdfDoc(doc);
      setNumPages(doc.numPages);
      setPageNumber(1);
      setLoading(false);
      if (documentPath) {
        void (async () => {
          try {
            const key = documentKey(documentPath);
            const state =
              (await dbLib.loadDocumentState(key)) ?? (await dbLib.loadDocumentState(documentPath));
            let arr: PdfAnnotation[] = [];
            if (state) {
              arr = state.annotations.map((s) => {
                try {
                  const a = JSON.parse(s.data) as PdfAnnotation;
                  return { ...a, id: s.id, pageNumber: s.pageNumber, kind: s.kind as PdfAnnotation['kind'] };
                } catch {
                  return null;
                }
              }).filter(Boolean) as PdfAnnotation[];
              if (state.currentPage > 0) setPageNumber(state.currentPage);
              if (state.zoom > 0) setScale(state.zoom);
            } else {
              const raw =
                localStorage.getItem(`docink.annotations.${key}`) ??
                localStorage.getItem(`docink.annotations.${documentPath}`);
              if (raw) arr = JSON.parse(raw) as PdfAnnotation[];
            }
            const map = new Map<number, PdfAnnotation[]>();
            const seenIds = new Set<string>();
            for (const a of arr) {
              if (seenIds.has(a.id)) continue; // dedupe strokes cloned across pages by the pre-fix transition bug
              seenIds.add(a.id);
              const list = map.get(a.pageNumber) || [];
              list.push(a);
              map.set(a.pageNumber, list);
            }
            annotationsByPageRef.current = map;
            const restoredPage = state?.currentPage || 1;
            annotationsPageRef.current = restoredPage;
            currentAnchorRef.current = restoredPage;
            setAnnotations(visiblePagesFor(restoredPage, doc.numPages).flatMap((pg) => map.get(pg) || []));
          } catch { /* ignore */ }
        })();
      }
      }).catch((e) => {
        if (cancelled) return;
        setError(String(e));
        setLoading(false);
      });
    })();
    return () => { cancelled = true; void loadTaskRef.current?.destroy(); };
  }, [fileUrl, documentPath, visiblePagesFor]);

  // Page transition: save the outgoing page's annotations under ITS page number,
  // then load the incoming page's. (Writing under the new pageNumber here previously
  // cloned the outgoing page's ink onto every following page.)
  useEffect(() => {
    const outgoingPage = annotationsPageRef.current;
    if (outgoingPage !== pageNumber) {
      flushVisibleToMap(annotationsRef.current);
      annotationsPageRef.current = pageNumber;
      currentAnchorRef.current = pageNumber;
    }
    setAnnotations(visiblePagesFor(pageNumber, numPagesRef.current).flatMap((pg) => annotationsByPageRef.current.get(pg) || []));
    historyPastRef.current = [];
    historyFutureRef.current = [];
    setSelectedId(null);
    // Drop any in-flight inline text edit so its commit can't land on the new page.
    if (textEditTimerRef.current !== null) {
      window.clearTimeout(textEditTimerRef.current);
      textEditTimerRef.current = null;
    }
    textEditSnapshotRef.current = null;
    setEditingTextId(null);
  }, [pageNumber, pdfDoc, spread, flushVisibleToMap, visiblePagesFor]);

  // persist annotations map whenever annotations change
  useEffect(() => {
    flushVisibleToMap(annotations);
    if (!documentPath) return;
    const all: PdfAnnotation[] = [];
    const seenIds = new Set<string>();
    annotationsByPageRef.current.forEach((arr) => {
      for (const a of arr) {
        if (seenIds.has(a.id)) continue;
        seenIds.add(a.id);
        all.push(a);
      }
    });
    const key = documentKey(documentPath);
    try { localStorage.setItem(`docink.annotations.${key}`, JSON.stringify(all)); } catch { /* ignore */ }
    if (dbLib.isTauri()) {
      const state = {
        documentId: key,
        annotations: all.map((a) => ({ id: a.id, pageNumber: a.pageNumber, kind: a.kind, data: JSON.stringify(a) })),
        currentPage: pageNumber,
        zoom: scale,
        modifiedAt: new Date().toISOString(),
      };
      void dbLib.saveDocumentState(state);
    }
  }, [annotations, pageNumber, documentPath, scale, flushVisibleToMap]);

  const goPrev = useCallback(() => setPageNumber((p) => Math.max(1, p - (spreadRef.current ? 2 : 1))), []);
  const goNext = useCallback(() => setPageNumber((p) => Math.min(numPagesRef.current, p + (spreadRef.current ? 2 : 1))), []);
  const zoomIn = useCallback(() => setScale((s) => Math.min(4, +(s + 0.2).toFixed(2))), []);
  const zoomOut = useCallback(() => setScale((s) => Math.max(0.4, +(s - 0.2).toFixed(2))), []);
  const fitWidth = useCallback(() => {
    const scroller = scrollRef.current;
    const vp = viewportRef.current;
    if (!scroller || !vp || vp.scale === 0) return;
    const perPage = spreadRef.current ? (scroller.clientWidth - 36) / 2 : scroller.clientWidth - 24;
    setScale(Math.min(4, Math.max(0.4, +(perPage / (vp.width / vp.scale)).toFixed(2))));
  }, []);
  const fitHeight = useCallback(() => {
    const scroller = scrollRef.current;
    const vp = viewportRef.current;
    if (!scroller || !vp || vp.scale === 0) return;
    setScale(Math.min(4, Math.max(0.4, +((scroller.clientHeight - 24) / (vp.height / vp.scale)).toFixed(2))));
  }, []);

  const runSearch = useCallback(async (q: string) => {
    const query = q.trim();
    if (!query || !pdfDoc) { setSearchMatches([]); lastScannedQueryRef.current = ''; return; }
    setSearching(true);
    try {
      const all: TextMatch[] = [];
      for (let pg = 1; pg <= pdfDoc.numPages; pg++) {
        let items = pageTextCacheRef.current.get(pg);
        if (!items) {
          const page = await pdfDoc.getPage(pg);
          const tc = await page.getTextContent();
          items = tc.items.flatMap((it) => {
            const t = it as { str?: unknown; transform?: number[]; width?: number; height?: number };
            return typeof t.str === 'string'
              ? [{ str: t.str, transform: t.transform ?? [], width: t.width ?? 0, height: t.height ?? 0 }]
              : [];
          });
          pageTextCacheRef.current.set(pg, items);
        }
        all.push(...findMatchesInItems(items, pg, query));
      }
      setSearchMatches(all);
      lastScannedQueryRef.current = query;
      if (all.length > 0) {
        const firstIdx = all.findIndex((m) => m.pageNumber >= currentAnchorRef.current);
        const idx = firstIdx >= 0 ? firstIdx : 0;
        setMatchIndex(idx);
        setPageNumber(all[idx].pageNumber);
      }
    } finally {
      setSearching(false);
    }
  }, [pdfDoc]);

  const goToMatch = useCallback((idx: number) => {
    if (searchMatches.length === 0) return;
    const wrapped = ((idx % searchMatches.length) + searchMatches.length) % searchMatches.length;
    setMatchIndex(wrapped);
    setPageNumber(searchMatches[wrapped].pageNumber);
  }, [searchMatches]);

  const renderOverlayNow = useCallback(() => {
    const anchor = currentAnchorRef.current;
    const drawPass = (canvas: HTMLCanvasElement | null, vp: PageViewport | null, passPage: number) => {
      if (!canvas || !vp) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const ann of annotations) {
        if (ann.pageNumber !== passPage) continue;
        // Skip the annotation being edited inline: the textarea renders it (avoids double text).
        if (ann.id === editingTextId) continue;
        drawAnnotation(ctx, ann, vp, vp.scale, selectedId === ann.id);
      }
      // search match highlights on this page
      searchMatches.forEach((m, mi) => {
        if (m.pageNumber !== passPage) return;
        const [x1, y1] = vp.convertToViewportPoint(m.x, m.y);
        const [x2, y2] = vp.convertToViewportPoint(m.x + m.width, m.y - m.height);
        ctx.fillStyle = mi === matchIndex ? 'rgba(255,138,0,0.55)' : 'rgba(255,213,79,0.45)';
        ctx.fillRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
      });
      const isActivePage = activePageRef.current === passPage;
      // active ink
      if (isActivePage && activeInkRef.current.length > 1 && (toolRef.current === 'pen' || toolRef.current === 'highlighter')) {
        const screenPts = activeInkRef.current;
        const t = toolRef.current;
        const colorNow = t === 'highlighter' ? highlightColorRef.current : colorRef.current;
        const widthNow = t === 'highlighter' ? widthRef.current * 4 : widthRef.current;
        const outline = getStroke(screenPts.map(p => [p.x, p.y, p.pressure]), {
          size: widthNow, thinning: 0.55, smoothing: 0.5, streamline: 0.55,
          easing: (x: number) => x, start: { taper: 0, cap: true }, end: { taper: 0, cap: true },
        });
        if (outline.length > 0) {
          ctx.beginPath();
          ctx.moveTo(outline[0][0], outline[0][1]);
          for (let i = 1; i < outline.length; i++) ctx.lineTo(outline[i][0], outline[i][1]);
          ctx.closePath();
          ctx.globalAlpha = t === 'highlighter' ? 0.35 : 1;
          ctx.fillStyle = pageColor(colorNow);
          ctx.globalCompositeOperation = t === 'highlighter' ? 'multiply' : 'source-over';
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'source-over';
        }
      }
      // active shape / signature-box preview
      if (isActivePage && activeStartRef.current && activeEndRef.current) {
        const [sx, sy] = vp.convertToViewportPoint(activeStartRef.current.x, activeStartRef.current.y);
        const [ex, ey] = vp.convertToViewportPoint(activeEndRef.current.x, activeEndRef.current.y);
        ctx.strokeStyle = pageColor(colorRef.current);
        ctx.lineWidth = widthRef.current;
        ctx.globalAlpha = 0.8;
        if (toolRef.current === 'rect' || toolRef.current === 'signature') {
          ctx.strokeRect(Math.min(sx, ex), Math.min(sy, ey), Math.abs(ex - sx), Math.abs(ey - sy));
        } else if (toolRef.current === 'ellipse') {
          ctx.beginPath();
          ctx.ellipse((sx + ex) / 2, (sy + ey) / 2, Math.abs(ex - sx) / 2, Math.abs(ey - sy) / 2, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (toolRef.current === 'line' || toolRef.current === 'arrow') {
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      // polygon in-progress preview
      const polyPts = polygonPointsRef.current;
      if (polyPts.length > 0 && polygonPageRef.current === passPage) {
        ctx.strokeStyle = pageColor(colorRef.current);
        ctx.lineWidth = widthRef.current;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        polyPts.forEach((p, i) => {
          const [vx, vy] = vp.convertToViewportPoint(p.x, p.y);
          if (i === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
        });
        const cursor = polygonCursorRef.current;
        if (cursor) {
          const [cx, cy] = vp.convertToViewportPoint(cursor.x, cursor.y);
          ctx.lineTo(cx, cy);
        }
        ctx.stroke();
        ctx.fillStyle = pageColor(colorRef.current);
        for (const p of polyPts) {
          const [vx, vy] = vp.convertToViewportPoint(p.x, p.y);
          ctx.beginPath();
          ctx.arc(vx, vy, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    };
    drawPass(overlayRef.current, viewportRef.current, anchor);
    if (spreadRef.current) {
      drawPass(overlay2Ref.current, viewport2Ref.current, anchor + 1);
    }
  }, [annotations, selectedId, editingTextId, searchMatches, matchIndex]);

  const scheduleDraw = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => renderOverlayNow());
  }, [renderOverlayNow]);

  useEffect(() => { renderOverlayNow(); }, [annotations, selectedId, scale, renderOverlayNow]);

  // pdf render
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;
    const run = async () => {
      const page = await pdfDoc.getPage(pageNumber);
      if (cancelled) return;
      const viewport = page.getViewport({ scale: renderScale });
      const canvas = canvasRef.current!;
      const ctx = canvas.getContext('2d')!;
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;
      pageRef.current = page;
      viewportRef.current = viewport;
      if (renderTaskRef.current) { try { renderTaskRef.current.cancel(); } catch (e) { void e; } }
      const task = page.render({ canvasContext: ctx, viewport });
      renderTaskRef.current = task;
      try { await task.promise; } catch (e) { void e; }
      if (overlayRef.current) {
        overlayRef.current.width = canvas.width;
        overlayRef.current.height = canvas.height;
        overlayRef.current.style.width = canvas.style.width;
        overlayRef.current.style.height = canvas.style.height;
      }
      renderOverlayNow();
      // second spread page
      if (spreadRef.current && pageNumber < pdfDoc.numPages && canvas2Ref.current && overlay2Ref.current) {
        const page2 = await pdfDoc.getPage(pageNumber + 1);
        if (cancelled) return;
        const viewport2 = page2.getViewport({ scale: renderScale });
        const canvas2 = canvas2Ref.current!;
        const ctx2 = canvas2.getContext('2d')!;
        canvas2.width = Math.floor(viewport2.width);
        canvas2.height = Math.floor(viewport2.height);
        canvas2.style.width = `${viewport2.width}px`;
        canvas2.style.height = `${viewport2.height}px`;
        viewport2Ref.current = viewport2;
        if (renderTask2Ref.current) { try { renderTask2Ref.current.cancel(); } catch (e) { void e; } }
        const task2 = page2.render({ canvasContext: ctx2, viewport: viewport2 });
        renderTask2Ref.current = task2;
        try { await task2.promise; } catch (e) { void e; }
        if (overlay2Ref.current) {
          overlay2Ref.current.width = canvas2.width;
          overlay2Ref.current.height = canvas2.height;
          overlay2Ref.current.style.width = canvas2.style.width;
          overlay2Ref.current.style.height = canvas2.style.height;
        }
        renderOverlayNow();
      }
    };
    run();
    return () => { cancelled = true; };
  }, [pdfDoc, pageNumber, renderScale, renderOverlayNow, spread]);

  const hitTest = useCallback((px: number, py: number, forPage?: number): PdfAnnotation | null => {
    // reverse order (top first); scoped to one page in spread mode
    for (let i = annotations.length - 1; i >= 0; i--) {
      const a = annotations[i];
      if (forPage !== undefined && a.pageNumber !== forPage) continue;
      if (a.kind === 'ink') {
        for (let j = 1; j < a.points.length; j++) {
          const d = pointToSegment(px, py, a.points[j - 1].x, a.points[j - 1].y, a.points[j].x, a.points[j].y);
          if (d < Math.max(6 / scale, a.width * 2)) return a;
        }
      } else if (a.kind === 'rect' || a.kind === 'ellipse') {
        const [x, y, w, h] = a.bbox;
        const inside = px >= Math.min(x, x + w) && px <= Math.max(x, x + w) && py >= Math.min(y, y + h) && py <= Math.max(y, y + h);
        if (inside) return a;
      } else if (a.kind === 'line' || a.kind === 'arrow') {
        const d = pointToSegment(px, py, a.start.x, a.start.y, a.end.x, a.end.y);
        if (d < Math.max(6 / scale, a.width * 2)) return a;
      } else if (a.kind === 'text') {
        const w = a.text.length * (a.fontSize * 0.6);
        if (px >= a.position.x && px <= a.position.x + w && py >= a.position.y - a.fontSize && py <= a.position.y) return a;
      } else if (a.kind === 'polygon') {
        const pts = a.points;
        for (let j = 0; j < pts.length; j++) {
          const p1 = pts[j]; const p2 = pts[(j + 1) % pts.length];
          if (pointToSegment(px, py, p1.x, p1.y, p2.x, p2.y) < Math.max(6 / scale, a.width * 2)) return a;
        }
        // inside test (ray casting)
        let inside = false;
        for (let j = 0; j < pts.length; j++) {
          const p1 = pts[j]; const p2 = pts[(j + 1) % pts.length];
          if ((p1.y > py) !== (p2.y > py) && px < ((p2.x - p1.x) * (py - p1.y)) / (p2.y - p1.y) + p1.x) inside = !inside;
        }
        if (inside) return a;
      } else if (a.kind === 'sticky') {
        const h = stickyBoxHeight(a.text, a.fontSize);
        if (px >= a.position.x && px <= a.position.x + STICKY_WIDTH_PT && py <= a.position.y && py >= a.position.y - h) return a;
      } else if (a.kind === 'signature') {
        if (a.points.length > 0) {
          const xs = a.points.map((p) => p.x); const ys = a.points.map((p) => p.y);
          const pad = Math.max(6 / scale, a.width * 2);
          const insideBox =
            px >= Math.min(...xs) - pad && px <= Math.max(...xs) + pad &&
            py >= Math.min(...ys) - pad && py <= Math.max(...ys) + pad;
          if (insideBox) return a;
        }
        for (let j = 1; j < a.points.length; j++) {
          const d = pointToSegment(px, py, a.points[j - 1].x, a.points[j - 1].y, a.points[j].x, a.points[j].y);
          if (d < Math.max(6 / scale, a.width * 2)) return a;
        }
      }
    }
    return null;
  }, [annotations, scale]);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>, clickedPage?: number) => {
    const anchor = currentAnchorRef.current;
    const pageForEvent = clickedPage ?? anchor;
    const canvas = pageForEvent === anchor ? overlayRef.current : overlay2Ref.current;
    const vp = pageForEvent === anchor ? viewportRef.current : viewport2Ref.current;
    if (!canvas || !vp) return;
    activePageRef.current = pageForEvent;
    const t = toolRef.current;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const [px, py] = vp.convertToPdfPoint(sx, sy);

    if (e.pointerType === 'touch') {
      const pointers = touchPointersRef.current;
      pointers.set(e.pointerId, { x: sx, y: sy });
      if (pointers.size >= 2) {
        if (drawingRef.current) {
          drawingRef.current = false;
          activeInkRef.current = [];
          activeInkPdfRef.current = [];
          activeStartRef.current = null;
          activeEndRef.current = null;
          scheduleDraw();
        }
        if (!pinchDistanceRef.current) {
          const ordered = Array.from(pointers.values());
          pinchDistanceRef.current = Math.hypot(ordered[1].x - ordered[0].x, ordered[1].y - ordered[0].y);
          pinchScaleRef.current = scaleRef.current;
        }
        isPinchingRef.current = true;
        try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        return;
      }
    }

    if (e.pointerType === 'touch' && Date.now() < penActiveUntilRef.current) return;    if (e.pointerType === 'pen') penActiveUntilRef.current = Date.now() + 500;

    // pan: drag to scroll the page container
    if (t === 'pan') {
      const scroller = scrollRef.current;
      if (scroller) {
        panRef.current = {
          active: true,
          startX: e.clientX,
          startY: e.clientY,
          scrollLeft: scroller.scrollLeft,
          scrollTop: scroller.scrollTop,
        };
        try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      }
      return;
    }

    // select
    if (t === 'select') {
      const hit = hitTest(px, py, pageForEvent);
      setSelectedId(hit ? hit.id : null);
      dragSnapshotRef.current = annotations;
      if (hit && (hit.kind === 'rect' || hit.kind === 'ellipse')) {
        // resize handle check
        const [x, y, w, h] = hit.bbox;
        const corners = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]];
        let handle: string | null = null;
        for (const [cx, cy] of corners) {
          const [vx, vy] = vp.convertToViewportPoint(cx, cy);
          if (Math.hypot(vx - sx, vy - sy) < 8) { handle = `${cx},${cy}`; break; }
        }
        dragModeRef.current = handle ? 'resize' : 'move';
        dragHandleRef.current = handle;
        dragStartPdfRef.current = { x: px, y: py };
        dragOrigAnnRef.current = JSON.parse(JSON.stringify(hit));
      } else if (hit && hit.kind === 'signature' && hit.points.length > 0) {
        // Resize handles at the signature's bounding-box corners (like shapes).
        const xs = hit.points.map((p) => p.x); const ys = hit.points.map((p) => p.y);
        const corners = [
          [Math.min(...xs), Math.min(...ys)],
          [Math.max(...xs), Math.min(...ys)],
          [Math.min(...xs), Math.max(...ys)],
          [Math.max(...xs), Math.max(...ys)],
        ];
        let handle: string | null = null;
        for (const [cx, cy] of corners) {
          const [vx, vy] = vp.convertToViewportPoint(cx, cy);
          if (Math.hypot(vx - sx, vy - sy) < 8) { handle = `${cx},${cy}`; break; }
        }
        dragModeRef.current = handle ? 'resize' : 'move';
        dragHandleRef.current = handle;
        dragStartPdfRef.current = { x: px, y: py };
        dragOrigAnnRef.current = JSON.parse(JSON.stringify(hit));
      } else if (hit) {
        dragModeRef.current = 'move';
        dragStartPdfRef.current = { x: px, y: py };
        dragOrigAnnRef.current = JSON.parse(JSON.stringify(hit));
      } else {
        dragModeRef.current = 'none';
      }
      canvas.setPointerCapture(e.pointerId);
      return;
    }

    // eraser
    if (t === 'eraser') {
      dragSnapshotRef.current = annotations;
      const filtered = annotations.filter((a) => {
        if (a.pageNumber !== pageForEvent) return true;
        if (a.kind === 'ink') {
          return !a.points.some((p) => Math.hypot(p.x - px, p.y - py) < Math.max(6, a.width * 2));
        }
        // shapes: delete if hit
        if (a.kind === 'rect' || a.kind === 'ellipse') {
          const [x, y, w, h] = a.bbox;
          return !(px >= Math.min(x, x + w) && px <= Math.max(x, x + w) && py >= Math.min(y, y + h) && py <= Math.max(y, y + h));
        }
        if (a.kind === 'line' || a.kind === 'arrow') {
          return pointToSegment(px, py, a.start.x, a.start.y, a.end.x, a.end.y) > Math.max(6, a.width * 2);
        }
        if (a.kind === 'text') {
          const tw = a.text.length * (a.fontSize * 0.6);
          return !(px >= a.position.x && px <= a.position.x + tw && py >= a.position.y - a.fontSize && py <= a.position.y);
        }
        if (a.kind === 'polygon') {
          const pts = a.points;
          let nearEdge = false;
          for (let j = 0; j < pts.length; j++) {
            const p1 = pts[j]; const p2 = pts[(j + 1) % pts.length];
            if (pointToSegment(px, py, p1.x, p1.y, p2.x, p2.y) < Math.max(6, a.width * 2)) { nearEdge = true; break; }
          }
          if (nearEdge) return false;
          let inside = false;
          for (let j = 0; j < pts.length; j++) {
            const p1 = pts[j]; const p2 = pts[(j + 1) % pts.length];
            if ((p1.y > py) !== (p2.y > py) && px < ((p2.x - p1.x) * (py - p1.y)) / (p2.y - p1.y) + p1.x) inside = !inside;
          }
          return !inside;
        }
        if (a.kind === 'sticky') {
          const h = stickyBoxHeight(a.text, a.fontSize);
          return !(px >= a.position.x && px <= a.position.x + STICKY_WIDTH_PT && py <= a.position.y && py >= a.position.y - h);
        }
        if (a.kind === 'signature') {
          return !a.points.some((p) => Math.hypot(p.x - px, p.y - py) < Math.max(6, a.width * 2));
        }
        return true;
      });
      setAnnotations(filtered);
      drawingRef.current = true;
      canvas.setPointerCapture(e.pointerId);
      return;
    }

    // ink tools
    if (t === 'pen' || t === 'highlighter') {
      drawingRef.current = true;
      activeInkRef.current = [{ x: sx, y: sy, pressure: e.pressure || 0.5 }];
      activeInkPdfRef.current = [{ x: px, y: py, pressure: e.pressure || 0.5 }];
      canvas.setPointerCapture(e.pointerId);
      scheduleDraw();
      return;
    }

    // shape tools
    if (t === 'rect' || t === 'ellipse' || t === 'line' || t === 'arrow') {
      drawingRef.current = true;
      activeStartRef.current = { x: px, y: py };
      activeEndRef.current = { x: px, y: py };
      canvas.setPointerCapture(e.pointerId);
      scheduleDraw();
      return;
    }

    // polygon: click to place vertices; click first point, double-click, or Enter finishes
    if (t === 'polygon') {
      const pts = polygonPointsRef.current;
      if (pts.length > 0 && pageForEvent !== polygonPageRef.current) return; // one polygon per page-at-a-time
      if (pts.length === 0) polygonPageRef.current = pageForEvent;
      if (pts.length >= 3) {
        const [fx, fy] = vp.convertToViewportPoint(pts[0].x, pts[0].y);
        if (Math.hypot(fx - sx, fy - sy) < 12) { finishPolygon(); return; }
      }
      const last = pts[pts.length - 1];
      if (last && Math.hypot(last.x - px, last.y - py) * (scaleRef.current || 1) < 4) return; // ignore double-click duplicate
      polygonPointsRef.current = [...pts, { x: px, y: py }];
      polygonCursorRef.current = { x: px, y: py };
      setPolygonActive(true);
      scheduleDraw();
      return;
    }

    // sticky note: click places note and opens the inline editor
    if (t === 'sticky') {
      // Prevent the pointerdown default (focus-to-body) from blurring the editor
      // that mounts during this same event and deleting the empty note instantly.
      e.preventDefault();
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const previousAnnotations = annotations;
      const newAnn: StickyAnn = {
        id,
        pageNumber: pageForEvent,
        kind: 'sticky',
        position: { x: px, y: py },
        text: '',
        color: '#fff59d',
        fontSize: Math.max(10, widthRef.current * 3),
      };
      const seededAnnotations = [...annotations, newAnn];
      commitAnnotations(seededAnnotations, previousAnnotations);
      textEditSnapshotRef.current = seededAnnotations;
      setEditingTextId(id);
      setSelectedId(id);
      return;
    }

    // signature: drag out the placement box first; capture dialog opens on release
    if (t === 'signature') {
      sigPageRef.current = pageForEvent;
      drawingRef.current = true;
      activeStartRef.current = { x: px, y: py };
      activeEndRef.current = { x: px, y: py };
      canvas.setPointerCapture(e.pointerId);
      scheduleDraw();
      return;
    }

    // text
    if (t === 'text') {
      e.preventDefault();
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const previousAnnotations = annotations;
      const newAnn: TextAnn = {
        id,
        pageNumber: pageForEvent,
        kind: 'text',
        position: { x: px, y: py },
        text: '',
        color: colorRef.current,
        fontSize: Math.max(8, widthRef.current * 3),
      };
      const seededAnnotations = [...annotations, newAnn];
      commitAnnotations(seededAnnotations, previousAnnotations);
      textEditSnapshotRef.current = seededAnnotations;
      setEditingTextId(id);
      setSelectedId(id);
      return;
    }
  }, [annotations, commitAnnotations, finishPolygon, hitTest, scheduleDraw]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const anchor = currentAnchorRef.current;
    const canvas = activePageRef.current === anchor ? overlayRef.current : overlay2Ref.current;
    const vp = activePageRef.current === anchor ? viewportRef.current : viewport2Ref.current;
    if (!canvas || !vp) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    if (e.pointerType === 'touch' && touchPointersRef.current.has(e.pointerId)) {
      const tracked = touchPointersRef.current;
      tracked.set(e.pointerId, { x: sx, y: sy });
      if (tracked.size >= 2) {
        const ordered = Array.from(tracked.values());
        const distance = Math.hypot(ordered[1].x - ordered[0].x, ordered[1].y - ordered[0].y);
        if (!pinchDistanceRef.current || !pinchScaleRef.current) {
          pinchDistanceRef.current = distance;
          pinchScaleRef.current = scaleRef.current;
        } else if (pinchDistanceRef.current > 0) {
          const nextScale = pinchScaleRef.current * (distance / pinchDistanceRef.current);
          setScale(Math.min(4, Math.max(0.4, nextScale)));
        }
        isPinchingRef.current = true;
        scheduleDraw();
        return;
      }
    }

    if (panRef.current.active) {
      const scroller = scrollRef.current;
      if (scroller) {
        scroller.scrollLeft = panRef.current.scrollLeft - (e.clientX - panRef.current.startX);
        scroller.scrollTop = panRef.current.scrollTop - (e.clientY - panRef.current.startY);
      }
      return;
    }

    if (toolRef.current === 'polygon' && polygonPointsRef.current.length > 0) {
      const [cpx, cpy] = vp.convertToPdfPoint(sx, sy);
      polygonCursorRef.current = { x: cpx, y: cpy };
      scheduleDraw();
      return;
    }

    if (!drawingRef.current) return;
    const t = toolRef.current;
    const [px, py] = vp.convertToPdfPoint(sx, sy);
    if (t === 'eraser') {
      // remove any ann near
      const filtered = annotations.filter((a) => {
        if (a.pageNumber !== activePageRef.current) return true;
        // reuse hit prox
        if (a.kind === 'ink') {
          return !a.points.some((p) => Math.hypot(p.x - px, p.y - py) < Math.max(6, a.width * 2));
        }
        if (a.kind === 'rect' || a.kind === 'ellipse') {
          const [x, y, w, h] = a.bbox;
          return !(px >= Math.min(x, x + w) && px <= Math.max(x, x + w) && py >= Math.min(y, y + h) && py <= Math.max(y, y + h));
        }
        if (a.kind === 'line' || a.kind === 'arrow') {
          return pointToSegment(px, py, a.start.x, a.start.y, a.end.x, a.end.y) > Math.max(6, a.width * 2);
        }
        if (a.kind === 'text') {
          const tw = a.text.length * (a.fontSize * 0.6);
          return !(px >= a.position.x && px <= a.position.x + tw && py >= a.position.y - a.fontSize && py <= a.position.y);
        }
        if (a.kind === 'polygon') {
          const pts = a.points;
          let nearEdge = false;
          for (let j = 0; j < pts.length; j++) {
            const p1 = pts[j]; const p2 = pts[(j + 1) % pts.length];
            if (pointToSegment(px, py, p1.x, p1.y, p2.x, p2.y) < Math.max(6, a.width * 2)) { nearEdge = true; break; }
          }
          if (nearEdge) return false;
          let inside = false;
          for (let j = 0; j < pts.length; j++) {
            const p1 = pts[j]; const p2 = pts[(j + 1) % pts.length];
            if ((p1.y > py) !== (p2.y > py) && px < ((p2.x - p1.x) * (py - p1.y)) / (p2.y - p1.y) + p1.x) inside = !inside;
          }
          return !inside;
        }
        if (a.kind === 'sticky') {
          const h = stickyBoxHeight(a.text, a.fontSize);
          return !(px >= a.position.x && px <= a.position.x + STICKY_WIDTH_PT && py <= a.position.y && py >= a.position.y - h);
        }
        if (a.kind === 'signature') {
          return !a.points.some((p) => Math.hypot(p.x - px, p.y - py) < Math.max(6, a.width * 2));
        }
        return true;
      });
      setAnnotations(filtered);
      return;
    }

    // select drag
    if (t === 'select') {
      if (dragModeRef.current === 'none' || !dragOrigAnnRef.current || !dragStartPdfRef.current) return;
      const dx = px - dragStartPdfRef.current.x;
      const dy = py - dragStartPdfRef.current.y;
      const orig = dragOrigAnnRef.current as PdfAnnotation;
      const next = annotations.map((a) => {
        if (a.id !== orig.id) return a;
        if (a.kind === 'ink') {
          return { ...a, points: (orig as InkAnn).points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })) };
        }
        if (a.kind === 'rect' || a.kind === 'ellipse') {
          const o = orig as ShapeAnn;
          if (dragModeRef.current === 'resize') {
            // adjust bbox based on handle; approximate: scale width/height by delta? simpler resize corner only
            const newW = Math.max(2, o.bbox[2] + dx);
            const newH = Math.max(2, o.bbox[3] + dy);
            return { ...a, bbox: [o.bbox[0], o.bbox[1], newW, newH] as [number, number, number, number] };
          }
          return { ...a, bbox: [o.bbox[0] + dx, o.bbox[1] + dy, o.bbox[2], o.bbox[3]] as [number, number, number, number] };
        }
        if (a.kind === 'line' || a.kind === 'arrow') {
          const o = orig as LineAnn;
          return { ...a, start: { x: o.start.x + dx, y: o.start.y + dy }, end: { x: o.end.x + dx, y: o.end.y + dy } };
        }
        if (a.kind === 'text') {
          const o = orig as TextAnn;
          return { ...a, position: { x: o.position.x + dx, y: o.position.y + dy } };
        }
        if (a.kind === 'polygon') {
          const o = orig as PolygonAnn;
          return { ...a, points: o.points.map((p) => ({ x: p.x + dx, y: p.y + dy })) };
        }
        if (a.kind === 'sticky') {
          const o = orig as StickyAnn;
          return { ...a, position: { x: o.position.x + dx, y: o.position.y + dy } };
        }
        if (a.kind === 'signature') {
          const o = orig as SignatureAnn;
          if (dragModeRef.current === 'resize' && o.points.length > 0) {
            const xs = o.points.map((p) => p.x); const ys = o.points.map((p) => p.y);
            const minX = Math.min(...xs); const minY = Math.min(...ys);
            const origW = Math.max(1, Math.max(...xs) - minX);
            const origH = Math.max(1, Math.max(...ys) - minY);
            const scaleX = Math.max(0.2, (origW + dx) / origW);
            const scaleY = Math.max(0.2, (origH + dy) / origH);
            return {
              ...a,
              points: o.points.map((p) => ({
                ...p,
                x: minX + (p.x - minX) * scaleX,
                y: minY + (p.y - minY) * scaleY,
              })),
            };
          }
          return { ...a, points: o.points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })) };
        }
        return a;
      });
      setAnnotations(next);
      return;
    }

    // ink
    if (t === 'pen' || t === 'highlighter') {
      const evs = (e.nativeEvent as unknown as { getCoalescedEvents?: () => PointerEvent[] }).getCoalescedEvents?.() ?? [e.nativeEvent];
      for (const ev of evs) {
        const rx = (ev as PointerEvent).clientX - rect.left;
        const ry = (ev as PointerEvent).clientY - rect.top;
        const [ppx, ppy] = vp.convertToPdfPoint(rx, ry);
        activeInkRef.current.push({ x: rx, y: ry, pressure: (ev as PointerEvent).pressure || 0.5 });
        activeInkPdfRef.current.push({ x: ppx, y: ppy, pressure: (ev as PointerEvent).pressure || 0.5 });
      }
      scheduleDraw();
      return;
    }

    // shape (and signature placement box)
    if (t === 'rect' || t === 'ellipse' || t === 'line' || t === 'arrow' || t === 'signature') {
      activeEndRef.current = { x: px, y: py };
      scheduleDraw();
      return;
    }
  }, [annotations, scheduleDraw]);

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const anchor = currentAnchorRef.current;
    const canvas = activePageRef.current === anchor ? overlayRef.current : overlay2Ref.current;
    const wasTouch = touchPointersRef.current.delete(e.pointerId);
    if (touchPointersRef.current.size < 2) {
      pinchDistanceRef.current = null;
      pinchScaleRef.current = null;
    }
    if (panRef.current.active) {
      panRef.current.active = false;
      try { canvas?.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      return;
    }
    if (wasTouch && isPinchingRef.current) {
      isPinchingRef.current = false;
      try { canvas?.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      scheduleDraw();
      return;
    }
    if (!canvas || !drawingRef.current) {
      // select drag finalize
      if (toolRef.current === 'select' && dragModeRef.current !== 'none') {
        const orig = dragOrigAnnRef.current;
        dragModeRef.current = 'none';
        if (orig) commitAnnotations(annotations, dragSnapshotRef.current ?? annotations);
        dragSnapshotRef.current = null;
        return;
      }
      return;
    }
    drawingRef.current = false;
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) { void err; }
    const t = toolRef.current;

    if (t === 'eraser') {
      commitAnnotations(annotations, dragSnapshotRef.current ?? annotations);
      dragSnapshotRef.current = null;
      return;
    }

    if (t === 'pen' || t === 'highlighter') {
      if (activeInkPdfRef.current.length < 2) {
        activeInkRef.current = [];
        activeInkPdfRef.current = [];
        renderOverlayNow();
        return;
      }
      const ann: InkAnn = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        pageNumber: activePageRef.current,
        kind: 'ink',
        tool: t === 'highlighter' ? 'highlighter' : 'pen',
        color: t === 'highlighter' ? highlightColorRef.current : colorRef.current,
        width: (t === 'highlighter' ? widthRef.current * 4 : widthRef.current) / (scaleRef.current || 1),
        opacity: t === 'highlighter' ? 0.35 : 1,
        points: activeInkPdfRef.current.map((p) => ({ x: p.x, y: p.y, pressure: p.pressure })),
      };
      const strokePage = activePageRef.current;
      const pdfPoints = activeInkPdfRef.current.map((p) => ({ x: p.x, y: p.y, pressure: p.pressure }));
      const screenPoints = activeInkRef.current.map((p) => ({ x: p.x, y: p.y, pressure: p.pressure }));
      commitAnnotations([...annotations, ann]);
      activeInkRef.current = [];
      activeInkPdfRef.current = [];
      scheduleDraw();
      if (ocrEnabled && t === 'pen' && screenPoints.length > 3) {
        void (async () => {
          try {
            const xs = screenPoints.map((p) => p.x);
            const ys = screenPoints.map((p) => p.y);
            const minX = Math.min(...xs);
            const maxX = Math.max(...xs);
            const minY = Math.min(...ys);
            const maxY = Math.max(...ys);
            const pad = 12;
            const w = Math.max(8, Math.ceil(maxX - minX + pad * 2));
            const h = Math.max(8, Math.ceil(maxY - minY + pad * 2));
            const c = document.createElement('canvas');
            c.width = w;
            c.height = h;
            const cx = c.getContext('2d')!;
            cx.fillStyle = '#ffffff';
            cx.fillRect(0, 0, w, h);
            cx.strokeStyle = '#000000';
            cx.lineWidth = Math.max(2, widthRef.current);
            cx.lineCap = 'round';
            cx.lineJoin = 'round';
            cx.beginPath();
            screenPoints.forEach((p, i) => {
              const x = p.x - minX + pad;
              const y = p.y - minY + pad;
              if (i === 0) cx.moveTo(x, y);
              else cx.lineTo(x, y);
            });
            cx.stroke();
            const { default: Tesseract } = await import('tesseract.js');
            const result = await Tesseract.recognize(c, 'eng');
            const text = (result.data.text || '').trim().replace(/\s+/g, ' ');
            if (text && pdfPoints.length > 0) {
              const textAnn: PdfAnnotation = {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                pageNumber: strokePage,
                kind: 'text',
                position: { x: pdfPoints[0].x, y: pdfPoints[0].y },
                text,
                color: '#111111',
                fontSize: Math.max(8, widthRef.current * 3),
              };
              if (visiblePagesFor(currentAnchorRef.current, numPagesRef.current).includes(strokePage)) {
                // Stroke page still visible: append to current state (persist effect syncs map + DB).
                setAnnotations((prev) => [...prev, textAnn]);
              } else {
                // User navigated away during recognition: file the OCR text under its own
                // page's list without touching the now-current view (saved to DB
                // on the next annotations change).
                const map = annotationsByPageRef.current;
                map.set(strokePage, [...(map.get(strokePage) || []), textAnn]);
              }
            }
          } catch (err) {
            console.warn('OCR failed', err);
          }
        })();
      }
      return;
    }

    if (t === 'signature') {
      const s = activeStartRef.current;
      const en = activeEndRef.current;
      activeStartRef.current = null;
      activeEndRef.current = null;
      scheduleDraw();
      if (s && en) {
        const w = Math.abs(en.x - s.x);
        const h = Math.abs(en.y - s.y);
        if (w > 10 && h > 10) {
          sigBoxRef.current = { x: Math.min(s.x, en.x), y: Math.min(s.y, en.y), w, h };
          sigPointsRef.current = [];
          sigDrawingRef.current = false;
          setSigHasInk(false);
          setSigAnchor({ x: Math.min(s.x, en.x), y: Math.max(s.y, en.y) });
        }
      }
      return;
    }

    if (t === 'rect' || t === 'ellipse' || t === 'line' || t === 'arrow') {
      const s = activeStartRef.current;
      const en = activeEndRef.current;
      if (s && en) {
        let newAnn: PdfAnnotation;
        if (t === 'rect' || t === 'ellipse') {
          const x = Math.min(s.x, en.x);
          const y = Math.min(s.y, en.y);
          const w = Math.abs(en.x - s.x);
          const h = Math.abs(en.y - s.y);
          if (w > 1 && h > 1) {
            newAnn = {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              pageNumber: activePageRef.current,
              kind: t,
              bbox: [x, y, w, h],
              strokeColor: colorRef.current,
              fillColor: null,
              width: widthRef.current / (scaleRef.current || 1),
              opacity: 1,
            } as ShapeAnn;
            commitAnnotations([...annotations, newAnn]);
          }
        } else {
          if (Math.hypot(en.x - s.x, en.y - s.y) > 2) {
            newAnn = {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              pageNumber: activePageRef.current,
              kind: t,
              start: { x: s.x, y: s.y },
              end: { x: en.x, y: en.y },
              color: colorRef.current,
              width: widthRef.current / (scaleRef.current || 1),
              opacity: 1,
            } as LineAnn;
            commitAnnotations([...annotations, newAnn]);
          }
        }
      }
      activeStartRef.current = null;
      activeEndRef.current = null;
      scheduleDraw();
      return;
    }

    if (t === 'select' && dragModeRef.current !== 'none') {
      const orig = dragOrigAnnRef.current;
      if (orig) commitAnnotations(annotations, dragSnapshotRef.current ?? annotations);
      dragSnapshotRef.current = null;
      dragModeRef.current = 'none';
      return;
    }
  }, [annotations, commitAnnotations, ocrEnabled, renderOverlayNow, scheduleDraw, visiblePagesFor]);

  // keyboard delete
  const wheelPageTurnAtRef = useRef(0);
  const handleWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    if (!pdfDoc) return;
    // Ctrl/Cmd + wheel zooms; plain wheel pans (native scroll), and extra
    // scrolls at the edge turn to the previous/next page.
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      setScale((s) => Math.min(4, Math.max(0.4, +(s * factor).toFixed(2))));
      return;
    }
    const scroller = scrollRef.current;
    if (!scroller) return;
    const now = Date.now();
    if (now - wheelPageTurnAtRef.current < 400) return;
    const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;
    const atTop = scroller.scrollTop <= 0;
    if (e.deltaY > 0 && atBottom) {
      wheelPageTurnAtRef.current = now;
      goNext();
    } else if (e.deltaY < 0 && atTop) {
      wheelPageTurnAtRef.current = now;
      goPrev();
    }
    // otherwise: let the container scroll natively
  }, [pdfDoc, goNext, goPrev]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === 'f') {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }
      if (isEditableTarget(e.target)) return;

      if ((e.ctrlKey || e.metaKey) && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo(); else undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (key === '/' || key === '?')) {
        e.preventDefault();
        setShortcutsOpen(true);
        return;
      }
      if (e.key === 'F1' || e.key === '?') {
        e.preventDefault();
        setShortcutsOpen(true);
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (polygonPointsRef.current.length > 0 && (e.key === 'Enter' || e.key === 'Escape')) {
        e.preventDefault();
        if (e.key === 'Enter') finishPolygon();
        else { cancelPolygon(); scheduleDraw(); }
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); goNext(); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); goPrev(); }
      else if (e.key === 'Home') { e.preventDefault(); setPageNumber(1); }
      else if (e.key === 'End') { e.preventDefault(); setPageNumber(Math.max(1, numPages)); }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomIn(); }
      else if (e.key === '-') { e.preventDefault(); zoomOut(); }
      else if (e.key === '0') { e.preventDefault(); setScale(1); }
      else if (e.key === ' ') {
        if (toolBeforeSpaceRef.current === null) {
          e.preventDefault();
          toolBeforeSpaceRef.current = toolRef.current;
          setTool('pan');
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedId) {
          e.preventDefault();
          commitAnnotations(annotations.filter((a) => a.id !== selectedId), annotations);
          setSelectedId(null);
        }
      } else if (key >= '1' && key <= '8') {
        const idx = Number(key) - 1;
        if (toolRef.current === 'highlighter') {
          const c = tokens.toolColor.highlightSwatches[idx];
          if (c) setHighlightColor(c);
        } else {
          const c = tokens.toolColor.swatches[idx];
          if (c) setColor(c);
        }
      } else if (key === 'b') {
        setSpread((s) => !s);
      } else if (key === 'f') {
        if (e.shiftKey) fitHeight(); else fitWidth();
      } else if (key === 'i') {
        const inkButton = document.querySelector<HTMLElement>('[aria-label="Ink style"]');
        if (inkButton) setMenuAnchor({ key: 'ink', el: inkButton });
      } else if (TOOL_BY_KEY[key]) {
        setTool(TOOL_BY_KEY[key]);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ' && toolBeforeSpaceRef.current !== null) {
        setTool(toolBeforeSpaceRef.current);
        toolBeforeSpaceRef.current = null;
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [annotations, cancelPolygon, commitAnnotations, fitHeight, finishPolygon, fitWidth, goNext, goPrev, numPages, scheduleDraw, selectedId, undo, redo, zoomIn, zoomOut]);

  // selection change tracking for move finalize
  useEffect(() => {
    // store snapshot when starting select drag is handled in pointerdown; ensure dragSnapshotRef set
  }, [selectedId]);

  const getAllAnnotations = useCallback((): PdfAnnotation[] => {
    const map = annotationsByPageRef.current;
    flushVisibleToMap(annotations);
    const all: PdfAnnotation[] = [];
    map.forEach((arr) => all.push(...arr));
    return all;
  }, [annotations, flushVisibleToMap]);

  const handleSaveSidecar = useCallback(async () => {
    setExporting(true);
    try {
      const arr = getAllAnnotations();
      const json = JSON.stringify({ version: 1, document: fileName, annotations: arr }, null, 2);
      const path = await pickSavePath(`${fileName}.annotations.json`);
      if (path) await saveTextFile(path, json);
    } catch (e) {
      alert(String(e));
    } finally {
      setExporting(false);
    }
  }, [fileName, getAllAnnotations]);

  const handleLoadSidecar = useCallback(async () => {
    setExporting(true);
    try {
      const payload = await pickJsonFile();
      if (!payload) return;
      const text = atob(payload.data_base64);
      const data = JSON.parse(text);
      const arr: PdfAnnotation[] = Array.isArray(data) ? data : (data.annotations || []);
      const map = new Map<number, PdfAnnotation[]>();
      for (const a of arr) {
        const list = map.get(a.pageNumber) || [];
        list.push(a);
        map.set(a.pageNumber, list);
      }
      annotationsByPageRef.current = map;
      setAnnotations(map.get(pageNumber) || []);
      historyPastRef.current = [];
      historyFutureRef.current = [];
    } catch (e) {
      alert(String(e));
    } finally {
      setExporting(false);
    }
  }, [pageNumber]);

  const handleExportPng = useCallback(async () => {
    if (!pdfDoc) return;
    setExporting(true);
    try {
      const anns = annotationsByPageRef.current.get(pageNumber) || [];
      const base64 = await exportLib.exportPagePngBase64(pdfDoc, pageNumber, 2, anns);
      const path = await pickSavePath(`${fileName}-page${pageNumber}.png`);
      if (path) await saveBinaryFile(path, base64);
    } catch (e) {
      alert(String(e));
    } finally {
      setExporting(false);
    }
  }, [pdfDoc, pageNumber, fileName]);

  const handleExportJpeg = useCallback(async () => {
    if (!pdfDoc) return;
    setExporting(true);
    try {
      const anns = annotationsByPageRef.current.get(pageNumber) || [];
      const base64 = await exportLib.exportPageJpegBase64(pdfDoc, pageNumber, 2, anns);
      const path = await pickSavePath(`${fileName}-page${pageNumber}.jpg`);
      if (path) await saveBinaryFile(path, base64);
    } catch (e) {
      alert(String(e));
    } finally {
      setExporting(false);
    }
  }, [pdfDoc, pageNumber, fileName]);

  const handleExportVectorPdf = useCallback(async () => {
    if (!pdfDoc) return;
    setExporting(true);
    try {
      const base64 = await exportLib.exportEmbeddedPdfBase64(fileUrl, annotationsByPageRef.current);
      const path = await pickSavePath(`${fileName}.annotated.vector.pdf`);
      if (path) await saveBinaryFile(path, base64);
    } catch (e) {
      alert(String(e));
    } finally {
      setExporting(false);
    }
  }, [fileUrl, pdfDoc, fileName]);

  const handleExportPdf = useCallback(async () => {
    if (!pdfDoc) return;
    setExporting(true);
    try {
      const base64 = await exportLib.exportFlattenedPdfBase64(pdfDoc, annotationsByPageRef.current, 2);
      const path = await pickSavePath(`${fileName}.annotated.pdf`);
      if (path) await saveBinaryFile(path, base64);
    } catch (e) {
      alert(String(e));
    } finally {
      setExporting(false);
    }
  }, [pdfDoc, fileName]);

  const handleExportMarkdown = useCallback(async () => {
    setExporting(true);
    try {
      const map = annotationsByPageRef.current;
      flushVisibleToMap(annotations);
      const pages = Array.from(map.keys()).sort((a, b) => a - b);
      const lines: string[] = [`# DocInk Annotations`, ``, `Document: ${fileName}`, ``];
      for (const pg of pages) {
        const anns = map.get(pg) || [];
        if (anns.length === 0) continue;
        lines.push(`## Page ${pg}`, ``);
        for (const a of anns) {
          if (a.kind === 'text') lines.push(`- (text) "${a.text}" @ (${a.position.x.toFixed(1)},${a.position.y.toFixed(1)})`);
          else if (a.kind === 'sticky') lines.push(`- (sticky) "${a.text.replace(/\n/g, ' ')}" @ (${a.position.x.toFixed(1)},${a.position.y.toFixed(1)})`);
          else if (a.kind === 'ink') lines.push(`- (ink, ${a.tool}) ${a.points.length} pts`);
          else if (a.kind === 'signature') lines.push(`- (signature) ${a.points.length} pts`);
          else if (a.kind === 'polygon') lines.push(`- (polygon) ${a.points.length} vertices`);
          else lines.push(`- (${a.kind})`);
        }
        lines.push('');
      }
      const path = await pickSavePath(`${fileName}.annotations.md`);
      if (path) await saveTextFile(path, lines.join('\n'));
    } catch (e) {
      alert(String(e));
    } finally {
      setExporting(false);
    }
  }, [fileName, annotations, flushVisibleToMap]);

  const handleSaveSnapshot = useCallback(() => {
    const arr = getAllAnnotations();
    const snap: VersionSnapshot = {
      id: `${Date.now()}`,
      createdAt: new Date().toISOString(),
      annotations: JSON.parse(JSON.stringify(arr)),
    };
    setVersions((v) => [...v, snap].slice(-20));
  }, [getAllAnnotations]);

  const handleRestoreSnapshot = useCallback((snap: VersionSnapshot) => {
    const map = new Map<number, PdfAnnotation[]>();
    for (const a of snap.annotations) {
      const list = map.get(a.pageNumber) || [];
      list.push(a);
      map.set(a.pageNumber, list);
    }
    annotationsByPageRef.current = map;
    setAnnotations(map.get(pageNumber) || []);
    historyPastRef.current = [];
    historyFutureRef.current = [];
  }, [pageNumber]);

  const handleDeleteVersions = useCallback(() => setVersions([]), []);

  const selectedAnn = annotations.find((a) => a.id === selectedId) || null;


  useEffect(() => {
    if (!documentPath) return;
    void (async () => {
      try {
        const key = documentKey(documentPath);
        if (dbLib.isTauri()) {
          let snaps = await dbLib.loadSnapshots(key);
          if (!snaps || snaps.length === 0) snaps = await dbLib.loadSnapshots(documentPath);
          if (snaps && snaps.length > 0) {
            const converted = snaps.map((s) => ({
              id: s.id,
              createdAt: s.createdAt,
              annotations: s.annotations.map((a) => {
                try { const p = JSON.parse(a.data) as PdfAnnotation; return { ...p, id: a.id, pageNumber: a.pageNumber, kind: a.kind as PdfAnnotation['kind'] }; }
                catch { return null; }
              }).filter(Boolean) as PdfAnnotation[],
            }));
            setVersions(converted);
            return;
          }
        }
        const raw =
          localStorage.getItem(`docink.versions.${key}`) ??
          localStorage.getItem(`docink.versions.${documentPath}`);
        if (raw) setVersions(JSON.parse(raw));
      } catch { /* ignore */ }
    })();
  }, [documentPath]);

  useEffect(() => {
    if (!documentPath) return;
    const key = documentKey(documentPath);
    try { localStorage.setItem(`docink.versions.${key}`, JSON.stringify(versions)); } catch { /* ignore */ }
    if (dbLib.isTauri()) {
      // Best-effort sync latest snapshots
      for (const v of versions) {
        void dbLib.saveSnapshot({
          id: v.id,
          documentId: key,
          createdAt: v.createdAt,
          annotations: v.annotations.map((a) => ({ id: a.id, pageNumber: a.pageNumber, kind: a.kind, data: JSON.stringify(a) })),
        });
      }
    }
  }, [versions, documentPath]);

  // Inline text editing helpers
  const editingTextAnn = editingTextId ? annotations.find((a) => a.id === editingTextId && (a.kind === 'text' || a.kind === 'sticky')) as EditableTextAnn : null;

  const clearTextEditTimer = useCallback(() => {
    if (textEditTimerRef.current !== null) {
      window.clearTimeout(textEditTimerRef.current);
      textEditTimerRef.current = null;
    }
  }, []);

  // Commit one undo step per typing burst instead of one per keystroke or per text box.
  const commitTextEditNow = useCallback(() => {
    if (!editingTextId) return;
    const snapshot = textEditSnapshotRef.current;
    if (!snapshot) return;
    const current = annotationsRef.current;
    const beforeAnn = snapshot.find((a) => a.id === editingTextId) as EditableTextAnn | undefined;
    const afterAnn = current.find((a) => a.id === editingTextId) as EditableTextAnn | undefined;
    if (beforeAnn && afterAnn && beforeAnn.kind === afterAnn.kind && beforeAnn.text === afterAnn.text) return;
    commitAnnotations(current, snapshot);
    textEditSnapshotRef.current = current;
  }, [commitAnnotations, editingTextId]);

  const scheduleTextEditCommit = useCallback(() => {
    clearTextEditTimer();
    textEditTimerRef.current = window.setTimeout(() => {
      textEditTimerRef.current = null;
      commitTextEditNow();
    }, 600);
  }, [clearTextEditTimer, commitTextEditNow]);

  useEffect(() => () => clearTextEditTimer(), [clearTextEditTimer]);

  const finishTextEditing = useCallback(() => {
    if (!editingTextId) return;
    clearTextEditTimer();
    const current = annotationsRef.current;
    const currentAnn = current.find((a) => a.id === editingTextId && (a.kind === 'text' || a.kind === 'sticky')) as EditableTextAnn | undefined;
    const isEmpty = !currentAnn || !currentAnn.text.trim();
    const snapshot = textEditSnapshotRef.current;
    if (isEmpty) {
      const prior = current.filter((a) => a.id !== editingTextId);
      if (snapshot) commitAnnotations(prior, snapshot);
      else setAnnotations(prior);
      textEditSnapshotRef.current = null;
      setEditingTextId(null);
      return;
    }
    commitTextEditNow();
    textEditSnapshotRef.current = null;
    setEditingTextId(null);
  }, [clearTextEditTimer, commitAnnotations, commitTextEditNow, editingTextId]);

  const cancelTextEditing = useCallback(() => {
    if (!editingTextId) return;
    clearTextEditTimer();
    const snapshot = textEditSnapshotRef.current;
    const annotationsBefore = snapshot?.filter((a) => a.id !== editingTextId) ?? annotationsRef.current;
    setAnnotations(annotationsBefore);
    textEditSnapshotRef.current = null;
    setEditingTextId(null);
  }, [clearTextEditTimer, editingTextId]);

  // Re-focus after mount: the creating pointerdown's default focus behavior can
  // otherwise blur the just-mounted textarea (autoFocus alone races it).
  useEffect(() => {
    if (editingTextId) textareaRef.current?.focus();
  }, [editingTextId]);

  // Inline text/sticky editor, rendered inside the page box it belongs to.
  const renderTextEditor = (forPage: number, vpRef: typeof viewportRef) => {
    if (!editingTextAnn || editingTextAnn.pageNumber !== forPage || !vpRef.current) return null;
    const vp = vpRef.current;
    const [sx, sy] = vp.convertToViewportPoint(editingTextAnn.position.x, editingTextAnn.position.y);
    // Canvas text is drawn with its baseline at position.y (glyphs above it), so for
    // plain text the editor box must start about one line above sy to align while typing.
    // Sticky positions are already the box's top-left corner.
    const editorTop = editingTextAnn.kind === 'sticky'
      ? sy
      : sy - editingTextAnn.fontSize * renderScale * 0.85 - 2;
    return (
      <textarea
        ref={textareaRef}
        autoFocus
        spellCheck={false}
        value={editingTextAnn.text}
        onChange={(event) => {
          const value = event.target.value;
          const next = annotationsRef.current.map((ann) =>
            ann.id === editingTextId ? ({ ...ann, text: value } as PdfAnnotation) : ann,
          );
          annotationsRef.current = next;
          setAnnotations(next);
          scheduleTextEditCommit();
        }}
        onBlur={finishTextEditing}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.currentTarget.blur();
            cancelTextEditing();
          } else if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            finishTextEditing();
          }
        }}
        style={{
          position: 'absolute',
          left: sx,
          top: editorTop,
          width: editingTextAnn.kind === 'sticky' ? 'min(300px, 100%)' : 'min(360px, 100%)',
          minHeight: 24,
          border: `1px solid ${tokens.color.brand500}`,
          borderRadius: tokens.radius.sm,
          padding: 2,
          background: editingTextAnn.kind === 'sticky' ? editingTextAnn.color : `${tokens.color.paper}e6`,
          color: editingTextAnn.kind === 'sticky' ? '#1a1a1a' : tokens.color.ink950,
          fontSize: editingTextAnn.fontSize * renderScale,
          lineHeight: 1.25,
          fontFamily: tokens.font.family,
          boxShadow: tokens.shadow.raised,
          resize: 'none',
          overflow: 'hidden',
          zIndex: 5,
        }}
      />
    );
  };

  // properties helpers
  const updateSelected = (patch: Partial<PdfAnnotation>) => {
    if (!selectedId) return;
    const next = annotations.map((a) => (a.id === selectedId ? ({ ...a, ...patch } as PdfAnnotation) : a));
    commitAnnotations(next, annotations);
  };

  // eraser snapshot handling: set snapshot at pointer down already for eraser? We set dragSnapshotRef (annotations) in pointerdown for eraser.
  // ensure pointerdown eraser sets snapshot
  useEffect(() => { /* noop */ }, []);

  return (
    <Box sx={{ display: 'flex', height: '100%' }}>
      <Box
        sx={{
          width: tokens.size.thumbRail,
          flexShrink: 0,
          borderRight: `1px solid ${tokens.color.divider}`,
          backgroundColor: tokens.color.paper,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Box sx={{ px: 1.5, py: 1.25, borderBottom: `1px solid ${tokens.color.divider}` }}>
          <Typography variant="subtitle2" color="text.secondary">Pages</Typography>
          <Tooltip title={fileName}>
            <Typography variant="caption" color="text.disabled" noWrap sx={{ display: 'block' }}>
              {fileName}
            </Typography>
          </Tooltip>
        </Box>
        <Box sx={{ flex: 1, overflowY: 'auto', p: 0.75, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
          {pdfDoc && <Thumbnails pdfDoc={pdfDoc} currentPage={pageNumber} onSelect={setPageNumber} />}
        </Box>
        <Box
          sx={{
            px: 1.25,
            py: 1,
            borderTop: `1px solid ${tokens.color.divider}`,
            display: 'flex',
            alignItems: 'center',
            gap: 0.75,
          }}
        >
          <Box sx={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: tokens.color.green500 }} />
          <Typography variant="caption" color="text.disabled">Autosaved locally</Typography>
        </Box>
      </Box>

      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <Box
          sx={{
            height: tokens.size.toolbar,
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
            px: 1,
            borderBottom: `1px solid ${tokens.color.divider}`,
            backgroundColor: tokens.color.paper,
            overflowX: 'auto',
            scrollbarWidth: 'none',
            '&::-webkit-scrollbar': { display: 'none' },
          }}
        >
          <ToolButton label="Previous page" shortcut="PageUp" onClick={() => goPrev()} disabled={pageNumber <= 1}>
            <KeyboardArrowLeftRounded fontSize="small" />
          </ToolButton>

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              border: `1px solid ${tokens.color.divider}`,
              borderRadius: tokens.radius.md,
              flexShrink: 0,
              height: 30,
              px: 0.75,
              backgroundColor: tokens.color.paper,
              gap: 0.25,
            }}
          >
            <InputBase
              type="number"
              aria-label="Page number"
              value={pageNumber}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (v >= 1 && v <= numPages) setPageNumber(v);
              }}
              sx={{
                width: 34,
                '& input': { p: 0, textAlign: 'center', fontSize: 13, fontWeight: 600 },
              }}
              inputProps={{ min: 1, max: numPages || 1 }}
            />
            <Typography variant="caption" color="text.disabled" sx={{ mr: 0.5 }}>
              / {numPages}
            </Typography>
          </Box>

          <ToolButton label="Next page" shortcut="PageDown" onClick={() => goNext()} disabled={pageNumber >= numPages}>
            <KeyboardArrowRightRounded fontSize="small" />
          </ToolButton>

          <ToolButton
            label={spread ? 'Single-page view' : 'Two-page view'}
            shortcut="B"
            active={spread}
            disabled={numPages < 2}
            onClick={() => setSpread((s) => !s)}
          >
            <MenuBookRounded fontSize="small" />
          </ToolButton>

          <ToolButton
            label="Search document"
            shortcut="Ctrl+F"
            active={searchOpen}
            disabled={!pdfDoc}
            onClick={() => setSearchOpen((v) => !v)}
          >
            <SearchRounded fontSize="small" />
          </ToolButton>

          <ToolbarDivider />

          <ToolButton label="Zoom out" onClick={() => zoomOut()}>
            <RemoveRounded fontSize="small" />
          </ToolButton>
          <Button
            variant="text"
            onClick={() => setScale(1)}
            sx={{ minWidth: 52, fontWeight: 600, color: 'text.secondary' }}
          >
            {Math.round(scale * 100)}%
          </Button>
          <ToolButton label="Zoom in" onClick={() => zoomIn()}>
            <AddRounded fontSize="small" />
          </ToolButton>
          <ToolButton label="Fit width" shortcut="F" onClick={() => fitWidth()} disabled={!pdfDoc}>
            <SwapHorizRounded fontSize="small" />
          </ToolButton>
          <ToolButton label="Fit height" shortcut="Shift+F" onClick={() => fitHeight()} disabled={!pdfDoc}>
            <SwapVertRounded fontSize="small" />
          </ToolButton>

          <ToolbarDivider />

          {TOOL_DEFS.map((d) => (
            <ToolButton
              key={d.tool}
              label={d.label}
              shortcut={d.shortcut}
              active={tool === d.tool}
              onClick={() => setTool(d.tool)}
            >
              {d.icon}
            </ToolButton>
          ))}

          <ToolButton
            label="Shape tools"
            shortcut="R/O/L/A"
            active={SHAPE_DEFS.some((d) => d.tool === tool)}
            onClick={openMenu('shapes')}
          >
            {SHAPE_DEFS.find((d) => d.tool === tool)?.icon ?? <InterestsRounded fontSize="small" />}
          </ToolButton>

          <ToolbarDivider />

          <ToolButton label="Ink style" shortcut="I" onClick={openMenu('ink')}>
            <PaletteRounded fontSize="small" />
          </ToolButton>

          <ToolButton
            label="OCR handwriting"
            active={ocrEnabled}
            onClick={() => setOcrEnabled((v) => !v)}
          >
            <DocumentScannerRounded fontSize="small" />
          </ToolButton>

          <ToolbarDivider />

          {/* Quick preset colors: highlight presets while the highlighter is active, pen presets otherwise. */}
          {tool === 'highlighter'
            ? tokens.toolColor.highlightSwatches.map((c: string) => (
                <Swatch key={c} color={c} selected={highlightColor === c} label={`Highlighter color ${c}`} onClick={() => setHighlightColor(c)} />
              ))
            : tokens.toolColor.swatches.map((c: string) => (
                <Swatch key={c} color={c} selected={color === c} label={`Pen color ${c}`} onClick={() => setColor(c)} />
              ))}

          <ToolbarDivider />

          {!compact && (
            <>
              <ToolButton label="Undo" shortcut="Ctrl+Z" onClick={() => undo()} disabled={historyPastRef.current.length === 0}>
                <UndoRounded fontSize="small" />
              </ToolButton>
              <ToolButton label="Redo" shortcut="Ctrl+Shift+Z" onClick={() => redo()} disabled={historyFutureRef.current.length === 0}>
                <RedoRounded fontSize="small" />
              </ToolButton>
              <ToolButton label="Keyboard shortcuts" shortcut="?" onClick={() => setShortcutsOpen(true)}>
                <HelpOutlineRounded fontSize="small" />
              </ToolButton>
            </>
          )}

          {compact && (
            <ToolButton label="More actions" onClick={openMenu('more')} active={menuAnchor?.key === 'more'}>
              <MoreHorizRounded fontSize="small" />
            </ToolButton>
          )}

          <ToolbarSpacer />

          {!compact && (
            <ToolButton
              label="Snapshots"
              onClick={openMenu('snapshots')}
              active={versions.length > 0}
            >
              <CameraAltRounded fontSize="small" />
            </ToolButton>
          )}
          {!compact && versions.length > 0 && (
            <Chip
              size="small"
              label={versions.length}
            />
          )}

          <Button
            variant="contained"
            startIcon={<FileDownloadRounded fontSize="small" />}
            endIcon={<MoreVertRounded fontSize="small" aria-hidden />}
            onClick={openMenu('export')}
            sx={{ ml: 0.5, px: 1.25 }}
          >
            Export
          </Button>

          {exporting && (
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', ml: 0.5 }}>
              <CircularProgress size={14} thickness={5} />
              <Typography variant="caption" color="text.secondary">Working…</Typography>
            </Stack>
          )}
        </Box>

        {searchOpen && (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
              minHeight: 44,
              px: 1.5,
              borderBottom: `1px solid ${tokens.color.divider}`,
              backgroundColor: tokens.color.paper,
            }}
          >
            <SearchRounded fontSize="small" sx={{ color: 'text.secondary', flexShrink: 0 }} />
            <InputBase
              autoFocus
              aria-label="Search document"
              placeholder="Search in document"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (searchQuery.trim() !== lastScannedQueryRef.current) void runSearch(searchQuery);
                  else goToMatch(matchIndex + (e.shiftKey ? -1 : 1));
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  setSearchOpen(false);
                  setSearchMatches([]);
                }
              }}
              sx={{ flex: 1, fontSize: 14, '& input': { py: 0.5 } }}
            />
            <Typography variant="caption" color="text.secondary" sx={{ minWidth: 64, textAlign: 'right', flexShrink: 0 }}>
              {searching ? 'Searching…' : searchMatches.length > 0 ? `${matchIndex + 1} / ${searchMatches.length}` : lastScannedQueryRef.current ? 'No results' : ''}
            </Typography>
            <ToolButton label="Previous match" shortcut="Shift+Enter" disabled={searchMatches.length === 0} onClick={() => goToMatch(matchIndex - 1)}>
              <KeyboardArrowUpRounded fontSize="small" />
            </ToolButton>
            <ToolButton label="Next match" shortcut="Enter" disabled={searchMatches.length === 0} onClick={() => goToMatch(matchIndex + 1)}>
              <KeyboardArrowDownRounded fontSize="small" />
            </ToolButton>
            <ToolButton label="Close search" onClick={() => { setSearchOpen(false); setSearchMatches([]); }}>
              <CloseRounded fontSize="small" />
            </ToolButton>
          </Box>
        )}

        {selectedAnn && (
          <Box
            sx={{
              minHeight: 40,
              px: 1.5,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              flexWrap: 'wrap',
              borderBottom: `1px solid ${tokens.color.divider}`,
              backgroundColor: tokens.color.brand50,
            }}
          >
            <Chip
              size="small"
              label={selectedAnn.kind}
              sx={{ textTransform: 'capitalize', fontWeight: 600, backgroundColor: tokens.color.paper }}
            />
            <Typography variant="caption" color="text.secondary">Selected</Typography>
            {selectedAnn.kind !== 'ink' && selectedAnn.kind !== 'text' && selectedAnn.kind !== 'sticky' && selectedAnn.kind !== 'signature' && (
              <Box component="label" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                <Typography variant="caption" color="text.secondary">Color</Typography>
                <Box
                  sx={{
                    position: 'relative',
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    cursor: 'pointer',
                    overflow: 'hidden',
                    boxShadow: 'inset 0 0 0 1px rgba(11,15,20,0.12)',
                    backgroundColor:
                      selectedAnn.kind === 'rect' || selectedAnn.kind === 'ellipse' || selectedAnn.kind === 'polygon'
                        ? (selectedAnn as ShapeAnn).strokeColor
                        : (selectedAnn as LineAnn).color,
                  }}
                >
                  <input
                    type="color"
                    aria-label="Selection color"
                    value={
                      selectedAnn.kind === 'rect' || selectedAnn.kind === 'ellipse' || selectedAnn.kind === 'polygon'
                        ? (selectedAnn as ShapeAnn).strokeColor
                        : (selectedAnn as LineAnn).color
                    }
                    onChange={(e) => {
                      const v = e.target.value;
                      if (selectedAnn.kind === 'rect' || selectedAnn.kind === 'ellipse' || selectedAnn.kind === 'polygon') updateSelected({ strokeColor: v });
                      else updateSelected({ color: v });
                    }}
                    style={{ opacity: 0, width: '100%', height: '100%', cursor: 'pointer' }}
                  />
                </Box>
              </Box>
            )}
            {(selectedAnn.kind === 'text' || selectedAnn.kind === 'sticky') && (
              <>
                <Box component="label" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                  <Typography variant="caption" color="text.secondary">Color</Typography>
                  <Box sx={{ position: 'relative', width: 24, height: 24, borderRadius: '50%', overflow: 'hidden', cursor: 'pointer', boxShadow: 'inset 0 0 0 1px rgba(11,15,20,0.12)', backgroundColor: (selectedAnn as EditableTextAnn).color }}>
                    <input
                      type="color"
                      aria-label="Text color"
                      value={(selectedAnn as EditableTextAnn).color}
                      onChange={(e) => updateSelected({ color: e.target.value })}
                      style={{ opacity: 0, width: '100%', height: '100%', cursor: 'pointer' }}
                    />
                  </Box>
                </Box>
                <Box component="label" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, minWidth: 180 }}>
                  <Typography variant="caption" color="text.secondary">Size</Typography>
                  <Slider
                    size="small"
                    min={8}
                    max={48}
                    value={(selectedAnn as EditableTextAnn).fontSize}
                    onChange={(_, v) => updateSelected({ fontSize: Number(v) })}
                    sx={{ flex: 1 }}
                  />
                  <Typography variant="caption" color="text.disabled" sx={{ minWidth: 28, textAlign: 'right' }}>
                    {(selectedAnn as EditableTextAnn).fontSize}px
                  </Typography>
                </Box>
              </>
            )}
            <Box sx={{ flex: 1 }} />
            <Button
              size="small"
              startIcon={<DeleteOutlineRounded fontSize="small" />}
              onClick={() => {
                dragSnapshotRef.current = annotations;
                setAnnotations(annotations.filter((a) => a.id !== selectedId));
                setSelectedId(null);
              }}
              sx={{
                textTransform: 'none',
                color: tokens.color.ink600,
                '&:hover': { color: tokens.color.red500, backgroundColor: tokens.color.red100 },
              }}
            >
              Delete
            </Button>
          </Box>
        )}

        <Box
          ref={scrollRef}
          sx={{
            flex: 1,
            overflow: 'auto',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'flex-start',
            p: 3,
            background: tokens.color.desk,
            backgroundImage: `radial-gradient(${tokens.color.ink300} 1px, transparent 1px)`,
            backgroundSize: '24px 24px',
          }}
          onWheel={handleWheel}
        >
          {loading && (
            <Stack alignItems="center" spacing={1.5} sx={{ mt: 8 }}>
              <CircularProgress size={26} thickness={4} />
              <Typography variant="body2" color="text.secondary">Loading PDF…</Typography>
            </Stack>
          )}
          {error && (
            <Box sx={{ maxWidth: 420, width: '100%', mt: 8 }}>
              <Typography color="error" variant="body2">{error}</Typography>
            </Box>
          )}
          {!loading && !error && (
            <Box sx={{ display: 'flex', gap: 3, alignItems: 'flex-start' }}>
              <Box
                sx={{
                  position: 'relative',
                  opacity: loading ? 0.42 : 1,
                  transform: loading ? 'scale(0.985)' : 'none',
                  transition: 'opacity 200ms ease, transform 200ms ease',
                  boxShadow: tokens.shadow.page,
                  borderRadius: '4px',
                  overflow: 'hidden',
                  border: `1px solid ${tokens.color.divider}`,
                  backgroundColor: tokens.color.paper,
                }}
              >
              <canvas ref={canvasRef} style={{ display: 'block' }} />
              <canvas
                ref={overlayRef}
                onPointerDown={(e) => handlePointerDown(e, pageNumber)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onDoubleClick={() => { if (toolRef.current === 'polygon') finishPolygon(); }}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  touchAction: 'none',
                  cursor: tool === 'pan' ? 'grab' : 'crosshair',
                }}
              />
              {renderTextEditor(pageNumber, viewportRef)}
              {polygonActive && (
                <Box
                  sx={{
                    position: 'absolute',
                    left: 8,
                    bottom: 8,
                    zIndex: 6,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.75,
                    px: 1.25,
                    py: 0.75,
                    borderRadius: tokens.radius.md,
                    border: `1px solid ${tokens.color.divider}`,
                    backgroundColor: tokens.color.paper,
                    boxShadow: tokens.shadow.raised,
                  }}
                >
                  <Typography variant="caption" color="text.secondary">
                    Polygon: click to add points — click the first point, double-click, or press Enter to finish · Esc cancels
                  </Typography>
                  <Button size="small" variant="contained" onClick={() => finishPolygon()} sx={{ textTransform: 'none' }}>Done</Button>
                  <Button size="small" onClick={() => { cancelPolygon(); scheduleDraw(); }} sx={{ textTransform: 'none' }}>Cancel</Button>
                </Box>
              )}
              </Box>
              {spread && pageNumber < numPages && (
                <Box
                  sx={{
                    position: 'relative',
                    boxShadow: tokens.shadow.page,
                    borderRadius: '4px',
                    overflow: 'hidden',
                    border: `1px solid ${tokens.color.divider}`,
                    backgroundColor: tokens.color.paper,
                  }}
                >
                  <canvas ref={canvas2Ref} style={{ display: 'block' }} />
                  <canvas
                    ref={overlay2Ref}
                    onPointerDown={(e) => handlePointerDown(e, pageNumber + 1)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    onDoubleClick={() => { if (toolRef.current === 'polygon') finishPolygon(); }}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      touchAction: 'none',
                      cursor: tool === 'pan' ? 'grab' : 'crosshair',
                    }}
                  />
                  {renderTextEditor(pageNumber + 1, viewport2Ref)}
                </Box>
              )}
            </Box>
          )}
        </Box>
      </Box>

      <Popover
        open={menuAnchor?.key === 'ink'}
        anchorEl={menuAnchor?.key === 'ink' ? menuAnchor.el : null}
        onClose={closeMenu}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
      >
        <Box sx={{ width: 256, p: 2 }}>
          <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 0.75 }}>Ink style</Typography>
          <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mb: 0.75 }}>Pen color</Typography>
          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={{ mb: 1.25 }}>
            {tokens.toolColor.swatches.map((c: string) => (
              <Swatch
                key={c}
                color={c}
                selected={color === c}
                label={c}
                onClick={() => setColor(c)}
              />
            ))}
            <Swatch
              color={color}
              selected={tokens.toolColor.swatches.indexOf(color as (typeof tokens.toolColor.swatches)[number]) === -1}
              label="Custom"
              onClick={() => {
                const input = document.querySelector('#docink-color-custom') as HTMLInputElement | null;
                input?.click();
              }}
            />
          </Stack>
          <input
            id="docink-color-custom"
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            style={{ width: 0, height: 0, border: 0, padding: 0, opacity: 0 }}
          />
          <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mb: 0.75 }}>Highlighter color</Typography>
          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
            {tokens.toolColor.highlightSwatches.map((c: string) => (
              <Swatch
                key={c}
                color={c}
                selected={highlightColor === c}
                label={c}
                onClick={() => setHighlightColor(c)}
              />
            ))}
          </Stack>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 0.5 }}>
            <Typography variant="caption" color="text.secondary">Stroke width</Typography>
            <Typography variant="caption" color="text.disabled">{width}px</Typography>
          </Stack>
          <Slider
            min={1}
            max={20}
            step={1}
            value={width}
            onChange={(_, v) => setWidth(Number(v))}
          />
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mt: 1.25 }}>
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <DocumentScannerRounded fontSize="small" sx={{ color: tokens.color.ink500 }} />
              <Typography variant="body2">OCR handwriting</Typography>
            </Stack>
            <Switch size="small" checked={ocrEnabled} onChange={(e) => setOcrEnabled(e.target.checked)} />
          </Stack>
        </Box>
      </Popover>

      <Menu
        anchorEl={menuAnchor?.key === 'shapes' ? menuAnchor.el : null}
        open={menuAnchor?.key === 'shapes'}
        onClose={closeMenu}
      >
        {SHAPE_DEFS.map((d) => (
          <MenuItem
            key={d.tool}
            selected={tool === d.tool}
            onClick={() => {
              setTool(d.tool);
              closeMenu();
            }}
          >
            <ListItemIcon>{d.icon}</ListItemIcon>
            <ListItemText primary={d.label} secondary={d.shortcut} />
          </MenuItem>
        ))}
      </Menu>

      <Menu
        anchorEl={menuAnchor?.key === 'export' ? menuAnchor.el : null}
        open={menuAnchor?.key === 'export'}
        onClose={closeMenu}
      >
        <MenuItem
          onClick={() => { closeMenu(); handleExportPdf(); }}
          disabled={exporting || !pdfDoc}
        >
          <ListItemIcon><PictureAsPdfRounded fontSize="small" /></ListItemIcon>
          <ListItemText primary="Annotated PDF (raster/flattened)" />
        </MenuItem>
        <MenuItem
          onClick={() => { closeMenu(); handleExportVectorPdf(); }}
          disabled={exporting || !pdfDoc}
        >
          <ListItemIcon><PictureAsPdfRounded fontSize="small" /></ListItemIcon>
          <ListItemText primary="Annotated PDF (vector)" secondary="Overlays as PDF paths/text" />
        </MenuItem>
        <MenuItem
          onClick={() => { closeMenu(); handleExportPng(); }}
          disabled={exporting || !pdfDoc}
        >
          <ListItemIcon><ImageRounded fontSize="small" /></ListItemIcon>
          <ListItemText primary="Current page (PNG)" />
        </MenuItem>
        <MenuItem
          onClick={() => { closeMenu(); handleExportJpeg(); }}
          disabled={exporting || !pdfDoc}
        >
          <ListItemIcon><ImageRounded fontSize="small" /></ListItemIcon>
          <ListItemText primary="Current page (JPEG)" />
        </MenuItem>
        <MenuItem
          onClick={() => { closeMenu(); handleExportMarkdown(); }}
          disabled={exporting}
        >
          <ListItemIcon><ArticleRounded fontSize="small" /></ListItemIcon>
          <ListItemText primary="Annotations (Markdown)" />
        </MenuItem>
        <Divider />
        <MenuItem
          onClick={() => { closeMenu(); handleSaveSidecar(); }}
          disabled={exporting}
        >
          <ListItemIcon><SaveRounded fontSize="small" /></ListItemIcon>
          <ListItemText primary="Save sidecar (.json)" />
        </MenuItem>
        <MenuItem
          onClick={() => { closeMenu(); handleLoadSidecar(); }}
          disabled={exporting}
        >
          <ListItemIcon><FolderOpenRounded fontSize="small" /></ListItemIcon>
          <ListItemText primary="Load sidecar…" />
        </MenuItem>
        <Divider />
        <MenuItem onClick={() => { closeMenu(); handleSaveSnapshot(); }}>
          <ListItemIcon><CameraAltRounded fontSize="small" /></ListItemIcon>
          <ListItemText primary="Save snapshot" secondary="Keep current state" />
        </MenuItem>
      </Menu>

      <Menu
        anchorEl={menuAnchor?.key === 'snapshots' ? menuAnchor.el : null}
        open={menuAnchor?.key === 'snapshots'}
        onClose={closeMenu}
      >
        <MenuItem onClick={() => { closeMenu(); handleSaveSnapshot(); }}>
          <ListItemIcon><CameraAltRounded fontSize="small" /></ListItemIcon>
          <ListItemText primary="Save snapshot" />
        </MenuItem>
        {versions.length > 0 && <Divider />}
        {versions.map((v) => (
          <MenuItem key={v.id} onClick={() => { closeMenu(); handleRestoreSnapshot(v); }}>
            <ListItemIcon><RestoreRounded fontSize="small" /></ListItemIcon>
            <ListItemText
              primary={new Date(v.createdAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
              secondary={`${v.annotations.length} annotations`}
            />
          </MenuItem>
        ))}
        {versions.length > 0 && (
          <>
            <Divider />
            <MenuItem onClick={() => { closeMenu(); handleDeleteVersions(); }}>
              <ListItemIcon><DeleteSweepRounded fontSize="small" sx={{ color: tokens.color.red500 }} /></ListItemIcon>
              <ListItemText primary="Clear all snapshots" primaryTypographyProps={{ sx: { color: tokens.color.red500 } }} />
            </MenuItem>
          </>
        )}
      <Menu
        anchorEl={menuAnchor?.key === 'more' ? menuAnchor.el : null}
        open={menuAnchor?.key === 'more'}
        onClose={closeMenu}
      >
        <MenuItem onClick={() => { closeMenu(); undo(); }} disabled={historyPastRef.current.length === 0}>
          <ListItemIcon><UndoRounded fontSize="small" /></ListItemIcon>
          <ListItemText primary="Undo" />
        </MenuItem>
        <MenuItem onClick={() => { closeMenu(); redo(); }} disabled={historyFutureRef.current.length === 0}>
          <ListItemIcon><RedoRounded fontSize="small" /></ListItemIcon>
          <ListItemText primary="Redo" />
        </MenuItem>
        <MenuItem onClick={() => { closeMenu(); setShortcutsOpen(true); }}>
          <ListItemIcon><HelpOutlineRounded fontSize="small" /></ListItemIcon>
          <ListItemText primary="Keyboard shortcuts" secondary="?" />
        </MenuItem>
        <Divider />
        <MenuItem onClick={() => { setTool('eraser'); closeMenu(); }}>
          <ListItemIcon><AutoFixOffRounded fontSize="small" /></ListItemIcon>
          <ListItemText primary="Eraser" />
        </MenuItem>
        <MenuItem onClick={() => { setTool('text'); closeMenu(); }}>
          <ListItemIcon><TextFieldsRounded fontSize="small" /></ListItemIcon>
          <ListItemText primary="Text" />
        </MenuItem>
        <MenuItem onClick={() => { setTool('sticky'); closeMenu(); }}>
          <ListItemIcon><StickyNote2Rounded fontSize="small" /></ListItemIcon>
          <ListItemText primary="Sticky note" />
        </MenuItem>
        <MenuItem onClick={() => { setTool('signature'); closeMenu(); }}>
          <ListItemIcon><DrawRounded fontSize="small" /></ListItemIcon>
          <ListItemText primary="Signature" />
        </MenuItem>
        <MenuItem onClick={() => { setTool('pan'); closeMenu(); }}>
          <ListItemIcon><PanToolRounded fontSize="small" /></ListItemIcon>
          <ListItemText primary="Pan" />
        </MenuItem>
        <Divider />
        {SHAPE_DEFS.map((d) => (
          <MenuItem key={d.tool} selected={tool === d.tool} onClick={() => { setTool(d.tool); closeMenu(); }}>
            <ListItemIcon>{d.icon}</ListItemIcon>
            <ListItemText primary={d.label} />
          </MenuItem>
        ))}
        <Divider />
        <MenuItem onClick={() => { setOcrEnabled((v) => !v); closeMenu(); }}>
          <ListItemIcon><DocumentScannerRounded fontSize="small" /></ListItemIcon>
          <ListItemText primary={`OCR handwriting (${ocrEnabled ? 'on' : 'off'})`} />
        </MenuItem>
        <Divider />
        <MenuItem onClick={() => { closeMenu(); handleSaveSnapshot(); }}>
          <ListItemIcon><CameraAltRounded fontSize="small" /></ListItemIcon>
          <ListItemText primary="Save snapshot" />
        </MenuItem>
        {versions.map((v) => (
          <MenuItem key={v.id} onClick={() => { closeMenu(); handleRestoreSnapshot(v); }}>
            <ListItemIcon><RestoreRounded fontSize="small" /></ListItemIcon>
            <ListItemText primary={new Date(v.createdAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} />
          </MenuItem>
        ))}
        {versions.length > 0 && (
          <MenuItem onClick={() => { closeMenu(); handleDeleteVersions(); }}>
            <ListItemIcon><DeleteSweepRounded fontSize="small" sx={{ color: tokens.color.red500 }} /></ListItemIcon>
            <ListItemText primary="Clear all snapshots" primaryTypographyProps={{ sx: { color: tokens.color.red500 } }} />
          </MenuItem>
        )}
      </Menu>
      </Menu>

      <Dialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} fullWidth maxWidth="sm" aria-labelledby="docink-shortcuts-title">
        <DialogTitle id="docink-shortcuts-title">Keyboard shortcuts</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            {SHORTCUT_GROUPS.map((group) => (
              <Box key={group.title}>
                <Typography variant="subtitle2" sx={{ mb: 0.5 }}>{group.title}</Typography>
                <Stack spacing={0.5}>
                  {group.items.map((item) => (
                    <Stack key={`${group.title}-${item.label}-${item.keys}`} direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
                      <Typography variant="body2">{item.label}</Typography>
                      <Chip size="small" label={item.keys} />
                    </Stack>
                  ))}
                </Stack>
              </Box>
            ))}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShortcutsOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={sigAnchor !== null} onClose={cancelSignature} fullWidth maxWidth="sm" aria-labelledby="docink-signature-title">
        <DialogTitle id="docink-signature-title">Signature</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Draw your signature, then insert it at the marked position on the page.
          </Typography>
          <canvas
            ref={sigCanvasRef}
            width={520}
            height={180}
            aria-label="Signature capture canvas"
            style={{ width: '100%', display: 'block', border: `1px solid ${tokens.color.divider}`, borderRadius: tokens.radius.sm, backgroundColor: '#fff', touchAction: 'none', cursor: 'crosshair' }}
            onPointerDown={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = (e.clientX - rect.left) * (e.currentTarget.width / Math.max(1, rect.width));
              const y = (e.clientY - rect.top) * (e.currentTarget.height / Math.max(1, rect.height));
              sigDrawingRef.current = true;
              sigPointsRef.current = [{ x, y }];
              setSigHasInk(false);
              try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
            }}
            onPointerMove={(e) => {
              if (!sigDrawingRef.current) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = (e.clientX - rect.left) * (e.currentTarget.width / Math.max(1, rect.width));
              const y = (e.clientY - rect.top) * (e.currentTarget.height / Math.max(1, rect.height));
              sigPointsRef.current.push({ x, y });
              setSigHasInk(sigPointsRef.current.length > 1);
              redrawSignatureCanvas();
            }}
            onPointerUp={() => { sigDrawingRef.current = false; }}
            onPointerCancel={() => { sigDrawingRef.current = false; }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { sigPointsRef.current = []; setSigHasInk(false); redrawSignatureCanvas(); }}>Clear</Button>
          <Button onClick={cancelSignature}>Cancel</Button>
          <Button variant="contained" disabled={!sigHasInk} onClick={insertSignature}>Insert signature</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
function Thumbnails({ pdfDoc, currentPage, onSelect }: { pdfDoc: PDFDocumentProxy; currentPage: number; onSelect: (n: number) => void }) {
  // Keep the DOM small on 200-page documents; thumbnails still render lazily via IntersectionObserver.
  const windowSize = 24;
  const half = Math.floor(windowSize / 2);
  const start = Math.max(
    1,
    Math.min(currentPage - half, Math.max(1, pdfDoc.numPages - windowSize + 1)),
  );
  const end = Math.min(pdfDoc.numPages, start + windowSize - 1);
  const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
      {pages.map((n) => (
        <Thumbnail key={n} pdfDoc={pdfDoc} pageNumber={n} active={n === currentPage} onClick={() => onSelect(n)} />
      ))}
      {pdfDoc.numPages > windowSize && (
        <Typography variant="caption" sx={{ color: tokens.color.ink400, textAlign: 'center' }}>
          Pages {start}–{end} of {pdfDoc.numPages}
        </Typography>
      )}
    </Box>
  );
}

function Thumbnail({ pdfDoc, pageNumber, active, onClick }: { pdfDoc: PDFDocumentProxy; pageNumber: number; active: boolean; onClick: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [rendered, setRendered] = useState(false);
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setRendered(true);
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  useEffect(() => {
    if (!rendered || !canvasRef.current) return;
    let cancelled = false;
    pdfDoc.getPage(pageNumber).then((page) => {
      if (cancelled) return;
      const viewport = page.getViewport({ scale: 0.2 });
      const canvas = canvasRef.current!;
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      page.render({ canvasContext: canvas.getContext('2d')!, viewport }).promise.catch(() => {});
    });
    return () => { cancelled = true; };
  }, [rendered, pdfDoc, pageNumber]);
  return (
    <Box
      ref={containerRef}
      onClick={onClick}
      role="button"
      tabIndex={0}
      aria-label={`Page ${pageNumber} of ${pdfDoc.numPages}`}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onClick();
        }
      }}
      sx={{
        position: 'relative',
        borderRadius: tokens.radius.md,
        border: `1.5px solid ${active ? tokens.color.brand500 : tokens.color.divider}`,
        backgroundColor: tokens.color.paper,
        p: '3px',
        cursor: 'pointer',
        transition: 'border-color 120ms ease, box-shadow 120ms ease',
        boxShadow: active ? `0 0 0 3px ${tokens.color.brand100}` : 'none',
        '&:hover': {
          borderColor: active ? tokens.color.brand500 : tokens.color.ink300,
          boxShadow: active ? `0 0 0 3px ${tokens.color.brand100}` : tokens.shadow.raised,
        },
      }}
    >
      <canvas ref={canvasRef} style={{ width: '100%', display: 'block', borderRadius: 4, backgroundColor: tokens.color.ink100 }} />
      <Box
        sx={{
          position: 'absolute',
          bottom: 5,
          right: 5,
          px: 0.6,
          height: 16,
          minWidth: 16,
          borderRadius: tokens.radius.pill,
          display: 'grid',
          placeItems: 'center',
          backgroundColor: active ? tokens.color.brand500 : 'rgba(11,15,20,0.62)',
          color: '#fff',
          fontSize: 9.5,
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {pageNumber}
      </Box>
    </Box>
  );
}
