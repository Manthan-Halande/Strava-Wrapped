import { Open, type File as ZipFile } from "unzipper";
import { basename, posix } from "node:path";
import type { Readable } from "node:stream";
import { parseArchiveCsv } from "./archive-csv";
import { readRoute, MAX_ROUTE_BYTES } from "./archive-routes";
import type { Activity, ArchiveInfo } from "./types";
export const MAX_ARCHIVE_BYTES = 2 * 1024 * 1024 * 1024;
export async function boundedBuffer(
  stream: Readable,
  limit: number,
): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  try {
    for await (const chunk of stream) {
      const buffer = Buffer.from(chunk);
      size += buffer.length;
      if (size > limit)
        throw new Error(
          "A file in this archive exceeds the supported size limit.",
        );
      chunks.push(buffer);
    }
    return Buffer.concat(chunks);
  } finally {
    stream.destroy();
  }
}
const safePath = (value: string) => {
  const p = posix.normalize(value.replace(/\\/g, "/"));
  return p.startsWith("/") || p === ".." || p.startsWith("../")
    ? ""
    : p.replace(/^\.\//, "");
};
export async function importArchive(
  path: string,
  filename: string,
  timeZone: string,
  displayName: string,
): Promise<{ activities: Activity[]; info: ArchiveInfo }> {
  let entries: ZipFile[] = [];
  let csv: string,
    prefix = "";
  if (/\.csv$/i.test(filename)) {
    const { createReadStream } = await import("node:fs");
    csv = (
      await boundedBuffer(createReadStream(path), 64 * 1024 * 1024)
    ).toString("utf8");
  } else {
    let directory;
    try {
      directory = await Open.file(path);
    } catch {
      throw new Error(
        "This file is not a readable ZIP archive. Select the original ZIP downloaded from Strava.",
      );
    }
    entries = directory.files.filter(
      (f) =>
        f.type === "File" &&
        safePath(f.path) &&
        !f.path.startsWith("__MACOSX/"),
    );
    if (entries.length > 100000)
      throw new Error("This archive contains too many files.");
    const summaries = entries.filter((f) =>
      /(^|\/)activities\.csv$/i.test(f.path),
    );
    if (summaries.length !== 1)
      throw new Error(
        summaries.length
          ? "This ZIP contains multiple Strava archives. Choose one original archive."
          : "Could not find activities.csv in this ZIP. Choose the account archive from Strava’s download email.",
      );
    const summary = summaries[0];
    if (summary.uncompressedSize > 64 * 1024 * 1024)
      throw new Error("The activity summary exceeds the 64 MB limit.");
    prefix = summary.path.slice(0, -"activities.csv".length);
    csv = (await boundedBuffer(summary.stream(), 64 * 1024 * 1024)).toString(
      "utf8",
    );
  }
  const result = parseArchiveCsv(csv, timeZone);
  if (!result.rows.length)
    throw new Error(
      "No valid activities were found. Your existing library has not been changed.",
    );
  const byPath = new Map(entries.map((entry) => [safePath(entry.path), entry]));
  const byName = new Map<string, ZipFile[]>();
  for (const entry of entries) {
    const key = basename(entry.path);
    byName.set(key, [...(byName.get(key) || []), entry]);
  }
  let missingFiles = 0,
    failedRoutes = 0,
    unsupportedFiles = 0;
  const activities: Activity[] = [];
  for (const row of result.rows) {
    const a = row.activity;
    if (row.filename) {
      const key = safePath(row.filename);
      const candidates = byName.get(basename(key));
      const file = key
        ? byPath.get(prefix + key) ||
          byPath.get(key) ||
          (candidates?.length === 1 ? candidates[0] : undefined)
        : undefined;
      if (!file) missingFiles++;
      else if (!/\.(gpx|tcx|fit)(\.gz)?$/i.test(file.path)) unsupportedFiles++;
      else
        try {
          if (file.uncompressedSize > MAX_ROUTE_BYTES)
            throw new Error("Oversized route");
          const route = await readRoute(
            await boundedBuffer(file.stream(), MAX_ROUTE_BYTES),
            file.path,
          );
          if (route) a.map = { summary_polyline: route };
        } catch {
          failedRoutes++;
        }
    }
    activities.push(a);
  }
  const unique = [...new Map(activities.map((a) => [a.id, a])).values()];
  const warnings = [...result.warnings];
  if (missingFiles)
    warnings.push(
      `${missingFiles} referenced activity files were not included. Summary stats and descriptions were still imported.`,
    );
  if (failedRoutes)
    warnings.push(
      `${failedRoutes} route files could not be read. Their activity summaries were kept.`,
    );
  if (unsupportedFiles)
    warnings.push(
      `${unsupportedFiles} activity files use an unsupported format. Their activity summaries were kept.`,
    );
  if (unique.length < activities.length)
    warnings.push(
      `${activities.length - unique.length} duplicate activity IDs were merged.`,
    );
  if (/\.csv$/i.test(filename))
    warnings.push(
      "CSV-only import: route maps need the original ZIP with its activity files.",
    );
  return {
    activities: unique,
    info: {
      source: "archive",
      filename: basename(filename),
      importedAt: new Date().toISOString(),
      displayName: displayName.trim().slice(0, 80) || "My training year",
      timeZone,
      activityCount: unique.length,
      routeCount: unique.filter((a) => a.map?.summary_polyline).length,
      descriptionCount: unique.filter((a) => a.description?.trim()).length,
      years: [
        ...new Set(unique.map((a) => Number(a.start_date_local.slice(0, 4)))),
      ].sort((a, b) => b - a),
      skipped: result.skipped,
      warnings,
    },
  };
}
