import { describe, expect, it } from 'vitest';
import { compactSnapshots } from './db';

const DAY = 24 * 60 * 60 * 1000;
const iso = (daysAgo: number) => new Date(Date.now() - daysAgo * DAY).toISOString();

describe('compactSnapshots', () => {
  it('keeps recent snapshots sorted oldest-first', () => {
    const items = [
      { id: 'c', createdAt: iso(1) },
      { id: 'a', createdAt: iso(3) },
      { id: 'b', createdAt: iso(2) },
    ];
    expect(compactSnapshots(items).map((i) => i.id)).toEqual(['a', 'b', 'c']);
  });

  it('caps the retained set at max, keeping the newest', () => {
    const items = Array.from({ length: 30 }, (_, i) => ({
      id: `id-${i}`,
      createdAt: new Date(Date.now() - (30 - i) * 60_000).toISOString(),
    }));
    const out = compactSnapshots(items);
    expect(out).toHaveLength(20);
    expect(out[out.length - 1].id).toBe('id-29');
    expect(out[0].id).toBe('id-10');
  });

  it('drops expired snapshots but always keeps the last 5', () => {
    const items = Array.from({ length: 10 }, (_, i) => ({ id: `old-${i}`, createdAt: iso(60 - i) }));
    const out = compactSnapshots(items);
    expect(out.map((i) => i.id)).toEqual(['old-5', 'old-6', 'old-7', 'old-8', 'old-9']);
  });

  it('handles an empty list', () => {
    expect(compactSnapshots([])).toEqual([]);
  });
});
