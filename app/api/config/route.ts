import { NextRequest, NextResponse } from "next/server";
import { guard } from "@/lib/security";
import { saveCredentials } from "@/lib/credentials";
export async function POST(request: NextRequest) {
  try {
    guard(request);
    saveCredentials(await request.json());
    return NextResponse.json(
      { configured: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
}
