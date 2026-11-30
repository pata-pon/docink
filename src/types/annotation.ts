// Core document + annotation contracts for DocInk.

export type DocType = 'pdf' | 'docx';

export interface PageSize {
  width: number;   // in points (PDF) or px (reflow)
  height: number;
}

export interface DocumentInfo {
  id: string;
  name: string;
  path: string;
  type: DocType;
  pageCount: number;
  pageSizes: PageSize[];
  createdAt: string;
  modifiedAt: string;
}

export interface Point {
  x: number;
  y: number;
  pressure?: number;
  tiltX?: number;
  tiltY?: number;
  time?: number;
}

export type AnnotationKind =
  | 'ink'
  | 'highlight'
  | 'shape'
  | 'text'
  | 'sticky'
  | 'signature'
  | 'note';

export interface AnnotationBase {
  id: string;
  kind: AnnotationKind;
  pageNumber: number; // 1-based
  bbox: [number, number, number, number]; // [x,y,w,h] in page coords
  zIndex: number;
  createdAt: string;
  modifiedAt: string;
  color?: string;
  opacity?: number;
}

export interface InkAnnotation extends AnnotationBase {
  kind: 'ink';
  points: Point[];
  width: number;
  tool: 'pen' | 'pencil' | 'marker' | 'eraser';
}

export interface HighlightAnnotation extends AnnotationBase {
  kind: 'highlight';
  quads: number[][];
}

export interface TextAnnotation extends AnnotationBase {
  kind: 'text';
  text: string;
  fontFamily?: string;
  fontSize?: number;
}

export type Annotation = InkAnnotation | HighlightAnnotation | TextAnnotation | AnnotationBase;