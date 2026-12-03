import { NextRequest, NextResponse } from "next/server";
import { getActivities, getSetting, saveActivity, setSetting } from "@/lib/db";
import { strava, RateLimitError } from "@/lib/strava";
import { guard, validYear } from "@/lib/security";
import type { Activity } from "@/lib/types";
interface Sync {
  page: number;
  listed: boolean;
  complete: boolean;
  updatedAt?: string;
  retryAt?: string;
}
let busy = false;
export async function POST(request: NextRequest) {
  if (busy)
    return NextResponse.json(
      { error: "Another sync is running. Try again shortly." },
      { status: 409 },
    );
  try {
    guard(request);
    const body = await request.json();
    const year = validYear(body.year);
    busy = true;
    let state = getSetting<Sync>(`sync:${year}`) || {
      page: 1,
      listed: false,
      complete: false,
    };
    if (body.refresh && state.complete)
      state = { page: 1, listed: false, complete: false };
    if (state.retryAt && Date.parse(state.retryAt) > Date.now())
      return NextResponse.json({
        sync: state,
        activities: getActivities(year),
      });
    state.retryAt = undefined;
    // A small batch per request keeps the UI responsive and can resume after interruptions.
    let budget = 8;
    try {
      while (!state.listed && budget-- > 0) {
        const after = Date.UTC(year, 0, 1) / 1000 - 86400,
          before = Date.UTC(year + 1, 0, 1) / 1000 + 86400;
        const page = await strava<Activity[]>(
          `/athlete/activities?after=${after}&before=${before}&page=${state.page}&per_page=200`,
        );
        for (const activity of page)
          if (activity.start_date_local.startsWith(String(year)))
            saveActivity(activity);
        state.page++;
        state.listed = page.length < 200;
        setSetting(`sync:${year}`, state);
      }
      if (state.listed) {
        const pending = getActivities(year).filter(
          (a) =>
            !a.detailed && ["WeightTraining", "Workout"].includes(a.sport_type),
        );
        for (const a of pending.slice(0, Math.max(0, budget))) {
          const detail = await strava<Activity>(`/activities/${a.id}`);
          saveActivity({ ...detail, detailed: true });
        }
        state.complete = !getActivities(year).some(
          (a) =>
            !a.detailed && ["WeightTraining", "Workout"].includes(a.sport_type),
        );
      }
    } catch (error) {
      if (error instanceof RateLimitError) state.retryAt = error.retryAt;
      else throw error;
    }
    state.updatedAt = new Date().toISOString();
    setSetting(`sync:${year}`, state);
    return NextResponse.json({ activities: getActivities(year), sync: state });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 400 },
    );
  } finally {
    busy = false;
  }
}
