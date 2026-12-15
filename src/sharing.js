export const shareTools = ["url-shortener", "image-hosting"];
export const dailyLimits = { links: 50, images: 20 };
export const maxImageBytes = 5 * 1024 * 1024;
export const maxLinkBytes = 20_000;
const utf8 = new TextEncoder();
export function linkBytes(input) {
  const raw = utf8.encode(input).length;
  if (raw > maxLinkBytes) return raw;
  try {
    return Math.max(raw, utf8.encode(new URL(input).href).length);
  } catch {
    return raw;
  }
}

export const usageSchema = [
  `CREATE TABLE IF NOT EXISTS share_usage (
    code TEXT PRIMARY KEY, day INTEGER NOT NULL, kind TEXT NOT NULL,
    network TEXT NOT NULL, browser TEXT NOT NULL)`,
  "CREATE INDEX IF NOT EXISTS usage_ip ON share_usage(day,kind,network)",
  "CREATE INDEX IF NOT EXISTS usage_fp ON share_usage(day,kind,browser)",
];
export const sharesTable = `CREATE TABLE IF NOT EXISTS shares (
    code TEXT PRIMARY KEY, kind TEXT NOT NULL, destination TEXT, mime TEXT,
    bytes INTEGER, created INTEGER NOT NULL, owner TEXT NOT NULL,
    disabled INTEGER NOT NULL DEFAULT 0)`;
export const sharingSchema = [
  "CREATE TABLE IF NOT EXISTS share_key (id INTEGER PRIMARY KEY, secret TEXT NOT NULL)",
  "INSERT OR IGNORE INTO share_key VALUES (1,hex(randomblob(32)))",
  ...usageSchema,
  sharesTable,
];
