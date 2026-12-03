import "server-only";
import Database from "better-sqlite3";
import { mkdirSync, chmodSync } from "node:fs";
import { join } from "node:path";
import type { Activity } from "./types";
let db: Database.Database;
export function database() {
  if (!db) {
    const dir = process.env.WRAPPED_DATA_DIR || join(process.cwd(), ".data");
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    db = new Database(join(dir, "wrapped.sqlite"));
    chmodSync(join(dir, "wrapped.sqlite"), 0o600);
    db.pragma("journal_mode = WAL");
    db.exec(
      "CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL); CREATE TABLE IF NOT EXISTS activities (id INTEGER PRIMARY KEY, year INTEGER NOT NULL, data TEXT NOT NULL);",
    );
  }
  return db;
}
export function getSetting<T>(key: string): T | null {
  const row = database()
    .prepare("SELECT value FROM settings WHERE key=?")
    .get(key) as { value: string } | undefined;
  return row ? JSON.parse(row.value) : null;
}
export function setSetting(key: string, value: unknown) {
  database()
    .prepare("INSERT OR REPLACE INTO settings (key,value) VALUES (?,?)")
    .run(key, JSON.stringify(value));
}
export function saveActivity(a: Activity) {
  const old = database()
    .prepare("SELECT data FROM activities WHERE id=?")
    .get(a.id) as { data: string } | undefined;
  const previous = old ? (JSON.parse(old.data) as Activity) : null;
  const merged = { ...previous, ...a };
  if (previous?.detailed && !a.detailed) {
    merged.description = previous.description;
    merged.detailed = true;
  }
  database()
    .prepare("INSERT OR REPLACE INTO activities (id,year,data) VALUES (?,?,?)")
    .run(a.id, Number(a.start_date_local.slice(0, 4)), JSON.stringify(merged));
}
export function getActivities(year: number): Activity[] {
  return (
    database()
      .prepare("SELECT data FROM activities WHERE year=?")
      .all(year) as { data: string }[]
  ).map((r) => JSON.parse(r.data));
}
export function clearData() {
  database().exec("DELETE FROM activities; DELETE FROM settings;");
}

export function replaceArchive(
  activities: Activity[],
  info: import("./types").ArchiveInfo,
) {
  const store = database();
  store.transaction(() => {
    store.exec("DELETE FROM activities; DELETE FROM settings;");
    const insert = store.prepare(
      "INSERT OR REPLACE INTO activities (id,year,data) VALUES (?,?,?)",
    );
    for (const activity of activities)
      insert.run(
        activity.id,
        Number(activity.start_date_local.slice(0, 4)),
        JSON.stringify(activity),
      );
    setSetting("archive", info);
  })();
}
export function dataDirectory() {
  return process.env.WRAPPED_DATA_DIR || join(process.cwd(), ".data");
}
