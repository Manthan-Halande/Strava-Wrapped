export interface Activity {
  id: number;
  name: string;
  sport_type: string;
  distance: number;
  moving_time: number;
  elapsed_time: number;
  total_elevation_gain: number;
  start_date: string;
  start_date_local: string;
  description?: string;
  map?: { summary_polyline?: string; polyline?: string };
  average_heartrate?: number;
  average_watts?: number;
  device_watts?: boolean;
  trainer?: boolean;
  manual?: boolean;
  detailed?: boolean;
}
export interface LiftSet {
  exercise: string;
  weightKg: number;
  reps: number;
}
export type CardKind =
  | "intro"
  | "running"
  | "cycling"
  | "record"
  | "strength"
  | "heaviest"
  | "consistency"
  | "month"
  | "rhythm"
  | "routes"
  | "final"
  | "sport"
  | "ranking"
  | "custom-summary";
export interface StoryCard {
  id: string;
  kind: CardKind;
  eyebrow: string;
  title: string;
  value: string;
  unit: string;
  subtitle: string;
  stats: { label: string; value: string }[];
  activity?: Activity;
  bars?: number[];
  days?: string[];
  routes?: Activity[];
  rankings?: {
    label: string;
    value: string;
    detail: string;
    activityId?: number;
  }[];
  achievements?: { label: string; value: string }[];
  custom?: boolean;
}
export interface Preferences {
  units: "metric" | "imperial";
  hideName: boolean;
  hideRoutes: boolean;
  hideTitles: boolean;
  trimRoutes: boolean;
}

export interface ArchiveInfo {
  source: "archive";
  filename: string;
  importedAt: string;
  displayName: string;
  timeZone: string;
  activityCount: number;
  routeCount: number;
  descriptionCount: number;
  years: number[];
  skipped: number;
  warnings: string[];
}

export type CardMetric =
  | "distance"
  | "moving_time"
  | "elapsed_time"
  | "total_elevation_gain"
  | "count";
export interface CustomCardDefinition {
  id: string;
  template: "activity" | "summary" | "top-five";
  activityId?: number;
  sport: string;
  metric: CardMetric;
  title: string;
}
