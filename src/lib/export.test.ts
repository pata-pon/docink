import { PDFDocument } from 'pdf-lib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PdfAnnotation } from '../features/document/PdfViewer';
import { base64ToUint8Array, dataUrlToBase64, exportEmbeddedPdfBase64 } from './export';

describe('base64 helpers', () => {
  it('extracts the payload from a data URL', () => {
    expect(dataUrlToBase64('data:image/png;base64,QUJD')).toBe('QUJD');
    expect(dataUrlToBase64('no-comma')).toBe('');
  });
  it('round-trips bytes through base64', () => {
    const bytes = new Uint8Array([0, 1, 2, 127, 128, 255]);
    const b64 = btoa(String.fromCharCode(...bytes));
    expect(base64ToUint8Array(b64)).toEqual(bytes);
  });
});

describe('exportEmbeddedPdfBase64', () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it('embeds every annotation kind into a re-openable PDF (vector export acceptance)', async () => {
    const source = await PDFDocument.create();
    source.addPage([612, 792]);
    const sourceBytes = await source.save();

    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      status: 200,
      arrayBuffer: async () => sourceBytes.buffer.slice(sourceBytes.byteOffset, sourceBytes.byteOffset + sourceBytes.byteLength),
    })));

    const anns: PdfAnnotation[] = [
      { id: 'i1', pageNumber: 1, kind: 'ink', tool: 'pen', color: '#000000', width: 2, opacity: 1, points: [{ x: 10, y: 700, pressure: 0.5 }, { x: 60, y: 720, pressure: 0.5 }] } as PdfAnnotation,
      { id: 'r1', pageNumber: 1, kind: 'rect', bbox: [80, 600, 100, 50], strokeColor: '#ff0000', fillColor: null, width: 2, opacity: 1 } as PdfAnnotation,
      { id: 'a1', pageNumber: 1, kind: 'arrow', start: { x: 50, y: 500 }, end: { x: 150, y: 550 }, color: '#00aa00', width: 2, opacity: 1 } as PdfAnnotation,
      { id: 'p1', pageNumber: 1, kind: 'polygon', points: [{ x: 300, y: 600 }, { x: 380, y: 600 }, { x: 340, y: 680 }], strokeColor: '#0000ff', fillColor: null, width: 2, opacity: 1 } as PdfAnnotation,
      { id: 's1', pageNumber: 1, kind: 'sticky', position: { x: 100, y: 400 }, text: 'sticky note text', color: '#fff59d', fontSize: 12 } as PdfAnnotation,
      { id: 'g1', pageNumber: 1, kind: 'signature', tool: 'pen', color: '#000000', width: 2, opacity: 1, points: [{ x: 100, y: 200, pressure: 0.6 }, { x: 160, y: 230, pressure: 0.6 }, { x: 220, y: 200, pressure: 0.6 }] } as PdfAnnotation,
      { id: 't1', pageNumber: 1, kind: 'text', position: { x: 100, y: 100 }, text: 'label', color: '#000000', fontSize: 14 } as PdfAnnotation,
    ];

    const byPage = new Map<number, PdfAnnotation[]>([[1, anns]]);
    const b64 = await exportEmbeddedPdfBase64('fake://doc.pdf', byPage);
    const outBytes = base64ToUint8Array(b64);
    expect(outBytes.length).toBeGreaterThan(sourceBytes.length);

    const reopened = await PDFDocument.load(outBytes);
    expect(reopened.getPageCount()).toBe(1);
    expect(reopened.getPage(0).getSize()).toEqual({ width: 612, height: 792 });
  });

  it('throws a clear error when the source PDF cannot be fetched', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) })));
    await expect(exportEmbeddedPdfBase64('fake://missing.pdf', new Map())).rejects.toThrow(/404/);
  });
});
