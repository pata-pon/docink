import { describe, expect, it } from "vitest";
import { ANNOTATION_FONT_STACK, drawAnnotation } from "./annotationRender";

describe("annotation text rendering", () => {
  it("uses the portable font stack for raster exports", () => {
    let font = "";
    const ctx = {
      set font(value: string) {
        font = value;
      },
      get font() {
        return font;
      },
      fillText: () => {},
    } as unknown as CanvasRenderingContext2D;
    const viewport = {
      convertToViewportPoint: (x: number, y: number) => [x, y],
    } as never;
    const annotation = {
      id: "text-1",
      pageNumber: 1,
      kind: "text",
      position: { x: 0, y: 0 },
      text: "Hello",
      color: "#000000",
      fontSize: 12,
    } as never;

    drawAnnotation(ctx, annotation, viewport, 1.5, false);

    expect(font).toBe(`18px ${ANNOTATION_FONT_STACK}`);
  });
});
