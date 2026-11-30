/** Stable, portable key for annotation and version records. */
export function documentKey(documentPath: string): string {
  const normalized = documentPath
    .replace(/\\/g, "/")
    .replace(/\/+/g, "/")
    .replace(/^\/+/, "")
    .toLowerCase();

  let hash = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const mask = 0xffffffffffffffffn;

  for (let i = 0; i < normalized.length; i += 1) {
    hash = ((hash ^ BigInt(normalized.charCodeAt(i))) * prime) & mask;
  }

  return hash.toString(16).padStart(16, "0");
}
