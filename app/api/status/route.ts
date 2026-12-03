import { NextResponse } from "next/server";
import { getSetting } from "@/lib/db";
import type { ArchiveInfo } from "@/lib/types";
export const dynamic = "force-dynamic";
export function GET() {
  return NextResponse.json(
    { archive: getSetting<ArchiveInfo>("archive") },
    { headers: { "Cache-Control": "no-store" } },
  );
}
