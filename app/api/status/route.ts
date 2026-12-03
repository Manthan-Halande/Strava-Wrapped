import { NextResponse } from "next/server";
import { getSetting } from "@/lib/db";
import { credentials } from "@/lib/credentials";
import type { Auth } from "@/lib/strava";
export const dynamic = "force-dynamic";
export function GET() {
  const auth = getSetting<Auth>("auth");
  return NextResponse.json(
    {
      connected: !!auth,
      configured: !!credentials(),
      athlete: auth?.athlete
        ? { firstname: auth.athlete.firstname, lastname: auth.athlete.lastname }
        : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
