import type { NextRequest } from "next/server";
/** NextURL normalizes 127.0.0.1 to localhost; validate the original Host header for local-only requests. */
export function localOrigin(request: NextRequest) {
  const host = request.headers.get("host") || request.nextUrl.host;
  if (!/^(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(host))
    throw new Error("This application only accepts local requests.");
  return new URL(`${request.nextUrl.protocol}//${host}`).origin;
}
export function guard(request: NextRequest) {
  const local = new URL(localOrigin(request));
  const origin = request.headers.get("origin");
  if (
    origin &&
    origin !== local.origin &&
    origin !==
      `${local.protocol}//localhost:${local.port || (local.protocol === "https:" ? "443" : "80")}` &&
    origin !==
      `${local.protocol}//127.0.0.1:${local.port || (local.protocol === "https:" ? "443" : "80")}`
  )
    throw new Error("Request origin rejected.");
}
export function validYear(value: unknown) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 2000 || n > new Date().getFullYear())
    throw new Error("Choose a valid year.");
  return n;
}
