import { NextRequest, NextResponse } from "next/server";
import { clearData } from "@/lib/db";
import { guard } from "@/lib/security";
export async function POST(request: NextRequest) {
  try {
    guard(request);
    clearData();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 400 },
    );
  }
}
