import { NextRequest, NextResponse } from "next/server";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createWriteStream } from "node:fs";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { guard } from "@/lib/security";
import { dataDirectory, replaceArchive } from "@/lib/db";
import { importArchive, MAX_ARCHIVE_BYTES } from "@/lib/archive";
export const runtime = "nodejs";
let busy = false;
export async function POST(request: NextRequest) {
  if (busy)
    return NextResponse.json(
      { error: "An archive is already being imported. Wait for it to finish." },
      { status: 409 },
    );
  let temp: string | undefined;
  try {
    guard(request);
    const filename = request.headers.get("x-archive-name") || "archive.zip";
    if (!/\.(zip|csv)$/i.test(filename))
      throw new Error("Choose a Strava account archive ZIP or activities.csv.");
    const timeZone = request.headers.get("x-time-zone") || "UTC";
    new Intl.DateTimeFormat("en", { timeZone });
    const displayName = decodeURIComponent(
      request.headers.get("x-display-name") || "My training year",
    );
    if (Number(request.headers.get("content-length")) > MAX_ARCHIVE_BYTES)
      throw new Error(
        "This file is larger than 2 GB. Import activities.csv on its own, or create a smaller ZIP containing activities.csv and its activities folder.",
      );
    if (!request.body) throw new Error("No file was received.");
    busy = true;
    const root = dataDirectory();
    await mkdir(root, { recursive: true, mode: 0o700 });
    temp = await mkdtemp(join(root, "import-"));
    const path = join(temp, "archive");
    let bytes = 0;
    const limit = new Transform({
      transform(chunk, _, done) {
        bytes += chunk.length;
        done(
          bytes > MAX_ARCHIVE_BYTES
            ? new Error("Archive exceeds the 2 GB upload limit.")
            : null,
          chunk,
        );
      },
    });
    await pipeline(
      Readable.fromWeb(
        request.body as import("node:stream/web").ReadableStream,
      ),
      limit,
      createWriteStream(path, { mode: 0o600 }),
    );
    const result = await importArchive(path, filename, timeZone, displayName);
    replaceArchive(result.activities, result.info);
    return NextResponse.json(
      { archive: result.info },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof RangeError
            ? "Choose a valid time zone."
            : (error as Error).message,
      },
      { status: 400 },
    );
  } finally {
    if (temp) await rm(temp, { recursive: true, force: true });
    busy = false;
  }
}
