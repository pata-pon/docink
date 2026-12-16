import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { PDFDocumentProxy } from 'pdfjs-dist/types/src/display/api';
import type { PdfAnnotation } from '../features/document/PdfViewer';
import { drawAnnotation, stickyBoxHeight, STICKY_WIDTH_PT, wrapStickyText } from './annotationRender';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export type AnnotationsByPage = Map<number, PdfAnnotation[]>;

export function dataUrlToBase64(dataUrl: string): string {
  return dataUrl.split(',')[1] || '';
}

export function base64ToUint8Array(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export async function renderAnnotatedPageCanvas(
  pdfDoc: PDFDocumentProxy,
  pageNumber: number,
  scale: number,
  annotations: PdfAnnotation[],
): Promise<HTMLCanvasElement> {
  const page = await pdfDoc.getPage(pageNumber);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  const ctx = canvas.getContext('2d')!;
  await page.render({ canvasContext: ctx, viewport }).promise;
  for (const ann of annotations) {
    drawAnnotation(ctx, ann, viewport, scale, false);
  }
  return canvas;
}

export async function exportPagePngBase64(
  pdfDoc: PDFDocumentProxy,
  pageNumber: number,
  scale: number,
  annotations: PdfAnnotation[],
): Promise<string> {
  const canvas = await renderAnnotatedPageCanvas(pdfDoc, pageNumber, scale, annotations);
  return dataUrlToBase64(canvas.toDataURL('image/png'));
}

export async function exportFlattenedPdfBase64(
  pdfDoc: PDFDocumentProxy,
  byPage: AnnotationsByPage,
  scale: number,
): Promise<string> {
  const out = await PDFDocument.create();
  const numPages = pdfDoc.numPages as number;
  for (let i = 1; i <= numPages; i++) {
    const anns = byPage.get(i) || [];
    const canvas = await renderAnnotatedPageCanvas(pdfDoc, i, scale, anns);
    const pngDataUrl = canvas.toDataURL('image/png');
    const pngBytes = base64ToUint8Array(dataUrlToBase64(pngDataUrl));
    const img = await out.embedPng(pngBytes);
    const page = out.addPage([img.width, img.height]);
    page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
  }
  const bytes = await out.save();
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function colorFromHex(hex: string) {
  const value = hex.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16) / 255;
  const g = parseInt(value.slice(2, 4), 16) / 255;
  const b = parseInt(value.slice(4, 6), 16) / 255;
  return rgb(Number.isFinite(r) ? r : 0, Number.isFinite(g) ? g : 0, Number.isFinite(b) ? b : 0);
}

function boundsOfBbox(bbox: [number, number, number, number]) {
  const minX = Math.min(bbox[0], bbox[0] + bbox[2]);
  const maxX = Math.max(bbox[0], bbox[0] + bbox[2]);
  const minY = Math.min(bbox[1], bbox[1] + bbox[3]);
  const maxY = Math.max(bbox[1], bbox[1] + bbox[3]);
  return {
    x: minX,
    y: minY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

function arrowHeadLength(width: number) {
  return Math.max(6, width * 4);
}

export async function exportEmbeddedPdfBase64(fileUrl: string, byPage: AnnotationsByPage): Promise<string> {
  const response = await fetch(fileUrl);
  if (!response.ok) throw new Error(`Could not load the source PDF for export (${response.status}).`);
  const sourceBytes = new Uint8Array(await response.arrayBuffer());
  const pdf = await PDFDocument.load(sourceBytes);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const pages = pdf.getPages();

  for (let pageNumber = 1; pageNumber <= pages.length; pageNumber += 1) {
    const page = pages[pageNumber - 1];
    if (!page) continue;
    const annotations = byPage.get(pageNumber) || [];
    for (const ann of annotations) {
      if (ann.kind === 'ink') {
        const solidWidth = Math.max(0.3, ann.width);
        const visualWidth = ann.tool === 'highlighter' ? Math.max(solidWidth * 4, 1) : solidWidth;
        const color = colorFromHex(ann.color);
        const opacity = ann.tool === 'highlighter' ? 0.35 : (ann.opacity ?? 1);
        for (let i = 1; i < ann.points.length; i += 1) {
          const previous = ann.points[i - 1];
          const current = ann.points[i];
          page.drawLine({
            start: { x: previous.x, y: previous.y },
            end: { x: current.x, y: current.y },
            thickness: visualWidth,
            color,
            opacity,
          });
        }
      } else if (ann.kind === 'rect' || ann.kind === 'ellipse') {
        const rect = boundsOfBbox(ann.bbox);
        const border = colorFromHex(ann.strokeColor);
        const opacity = ann.opacity ?? 1;
        if (ann.kind === 'rect') {
          page.drawRectangle({
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height,
            borderColor: border,
            borderWidth: Math.max(0.5, ann.width),
            color: ann.fillColor ? colorFromHex(ann.fillColor) : undefined,
            opacity,
          });
        } else {
          page.drawEllipse({
            x: rect.x + rect.width / 2,
            y: rect.y + rect.height / 2,
            xScale: rect.width / 2,
            yScale: rect.height / 2,
            borderColor: border,
            borderWidth: Math.max(0.5, ann.width),
            color: ann.fillColor ? colorFromHex(ann.fillColor) : undefined,
            opacity,
          });
        }
      } else if (ann.kind === 'line' || ann.kind === 'arrow') {
        const color = colorFromHex(ann.color);
        const width = Math.max(0.5, ann.width);
        const opacity = ann.opacity ?? 1;
        page.drawLine({
          start: { x: ann.start.x, y: ann.start.y },
          end: { x: ann.end.x, y: ann.end.y },
          thickness: width,
          color,
          opacity,
        });
        if (ann.kind === 'arrow') {
          const head = arrowHeadLength(width);
          const angle = Math.atan2(ann.end.y - ann.start.y, ann.end.x - ann.start.x);
          const back1 = {
            x: ann.end.x - head * Math.cos(angle - Math.PI / 6),
            y: ann.end.y - head * Math.sin(angle - Math.PI / 6),
          };
          const back2 = {
            x: ann.end.x - head * Math.cos(angle + Math.PI / 6),
            y: ann.end.y - head * Math.sin(angle + Math.PI / 6),
          };
          page.drawLine({ start: ann.end, end: back1, thickness: width, color, opacity });
          page.drawLine({ start: ann.end, end: back2, thickness: width, color, opacity });
        }
      } else if (ann.kind === 'text') {
        page.drawText(ann.text, {
          x: ann.position.x,
          y: ann.position.y,
          font,
          size: Math.max(4, ann.fontSize),
          color: colorFromHex(ann.color),
          opacity: 1,
        });
      } else if (ann.kind === 'polygon') {
        const color = colorFromHex(ann.strokeColor);
        const width = Math.max(0.5, ann.width);
        const opacity = ann.opacity ?? 1;
        const pts = ann.points;
        for (let i = 0; i < pts.length; i += 1) {
          const start = pts[i];
          const end = pts[(i + 1) % pts.length];
          page.drawLine({ start, end, thickness: width, color, opacity });
        }
      } else if (ann.kind === 'sticky') {
        const height = stickyBoxHeight(ann.text, ann.fontSize);
        page.drawRectangle({
          x: ann.position.x,
          y: ann.position.y - height,
          width: STICKY_WIDTH_PT,
          height,
          color: colorFromHex(ann.color),
          opacity: 1,
        });
        const size = Math.max(4, ann.fontSize);
        wrapStickyText(ann.text, ann.fontSize).forEach((line, i) => {
          if (!line) return;
          page.drawText(line, {
            x: ann.position.x + 8,
            y: ann.position.y - 8 - size * (1 + i * 1.3) + size * 0.35,
            font,
            size,
            color: rgb(0.1, 0.1, 0.1),
            opacity: 1,
          });
        });
      } else if (ann.kind === 'signature') {
        const color = colorFromHex(ann.color);
        const width = Math.max(0.5, ann.width);
        const opacity = ann.opacity ?? 1;
        for (let i = 1; i < ann.points.length; i += 1) {
          page.drawLine({
            start: { x: ann.points[i - 1].x, y: ann.points[i - 1].y },
            end: { x: ann.points[i].x, y: ann.points[i].y },
            thickness: width,
            color,
            opacity,
          });
        }
      }
    }
  }

  const bytes = await pdf.save();
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export async function exportPageJpegBase64(
  pdfDoc: PDFDocumentProxy,
  pageNumber: number,
  scale: number,
  annotations: PdfAnnotation[],
  quality = 0.88,
): Promise<string> {
  const canvas = await renderAnnotatedPageCanvas(pdfDoc, pageNumber, scale, annotations);
  const base64 = canvas.toDataURL('image/jpeg', quality);
  return dataUrlToBase64(base64);
}