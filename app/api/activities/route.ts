import { NextRequest, NextResponse } from "next/server";
import { getActivities, getSetting } from "@/lib/db";
import { validYear } from "@/lib/security";
export const dynamic = "force-dynamic";
export function GET(request: NextRequest) {
  try {
    const year = validYear(request.nextUrl.searchParams.get("year"));
    return NextResponse.json(
      { activities: getActivities(year), sync: getSetting(`sync:${year}`) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 400 },
    );
  }
}
