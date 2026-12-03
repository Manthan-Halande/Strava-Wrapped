import "server-only";
import { getSetting, setSetting } from "./db";
export interface Credentials {
  clientId: string;
  secret: string;
}
export function credentials(): Credentials | null {
  const saved = getSetting<Credentials>("credentials");
  if (saved?.clientId && saved.secret) return saved;
  const clientId = process.env.STRAVA_CLIENT_ID,
    secret = process.env.STRAVA_CLIENT_SECRET;
  return clientId && secret ? { clientId, secret } : null;
}
export function saveCredentials(value: unknown) {
  if (!value || typeof value !== "object")
    throw new Error("Enter your Strava client ID and client secret.");
  const { clientId, secret } = value as Record<string, unknown>;
  if (typeof clientId !== "string" || !/^\d{1,20}$/.test(clientId.trim()))
    throw new Error("Client ID must contain only numbers.");
  if (
    typeof secret !== "string" ||
    !/^[a-zA-Z0-9_-]{16,128}$/.test(secret.trim())
  )
    throw new Error(
      "Paste the full client secret from your Strava API settings.",
    );
  if (getSetting("auth"))
    throw new Error(
      "Disconnect your current Strava account before replacing its credentials.",
    );
  setSetting("credentials", {
    clientId: clientId.trim(),
    secret: secret.trim(),
  });
}
