// Document text search core (pure functions over PDF.js text items).
// A "text item" is the subset of a PDF.js TextItem this module needs:
// its string and transform [a,b,c,d,e,f] in PDF page units.

export interface SearchTextItem {
  str: string;
  transform: number[];
  width: number;
  height: number;
}

export interface TextMatch {
  pageNumber: number;
  itemIndex: number;
  /** Character offset of the match within the item's string. */
  start: number;
  /** Matched substring (original casing). */
  matched: string;
  /** Approximate snippet of surrounding item text for result lists. */
  snippet: string;
  /** Match rectangle in PDF page units (x = left, y = baseline). */
  x: number;
  y: number;
  width: number;
  height: number;
}

export function snippetAround(text: string, start: number, length: number, context = 28): string {
  const from = Math.max(0, start - context);
  const to = Math.min(text.length, start + length + context);
  const prefix = from > 0 ? '…' : '';
  const suffix = to < text.length ? '…' : '';
  return `${prefix}${text.slice(from, to).replace(/\s+/g, ' ')}${suffix}`;
}

export function findMatchesInItems(items: SearchTextItem[], pageNumber: number, query: string): TextMatch[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const matches: TextMatch[] = [];
  items.forEach((item, itemIndex) => {
    const haystack = item.str.toLowerCase();
    const x = item.transform?.[4] ?? 0;
    const y = item.transform?.[5] ?? 0;
    const height = item.height && item.height > 0 ? item.height : 12;
    // Approximate per-character width so sub-item matches highlight the right span.
    const charWidth = item.str.length > 0 && item.width > 0 ? item.width / item.str.length : 0;
    let from = 0;
    for (;;) {
      const at = haystack.indexOf(q, from);
      if (at === -1) break;
      matches.push({
        pageNumber,
        itemIndex,
        start: at,
        matched: item.str.slice(at, at + q.length),
        snippet: snippetAround(item.str, at, q.length),
        x: x + at * charWidth,
        y,
        width: Math.max(charWidth * q.length, 1),
        height,
      });
      from = at + Math.max(1, q.length);
    }
  });
  return matches;
}
