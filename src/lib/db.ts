import Database from '@tauri-apps/plugin-sql';

export interface StoredAnnotation {
  id: string;
  pageNumber: number;
  kind: string;
  data: string;
}

export interface DocumentState {
  documentId: string;
  annotations: StoredAnnotation[];
  currentPage: number;
  zoom: number;
  modifiedAt: string;
}

export interface StoredSnapshot {
  id: string;
  documentId: string;
  createdAt: string;
  annotations: StoredAnnotation[];
}

export function isTauri(): boolean {
  return typeof window !== 'undefined' && Boolean((window as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__);
}

interface SqlDb {
  execute(sql: string, args?: unknown[]): Promise<void>;
  select<T = unknown>(sql: string, args?: unknown[]): Promise<T[]>;
}

type SqlRow = Record<string, unknown>;

let dbPromise: Promise<SqlDb | null> | null = null;

async function getDb(): Promise<SqlDb | null> {
  if (!isTauri()) return null;
  if (!dbPromise) {
    dbPromise = Database.load('sqlite:docink.db').then(async (db: unknown) => {
      const typedDb = db as SqlDb;
      await typedDb.execute(`
        CREATE TABLE IF NOT EXISTS document_state (
          document_id TEXT PRIMARY KEY,
          annotations TEXT NOT NULL,
          current_page INTEGER NOT NULL DEFAULT 1,
          zoom REAL NOT NULL DEFAULT 1,
          modified_at TEXT NOT NULL
        )
      `);
      await typedDb.execute(`
        CREATE TABLE IF NOT EXISTS snapshots (
          id TEXT PRIMARY KEY,
          document_id TEXT NOT NULL,
          created_at TEXT NOT NULL,
          annotations TEXT NOT NULL
        )
      `);
      await typedDb.execute('CREATE INDEX IF NOT EXISTS idx_snapshots_doc ON snapshots(document_id, created_at)');
      return typedDb;
    });
  }
  return dbPromise;
}


export async function loadDocumentState(documentId: string): Promise<DocumentState | null> {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select<SqlRow>('SELECT annotations, current_page, zoom, modified_at FROM document_state WHERE document_id = $1', [documentId]);
  if (!rows || rows.length === 0) return null;
  const row = rows[0];
  let annotations: StoredAnnotation[] = [];
  try { annotations = JSON.parse(String(row.annotations || '[]')); } catch { annotations = []; }
  return {
    documentId,
    annotations,
    currentPage: Number(row.current_page || 1),
    zoom: Number(row.zoom || 1),
    modifiedAt: String(row.modified_at || ''),
  };
}

export async function saveDocumentState(state: DocumentState): Promise<void> {
  const db = await getDb();
  if (!db) return;
  const now = new Date().toISOString();
  await db.execute(
    `INSERT INTO document_state (document_id, annotations, current_page, zoom, modified_at)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT(document_id) DO UPDATE SET
       annotations = excluded.annotations,
       current_page = excluded.current_page,
       zoom = excluded.zoom,
       modified_at = excluded.modified_at`,
    [state.documentId, JSON.stringify(state.annotations), state.currentPage, state.zoom, now],
  );
}

export async function loadSnapshots(documentId: string): Promise<StoredSnapshot[]> {
  const db = await getDb();
  if (!db) return [];
  const rows = await db.select<SqlRow>('SELECT id, document_id, created_at, annotations FROM snapshots WHERE document_id = $1 ORDER BY created_at ASC', [documentId]);
  if (!rows) return [];
  return rows.map((r) => {
    let annotations: StoredAnnotation[] = [];
    try { annotations = JSON.parse(String(r.annotations || '[]')); } catch { annotations = []; }
    return {
      id: String(r.id),
      documentId: String(r.document_id),
      createdAt: String(r.created_at),
      annotations,
    };
  });
}

export async function saveSnapshot(snapshot: StoredSnapshot): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.execute(
    `INSERT OR REPLACE INTO snapshots (id, document_id, created_at, annotations) VALUES ($1, $2, $3, $4)`,
    [snapshot.id, snapshot.documentId, snapshot.createdAt, JSON.stringify(snapshot.annotations)],
  );
}

export async function deleteSnapshots(documentId: string): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.execute('DELETE FROM snapshots WHERE document_id = $1', [documentId]);
}

export function compactSnapshots(items: { id: string; createdAt: string }[], max = 20, retentionDays = 30): { id: string; createdAt: string }[] {
  const cutoff = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
  const sorted = [...items].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  // keep at least last 5
  const keep = new Set(sorted.slice(-5).map((x) => x.id));
  const filtered = sorted.filter((x) => {
    const t = Date.parse(x.createdAt);
    if (Number.isNaN(t) || t >= cutoff) return true;
    return keep.has(x.id);
  });
  if (filtered.length <= max) return filtered;
  return filtered.slice(filtered.length - max);
}
