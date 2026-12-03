import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { localOrigin } from "@/lib/security";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  const token = process.env.GRIND_LAN_TOKEN;
  if (!token)
    return NextResponse.json(
      { phoneMode: false },
      { headers: { "Cache-Control": "no-store" } },
    );
  const port = new URL(localOrigin(request)).port;
  const suffix = port ? `:${port}` : "";
  const addresses = (process.env.GRIND_PHONE_ADDRESSES || "")
    .split(",")
    .filter(Boolean);
  const links = await Promise.all(
    addresses.map(async (ip) => {
      const url = `http://${ip}${suffix}/pair#${token}`;
      return {
        url,
        qr: await QRCode.toDataURL(url, {
          width: 260,
          margin: 2,
          errorCorrectionLevel: "M",
        }),
      };
    }),
  );
  return NextResponse.json(
    { phoneMode: true, links },
    { headers: { "Cache-Control": "no-store" } },
  );
}
