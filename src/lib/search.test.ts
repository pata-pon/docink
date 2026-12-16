import { describe, expect, it } from 'vitest';
import { findMatchesInItems, snippetAround } from './search';

const items = [
  { str: 'The quick brown fox', transform: [12, 0, 0, 12, 100, 700], width: 190, height: 12 },
  { str: 'jumps over the lazy dog', transform: [12, 0, 0, 12, 100, 680], width: 230, height: 12 },
  { str: 'THE THE end', transform: [12, 0, 0, 12, 100, 660], width: 110, height: 0 },
];

describe('findMatchesInItems', () => {
  it('is case-insensitive and finds multiple matches per item', () => {
    const matches = findMatchesInItems(items, 3, 'the');
    expect(matches.map((m) => [m.itemIndex, m.start])).toEqual([[0, 0], [1, 11], [2, 0], [2, 4]]);
    expect(matches.every((m) => m.pageNumber === 3)).toBe(true);
  });

  it('positions the match rectangle proportionally within the item', () => {
    const [m] = findMatchesInItems(items, 1, 'brown');
    // charWidth = 190/19 = 10; 'brown' starts at char 10 -> x = 100 + 100
    expect(m.x).toBeCloseTo(200);
    expect(m.y).toBe(700);
    expect(m.width).toBeCloseTo(50);
    expect(m.height).toBe(12);
  });

  it('falls back to a default height when the item reports none', () => {
    const matches = findMatchesInItems(items, 1, 'end');
    expect(matches[0].height).toBe(12);
  });

  it('returns nothing for empty or absent queries', () => {
    expect(findMatchesInItems(items, 1, '')).toEqual([]);
    expect(findMatchesInItems(items, 1, '   ')).toEqual([]);
    expect(findMatchesInItems(items, 1, 'zebra')).toEqual([]);
  });

  it('preserves the matched casing in results', () => {
    const [m] = findMatchesInItems(items, 1, 'QUICK');
    expect(m.matched).toBe('quick');
  });
});

describe('snippetAround', () => {
  it('truncates with ellipses in the middle of long text', () => {
    const text = 'a'.repeat(100) + 'needle' + 'b'.repeat(100);
    const s = snippetAround(text, 100, 6, 10);
    expect(s).toContain('needle');
    expect(s.startsWith('…')).toBe(true);
    expect(s.endsWith('…')).toBe(true);
  });

  it('keeps short text whole without ellipses', () => {
    expect(snippetAround('hello world', 0, 5)).toBe('hello world');
  });
});
