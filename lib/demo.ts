import type { Activity } from "./types";
function encode(points: number[][]) {
  let a = 0,
    b = 0,
    out = "";
  const part = (v: number) => {
    v = v < 0 ? ~(v << 1) : v << 1;
    let s = "";
    while (v >= 32) {
      s += String.fromCharCode((32 | (v & 31)) + 63);
      v >>= 5;
    }
    return s + String.fromCharCode(v + 63);
  };
  for (const [lat, lng] of points) {
    const x = Math.round(lat * 1e5),
      y = Math.round(lng * 1e5);
    out += part(x - a) + part(y - b);
    a = x;
    b = y;
  }
  return out;
}
export function demoActivities(year: number): Activity[] {
  const result: Activity[] = [];
  let id = 1;
  for (let month = 0; month < 12; month++)
    for (let day = 1; day <= 28; day++) {
      if ((day + month) % 3 === 0) continue;
      const sport =
        day % 5 === 0 ? "WeightTraining" : day % 4 === 0 ? "Ride" : "Run";
      const distance =
        sport === "Run"
          ? 4500 + ((day * 1397 + month * 983) % 12000)
          : sport === "Ride"
            ? 22000 + ((day * 2711 + month * 2113) % 60000)
            : 0;
      const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}T${day % 4 === 0 ? "17" : "06"}:30:00`;
      const points = Array.from({ length: 100 }, (_, i) => {
        const t = (i / 99) * Math.PI * 2;
        return [
          18.52 +
            Math.sin(t) * (0.014 + month * 0.0003 + day * 0.00012) +
            Math.sin(t * 5) * 0.002,
          73.85 +
            Math.cos(t) * (0.021 + day * 0.00013) +
            Math.sin(t * 3) * 0.004,
        ];
      });
      result.push({
        id: id++,
        name:
          sport === "Run"
            ? "Morning miles"
            : sport === "Ride"
              ? "Weekend escape"
              : "Push day",
        sport_type: sport,
        distance,
        moving_time:
          sport === "Run"
            ? Math.round(distance * 0.36)
            : sport === "Ride"
              ? Math.round(distance * 0.145)
              : 3900,
        elapsed_time:
          sport === "WeightTraining"
            ? 4200
            : Math.round(distance * (sport === "Run" ? 0.39 : 0.17)),
        total_elevation_gain:
          sport === "WeightTraining" ? 0 : Math.round(distance * 0.012),
        start_date: date + "Z",
        start_date_local: date,
        map:
          sport === "WeightTraining"
            ? undefined
            : { summary_polyline: encode(points) },
        description:
          sport === "WeightTraining"
            ? "Bench Press (Barbell)\n1: 60 kg x 10\n2: 80 kg x 8\n3: 85 kg x 6\nIncline Bench Press (Dumbbell)\n1: 24 kg x 12\n2: 24 kg x 10"
            : undefined,
        detailed: true,
      });
    }
  result.push({
    ...result[0],
    id: 999,
    name: "The one I’ll remember",
    distance: 42195,
    moving_time: 14910,
    elapsed_time: 15620,
    total_elevation_gain: 312,
    start_date: `${year}-11-15T00:30:00Z`,
    start_date_local: `${year}-11-15T06:00:00`,
  });
  return result;
}
