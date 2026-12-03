import { NextRequest, NextResponse } from "next/server";
import { guard } from "@/lib/security";
import { PAIR_COOKIE, sameToken } from "@/lib/device-access";
export async function POST(request: NextRequest) {
  try {
    guard(request);
    const expected = process.env.GRIND_LAN_TOKEN;
    if (!expected) return NextResponse.json({ ok: true });
    const data = await request.json();
    if (typeof data.token !== "string" || !sameToken(data.token, expected))
      return NextResponse.json(
        {
          error:
            "This pairing link is invalid or has expired. Scan the current QR code on your computer.",
        },
        { status: 401 },
      );
    const response = NextResponse.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } },
    );
    response.cookies.set(PAIR_COOKIE, expected, {
      httpOnly: true,
      sameSite: "strict",
      secure: request.nextUrl.protocol === "https:",
      maxAge: 12 * 60 * 60,
      path: "/",
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Could not pair this device. Use the link from your computer." },
      { status: 400 },
    );
  }
}
