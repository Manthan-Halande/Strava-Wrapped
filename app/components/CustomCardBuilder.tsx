"use client";
import { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import type { Activity, CardMetric, CustomCardDefinition } from "@/lib/types";
import { metricLabel, sportLabel } from "@/lib/card-data";
export default function CustomCardBuilder({
  activities,
  count,
  onCreate,
}: {
  activities: Activity[];
  count: number;
  onCreate: (definition: CustomCardDefinition) => void;
}) {
  const [open, setOpen] = useState(false),
    [template, setTemplate] =
      useState<CustomCardDefinition["template"]>("activity"),
    [metric, setMetric] = useState<CardMetric>("elapsed_time"),
    [sport, setSport] = useState("all"),
    [search, setSearch] = useState(""),
    [activityId, setActivityId] = useState(""),
    [title, setTitle] = useState("");
  const sports = useMemo(
    () => [...new Set(activities.map(sportLabel))].sort(),
    [activities],
  );
  const candidates = useMemo(
    () =>
      [...activities]
        .filter(
          (a) =>
            (sport === "all" || sportLabel(a) === sport) &&
            `${a.name} ${a.start_date_local}`
              .toLowerCase()
              .includes(search.toLowerCase()),
        )
        .sort((a, b) => a.start_date_local.localeCompare(b.start_date_local)),
    [activities, sport, search],
  );
  const chosen =
    candidates.find((a) => String(a.id) === activityId) || candidates[0];
  return (
    <div className="custom-builder">
      <button
        className="custom-builder-toggle"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        disabled={!activities.length}
      >
        {open ? <X size={15} /> : <Plus size={15} />}{" "}
        {open ? "Close builder" : "Create custom card"}
        <span>{count} custom</span>
      </button>
      {open && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (template === "activity" && !chosen) return;
            onCreate({
              id: `custom-${Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("")}`,
              template,
              metric,
              sport,
              activityId: template === "activity" ? chosen?.id : undefined,
              title: title.trim().slice(0, 65),
            });
            setTitle("");
            setOpen(false);
          }}
        >
          <p>
            Pick from this year’s data. Make as many custom cards as you like.
          </p>
          <div className="custom-fields">
            <label>
              Card type
              <select
                aria-label="Custom card type"
                value={template}
                onChange={(e) => {
                  setTemplate(
                    e.target.value as CustomCardDefinition["template"],
                  );
                  setSearch("");
                  setActivityId("");
                  if (e.target.value !== "summary" && metric === "count")
                    setMetric("elapsed_time");
                }}
              >
                <option value="activity">Activity spotlight</option>
                <option value="summary">Sport summary</option>
                <option value="top-five">Top 5 activities</option>
              </select>
            </label>
            <label>
              Sport
              <select
                aria-label="Custom card sport"
                value={sport}
                onChange={(e) => {
                  setSport(e.target.value);
                  setActivityId("");
                }}
              >
                <option value="all">All sports</option>
                {sports.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {template === "activity" && (
            <>
              <label>
                Find an activity
                <input
                  aria-label="Find custom activity"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setActivityId("");
                  }}
                  placeholder="Search name or date"
                />
              </label>
              <label>
                Activity
                <select
                  aria-label="Custom card activity"
                  value={chosen?.id || ""}
                  onChange={(e) => setActivityId(e.target.value)}
                >
                  {candidates.slice(0, 200).map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.start_date_local.slice(0, 10)} · {a.name}
                    </option>
                  ))}
                </select>
              </label>
              {!candidates.length && (
                <p role="status">
                  No matching activities. Try another name or sport.
                </p>
              )}
              {candidates.length > 200 && (
                <p>Showing the first 200 matches. Search to narrow the list.</p>
              )}
            </>
          )}
          <div className="custom-fields">
            <label>
              Feature this stat
              <select
                aria-label="Custom card metric"
                value={metric}
                onChange={(e) => setMetric(e.target.value as CardMetric)}
              >
                {(
                  [
                    "elapsed_time",
                    "distance",
                    "moving_time",
                    "total_elevation_gain",
                    ...(template === "summary" ? ["count"] : []),
                  ] as CardMetric[]
                ).map((m) => (
                  <option key={m} value={m}>
                    {metricLabel(m)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Headline <span>optional</span>
              <input
                aria-label="Custom card headline"
                maxLength={65}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Your own little victory"
              />
            </label>
          </div>
          <button
            className="primary"
            type="submit"
            disabled={!candidates.length}
          >
            <Plus size={15} />
            Add to my deck
          </button>
        </form>
      )}
    </div>
  );
}
