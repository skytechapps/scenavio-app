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
