import { describe, expect, it } from 'vitest';
import type { PdfAnnotation } from '../features/document/PdfViewer';
import {
  drawAnnotation,
  pointToSegment,
  stickyBoxHeight,
  STICKY_WIDTH_PT,
  wrapStickyText,
} from './annotationRender';

function mockCtx() {
  const calls: string[] = [];
  const texts: { text: string; x: number; y: number }[] = [];
  const rec = (name: string) => () => { calls.push(name); };
  const ctx = {
    globalAlpha: 1,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    globalCompositeOperation: 'source-over',
    beginPath: rec('beginPath'),
    moveTo: rec('moveTo'),
    lineTo: rec('lineTo'),
    closePath: rec('closePath'),
    fill: rec('fill'),
    stroke: rec('stroke'),
    strokeRect: rec('strokeRect'),
    fillRect: rec('fillRect'),
    ellipse: rec('ellipse'),
    arc: rec('arc'),
    setLineDash: rec('setLineDash'),
    fillText: (text: string, x: number, y: number) => { texts.push({ text, x, y }); calls.push('fillText'); },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls, texts };
}

const viewport = {
  convertToViewportPoint: (x: number, y: number) => [x, y],
  scale: 1,
} as never;

describe('pointToSegment', () => {
  it('measures perpendicular distance to the segment interior', () => {
    expect(pointToSegment(5, 3, 0, 0, 10, 0)).toBeCloseTo(3);
  });
  it('clamps to the nearest endpoint outside the segment range', () => {
    expect(pointToSegment(15, 0, 0, 0, 10, 0)).toBeCloseTo(5);
    expect(pointToSegment(-4, 0, 0, 0, 10, 0)).toBeCloseTo(4);
  });
  it('handles degenerate (zero-length) segments', () => {
    expect(pointToSegment(3, 4, 0, 0, 0, 0)).toBeCloseTo(5);
  });
});

describe('wrapStickyText / stickyBoxHeight', () => {
  it('keeps short text on one line', () => {
    expect(wrapStickyText('hello world', 12)).toEqual(['hello world']);
  });
  it('wraps long text to the sticky width', () => {
    const lines = wrapStickyText('one two three four five six seven eight nine ten eleven twelve', 12);
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) expect(line.length * 12 * 0.55).toBeLessThanOrEqual(STICKY_WIDTH_PT);
  });
  it('preserves explicit paragraphs and hard-breaks overlong words', () => {
    expect(wrapStickyText('a\nb', 12)).toEqual(['a', 'b']);
    const long = wrapStickyText('x'.repeat(200), 12);
    expect(long.length).toBeGreaterThan(3);
    expect(long.join('')).toBe('x'.repeat(200));
  });
  it('box height grows with wrapped lines', () => {
    const one = stickyBoxHeight('hi', 12);
    const many = stickyBoxHeight('one two three four five six seven eight nine ten', 12);
    expect(many).toBeGreaterThan(one);
  });
});

describe('drawAnnotation', () => {
  it('draws a polygon as a closed stroked path', () => {
    const { ctx, calls } = mockCtx();
    const ann = {
      id: 'p1', pageNumber: 1, kind: 'polygon',
      points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 8 }],
      strokeColor: '#ff0000', fillColor: null, width: 2, opacity: 1,
    } as PdfAnnotation;
    drawAnnotation(ctx, ann, viewport, 1, false);
    expect(calls).toContain('closePath');
    expect(calls.filter((c) => c === 'moveTo')).toHaveLength(1);
    expect(calls.filter((c) => c === 'lineTo')).toHaveLength(2);
    expect(calls).toContain('stroke');
  });

  it('draws a sticky note box with wrapped text lines', () => {
    const { ctx, calls, texts } = mockCtx();
    const ann = {
      id: 's1', pageNumber: 1, kind: 'sticky',
      position: { x: 20, y: 100 }, text: 'remember this\nsecond line',
      color: '#fff59d', fontSize: 12,
    } as PdfAnnotation;
    drawAnnotation(ctx, ann, viewport, 2, false);
    expect(calls).toContain('fillRect');
    expect(texts.map((t) => t.text)).toEqual(['remember this', 'second line']);
  });

  it('draws a signature through the ink stroke path', () => {
    const { ctx, calls } = mockCtx();
    const ann = {
      id: 'sig1', pageNumber: 1, kind: 'signature', tool: 'pen',
      color: '#0000ff', width: 2, opacity: 1,
      points: [
        { x: 0, y: 10, pressure: 0.5 },
        { x: 5, y: 0, pressure: 0.5 },
        { x: 10, y: 10, pressure: 0.5 },
      ],
    } as PdfAnnotation;
    drawAnnotation(ctx, ann, viewport, 1, false);
    expect(calls).toContain('fill');
    expect(calls).toContain('closePath');
  });

  it('still draws text annotations (regression)', () => {
    const { ctx, texts } = mockCtx();
    const ann = {
      id: 't1', pageNumber: 1, kind: 'text',
      position: { x: 0, y: 0 }, text: 'Hello', color: '#000000', fontSize: 12,
    } as PdfAnnotation;
    drawAnnotation(ctx, ann, viewport, 1.5, false);
    expect(texts).toEqual([{ text: 'Hello', x: 0, y: 0 }]);
  });

  it('round-trips new kinds through JSON (SQLite data column shape)', () => {
    const anns: PdfAnnotation[] = [
      { id: 'p', pageNumber: 2, kind: 'polygon', points: [{ x: 1, y: 2 }, { x: 3, y: 4 }, { x: 5, y: 6 }], strokeColor: '#111111', fillColor: null, width: 2, opacity: 1 } as PdfAnnotation,
      { id: 's', pageNumber: 2, kind: 'sticky', position: { x: 7, y: 8 }, text: 'note', color: '#fff59d', fontSize: 12 } as PdfAnnotation,
      { id: 'g', pageNumber: 2, kind: 'signature', tool: 'pen', color: '#000000', width: 2, opacity: 1, points: [{ x: 1, y: 1, pressure: 0.5 }, { x: 2, y: 2, pressure: 0.5 }] } as PdfAnnotation,
    ];
    const stored = anns.map((a) => ({ id: a.id, pageNumber: a.pageNumber, kind: a.kind, data: JSON.stringify(a) }));
    const restored = stored.map((s) => JSON.parse(s.data) as PdfAnnotation);
    expect(restored).toEqual(anns);
  });
});
