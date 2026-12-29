import { openDatabaseSync } from "expo-sqlite";
import type { StateStorage } from "zustand/middleware";

const db = openDatabaseSync("scenavio.db");
db.execSync("PRAGMA journal_mode=WAL;");
const version = db.getFirstSync<{ user_version: number }>("PRAGMA user_version")!.user_version;
if (version < 1)
  db.withTransactionSync(() => {
    db.execSync(`CREATE TABLE snapshots (id TEXT PRIMARY KEY, value TEXT NOT NULL);
    PRAGMA user_version = 1;`);
  });
export function clearStorage() {
  try { db.execSync("PRAGMA secure_delete = ON;"); } catch { /* Best effort on older SQLite builds. */ }
  db.runSync("DELETE FROM snapshots");
  try { db.execSync("PRAGMA wal_checkpoint(TRUNCATE);"); } catch { /* Best effort if no WAL is active. */ }
}
export const storage: StateStorage = {
  getItem: (id) =>
    db.getFirstSync<{ value: string }>("SELECT value FROM snapshots WHERE id=?", id)?.value ?? null,
  setItem: (id, value) => {
    db.runSync("INSERT OR REPLACE INTO snapshots VALUES (?,?)", id, value);
  },
  removeItem: (id) => {
    db.runSync("DELETE FROM snapshots WHERE id=?", id);
  },
};
