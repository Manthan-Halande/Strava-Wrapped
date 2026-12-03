import type { Activity } from "./types";
import { decodePolyline, routePath } from "./route";
export function selectCollageRoutes(
  activities: Activity[],
  count = 20,
): Activity[] {
  const candidates = activities
    .map((activity) => {
      const encoded =
        activity.map?.polyline || activity.map?.summary_polyline || "";
      const points = decodePolyline(encoded);
      if (points.length < 2 || !routePath(encoded, true)) return null;
      const xs = points.map((p) => p[0]),
        ys = points.map((p) => p[1]);
      const extent = Math.hypot(
        Math.max(...xs) - Math.min(...xs),
        (Math.max(...ys) - Math.min(...ys)) *
          Math.cos((points[0][0] * Math.PI) / 180),
      );
      if (extent < 0.001) return null;
      const sample = Array.from({ length: 12 }, (_, i) =>
        points[Math.round((i * (points.length - 1)) / 11)]
          .map((n) => n.toFixed(3))
          .join(","),
      );
      const forward = sample.join(";"),
        reverse = [...sample].reverse().join(";");
      return { activity, key: forward < reverse ? forward : reverse, extent };
    })
    .filter((value): value is NonNullable<typeof value> => value !== null)
    .sort(
      (a, b) =>
        b.activity.distance - a.activity.distance ||
        b.extent - a.extent ||
        a.activity.id - b.activity.id,
    );
  const selected: Activity[] = [],
    seen = new Set<string>();
  for (const candidate of candidates) {
    if (seen.has(candidate.key)) continue;
    seen.add(candidate.key);
    selected.push(candidate.activity);
    if (selected.length >= count) break;
  }
  return selected;
}
