import type { Activity, StoryCard } from "./types";
import { parseStrength } from "./strength";
import {
  sportTotals,
  spotlight,
  rankActivities,
  combineRecords,
} from "./card-data";
import { selectCollageRoutes } from "./collage";
export const isRun = (a: Activity) =>
  ["Run", "TrailRun", "VirtualRun"].includes(a.sport_type);
export const isRide = (a: Activity) =>
  ["Ride", "GravelRide", "MountainBikeRide", "VirtualRide"].includes(
    a.sport_type,
  );
export const duration = (seconds: number) =>
  `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
export function buildCards(
  input: Activity[],
  year: number,
  imperial = false,
): StoryCard[] {
  const activities = [
    ...new Map(
      input
        .filter((a) => a.start_date_local.startsWith(String(year)))
        .map((a) => [a.id, a]),
    ).values(),
  ];
  if (!activities.length) return [];
  const factor = imperial ? 1609.344 : 1000,
    unit = imperial ? "mi" : "km";
  const sum = (
    arr: Activity[],
    key: "distance" | "moving_time" | "total_elevation_gain",
  ) => arr.reduce((v, a) => v + (a[key] || 0), 0);
  const num = (n: number, d = 0) =>
    n.toLocaleString("en-US", { maximumFractionDigits: d });
  const days = [
    ...new Set(activities.map((a) => a.start_date_local.slice(0, 10))),
  ].sort();
  const runs = activities.filter(isRun),
    rides = activities.filter(isRide);
  const hours = duration(sum(activities, "moving_time"));
  const cards: StoryCard[] = [
    {
      id: "intro",
      kind: "intro",
      eyebrow: "YOUR YEAR IN MOTION",
      title: "You made\nit happen.",
      value: num(days.length),
      unit: "active days",
      subtitle: "Every early start. Every extra mile. All yours.",
      stats: [
        { label: "ACTIVITIES", value: num(activities.length) },
        {
          label: "RUNNING",
          value: `${num(sum(runs, "distance") / factor, 1)} ${unit}`,
        },
        {
          label: "CYCLING",
          value: `${num(sum(rides, "distance") / factor, 1)} ${unit}`,
        },
        { label: "TIME IN MOTION", value: hours },
      ],
    },
  ];
  for (const [id, arr, label] of [
    ["running", runs, "running"],
    ["cycling", rides, "riding"],
  ] as const) {
    if (!arr.length) continue;
    const bars = Array.from(
      { length: 12 },
      (_, m) =>
        sum(
          arr.filter((a) => Number(a.start_date_local.slice(5, 7)) === m + 1),
          "distance",
        ) / factor,
    );
    cards.push({
      id,
      kind: id,
      eyebrow: `THE ${label.toUpperCase()} YEAR`,
      title:
        label === "running"
          ? "One foot.\nThen the other."
          : "Life in the\nbig ring.",
      value: num(sum(arr, "distance") / factor, 1),
      unit,
      subtitle: `Your ${label} year, one ${imperial ? "mile" : "kilometre"} at a time.`,
      stats: [
        {
          label: label === "running" ? "RUNS" : "RIDES",
          value: String(arr.length),
        },
        { label: "MOVING TIME", value: duration(sum(arr, "moving_time")) },
        {
          label: "ELEVATION",
          value: `${num(sum(arr, "total_elevation_gain") * (imperial ? 3.28084 : 1))} ${imperial ? "ft" : "m"}`,
        },
      ],
      bars,
    });
  }
  const sports = sportTotals(activities),
    favourite = sports[0];
  cards.splice(
    1,
    0,
    {
      id: "most-sport",
      kind: "sport",
      eyebrow: "YOUR MOST-DONE SPORT",
      title: "Your kind\nof movement.",
      value: String(favourite.count),
      unit: "activities",
      subtitle: favourite.label,
      stats: [
        {
          label: "SHARE OF YOUR YEAR",
          value: `${Math.round((favourite.count / activities.length) * 100)}%`,
        },
        { label: "MOVING TIME", value: duration(favourite.time) },
      ],
    },
    {
      id: "top-sports",
      kind: "ranking",
      eyebrow: "YOUR TOP FIVE SPORTS",
      title: "The ways\nyou moved.",
      value: String(sports.length),
      unit: "sports this year",
      subtitle: "Ranked by activity count. Ties use moving time.",
      rankings: sports
        .slice(0, 5)
        .map((s) => ({
          label: s.label,
          value: `${s.count} activities`,
          detail: `${Math.round((s.count / activities.length) * 100)}% of your year · ${duration(s.time)}`,
        })),
      stats: [],
    },
  );
  const first = [...activities].sort(
    (a, b) =>
      a.start_date_local.localeCompare(b.start_date_local) || a.id - b.id,
  )[0];
  cards.push({
    ...spotlight(
      first,
      first.distance > 0 ? "distance" : "elapsed_time",
      imperial,
    ),
    id: "first-activity",
    eyebrow: "YOUR FIRST ACTIVITY THIS YEAR",
    title: "This is where\nit started.",
    stats: [
      { label: "DATE", value: first.start_date_local.slice(0, 10) },
      ...spotlight(first, "distance", imperial).stats.slice(0, 2),
    ],
  });
  const five = rankActivities(activities, "elapsed_time", imperial);
  cards.push({
    id: "top-activities",
    kind: "ranking",
    eyebrow: "YOUR TOP FIVE ACTIVITIES",
    title: "Five days.\nSo many stories.",
    value: String(five.length),
    unit: "longest activities",
    subtitle: "Ranked by elapsed time, across all sports.",
    rankings: five,
    stats: [],
  });
  const record = (
    id: string,
    arr: Activity[],
    key: "distance" | "elapsed_time" | "total_elevation_gain",
    eyebrow: string,
    title: string,
  ) => {
    if (!arr.length) return;
    const activity = arr.reduce((a, b) => (a[key] >= b[key] ? a : b));
    if (!activity[key]) return;
    let value = num(activity.distance / factor, 2),
      u = unit;
    if (key === "elapsed_time") {
      value = duration(activity.elapsed_time);
      u = "elapsed";
    }
    if (key === "total_elevation_gain") {
      value = num(activity.total_elevation_gain * (imperial ? 3.28084 : 1));
      u = imperial ? "ft climbed" : "m climbed";
    }
    const speed =
      activity.moving_time > 0
        ? activity.distance / factor / (activity.moving_time / 3600)
        : 0;
    const pace =
      activity.distance > 0
        ? Math.round(activity.moving_time / (activity.distance / factor))
        : 0;
    cards.push({
      id,
      kind: "record",
      eyebrow,
      title,
      value,
      unit: u,
      subtitle: activity.name,
      activity,
      stats: [
        { label: "MOVING TIME", value: duration(activity.moving_time) },
        {
          label: isRun(activity) ? `PACE / ${unit.toUpperCase()}` : "DISTANCE",
          value: isRun(activity)
            ? `${Math.floor(pace / 60)}:${String(Math.round(pace % 60)).padStart(2, "0")}`
            : `${num(activity.distance / factor, 1)} ${unit}`,
        },
        {
          label: isRide(activity) ? "AVG SPEED" : "ELEVATION",
          value: isRide(activity)
            ? `${num(speed, 1)} ${unit}/h`
            : `${num(activity.total_elevation_gain * (imperial ? 3.28084 : 1))} ${imperial ? "ft" : "m"}`,
        },
      ],
    });
  };
  record(
    "longest-run",
    runs,
    "distance",
    "YOUR LONGEST RUN",
    "A little further.\nA lot stronger.",
  );
  record(
    "longest-ride",
    rides,
    "distance",
    "YOUR LONGEST RIDE",
    "Go get\na little lost.",
  );
  record(
    "longest-activity",
    activities,
    "elapsed_time",
    "YOUR LONGEST DAY OUT",
    "You stayed\nout there.",
  );
  record(
    "biggest-climb",
    activities,
    "total_elevation_gain",
    "YOUR BIGGEST CLIMB",
    "The only\nway was up.",
  );
  const strength = activities
    .map((a) => ({ activity: a, sets: parseStrength(a.description) }))
    .filter((x) => x.sets.length);
  if (strength.length) {
    const total = strength.reduce(
      (t, x) => t + x.sets.reduce((s, v) => s + v.weightKg * v.reps, 0),
      0,
    );
    const best = strength.reduce((a, b) =>
      a.sets.reduce((s, v) => s + v.weightKg * v.reps, 0) >=
      b.sets.reduce((s, v) => s + v.weightKg * v.reps, 0)
        ? a
        : b,
    );
    const bestVolume = best.sets.reduce((s, v) => s + v.weightKg * v.reps, 0);
    const heaviest = strength
      .flatMap((x) => x.sets.map((set) => ({ set, activity: x.activity })))
      .reduce((a, b) => (a.set.weightKg >= b.set.weightKg ? a : b));
    const wf = imperial ? 2.20462262 : 1,
      wu = imperial ? "lb" : "kg";
    cards.push({
      id: "strength",
      kind: "strength",
      eyebrow: "YOUR STRENGTH YEAR",
      title: "Built.\nRep by rep.",
      value: num(total * wf),
      unit: `${wu} recorded volume`,
      subtitle: `Parsed from ${strength.length} activity descriptions.`,
      stats: [
        { label: "PARSED SESSIONS", value: String(strength.length) },
        {
          label: "RECORDED SETS",
          value: String(strength.reduce((s, v) => s + v.sets.length, 0)),
        },
        { label: "BIGGEST SESSION", value: `${num(bestVolume * wf)} ${wu}` },
      ],
    });
    cards.push({
      id: "biggest-workout",
      kind: "strength",
      eyebrow: "YOUR BIGGEST LIFTING SESSION",
      title: "A session\nwith substance.",
      value: num(bestVolume * wf),
      unit: `${wu} recorded volume`,
      subtitle: best.activity.name,
      activity: best.activity,
      stats: [
        { label: "RECORDED SETS", value: String(best.sets.length) },
        {
          label: "EXERCISES",
          value: String(new Set(best.sets.map((s) => s.exercise)).size),
        },
        { label: "DURATION", value: duration(best.activity.elapsed_time) },
      ],
    });
    cards.push({
      id: "heaviest",
      kind: "heaviest",
      eyebrow: "YOUR HEAVIEST RECORDED SET",
      title: "Heavy.\nEarned.",
      value: num(heaviest.set.weightKg * wf, 1),
      unit: wu,
      subtitle: heaviest.set.exercise,
      activity: heaviest.activity,
      stats: [
        { label: "REPS", value: String(heaviest.set.reps) },
        { label: "SOURCE", value: "Description" },
      ],
    });
  }
  let streak = 1,
    maxStreak = 1;
  for (let i = 1; i < days.length; i++) {
    streak =
      Date.parse(days[i]) - Date.parse(days[i - 1]) === 86400000
        ? streak + 1
        : 1;
    maxStreak = Math.max(maxStreak, streak);
  }
  cards.push({
    id: "consistency",
    kind: "consistency",
    eyebrow: "YOU KEPT SHOWING UP",
    title: "Small days.\nBig difference.",
    value: String(days.length),
    unit: "active days",
    subtitle: "The days you showed up added up.",
    days,
    stats: [
      { label: "LONGEST STREAK", value: `${maxStreak} days` },
      { label: "ACTIVITIES", value: num(activities.length) },
    ],
  });
  const monthly = Array.from(
    { length: 12 },
    (_, m) =>
      sum(
        activities.filter(
          (a) => Number(a.start_date_local.slice(5, 7)) === m + 1,
        ),
        "moving_time",
      ) / 3600,
  );
  const bestMonth = monthly.indexOf(Math.max(...monthly));
  cards.push({
    id: "month",
    kind: "month",
    eyebrow: "YOUR PEAK MONTH",
    title: "You found\nyour rhythm.",
    value: new Date(Date.UTC(year, bestMonth, 1)).toLocaleDateString("en-US", {
      month: "long",
      timeZone: "UTC",
    }),
    unit: "",
    subtitle: "Your biggest month by time in motion.",
    bars: monthly,
    stats: [
      { label: "TRAINING TIME", value: duration(monthly[bestMonth] * 3600) },
      {
        label: "ACTIVITIES",
        value: String(
          activities.filter(
            (a) => Number(a.start_date_local.slice(5, 7)) === bestMonth + 1,
          ).length,
        ),
      },
    ],
  });
  const hoursCount = Array.from(
    { length: 24 },
    (_, h) =>
      activities.filter((a) => Number(a.start_date_local.slice(11, 13)) === h)
        .length,
  );
  const peak = hoursCount.indexOf(Math.max(...hoursCount));
  cards.push({
    id: "rhythm",
    kind: "rhythm",
    eyebrow: "YOUR TRAINING RHYTHM",
    title: peak < 12 ? "Chasing\nthe sunrise." : "Your time\nto move.",
    value: `${peak % 12 || 12}:00`,
    unit: peak < 12 ? "AM" : "PM",
    subtitle: "Your most frequent activity start hour, in local time.",
    bars: hoursCount,
    stats: [{ label: "STARTS IN THIS HOUR", value: String(hoursCount[peak]) }],
  });
  const routes = activities.filter(
    (a) => a.map?.summary_polyline || a.map?.polyline,
  );
  const collage = selectCollageRoutes(routes, 20);
  if (collage.length)
    cards.push({
      id: "routes",
      kind: "routes",
      eyebrow: "THE SHAPE OF YOUR YEAR",
      title: "You left\nyour mark.",
      value: String(routes.length),
      unit: "recorded routes",
      subtitle: `${collage.length} longer, distinct routes from your year.`,
      routes: collage,
      stats: [],
    });
  cards.push({
    id: "final",
    kind: "final",
    eyebrow: "THAT WAS YOUR YEAR",
    title: "Same you.\nMore stories.",
    value: num(activities.length),
    unit: "activities",
    subtitle: "Here’s to everything that comes next.",
    stats: [
      {
        label: `RUN ${unit.toUpperCase()}`,
        value: num(sum(runs, "distance") / factor),
      },
      {
        label: `RIDE ${unit.toUpperCase()}`,
        value: num(sum(rides, "distance") / factor),
      },
      { label: "ACTIVE DAYS", value: String(days.length) },
      { label: "TRAINING TIME", value: hours },
    ],
  });
  return combineRecords(cards);
}
