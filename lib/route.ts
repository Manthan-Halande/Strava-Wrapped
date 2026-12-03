export function decodePolyline(encoded: string): [number, number][] {
  const points: [number, number][] = [];
  let index = 0,
    lat = 0,
    lng = 0;
  const read = () => {
    let result = 0,
      shift = 0,
      b: number;
    do {
      if (index >= encoded.length || shift > 30)
        throw new Error("Invalid route");
      b = encoded.charCodeAt(index++) - 63;
      if (b < 0 || b > 63) throw new Error("Invalid route");
      result |= (b & 31) << shift;
      shift += 5;
    } while (b >= 32);
    return result & 1 ? ~(result >> 1) : result >> 1;
  };
  try {
    while (index < encoded.length) {
      lat += read();
      lng += read();
      points.push([lat / 1e5, lng / 1e5]);
    }
  } catch {
    return [];
  }
  return points;
}
export function routePath(encoded: string, trim = false): string {
  let points = decodePolyline(encoded);
  if (trim && points.length > 4) {
    const first = points[0],
      last = points[points.length - 1];
    const meters = (a: [number, number], b: [number, number]) =>
      Math.hypot(
        (a[0] - b[0]) * 111320,
        (a[1] - b[1]) * 111320 * Math.cos((a[0] * Math.PI) / 180),
      );
    // Remove all points within 300m of either endpoint, including returns through the area.
    const visible = points.map(
      (p) => meters(p, first) > 300 && meters(p, last) > 300,
    );
    return project(points, visible);
  }
  return project(points);
}
function project(points: [number, number][], visible?: boolean[]) {
  if (points.length < 2) return "";
  const cos = Math.cos((points[0][0] * Math.PI) / 180);
  const xy = points.map(([lat, lng]) => [lng * cos, -lat]);
  const bounds = visible ? xy.filter((_, i) => visible[i]) : xy;
  if (bounds.length < 2) return "";
  const xs = bounds.map((p) => p[0]),
    ys = bounds.map((p) => p[1]);
  const minX = Math.min(...xs),
    minY = Math.min(...ys);
  const w = Math.max(...xs) - minX,
    h = Math.max(...ys) - minY,
    scale = Math.min(840 / (w || 1e-6), 650 / (h || 1e-6));
  let pen = false;
  return xy
    .map(([x, y], i) => {
      if (visible && !visible[i]) {
        pen = false;
        return "";
      }
      const cmd = pen ? "L" : "M";
      pen = true;
      return `${cmd}${((x - minX) * scale + 80 + (840 - w * scale) / 2).toFixed(1)},${((y - minY) * scale + 75 + (650 - h * scale) / 2).toFixed(1)}`;
    })
    .join(" ");
}

export function encodePolyline(points: [number, number][]): string {
  let lat = 0,
    lng = 0,
    out = "";
  const encode = (delta: number) => {
    let value = delta < 0 ? ~(delta << 1) : delta << 1,
      text = "";
    while (value >= 32) {
      text += String.fromCharCode((32 | (value & 31)) + 63);
      value >>= 5;
    }
    return text + String.fromCharCode(value + 63);
  };
  for (const [a, b] of points) {
    const nextLat = Math.round(a * 1e5),
      nextLng = Math.round(b * 1e5);
    out += encode(nextLat - lat) + encode(nextLng - lng);
    lat = nextLat;
    lng = nextLng;
  }
  return out;
}
