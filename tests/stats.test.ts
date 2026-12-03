import { test } from "node:test";
import assert from "node:assert/strict";
import { parseStrength } from "../lib/strength";
import { buildCards } from "../lib/stats";
import { decodePolyline, routePath } from "../lib/route";
import type { Activity } from "../lib/types";
const activity = (
  id: number,
  date: string,
  extra: Partial<Activity> = {},
): Activity => ({
  id,
  name: "Test",
  sport_type: "Run",
  distance: 10000,
  moving_time: 3600,
  elapsed_time: 4000,
  total_elevation_gain: 100,
  start_date: date + "Z",
  start_date_local: date,
  ...extra,
});
test("strength parses Hevy lines, explicit repeated sets, decimal commas and pounds", () => {
  const sets = parseStrength(
    "Bench Press\n1: 80 kg x 8\n2: 82,5 kg × 6 reps\nSquat\n3 sets x 100 lb x 10",
  );
  assert.equal(sets.length, 5);
  assert.equal(sets[0].exercise, "Bench Press");
  assert.equal(sets[1].weightKg, 82.5);
  assert.ok(Math.abs(sets[2].weightKg - 45.359237) < 0.00001);
});
test("unrecognized, assisted and bodyweight entries never invent volume", () => {
  assert.deepEqual(
    parseStrength(
      "Pull Up (Assisted)\n1: 40 kg x 8\nPush Up (Bodyweight)\n1: 70 kg x 12\n10 reps\nNo weights here",
    ),
    [],
  );
});
test("year membership follows local date; duplicate IDs count once", () => {
  const a = activity(1, "2025-12-31T23:00:00", {
    start_date: "2026-01-01T04:00:00Z",
  });
  const cards = buildCards([a, a, activity(2, "2026-01-01T01:00:00")], 2025);
  assert.equal(cards[0].stats[0].value, "1");
  assert.equal(cards.find((c) => c.id === "running")?.value, "10");
});
test("records distinguish distance and elapsed time and exclude ebikes from cycling totals", () => {
  const cards = buildCards(
    [
      activity(1, "2025-01-01T08:00:00"),
      activity(2, "2025-01-03T08:00:00", {
        sport_type: "Ride",
        distance: 50000,
      }),
      activity(3, "2025-01-04T08:00:00", {
        sport_type: "Hike",
        elapsed_time: 10000,
      }),
      activity(4, "2025-01-05T08:00:00", {
        sport_type: "EBikeRide",
        distance: 100000,
      }),
    ],
    2025,
  );
  assert.equal(cards.find((c) => c.id === "longest-activity")?.activity?.id, 3);
  assert.equal(cards.find((c) => c.id === "longest-ride")?.activity?.id, 2);
  assert.equal(cards.find((c) => c.id === "cycling")?.value, "50");
});
test("consistency counts unique days and streaks across months", () => {
  const cards = buildCards(
    [
      activity(1, "2025-01-31T08:00:00"),
      activity(2, "2025-02-01T08:00:00"),
      activity(3, "2025-02-01T10:00:00"),
      activity(4, "2025-02-03T10:00:00"),
    ],
    2025,
  );
  const c = cards.find((c) => c.id === "consistency");
  assert.equal(c?.value, "3");
  assert.equal(c?.stats[0].value, "2 days");
});
test("strength summaries are based on parsed sessions and units convert", () => {
  const a = activity(1, "2025-01-01T08:00:00", {
    sport_type: "WeightTraining",
    description: "Bench Press\n1: 100 kg x 5",
  });
  assert.equal(
    buildCards([a], 2025).find((c) => c.id === "strength")?.value,
    "500",
  );
  const records = buildCards([a], 2025, true);
  assert.ok(
    records.some(
      (c) =>
        (c.id === "heaviest" && c.value === "220.5") ||
        c.achievements?.some(
          (award) =>
            award.label === "HEAVIEST RECORDED SET" &&
            award.value.startsWith("220.5"),
        ),
    ),
  );
  assert.equal(
    buildCards([a], 2025).some((c) => c.id === "longest-run"),
    false,
  );
});
test("empty year produces no invented cards", () =>
  assert.deepEqual(buildCards([], 2025), []));
test("polyline decoding handles known coordinates and rejects malformed data", () => {
  assert.deepEqual(decodePolyline("_p~iF~ps|U_ulLnnqC_mqNvxq`@"), [
    [38.5, -120.2],
    [40.7, -120.95],
    [43.252, -126.453],
  ]);
  assert.equal(decodePolyline("~~~~~~").length, 0);
  assert.ok(routePath("_p~iF~ps|U_ulLnnqC_mqNvxq`@").startsWith("M"));
});
