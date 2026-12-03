import type { NextRequest } from "next/server";
/** NextURL normalizes 127.0.0.1 to localhost; validate the original Host header for local-only requests. */
export function localOrigin(request: NextRequest) {
  const host = request.headers.get("host") || request.nextUrl.host;
  const match = host.match(/^([a-zA-Z0-9.-]+)(?::(\d{1,5}))?$/);
  const allowed = [
    "localhost",
    "127.0.0.1",
    ...(process.env.GRIND_ALLOWED_HOSTS || "").split(",").filter(Boolean),
  ];
  if (!match || !allowed.includes(match[1]))
    throw new Error("This address is not enabled for Your Grind Mode.");
  return new URL(`${request.nextUrl.protocol}//${host}`).origin;
}
export function guard(request: NextRequest) {
  const local = new URL(localOrigin(request));
  const origin = request.headers.get("origin");
  if (origin && origin !== local.origin)
    throw new Error("Request origin rejected.");
}
export function validYear(value: unknown) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 2000 || n > new Date().getFullYear())
    throw new Error("Choose a valid year.");
  return n;
}
