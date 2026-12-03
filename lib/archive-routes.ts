import { gunzipSync } from "node:zlib";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import FitParser from "fit-file-parser";
import { encodePolyline } from "./route";
export const MAX_ROUTE_BYTES = 32 * 1024 * 1024;
const array = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : value ? [value] : [];
function valid(points: [number, number][]): [number, number][] {
  return points.filter(
    ([lat, lng]) =>
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      Math.abs(lat) <= 90 &&
      Math.abs(lng) <= 180,
  );
}
export async function readRoute(
  buffer: Buffer,
  filename: string,
): Promise<string> {
  if (buffer.length > MAX_ROUTE_BYTES)
    throw new Error("Activity file too large.");
  if (/\.gz$/i.test(filename)) {
    buffer = gunzipSync(buffer, { maxOutputLength: MAX_ROUTE_BYTES });
    filename = filename.slice(0, -3);
  }
  let points: [number, number][] = [];
  if (/\.fit$/i.test(filename)) {
    const data = await new FitParser({ force: false, mode: "list" }).parseAsync(
      Uint8Array.from(buffer).buffer,
    );
    points = (data.records || [])
      .filter(
        (r) => r.position_lat !== undefined && r.position_long !== undefined,
      )
      .map((r) => [Number(r.position_lat), Number(r.position_long)]);
  } else if (/\.(gpx|tcx)$/i.test(filename)) {
    const xml = buffer.toString("utf8");
    if (/<!DOCTYPE|<!ENTITY/i.test(xml) || XMLValidator.validate(xml) !== true)
      throw new Error("Invalid activity XML.");
    const doc = new XMLParser({
      ignoreAttributes: false,
      removeNSPrefix: true,
      parseAttributeValue: true,
      processEntities: false,
    }).parse(xml);
    if (/\.gpx$/i.test(filename)) {
      for (const track of array(doc.gpx?.trk))
        for (const segment of array((track as Record<string, unknown>).trkseg))
          for (const item of array(
            (segment as Record<string, unknown>).trkpt,
          )) {
            const p = item as Record<string, unknown>;
            points.push([Number(p["@_lat"]), Number(p["@_lon"])]);
          }
      if (!points.length)
        for (const route of array(doc.gpx?.rte))
          for (const item of array((route as Record<string, unknown>).rtept)) {
            const p = item as Record<string, unknown>;
            points.push([Number(p["@_lat"]), Number(p["@_lon"])]);
          }
    } else {
      const visit = (value: unknown) => {
        if (!value || typeof value !== "object") return;
        for (const [key, child] of Object.entries(value)) {
          if (key === "Trackpoint")
            for (const point of array(child)) {
              const p = (
                point as {
                  Position?: {
                    LatitudeDegrees?: unknown;
                    LongitudeDegrees?: unknown;
                  };
                }
              ).Position;
              if (
                p?.LatitudeDegrees !== undefined &&
                p.LongitudeDegrees !== undefined
              )
                points.push([
                  Number(p.LatitudeDegrees),
                  Number(p.LongitudeDegrees),
                ]);
            }
          else if (typeof child === "object") visit(child);
        }
      };
      visit(doc);
    }
  } else throw new Error("Unsupported activity file type.");
  points = valid(points);
  if (points.length < 2) return "";
  // Keep imports and card renders bounded while preserving endpoints and route shape.
  if (points.length > 1800) {
    const source = points;
    points = Array.from(
      { length: 1800 },
      (_, i) => source[Math.round((i * (source.length - 1)) / 1799)],
    );
  }
  return encodePolyline(points);
}
