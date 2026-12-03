import { NextRequest, NextResponse } from "next/server";
import { token } from "@/lib/strava";
import { setSetting } from "@/lib/db";
import { guard, localOrigin } from "@/lib/security";
export async function GET(request: NextRequest) {
  const fallback = new URL("/", request.url);
  try {
    guard(request);
    fallback.href = new URL("/", localOrigin(request)).href;
    const params = request.nextUrl.searchParams;
    if (
      !params.get("state") ||
      params.get("state") !== request.cookies.get("oauth_state")?.value
    )
      throw new Error("Authorization check failed. Please connect again.");
    if (params.get("error")) throw new Error("Strava access was declined.");
    const code = params.get("code");
    if (!code) throw new Error("Missing authorization code.");
    const scopes = (params.get("scope") || "").split(",");
    if (!scopes.includes("activity:read_all"))
      throw new Error(
        "Allow activity access, including private activities, to build a complete year.",
      );
    const auth = await token({ grant_type: "authorization_code", code });
    setSetting("auth", auth);
    const response = NextResponse.redirect(
      new URL("/?connected=1", localOrigin(request)),
    );
    response.cookies.delete("oauth_state");
    return response;
  } catch (error) {
    fallback.searchParams.set("error", (error as Error).message);
    const response = NextResponse.redirect(fallback);
    response.cookies.delete("oauth_state");
    return response;
  }
}
