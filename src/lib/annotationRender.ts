import type { PageViewport } from 'pdfjs-dist/types/src/display/display_utils';
import type { PdfAnnotation } from '../features/document/PdfViewer';
import { getStroke } from 'perfect-freehand';

/**
 * Annotation colors must be literal page colors. Older saves may hold theme CSS
 * variables (e.g. var(--docink-ink-950,...)) which canvas cannot resolve (and
 * which flip near-white in dark mode); heal those to ink at render time.
 */
export function pageColor(color: string): string {
  const trimmed = color.trim();
  return trimmed.startsWith('var(') ? '#111111' : trimmed;
}

/** Sticky-note box width in PDF points (page units) — shared by render, hit-test, and export. */
export const STICKY_WIDTH_PT = 150;
const STICKY_PAD_PT = 8;
const STICKY_LINE_HEIGHT = 1.3;

/** Deterministic word wrap for sticky notes (no canvas measureText dependency). */
export function wrapStickyText(text: string, fontSize: number): string[] {
  const maxChars = Math.max(4, Math.floor((STICKY_WIDTH_PT - STICKY_PAD_PT * 2) / (fontSize * 0.55)));
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    if (paragraph.length === 0) { lines.push(''); continue; }
    let current = '';
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      if (word.length > maxChars) {
        if (current) { lines.push(current); current = ''; }
        for (let i = 0; i < word.length; i += maxChars) lines.push(word.slice(i, i + maxChars));
        continue;
      }
      const candidate = current ? `${current} ${word}` : word;
      if (candidate.length <= maxChars) current = candidate;
      else { lines.push(current); current = word; }
    }
    lines.push(current);
  }
  return lines.length > 0 ? lines : [''];
}

export function stickyBoxHeight(text: string, fontSize: number): number {
  return STICKY_PAD_PT * 2 + Math.max(1, wrapStickyText(text, fontSize).length) * fontSize * STICKY_LINE_HEIGHT;
}

export function drawAnnotation(
  ctx: CanvasRenderingContext2D,
  ann: PdfAnnotation,
  vp: PageViewport,
  scaleNow: number,
  selected: boolean,
) {
  if (ann.kind === 'ink' || ann.kind === 'signature') {
    const pts = ann.points.map((p) => {
      const [x, y] = vp.convertToViewportPoint(p.x, p.y);
      return [x, y, p.pressure || 0.5] as [number, number, number];
    });
    const outline = getStroke(pts, {
      size: ann.width * scaleNow,
      thinning: 0.55,
      smoothing: 0.5,
      streamline: 0.55,
      easing: (t: number) => t,
      start: { taper: 0, cap: true },
      end: { taper: 0, cap: true },
    });
    if (outline.length === 0) return;
    ctx.beginPath();
    ctx.moveTo(outline[0][0], outline[0][1]);
    for (let i = 1; i < outline.length; i++) ctx.lineTo(outline[i][0], outline[i][1]);
    ctx.closePath();
    ctx.globalAlpha = ann.opacity;
    ctx.fillStyle = pageColor(ann.color);
    ctx.globalCompositeOperation = ann.tool === 'highlighter' ? 'multiply' : 'source-over';
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  } else if (ann.kind === 'rect' || ann.kind === 'ellipse') {
    const [x1, y1] = vp.convertToViewportPoint(ann.bbox[0], ann.bbox[1]);
    const [x2, y2] = vp.convertToViewportPoint(ann.bbox[0] + ann.bbox[2], ann.bbox[1] + ann.bbox[3]);
    const w = x2 - x1;
    const h = y2 - y1;
    ctx.globalAlpha = ann.opacity;
    ctx.lineWidth = ann.width * scaleNow;
    ctx.strokeStyle = pageColor(ann.strokeColor);
    if (ann.fillColor) ctx.fillStyle = pageColor(ann.fillColor);
    if (ann.kind === 'rect') {
      if (ann.fillColor) ctx.fillRect(x1, y1, w, h);
      ctx.strokeRect(x1, y1, w, h);
    } else {
      ctx.beginPath();
      ctx.ellipse(x1 + w / 2, y1 + h / 2, Math.abs(w) / 2, Math.abs(h) / 2, 0, 0, Math.PI * 2);
      if (ann.fillColor) ctx.fill();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (ann.kind === 'line' || ann.kind === 'arrow') {
    const [sx, sy] = vp.convertToViewportPoint(ann.start.x, ann.start.y);
    const [ex, ey] = vp.convertToViewportPoint(ann.end.x, ann.end.y);
    ctx.globalAlpha = ann.opacity;
    ctx.lineWidth = ann.width * scaleNow;
    ctx.strokeStyle = pageColor(ann.color);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    if (ann.kind === 'arrow') {
      const angle = Math.atan2(ey - sy, ex - sx);
      const head = 10 * scaleNow;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - head * Math.cos(angle - Math.PI / 6), ey - head * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(ex - head * Math.cos(angle + Math.PI / 6), ey - head * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fillStyle = pageColor(ann.color);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (ann.kind === 'text') {
    const [x, y] = vp.convertToViewportPoint(ann.position.x, ann.position.y);
    ctx.globalAlpha = 1;
    ctx.fillStyle = pageColor(ann.color);
    ctx.font = `${ann.fontSize * scaleNow}px sans-serif`;
    ctx.fillText(ann.text, x, y);
  } else if (ann.kind === 'polygon') {
    if (ann.points.length >= 2) {
      ctx.globalAlpha = ann.opacity;
      ctx.lineWidth = ann.width * scaleNow;
      ctx.strokeStyle = pageColor(ann.strokeColor);
      ctx.beginPath();
      ann.points.forEach((p, i) => {
        const [x, y] = vp.convertToViewportPoint(p.x, p.y);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.closePath();
      if (ann.fillColor) { ctx.fillStyle = pageColor(ann.fillColor); ctx.fill(); }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  } else if (ann.kind === 'sticky') {
    const [x, yTop] = vp.convertToViewportPoint(ann.position.x, ann.position.y);
    const w = STICKY_WIDTH_PT * scaleNow;
    const h = stickyBoxHeight(ann.text, ann.fontSize) * scaleNow;
    ctx.globalAlpha = 1;
    ctx.fillStyle = pageColor(ann.color);
    ctx.fillRect(x, yTop, w, h);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, yTop, w, h);
    ctx.fillStyle = '#1a1a1a';
    ctx.font = `${ann.fontSize * scaleNow}px sans-serif`;
    wrapStickyText(ann.text, ann.fontSize).forEach((line, i) => {
      ctx.fillText(line, x + STICKY_PAD_PT * scaleNow, yTop + (STICKY_PAD_PT + ann.fontSize * (1 + i * STICKY_LINE_HEIGHT)) * scaleNow);
    });
  }
  if (selected) {
    ctx.strokeStyle = '#1976d2';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    if (ann.kind === 'rect' || ann.kind === 'ellipse') {
      const [x1, y1] = vp.convertToViewportPoint(ann.bbox[0], ann.bbox[1]);
      const [x2, y2] = vp.convertToViewportPoint(ann.bbox[0] + ann.bbox[2], ann.bbox[1] + ann.bbox[3]);
      ctx.strokeRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
      ctx.setLineDash([]);
      ctx.fillStyle = '#1976d2';
      for (const hx of [Math.min(x1, x2), Math.max(x1, x2)]) {
        for (const hy of [Math.min(y1, y2), Math.max(y1, y2)]) {
          ctx.fillRect(hx - 4, hy - 4, 8, 8);
        }
      }
    } else if (ann.kind === 'text') {
      const [x, y] = vp.convertToViewportPoint(ann.position.x, ann.position.y);
      ctx.setLineDash([2, 2]);
      ctx.strokeRect(x - 2, y - (ann.fontSize * scaleNow), ann.text.length * (ann.fontSize * scaleNow) * 0.6 + 4, ann.fontSize * scaleNow + 4);
    } else if (ann.kind === 'sticky') {
      const [x, yTop] = vp.convertToViewportPoint(ann.position.x, ann.position.y);
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(x, yTop, STICKY_WIDTH_PT * scaleNow, stickyBoxHeight(ann.text, ann.fontSize) * scaleNow);
    } else if (ann.kind === 'polygon' || ann.kind === 'signature') {
      const pts = ann.points;
      if (pts.length > 0) {
        const xs = pts.map((p) => p.x); const ys = pts.map((p) => p.y);
        const [x1, y1] = vp.convertToViewportPoint(Math.min(...xs), Math.min(...ys));
        const [x2, y2] = vp.convertToViewportPoint(Math.max(...xs), Math.max(...ys));
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(Math.min(x1, x2) - 3, Math.min(y1, y2) - 3, Math.abs(x2 - x1) + 6, Math.abs(y2 - y1) + 6);
      }
    }
    ctx.setLineDash([]);
  }
}

export function pointToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}