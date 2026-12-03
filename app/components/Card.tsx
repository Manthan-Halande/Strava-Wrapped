"use client";
import type { StoryCard, Preferences } from "@/lib/types";
import { routePath } from "@/lib/route";
import { Activity as Pulse, Flame, Mountain, MoveUpRight } from "lucide-react";
export default function Card({
  card,
  year,
  name,
  prefs,
  headline,
  number = 1,
  total = 1,
}: {
  card: StoryCard;
  year: number;
  name: string;
  prefs: Preferences;
  headline?: string;
  number?: number;
  total?: number;
}) {
  const route =
    card.activity?.map?.polyline || card.activity?.map?.summary_polyline;
  const path =
    route && !prefs.hideRoutes ? routePath(route, prefs.trimRoutes) : "";
  const displayTitle = headline || card.title;
  return (
    <article
      className={`story-card card-${card.kind}${card.achievements?.length ? " has-achievements" : ""}`}
      aria-label={card.eyebrow}
    >
      <div className="card-grain" />
      <header className="card-header">
        <span className="card-brand">
          <Pulse size={26} strokeWidth={2.5} /> YOUR GRIND MODE
        </span>
        <span>
          {year}
          {year === new Date().getFullYear() ? " / SO FAR" : ""}
        </span>
      </header>
      <div className="card-body">
        <div className="card-eyebrow">
          <span />
          {card.eyebrow}
        </div>
        <h2 style={displayTitle.length > 40 ? { fontSize: 68 } : undefined}>
          {displayTitle.split("\n").map((s, i) => (
            <span key={i}>{s}</span>
          ))}
        </h2>
        {card.kind === "intro" && (
          <div className="intro-orbit" aria-hidden="true">
            <div />
            <div />
            <div />
            <Flame />
          </div>
        )}
        {card.kind === "final" && (
          <div className="final-mark" aria-hidden="true">
            <MoveUpRight />
          </div>
        )}
        <div className="card-primary">
          <strong>{card.value}</strong>
          <span>{card.unit}</span>
        </div>
        <p className="card-subtitle">
          {prefs.hideTitles && card.activity
            ? "Your standout activity"
            : card.subtitle}
        </p>
        {card.kind === "record" && (
          <div className="route-art">
            {path ? (
              <svg viewBox="0 0 1000 800">
                <path className="route-shadow" d={path} />
                <path d={path} />
              </svg>
            ) : (
              <div className="route-fallback">
                <Mountain />
                <span>
                  {prefs.hideRoutes
                    ? "A moment worth keeping."
                    : "No route. Still a milestone."}
                </span>
              </div>
            )}
            <div className="route-caption">
              {card.activity?.start_date_local &&
                new Date(
                  card.activity.start_date_local.slice(0, 10) + "T12:00:00",
                ).toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                })}
              <span>
                {card.activity?.sport_type.replace(/([a-z])([A-Z])/g, "$1 $2")}
              </span>
            </div>
          </div>
        )}
        {card.kind === "sport" && (
          <div className="sport-medallion" aria-hidden="true">
            <svg viewBox="0 0 440 440">
              <circle cx="220" cy="220" r="180" />
              <circle
                cx="220"
                cy="220"
                r="180"
                pathLength="100"
                strokeDasharray={`${parseInt(card.stats[0].value)} 100`}
              />
            </svg>
            <strong>
              {card.stats[0].value}
              <span>OF YOUR YEAR</span>
            </strong>
          </div>
        )}
        {card.rankings && (
          <ol className="card-rankings">
            {card.rankings.map((entry, i) => (
              <li key={entry.activityId || entry.label}>
                <span className="rank-position">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <strong>
                    {prefs.hideTitles && entry.activityId
                      ? `Activity ${i + 1}`
                      : entry.label}
                  </strong>
                  <small>{entry.detail}</small>
                </div>
                <b>{entry.value}</b>
              </li>
            ))}
          </ol>
        )}
        {card.bars && (
          <div
            className={`card-chart ${card.kind === "rhythm" ? "hour-chart" : ""}`}
          >
            <div className="bars">
              {card.bars.map((v, i) => (
                <div
                  className={v === Math.max(...card.bars!) ? "peak" : ""}
                  key={i}
                  style={{
                    height: `${Math.max(2, (v / Math.max(...card.bars!, 1)) * 100)}%`,
                  }}
                  title={String(v)}
                />
              ))}
            </div>
            <div className="chart-labels">
              {(card.kind === "rhythm"
                ? ["12 AM", "6 AM", "12 PM", "6 PM"]
                : ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"]
              ).map((x, i) => (
                <span key={i}>{x}</span>
              ))}
            </div>
          </div>
        )}
        {card.kind === "consistency" && (
          <div className="heatmap">
            {Array.from({ length: 12 }, (_, m) => (
              <div key={m}>
                {Array.from({ length: 31 }, (_, d) => {
                  const day = `${year}-${String(m + 1).padStart(2, "0")}-${String(d + 1).padStart(2, "0")}`;
                  return (
                    <i
                      key={d}
                      className={card.days?.includes(day) ? "active" : ""}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        )}
        {card.kind === "strength" && (
          <div className="strength-art" aria-hidden="true">
            <i />
            <i />
            <i />
            <b />
            <i />
            <i />
            <i />
          </div>
        )}
        {card.kind === "heaviest" && (
          <div className="heavy-art" aria-hidden="true">
            {card.stats[0].value}
            <span>REPS. ALL YOU.</span>
          </div>
        )}
        {card.kind === "routes" && (
          <div
            className={`route-grid ${card.routes && card.routes.length >= 6 ? "has-hero" : ""}`}
            style={{
              gridTemplateRows: `repeat(${Math.ceil(((card.routes?.length || 0) + (card.routes && card.routes.length >= 6 ? 3 : 0)) / 4)},minmax(0,1fr))`,
            }}
          >
            {prefs.hideRoutes ? (
              <p>Routes hidden for sharing</p>
            ) : (
              card.routes?.map((a) => (
                <svg
                  viewBox="0 0 1000 800"
                  key={a.id}
                  aria-label={`Route from ${a.start_date_local.slice(0, 10)}`}
                >
                  <path
                    d={routePath(
                      a.map?.polyline || a.map?.summary_polyline || "",
                      prefs.trimRoutes,
                    )}
                  />
                </svg>
              ))
            )}
          </div>
        )}
      </div>
      <footer className="card-footer">
        <div className="card-stats">
          {card.stats.map((s, i) => (
            <div key={i}>
              <strong
                className={s.value.length > 10 ? "compact-stat" : undefined}
              >
                {s.value}
              </strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
        <div className="card-signoff">
          <span>
            {prefs.hideName
              ? "MY YEAR. MY PACE."
              : name.toUpperCase() + " / MY YEAR. MY PACE."}
          </span>
          <span>
            {String(number).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </span>
        </div>
      </footer>
    </article>
  );
}
