import type {
  Activity,
  CardMetric,
  CustomCardDefinition,
  StoryCard,
} from "./types";
export function sportLabel(activity: Activity): string {
  const sport = activity.sport_type;
  if (["Run", "TrailRun", "VirtualRun"].includes(sport)) return "Running";
  if (["Ride", "GravelRide", "MountainBikeRide", "VirtualRide"].includes(sport))
    return "Cycling";
  const names: Record<string, string> = {
    WeightTraining: "Strength training",
    Workout: "Workout",
    Walk: "Walking",
    Hike: "Hiking",
    Swim: "Swimming",
    EBikeRide: "E-bike riding",
    EMountainBikeRide: "E-mountain biking",
  };
  return names[sport] || sport.replace(/([a-z])([A-Z])/g, "$1 $2");
}
export function sportTotals(activities: Activity[]) {
  const groups = new Map<string, Activity[]>();
  for (const a of activities) {
    const label = sportLabel(a);
    groups.set(label, [...(groups.get(label) || []), a]);
  }
  return [...groups]
    .map(([label, items]) => ({
      label,
      items,
      count: items.length,
      time: items.reduce((sum, a) => sum + a.moving_time, 0),
    }))
    .sort(
      (a, b) =>
        b.count - a.count || b.time - a.time || a.label.localeCompare(b.label),
    );
}
export const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
export function metricValue(
  value: number,
  metric: CardMetric,
  imperial = false,
): { value: string; unit: string } {
  const number = (n: number, d = 0) =>
    n.toLocaleString("en-US", { maximumFractionDigits: d });
  if (metric === "distance")
    return {
      value: number(value / (imperial ? 1609.344 : 1000), 2),
      unit: imperial ? "mi" : "km",
    };
  if (metric === "total_elevation_gain")
    return {
      value: number(value * (imperial ? 3.28084 : 1)),
      unit: imperial ? "ft climbed" : "m climbed",
    };
  if (metric === "count") return { value: number(value), unit: "activities" };
  return {
    value: formatTime(value),
    unit: metric === "elapsed_time" ? "elapsed" : "moving time",
  };
}
export const metricLabel = (metric: CardMetric) =>
  ({
    distance: "Distance",
    moving_time: "Moving time",
    elapsed_time: "Elapsed time",
    total_elevation_gain: "Elevation gain",
    count: "Activity count",
  })[metric];
export function spotlight(
  activity: Activity,
  metric: CardMetric,
  imperial = false,
): StoryCard {
  const main = metricValue(
    metric === "count" ? 1 : activity[metric],
    metric,
    imperial,
  );
  const distance = metricValue(activity.distance, "distance", imperial),
    elevation = metricValue(
      activity.total_elevation_gain,
      "total_elevation_gain",
      imperial,
    );
  return {
    id: `activity-${activity.id}`,
    kind: "record",
    eyebrow: "YOUR ACTIVITY SPOTLIGHT",
    title: "A day\nto remember.",
    ...main,
    subtitle: activity.name,
    activity,
    stats: [
      { label: "DISTANCE", value: `${distance.value} ${distance.unit}` },
      { label: "MOVING TIME", value: formatTime(activity.moving_time) },
      {
        label: "ELEVATION",
        value: `${elevation.value} ${imperial ? "ft" : "m"}`,
      },
    ],
  };
}
export function rankActivities(
  activities: Activity[],
  metric: Exclude<CardMetric, "count">,
  imperial = false,
) {
  return [...activities]
    .sort(
      (a, b) =>
        b[metric] - a[metric] ||
        a.start_date_local.localeCompare(b.start_date_local) ||
        a.id - b.id,
    )
    .filter((a) => a[metric] > 0)
    .slice(0, 5)
    .map((a) => {
      const value = metricValue(a[metric], metric, imperial);
      return {
        label: a.name,
        value: `${value.value} ${value.unit}`,
        detail: `${sportLabel(a)} · ${a.start_date_local.slice(0, 10)}`,
        activityId: a.id,
      };
    });
}
export function buildCustomCard(
  definition: CustomCardDefinition,
  input: Activity[],
  year: number,
  imperial = false,
): StoryCard | null {
  const activities = [
    ...new Map(
      input
        .filter((a) => a.start_date_local.startsWith(String(year)))
        .map((a) => [a.id, a]),
    ).values(),
  ];
  const selected =
    definition.sport === "all"
      ? activities
      : activities.filter((a) => sportLabel(a) === definition.sport);
  if (definition.template === "activity") {
    const a = activities.find((a) => a.id === definition.activityId);
    if (!a) return null;
    return {
      ...spotlight(a, definition.metric, imperial),
      id: definition.id,
      custom: true,
      eyebrow: "YOUR CUSTOM ACTIVITY",
      title: definition.title || "A day\nto remember.",
    };
  }
  if (!selected.length) return null;
  if (definition.template === "top-five") {
    const metric =
      definition.metric === "count" ? "elapsed_time" : definition.metric;
    const rankings = rankActivities(selected, metric, imperial);
    if (!rankings.length) return null;
    return {
      id: definition.id,
      kind: "ranking",
      custom: true,
      eyebrow: "YOUR CUSTOM TOP FIVE",
      title: definition.title || "Five worth\nremembering.",
      value: String(rankings.length),
      unit: "standout activities",
      subtitle: `Ranked by ${metricLabel(metric).toLowerCase()} · ${definition.sport === "all" ? "all sports" : definition.sport}`,
      rankings,
      stats: [],
    };
  }
  const total =
    definition.metric === "count"
      ? selected.length
      : selected.reduce(
          (sum, a) =>
            sum + a[definition.metric as Exclude<CardMetric, "count">],
          0,
        );
  const main = metricValue(total, definition.metric, imperial);
  return {
    id: definition.id,
    kind: "custom-summary",
    custom: true,
    eyebrow: "YOUR CUSTOM SPORT SUMMARY",
    title: definition.title || "Your effort.\nYour way.",
    ...main,
    subtitle: definition.sport === "all" ? "All sports" : definition.sport,
    bars: Array.from({ length: 12 }, (_, month) =>
      selected
        .filter((a) => Number(a.start_date_local.slice(5, 7)) === month + 1)
        .reduce(
          (sum, a) =>
            sum +
            (definition.metric === "count"
              ? 1
              : a[definition.metric as Exclude<CardMetric, "count">]),
          0,
        ),
    ),
    stats: [
      { label: "ACTIVITIES", value: String(selected.length) },
      {
        label: "ACTIVE DAYS",
        value: String(
          new Set(selected.map((a) => a.start_date_local.slice(0, 10))).size,
        ),
      },
    ],
  };
}
/** Keep true winners, joining multiple awards for one effort instead of promoting runners-up. */
export function combineRecords(cards: StoryCard[]): StoryCard[] {
  const recordIds = new Set([
    "longest-run",
    "longest-ride",
    "longest-activity",
    "biggest-climb",
    "biggest-workout",
    "heaviest",
  ]);
  const result: StoryCard[] = [],
    winners = new Map<number, StoryCard>();
  for (const original of cards) {
    const card = { ...original, stats: [...original.stats] };
    if (!card.activity || !recordIds.has(card.id)) {
      result.push(card);
      continue;
    }
    const previous = winners.get(card.activity.id);
    if (!previous) {
      winners.set(card.activity.id, card);
      result.push(card);
      continue;
    }
    const award = {
      label: card.eyebrow.replace(/^YOUR /, ""),
      value: `${card.value} ${card.unit}${card.id === "heaviest" ? ` · ${card.stats[0].value} reps` : ""}`,
    };
    previous.achievements = [...(previous.achievements || []), award];
    previous.stats = [
      ...previous.achievements.map((a) => ({ label: a.label, value: a.value })),
      ...previous.stats.filter(
        (s) => !previous.achievements?.some((a) => a.label === s.label),
      ),
    ].slice(0, 4);
  }
  return result;
}
