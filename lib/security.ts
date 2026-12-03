import type { NextRequest } from "next/server";
export function guard(request: NextRequest) {
  const host = request.nextUrl.hostname;
  if (!["localhost", "127.0.0.1"].includes(host))
    throw new Error("This application only accepts local requests.");
  const origin = request.headers.get("origin");
  if (
    origin &&
    origin !== request.nextUrl.origin &&
    origin !== `http://localhost:${request.nextUrl.port || 3000}` &&
    origin !== `http://127.0.0.1:${request.nextUrl.port || 3000}`
  )
    throw new Error("Request origin rejected.");
}
export function validYear(value: unknown) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 2000 || n > new Date().getFullYear())
    throw new Error("Choose a valid year.");
  return n;
}
