import { describe, expect, it } from "vitest";
import { documentKey } from "./documentKey";

describe("documentKey", () => {
  it("normalizes separators and case", () => {
    expect(documentKey("C:\\Users\\Ada\\Notes.PDF")).toBe(
      documentKey("c:/users/ada/notes.pdf"),
    );
  });

  it("produces a stable key for the same path", () => {
    expect(documentKey("/home/ada/papers/review.pdf")).toBe(
      documentKey("/home/ada/papers/review.pdf"),
    );
  });

  it("distinguishes different documents", () => {
    expect(documentKey("/home/ada/a.pdf")).not.toBe(
      documentKey("/home/ada/b.pdf"),
    );
  });
});
