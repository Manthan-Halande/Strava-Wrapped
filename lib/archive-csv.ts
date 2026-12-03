import { parse } from "csv-parse/sync";
import type { Activity } from "./types";
export interface ArchiveRow {
  activity: Activity;
  filename: string;
}
export interface CsvResult {
  rows: ArchiveRow[];
  skipped: number;
  warnings: string[];
}
const numeric = (value: string | undefined): number | undefined => {
  if (!value?.trim()) return;
  const n = Number(value.replace(/,/g, ""));
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};
export function localDate(utc: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(utc);
  const get = (key: string) => parts.find((p) => p.type === key)?.value;
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}:${get("second")}`;
}
export function archiveDate(value: string): Date | null {
  let text = value.trim();
  const english = text.match(
    /^([A-Za-z]{3,9})\s+(\d{1,2}),?\s+(\d{4}),?\s+(\d{1,2}):(\d{2}):(\d{2})(?:\s*(AM|PM))?$/i,
  );
  if (english) {
    const month = [
      "jan",
      "feb",
      "mar",
      "apr",
      "may",
      "jun",
      "jul",
      "aug",
      "sep",
      "oct",
      "nov",
      "dec",
    ].indexOf(english[1].slice(0, 3).toLowerCase());
    let hour = Number(english[4]);
    if (english[7]) hour = (hour % 12) + (/pm/i.test(english[7]) ? 12 : 0);
    if (
      month < 0 ||
      hour > 23 ||
      Number(english[5]) > 59 ||
      Number(english[6]) > 59
    )
      return null;
    const date = new Date(
      Date.UTC(
        Number(english[3]),
        month,
        Number(english[2]),
        hour,
        Number(english[5]),
        Number(english[6]),
      ),
    );
    return date.getUTCMonth() === month ? date : null;
  }
  if (!/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(text)) return null;
  text = text.replace(" ", "T");
  if (!/(Z|[+-]\d\d:?\d\d)$/i.test(text)) text += "Z";
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
}
const sports: Record<string, string> = {
  run: "Run",
  "trail run": "TrailRun",
  "virtual run": "VirtualRun",
  ride: "Ride",
  cycling: "Ride",
  "virtual ride": "VirtualRide",
  "gravel ride": "GravelRide",
  "mountain bike ride": "MountainBikeRide",
  "e-bike ride": "EBikeRide",
  "e-mountain bike ride": "EMountainBikeRide",
  "weight training": "WeightTraining",
  weighttraining: "WeightTraining",
  workout: "Workout",
  walk: "Walk",
  hike: "Hike",
  swim: "Swim",
  yoga: "Yoga",
  elliptical: "Elliptical",
  "stair-stepper": "StairStepper",
};
export function parseArchiveCsv(csv: string, timeZone = "UTC"): CsvResult {
  new Intl.DateTimeFormat("en", { timeZone });
  const records = parse(csv, {
    bom: true,
    skip_empty_lines: true,
    relax_column_count: true,
    max_record_size: 2 * 1024 * 1024,
  }) as string[][];
  const header = records.shift()?.map((h) => h.trim().toLowerCase()) || [];
  for (const required of ["activity id", "activity date", "activity type"])
    if (!header.includes(required))
      throw new Error(
        "This is not a Strava activities.csv file. Choose the full account archive ZIP, or its activities.csv.",
      );
  const indexes = (key: string) =>
    header.flatMap((h, i) => (h === key ? [i] : []));
  const rows: ArchiveRow[] = [],
    warnings: string[] = [];
  let skipped = 0,
    missingMoving = 0;
  if (records.length > 100000)
    throw new Error(
      "This archive has more than 100,000 activities. Split it into smaller exports.",
    );
  for (const record of records) {
    const text = (key: string) => {
      const ix = indexes(key);
      return ix.map((i) => record[i] || "").find((v) => v.trim()) || "";
    };
    const lastNumber = (key: string) => {
      const ix = indexes(key);
      for (let n = ix.length - 1; n >= 0; n--) {
        const value = numeric(record[ix[n]]);
        if (value !== undefined) return value;
      }
      return undefined;
    };
    const id = Number(text("activity id")),
      date = archiveDate(text("activity date"));
    if (
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      !date ||
      date.getUTCFullYear() < 2000 ||
      date.getUTCFullYear() > new Date().getUTCFullYear() + 1
    ) {
      skipped++;
      continue;
    }
    const distanceIndexes = indexes("distance");
    const detailedDistance =
      distanceIndexes.length > 1
        ? numeric(record[distanceIndexes.at(-1)!])
        : undefined;
    // Strava's first Distance column is a display value in km; the later raw field is metres.
    const distance =
      detailedDistance ?? (numeric(record[distanceIndexes[0]]) || 0) * 1000;
    const elapsed = lastNumber("elapsed time") ?? 0,
      moving = lastNumber("moving time");
    if (moving === undefined) missingMoving++;
    const rawSport = text("activity type");
    const sport =
      sports[rawSport.toLowerCase()] ||
      rawSport.replace(/[^a-zA-Z0-9]/g, "") ||
      "Workout";
    rows.push({
      filename: text("filename").replace(/\\/g, "/"),
      activity: {
        id,
        name: text("activity name") || "Untitled activity",
        sport_type: sport,
        distance,
        moving_time: moving ?? 0,
        elapsed_time: elapsed,
        total_elevation_gain: lastNumber("elevation gain") ?? 0,
        start_date: date.toISOString(),
        start_date_local: localDate(date, timeZone),
        description: text("activity description"),
        average_heartrate: lastNumber("average heart rate"),
        average_watts: lastNumber("average watts"),
        detailed: true,
      },
    });
  }
  if (skipped)
    warnings.push(`${skipped} rows had invalid IDs or dates and were skipped.`);
  if (missingMoving)
    warnings.push(
      `${missingMoving} activities lack moving time. Their time contribution is zero; elapsed time is still available.`,
    );
  return { rows, skipped, warnings };
}
