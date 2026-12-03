import JSZip from "jszip";
import { gzipSync } from "node:zlib";
import { FitEncoder, FitBaseType } from "fit-file-parser/encoder";
export const gpx =
  '<?xml version="1.0"?><gpx><trk><trkseg><trkpt lat="18.52" lon="73.85"/><trkpt lat="18.53" lon="73.86"/><trkpt lat="18.54" lon="73.87"/></trkseg></trk></gpx>';
export const tcx =
  '<?xml version="1.0"?><TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Activities><Activity><Lap><Track><Trackpoint><Position><LatitudeDegrees>18.52</LatitudeDegrees><LongitudeDegrees>73.85</LongitudeDegrees></Position></Trackpoint><Trackpoint><Position><LatitudeDegrees>18.54</LatitudeDegrees><LongitudeDegrees>73.87</LongitudeDegrees></Position></Trackpoint></Track></Lap></Activity></Activities></TrainingCenterDatabase>';
export function fitFixture() {
  const encoder = new FitEncoder();
  for (const [lat, lng] of [
    [18.52, 73.85],
    [18.53, 73.86],
    [18.54, 73.87],
  ])
    encoder.writeMessage(20, [
      {
        number: 0,
        size: 4,
        baseType: FitBaseType.Sint32,
        value: Math.round((lat * 2147483648) / 180),
      },
      {
        number: 1,
        size: 4,
        baseType: FitBaseType.Sint32,
        value: Math.round((lng * 2147483648) / 180),
      },
    ]);
  return Buffer.from(encoder.close());
}
const quote = (value: string | number) =>
  `"${String(value).replace(/"/g, '""')}"`;
export function csvFixture() {
  const rows = [
    [
      "Activity ID",
      "Activity Date",
      "Activity Name",
      "Activity Type",
      "Activity Description",
      "Elapsed Time",
      "Distance",
      "Filename",
      "Elapsed Time",
      "Moving Time",
      "Distance",
      "Elevation Gain",
    ],
    [
      101,
      "Jan 1, 2025, 6:00:00 AM",
      "Morning, miles",
      "Run",
      "A good start",
      4000,
      10,
      "activities/route.gpx",
      4000,
      3600,
      10000,
      100,
    ],
    [
      102,
      "Feb 1, 2025, 7:00:00 AM",
      "Long ride",
      "Ride",
      "",
      7200,
      50,
      "activities/route.tcx.gz",
      7200,
      6500,
      50000,
      500,
    ],
    [
      103,
      "Mar 1, 2025, 8:00:00 AM",
      "Push day",
      "Weight Training",
      "Bench Press\n1: 80 kg x 8\n2: 85 kg x 6",
      3900,
      0,
      "",
      3900,
      3600,
      0,
      0,
    ],
    [
      104,
      "Apr 1, 2025, 8:00:00 AM",
      "FIT route",
      "Run",
      "",
      4200,
      12,
      "activities/route.fit.gz",
      4200,
      4000,
      12000,
      120,
    ],
    [
      105,
      "May 1, 2025, 8:00:00 AM",
      "Missing file",
      "Walk",
      "",
      1500,
      2,
      "activities/missing.gpx",
      1500,
      1200,
      2000,
      5,
    ],
  ];
  return rows.map((row) => row.map(quote).join(",")).join("\r\n");
}
export async function zipFixture() {
  const zip = new JSZip();
  zip.file("export/activities.csv", csvFixture());
  zip.file("export/activities/route.gpx", gpx);
  zip.file("export/activities/route.tcx.gz", gzipSync(tcx));
  zip.file("export/activities/route.fit.gz", gzipSync(fitFixture()));
  zip.file("export/photos/ignored.txt", "not an activity");
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}
