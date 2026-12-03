import { NextRequest, NextResponse } from "next/server";
import { localOrigin } from "./lib/security";
import { PAIR_COOKIE, sameToken } from "./lib/device-access";
export function proxy(request: NextRequest) {
  let origin: string;
  try {
    origin = localOrigin(request);
  } catch {
    return NextResponse.json(
      { error: "This address is not enabled for Your Grind Mode." },
      { status: 403 },
    );
  }
  const path = request.nextUrl.pathname,
    token = process.env.GRIND_LAN_TOKEN;
  const publicPath =
    path === "/pair" ||
    path === "/api/pair" ||
    path.startsWith("/_next/") ||
    path === "/favicon.svg";
  if (
    !token ||
    publicPath ||
    sameToken(request.cookies.get(PAIR_COOKIE)?.value, token)
  )
    return NextResponse.next();
  if (path.startsWith("/api/"))
    return NextResponse.json(
      {
        error:
          "Pair this device first. Open the pairing link from the computer.",
      },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  return NextResponse.redirect(new URL("/pair", origin));
}
