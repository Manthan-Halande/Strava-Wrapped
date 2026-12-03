import "server-only";
import { getSetting, setSetting } from "./db";
import { credentials } from "./credentials";
export interface Auth {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  athlete?: { id: number; firstname: string; lastname: string };
}
export function config() {
  const saved = credentials();
  const clientId = saved?.clientId,
    secret = saved?.secret;
  const appUrl = process.env.APP_URL || "http://localhost:3000";
  if (!clientId || !secret)
    throw new Error(
      "Open Connect Strava and enter your client ID and client secret.",
    );
  const url = new URL(appUrl);
  if (!["localhost", "127.0.0.1"].includes(url.hostname))
    throw new Error("APP_URL must use localhost or 127.0.0.1.");
  return { clientId, secret, appUrl: url.origin };
}
export async function token(body: Record<string, string>): Promise<Auth> {
  const { clientId, secret } = config();
  const response = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: secret,
      ...body,
    }),
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok)
    throw new Error("Strava authorization failed. Please reconnect.");
  return response.json();
}
let refreshing: Promise<Auth> | null = null;
async function auth() {
  const saved = getSetting<Auth>("auth");
  if (!saved) throw new Error("Connect Strava first.");
  if (saved.expires_at > Date.now() / 1000 + 60) return saved;
  if (!refreshing)
    refreshing = token({
      grant_type: "refresh_token",
      refresh_token: saved.refresh_token,
    })
      .then((value) => {
        const merged = { ...saved, ...value };
        setSetting("auth", merged);
        return merged;
      })
      .finally(() => {
        refreshing = null;
      });
  return refreshing;
}
export class RateLimitError extends Error {
  constructor(public retryAt: string) {
    super(
      `Strava rate limit reached. Resume after ${new Date(retryAt).toLocaleTimeString()}.`,
    );
  }
}
export async function strava<T>(path: string): Promise<T> {
  const a = await auth();
  const response = await fetch(`https://www.strava.com/api/v3${path}`, {
    headers: { Authorization: `Bearer ${a.access_token}` },
    signal: AbortSignal.timeout(30000),
    cache: "no-store",
  });
  if (response.status === 429) {
    const now = Date.now(),
      daily = (response.headers.get("x-readratelimit-usage") || "")
        .split(",")
        .map(Number),
      limits = (response.headers.get("x-readratelimit-limit") || "")
        .split(",")
        .map(Number);
    const retry =
      daily[1] >= limits[1]
        ? new Date(new Date().setUTCHours(24, 0, 0, 0)).toISOString()
        : new Date(Math.ceil(now / 900000) * 900000 + 1000).toISOString();
    throw new RateLimitError(retry);
  }
  if (!response.ok)
    throw new Error(
      response.status === 401
        ? "Strava session expired. Reconnect your account."
        : `Strava request failed (${response.status}). Try syncing again.`,
    );
  return response.json();
}
