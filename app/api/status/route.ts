import { NextResponse } from "next/server";
import { getSetting } from "@/lib/db";
import type { Auth } from "@/lib/strava";
export const dynamic = "force-dynamic";
export function GET() {
  const auth = getSetting<Auth>("auth");
  return NextResponse.json(
    {
      connected: !!auth,
      configured: !!(
        process.env.STRAVA_CLIENT_ID && process.env.STRAVA_CLIENT_SECRET
      ),
      athlete: auth?.athlete
        ? { firstname: auth.athlete.firstname, lastname: auth.athlete.lastname }
        : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
