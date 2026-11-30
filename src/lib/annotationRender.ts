import type { PageViewport } from 'pdfjs-dist/types/src/display/display_utils';
import type { PdfAnnotation } from '../features/document/PdfViewer';
import { getStroke } from 'perfect-freehand';

export const ANNOTATION_FONT_STACK =
  '"Noto Sans", "DejaVu Sans", "Liberation Sans", Arial, sans-serif';

export function drawAnnotation(
  ctx: CanvasRenderingContext2D,
  ann: PdfAnnotation,
  vp: PageViewport,
  scaleNow: number,
  selected: boolean,
) {
  if (ann.kind === 'ink') {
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
    ctx.fillStyle = ann.color;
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
    ctx.strokeStyle = ann.strokeColor;
    if (ann.fillColor) ctx.fillStyle = ann.fillColor;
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
    ctx.strokeStyle = ann.color;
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
      ctx.fillStyle = ann.color;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (ann.kind === 'text') {
    const [x, y] = vp.convertToViewportPoint(ann.position.x, ann.position.y);
    ctx.globalAlpha = 1;
    ctx.fillStyle = ann.color;
    ctx.font = `${ann.fontSize * scaleNow}px ${ANNOTATION_FONT_STACK}`;
    ctx.fillText(ann.text, x, y);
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