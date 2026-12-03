import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { gzipSync } from "node:zlib";
import { parseArchiveCsv, archiveDate } from "../lib/archive-csv";
import { readRoute } from "../lib/archive-routes";
import { decodePolyline } from "../lib/route";
import { importArchive } from "../lib/archive";
import {
  gpx,
  tcx,
  fitFixture,
  csvFixture,
  zipFixture,
} from "./archive-fixtures";
test("CSV keeps duplicate raw distance columns in metres, multiline descriptions and quoted names", () => {
  const data = parseArchiveCsv(csvFixture());
  assert.equal(data.rows.length, 5);
  assert.equal(data.rows[0].activity.distance, 10000);
  assert.equal(data.rows[0].activity.name, "Morning, miles");
  assert.equal(
    data.rows[2].activity.description,
    "Bench Press\n1: 80 kg x 8\n2: 85 kg x 6",
  );
  assert.equal(data.rows[2].activity.sport_type, "WeightTraining");
  assert.equal(data.rows[0].activity.moving_time, 3600);
});
test("UTC archive dates convert deterministically across the local year boundary", () => {
  const csv =
    "Activity ID,Activity Date,Activity Type,Distance\n1,2025-12-31T23:30:00Z,Run,10";
  const data = parseArchiveCsv(csv, "Asia/Kolkata");
  assert.equal(data.rows[0].activity.start_date_local, "2026-01-01T05:00:00");
  assert.equal(data.rows[0].activity.distance, 10000);
  assert.equal(
    archiveDate("Jan 1, 2025, 12:00:00 AM")?.toISOString(),
    "2025-01-01T00:00:00.000Z",
  );
  assert.equal(archiveDate("Feb 31, 2025, 1:00:00 PM"), null);
});
test("CSV validation rejects unrelated files and skips bad rows rather than inventing dates", () => {
  assert.throws(() => parseArchiveCsv("Name,Count\nA,1"), /not a Strava/);
  const result = parseArchiveCsv(
    "Activity ID,Activity Date,Activity Type\nno,invalid,Run",
  );
  assert.equal(result.rows.length, 0);
  assert.equal(result.skipped, 1);
});
test("GPX, gzipped TCX, and gzipped FIT yield valid degree coordinates", async () => {
  for (const [buffer, name] of [
    [Buffer.from(gpx), "route.gpx"],
    [gzipSync(tcx), "route.tcx.gz"],
    [gzipSync(fitFixture()), "route.fit.gz"],
  ] as const) {
    const path = await readRoute(buffer, name);
    const points = decodePolyline(path);
    assert.ok(points.length >= 2, name);
    assert.ok(Math.abs(points[0][0] - 18.52) < 0.0001, name);
    assert.ok(Math.abs(points[0][1] - 73.85) < 0.0001, name);
  }
});
test("unsafe or malformed route XML is rejected", async () => {
  await assert.rejects(
    readRoute(
      Buffer.from(
        '<!DOCTYPE x [<!ENTITY y SYSTEM "file:///etc/passwd">]><gpx/>',
      ),
      "route.gpx",
    ),
  );
  await assert.rejects(readRoute(Buffer.from("<gpx>"), "route.gpx"));
});
test("nested ZIP archive imports summaries and matched routes while retaining missing-file summaries", async () => {
  const dir = await mkdtemp(join(tmpdir(), "wrapped-archive-test-"));
  try {
    const path = join(dir, "test.zip");
    await writeFile(path, await zipFixture());
    const result = await importArchive(path, "test.zip", "UTC", "Test Athlete");
    assert.equal(result.activities.length, 5);
    assert.equal(result.info.routeCount, 3);
    assert.equal(result.info.descriptionCount, 2);
    assert.equal(result.info.displayName, "Test Athlete");
    assert.deepEqual(result.info.years, [2025]);
    assert.ok(result.info.warnings.some((w) => w.includes("1 referenced")));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
test("CSV-only import keeps summaries with a clear missing-map note", async () => {
  const dir = await mkdtemp(join(tmpdir(), "wrapped-csv-test-"));
  try {
    const path = join(dir, "activities.csv");
    await writeFile(path, csvFixture());
    const result = await importArchive(path, "activities.csv", "UTC", "Tester");
    assert.equal(result.info.routeCount, 0);
    assert.equal(result.activities.length, 5);
    assert.ok(result.info.warnings.some((w) => w.includes("CSV-only")));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
