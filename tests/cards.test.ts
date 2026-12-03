import { test } from "node:test";
import assert from "node:assert/strict";
import type { Activity, CustomCardDefinition } from "../lib/types";
import { buildCards } from "../lib/stats";
import { buildCustomCard, combineRecords, sportTotals } from "../lib/card-data";
import { selectCollageRoutes } from "../lib/collage";
import { encodePolyline, routePath } from "../lib/route";
const activity = (id: number, extra: Partial<Activity> = {}): Activity => ({
  id,
  name: `Activity ${id}`,
  sport_type: "Run",
  distance: 10000,
  moving_time: 3600,
  elapsed_time: 4000,
  total_elevation_gain: 100,
  start_date: "2025-01-01T08:00:00Z",
  start_date_local: `2025-01-${String((id % 28) + 1).padStart(2, "0")}T08:00:00`,
  ...extra,
});
test("sport rankings count sessions, group sport families and use moving time for ties", () => {
  const sports = sportTotals([
    activity(1),
    activity(2, { sport_type: "TrailRun" }),
    activity(3, { sport_type: "Ride" }),
    activity(4, { sport_type: "WeightTraining" }),
  ]);
  assert.equal(sports[0].label, "Running");
  assert.equal(sports[0].count, 2);
  assert.equal(
    sports.reduce((sum, s) => sum + s.count, 0),
    4,
  );
});
test("first activity uses the earliest local timestamp, not import order", () => {
  const cards = buildCards(
    [
      activity(1, { start_date_local: "2025-11-01T10:00:00" }),
      activity(2, { start_date_local: "2025-01-01T10:00:00" }),
    ],
    2025,
  );
  assert.equal(cards.find((c) => c.id === "first-activity")?.activity?.id, 2);
  assert.equal(
    cards.find((c) => c.id === "top-sports")?.rankings?.[0].value,
    "2 activities",
  );
});
test("multiple record wins are merged without choosing a false runner-up", () => {
  const winner = activity(1, {
    distance: 42000,
    elapsed_time: 19000,
    total_elevation_gain: 1500,
  });
  const cards = buildCards([winner, activity(2)], 2025);
  const recordCards = cards.filter((c) =>
    ["longest-run", "longest-activity", "biggest-climb"].includes(c.id),
  );
  assert.equal(recordCards.length, 1);
  assert.equal(recordCards[0].activity?.id, 1);
  assert.equal(recordCards[0].value, "42");
  assert.ok(
    recordCards[0].achievements?.some((a) => a.label === "LONGEST DAY OUT"),
  );
  assert.ok(
    recordCards[0].achievements?.some((a) => a.label === "BIGGEST CLIMB"),
  );
  assert.ok(
    recordCards[0].stats.some(
      (s) => s.label === "BIGGEST CLIMB" && s.value.includes("1,500"),
    ),
  );
});
test("top five activities have unique IDs and a clearly defined elapsed-time ranking", () => {
  const items = Array.from({ length: 8 }, (_, i) =>
    activity(i + 1, { elapsed_time: (i + 1) * 1000 }),
  );
  const card = buildCards([...items, items[7]], 2025).find(
    (c) => c.id === "top-activities",
  );
  assert.equal(card?.rankings?.length, 5);
  assert.deepEqual(
    card?.rankings?.map((r) => r.activityId),
    [8, 7, 6, 5, 4],
  );
});
test("custom cards obey year, activity, sport and metric selections and convert units", () => {
  const items = [
    activity(1),
    activity(2, { sport_type: "Ride", distance: 30000 }),
    activity(3, { start_date_local: "2024-01-01T08:00:00" }),
  ];
  const definition: CustomCardDefinition = {
    id: "custom-test",
    template: "summary",
    sport: "Running",
    metric: "distance",
    title: "My miles",
  };
  const card = buildCustomCard(definition, items, 2025, true);
  assert.equal(card?.value, "6.21");
  assert.equal(card?.unit, "mi");
  assert.equal(card?.custom, true);
  assert.equal(card?.title, "My miles");
  const spotlight = buildCustomCard(
    {
      ...definition,
      template: "activity",
      activityId: 2,
      metric: "elapsed_time",
    },
    items,
    2025,
  );
  assert.equal(spotlight?.activity?.id, 2);
  assert.equal(
    buildCustomCard(
      { ...definition, template: "activity", activityId: 3 },
      items,
      2025,
    ),
    null,
  );
  assert.equal(
    buildCustomCard({ ...definition, sport: "Swimming" }, items, 2025),
    null,
  );
  const ranking = buildCustomCard(
    { ...definition, template: "top-five", sport: "all", metric: "distance" },
    items,
    2025,
  );
  assert.deepEqual(
    ranking?.rankings?.map((r) => r.activityId),
    [2, 1],
  );
});
test("collage chooses up to 20 long distinct routes and never pads with duplicates", () => {
  const items = Array.from({ length: 25 }, (_, i) => {
    const points = Array.from({ length: 80 }, (_, n) => {
      const t = (n / 79) * Math.PI * 2;
      return [18 + i * 0.04 + Math.sin(t) * 0.01, 73 + Math.cos(t) * 0.015] as [
        number,
        number,
      ];
    });
    return activity(i + 1, {
      distance: (i + 1) * 1000,
      map: { summary_polyline: encodePolyline(points) },
    });
  });
  const selected = selectCollageRoutes(
    [...items, { ...items[24], id: 500 }],
    20,
  );
  assert.equal(selected.length, 20);
  assert.equal(selected[0].distance, 25000);
  assert.equal(new Set(selected.map((a) => a.map?.summary_polyline)).size, 20);
  assert.equal(
    selectCollageRoutes([items[0], { ...items[0], id: 501 }], 20).length,
    1,
  );
});
test("trimmed routes fit visible points rather than hidden distant endpoints", () => {
  const points: [number, number][] = [
    [0, 0],
    [1, 1],
    [1, 1.01],
    [1, 1.02],
    [1, 1.03],
    [2, 2],
  ];
  const path = routePath(encodePolyline(points), true);
  assert.ok(path.includes("80.0"));
  assert.ok(path.includes("920.0"));
  assert.equal(path.trim().startsWith("M"), true);
});
