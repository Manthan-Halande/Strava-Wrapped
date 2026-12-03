import { NextRequest, NextResponse } from "next/server";
import { localOrigin } from "./lib/security";
export function proxy(request: NextRequest) {
  try {
    localOrigin(request);
    return NextResponse.next();
  } catch {
    return NextResponse.json(
      { error: "Your Grind Mode is only available on this computer." },
      { status: 403 },
    );
  }
}
