import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { config } from "@/lib/strava";
import { guard, localOrigin } from "@/lib/security";
export async function GET(request: NextRequest) {
  try {
    guard(request);
    const { clientId } = config();
    const appUrl = localOrigin(request);
    const state = randomBytes(24).toString("hex");
    const url = new URL("https://www.strava.com/oauth/authorize");
    url.search = new URLSearchParams({
      client_id: clientId,
      redirect_uri: `${appUrl}/api/auth/callback`,
      response_type: "code",
      approval_prompt: "auto",
      scope: "read,activity:read_all",
      state,
    }).toString();
    const response = NextResponse.redirect(url);
    response.cookies.set("oauth_state", state, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 600,
      path: "/",
    });
    return response;
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 400 },
    );
  }
}
