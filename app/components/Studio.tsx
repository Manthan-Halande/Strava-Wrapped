"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity as Pulse,
  ArrowDownToLine,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Download,
  Flame,
  GripVertical,
  Link2,
  LoaderCircle,
  LockKeyhole,
  Plus,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Sparkles,
  X,
  Eye,
  EyeOff,
  FolderHeart,
  CheckCheck,
  ExternalLink,
  Maximize2,
} from "lucide-react";
import { buildCards } from "@/lib/stats";
import { demoActivities } from "@/lib/demo";
import type { Activity, Preferences, StoryCard } from "@/lib/types";
import Card from "./Card";
import CardPreview from "./CardPreview";
const defaultPrefs: Preferences = {
  units: "metric",
  hideName: false,
  hideRoutes: false,
  hideTitles: false,
  trimRoutes: true,
};
interface Status {
  connected: boolean;
  configured: boolean;
  athlete: { firstname: string; lastname: string } | null;
}
interface Sync {
  complete: boolean;
  listed: boolean;
  retryAt?: string;
  updatedAt?: string;
}
export default function Studio() {
  const [year, setYear] = useState(new Date().getFullYear() - 1),
    [demo, setDemo] = useState(true),
    [activities, setActivities] = useState<Activity[]>([]),
    [status, setStatus] = useState<Status>({
      connected: false,
      configured: false,
      athlete: null,
    }),
    [sync, setSync] = useState<Sync | null>(null);
  const [prefs, setPrefs] = useState<Preferences>(defaultPrefs),
    [hidden, setHidden] = useState<string[]>([]),
    [order, setOrder] = useState<string[]>([]),
    [headlines, setHeadlines] = useState<Record<string, string>>({}),
    [active, setActive] = useState("intro"),
    [filter, setFilter] = useState("All cards"),
    [modal, setModal] = useState(false),
    [busy, setBusy] = useState(false),
    [exporting, setExporting] = useState(false),
    [message, setMessage] = useState(""),
    [error, setError] = useState(""),
    [ready, setReady] = useState(false);
  const [clientId, setClientId] = useState(""),
    [clientSecret, setClientSecret] = useState(""),
    [savingCredentials, setSavingCredentials] = useState(false),
    [connectionError, setConnectionError] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null),
    [exportCard, setExportCard] = useState<StoryCard | null>(null);
  const source = useMemo(
    () => (demo ? demoActivities(year) : activities),
    [demo, year, activities],
  );
  const cards = useMemo(
    () => buildCards(source, year, prefs.units === "imperial"),
    [source, year, prefs.units],
  );
  const sorted = useMemo(
    () =>
      [...cards].sort((a, b) => {
        const ai = order.indexOf(a.id),
          bi = order.indexOf(b.id);
        return (ai < 0 ? 100 : ai) - (bi < 0 ? 100 : bi);
      }),
    [cards, order],
  );
  const visible = sorted.filter((c) => !hidden.includes(c.id));
  const selected = cards.find((c) => c.id === active) || cards[0];
  const categories = [
    "All cards",
    "Highlights",
    "Endurance",
    "Strength",
    "Consistency",
  ];
  const shown = sorted.filter(
    (c) =>
      filter === "All cards" ||
      (filter === "Highlights" &&
        ["intro", "record", "final", "routes"].includes(c.kind)) ||
      (filter === "Endurance" &&
        ["running", "cycling", "record"].includes(c.kind)) ||
      (filter === "Strength" && ["strength", "heaviest"].includes(c.kind)) ||
      (filter === "Consistency" &&
        ["consistency", "month", "rhythm"].includes(c.kind)),
  );
  const athleteName = demo
    ? "Alex Morgan"
    : status.athlete
      ? `${status.athlete.firstname} ${status.athlete.lastname}`
      : "Your year";
  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem("yim-preferences") || "null");
      if (p) setPrefs({ ...defaultPrefs, ...p });
    } catch {}
    setReady(true);
    fetch("/api/status")
      .then((r) => r.json())
      .then((s) => {
        setStatus(s);
        if (s.connected) setDemo(false);
      })
      .catch(() => setError("Could not reach the local server."));
    const params = new URLSearchParams(location.search);
    if (params.get("error")) setError(params.get("error")!);
    if (params.has("connected") || params.has("error"))
      history.replaceState({}, "", location.pathname);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem("yim-preferences", JSON.stringify(prefs));
  }, [prefs, ready]);
  useEffect(() => {
    if (!ready) return;
    try {
      const saved = JSON.parse(
        localStorage.getItem(`yim-deck-${demo ? "demo" : "strava"}-${year}`) ||
          "{}",
      );
      setHidden(saved.hidden || []);
      setOrder(saved.order || []);
      setHeadlines(saved.headlines || {});
    } catch {}
  }, [ready, demo, year]);
  useEffect(() => {
    if (!demo) {
      let valid = true;
      setActivities([]);
      setSync(null);
      fetch(`/api/activities?year=${year}`)
        .then((r) => r.json())
        .then((d) => {
          if (valid) {
            setActivities(d.activities || []);
            setSync(d.sync);
          }
        })
        .catch(() => setError("Could not load cached activities."));
      return () => {
        valid = false;
      };
    }
  }, [demo, year]);
  function saveDeck(next: {
    hidden?: string[];
    order?: string[];
    headlines?: Record<string, string>;
  }) {
    const data = { hidden, order, headlines, ...next };
    localStorage.setItem(
      `yim-deck-${demo ? "demo" : "strava"}-${year}`,
      JSON.stringify(data),
    );
    if (next.hidden) setHidden(next.hidden);
    if (next.order) setOrder(next.order);
    if (next.headlines) setHeadlines(next.headlines);
  }
  function toggle(id: string) {
    saveDeck({
      hidden: hidden.includes(id)
        ? hidden.filter((x) => x !== id)
        : [...hidden, id],
    });
  }
  function move(id: string, delta: number) {
    const ids = sorted.map((c) => c.id),
      i = ids.indexOf(id),
      j = i + delta;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    saveDeck({ order: ids });
  }
  async function startSync() {
    setBusy(true);
    setError("");
    setDemo(false);
    try {
      let data;
      let first = true;
      do {
        const response = await fetch("/api/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ year, refresh: first }),
        });
        data = await response.json();
        if (!response.ok) throw new Error(data.error);
        setActivities(data.activities);
        setSync(data.sync);
        first = false;
      } while (!data.sync.complete && !data.sync.retryAt);
      setMessage(
        data.sync.complete
          ? "Your year is ready. Make it yours."
          : "Sync paused at Strava’s rate limit. Your progress is saved.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function saveConnection(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingCredentials(true);
    setConnectionError("");
    try {
      const response = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId, secret: clientSecret }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setClientSecret("");
      setStatus({ ...status, configured: true });
      window.location.assign("/api/auth/connect");
    } catch (error) {
      setConnectionError((error as Error).message);
      setSavingCredentials(false);
    }
  }
  async function disconnect() {
    if (
      !window.confirm(
        "Delete all locally cached Strava activities and tokens? You can reconnect later.",
      )
    )
      return;
    try {
      const r = await fetch("/api/disconnect", { method: "POST" });
      if (!r.ok) throw new Error("Could not delete local data.");
      setStatus({
        ...status,
        connected: false,
        configured: false,
        athlete: null,
      });
      setActivities([]);
      setDemo(true);
      setSync(null);
      setModal(false);
      setMessage("Local Strava data deleted. Demo mode is on.");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function renderPng(card: StoryCard) {
    setExportCard(card);
    await new Promise((r) => setTimeout(r, 150));
    await document.fonts.ready;
    const { toBlob } = await import("html-to-image");
    const node = exportRef.current?.firstElementChild as HTMLElement;
    if (!node) throw new Error("Card is not ready.");
    const blob = await toBlob(node, {
      width: 1080,
      height: 1920,
      pixelRatio: 1,
      cacheBust: false,
    });
    if (!blob) throw new Error("Could not render this card.");
    return blob;
  }
  function download(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  async function exportDeck(all = false) {
    if (exporting || !selected) return;
    setExporting(true);
    setError("");
    try {
      if (all) {
        const { default: JSZip } = await import("jszip");
        const zip = new JSZip();
        let i = 0;
        for (const card of visible) {
          setMessage(`Exporting ${++i} of ${visible.length}…`);
          zip.file(
            `${String(i).padStart(2, "0")}-${card.id}.png`,
            await renderPng(card),
          );
        }
        download(
          await zip.generateAsync({ type: "blob" }),
          `year-in-motion-${year}.zip`,
        );
      } else download(await renderPng(selected), `${year}-${selected.id}.png`);
      setMessage("Export ready. Your story is yours to share.");
    } catch (e) {
      setError("Export failed: " + (e as Error).message);
    } finally {
      setExporting(false);
      setExportCard(null);
    }
  }
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 6000);
    return () => clearTimeout(timer);
  }, [message]);
  useEffect(() => {
    if (!modal && !previewOpen) return;
    const previous = document.activeElement as HTMLElement;
    const panel = document.querySelector(
      modal ? ".setup-modal" : ".preview-dialog",
    ) as HTMLElement;
    const focusable = () =>
      Array.from(panel.querySelectorAll<HTMLElement>("button,a[href],input"));
    focusable()[0]?.focus();
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setModal(false);
        setPreviewOpen(false);
      }
      if (e.key === "Tab") {
        const els = focusable(),
          first = els[0],
          last = els.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", handler);
    return () => {
      document.removeEventListener("keydown", handler);
      previous?.focus();
    };
  }, [modal, previewOpen]);
  const cardProps = { year, name: athleteName, prefs, total: cards.length };
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a href="/" className="wordmark">
          <span className="logo">
            <Pulse size={24} />
          </span>
          <span>
            YEAR IN
            <br />
            <b>
              MOTION<span className="brand-dot">.</span>
            </b>
          </span>
        </a>
        <div className="workspace-label">YOUR WORKSPACE</div>
        <button
          className="nav-item active"
          onClick={() =>
            document
              .getElementById("studio")
              ?.scrollIntoView({ behavior: "smooth" })
          }
        >
          <FolderHeart size={19} /> Story studio <span>{visible.length}</span>
        </button>
        <button className="nav-item" onClick={() => setModal(true)}>
          <Link2 size={19} /> Data connection
        </button>
        <div className="sidebar-bottom">
          <div className="local-badge">
            <ShieldCheck size={18} />
            <div>
              Yours. Locally.<small>Your data stays on this device.</small>
            </div>
          </div>
          <a
            className="repo-link"
            href="https://github.com/Manthan-Halande/Strava-Wrapped"
            target="_blank"
            rel="noreferrer"
          >
            Open source, always <ExternalLink size={13} />
          </a>
          <div className="profile">
            <div className="avatar">
              {demo
                ? "AM"
                : athleteName
                    .split(" ")
                    .map((s) => s[0])
                    .join("")
                    .slice(0, 2)}
            </div>
            <div>
              {athleteName}
              <small>
                {demo ? "Exploring demo data" : "Connected with Strava"}
              </small>
            </div>
            <button
              aria-label="Connection settings"
              onClick={() => setModal(true)}
            >
              <Settings2 size={17} />
            </button>
          </div>
        </div>
      </aside>
      <main id="studio">
        <header className="topbar">
          <span className="breadcrumb">
            Your workspace <span>/</span> <b>Story studio</b>
          </span>
          <div className="topbar-actions">
            <span className="private-label">
              <LockKeyhole size={13} /> Local & private
            </span>
            <button
              className="connection-button"
              onClick={() => setModal(true)}
            >
              <Link2 size={15} />
              {status.connected ? "Strava connected" : "Connect Strava"}
            </button>
          </div>
        </header>
        <div className="main-content">
          <section className="page-heading">
            <div>
              <div className="overline">
                <span className="ember-dot" /> THE WORK YOU PUT IN. THE STORY
                YOU GET OUT.
              </div>
              <h1>
                Your year. <em>In motion.</em>
              </h1>
              <p>Every mile has a story. Let’s make yours worth sharing.</p>
            </div>
            <div className="year-picker">
              <label htmlFor="year">YOUR WRAPPED</label>
              <div>
                <select
                  id="year"
                  disabled={busy || exporting}
                  value={year}
                  onChange={(e) => {
                    setYear(Number(e.target.value));
                    setActive("intro");
                  }}
                >
                  {Array.from(
                    { length: new Date().getFullYear() - 1999 },
                    (_, i) => new Date().getFullYear() - i,
                  ).map((y) => (
                    <option key={y} value={y}>
                      {y}
                      {y === new Date().getFullYear() ? " · so far" : ""}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} />
              </div>
            </div>
          </section>
          <div className="data-banner">
            <div className="banner-icon">
              {demo ? <Sparkles size={19} /> : <CheckCheck size={19} />}
            </div>
            <div>
              <strong>
                {demo
                  ? "A little inspiration before your story begins."
                  : sync?.complete
                    ? "Your training year, ready to tell."
                    : activities.length
                      ? "Your imported activities are here."
                      : "Your story starts with a sync."}
              </strong>
              <span>
                {demo
                  ? "You’re viewing fictional demo data. Connect Strava to make it yours."
                  : sync?.retryAt
                    ? `Sync paused. Resume after ${new Date(sync.retryAt).toLocaleString()}.`
                    : sync?.complete
                      ? `${activities.length} activities cached locally. Refresh to pick up changes.`
                      : "Sync your activities to build your cards. Incomplete imports are labelled below."}
              </span>
            </div>
            <button
              disabled={busy || exporting}
              onClick={() =>
                demo
                  ? status.connected
                    ? setDemo(false)
                    : setModal(true)
                  : startSync()
              }
            >
              {busy ? (
                <LoaderCircle className="spin" size={15} />
              ) : demo ? (
                <Plus size={15} />
              ) : (
                <RefreshCw size={15} />
              )}{" "}
              {demo
                ? "Make it mine"
                : busy
                  ? "Syncing…"
                  : sync?.complete
                    ? "Refresh year"
                    : "Sync / resume"}
            </button>
          </div>
          {error && (
            <div className="error-banner" role="alert">
              {error}
              <button onClick={() => setError("")} aria-label="Dismiss error">
                <X size={16} />
              </button>
            </div>
          )}
          {!demo && activities.length > 0 && !sync?.complete && (
            <div className="incomplete">
              Partial import — stats may change as more activities and
              descriptions arrive.
            </div>
          )}
          <div className="studio-layout">
            <section className="deck-panel">
              <div className="section-heading">
                <div>
                  <h2>
                    Your story deck <span>{cards.length}</span>
                  </h2>
                  <p>A year of effort. A collection to keep.</p>
                </div>
                <span className="theme-pill">
                  <Flame size={14} /> Ember
                </span>
              </div>
              <div className="filters" role="group" aria-label="Filter cards">
                {categories.map((c) => (
                  <button
                    key={c}
                    onClick={() => setFilter(c)}
                    className={filter === c ? "selected" : ""}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <div className="card-grid">
                {shown.map((card, i) => (
                  <div
                    key={card.id}
                    className={`card-tile ${selected?.id === card.id ? "selected" : ""} ${hidden.includes(card.id) ? "excluded" : ""}`}
                  >
                    <button
                      className="tile-preview"
                      aria-label={`Preview ${card.eyebrow}`}
                      onClick={() => setActive(card.id)}
                    >
                      <CardPreview className="mini-card">
                        <Card
                          {...cardProps}
                          card={card}
                          headline={headlines[card.id]}
                          number={cards.indexOf(card) + 1}
                        />
                      </CardPreview>
                      <span className="preview-label">
                        {selected?.id === card.id ? "EDITING" : "PREVIEW CARD"}
                      </span>
                    </button>
                    <div className="tile-meta">
                      <div>
                        <span>{String(i + 1).padStart(2, "0")}</span>
                        <strong>
                          {card.eyebrow.replace("YOUR ", "").toLowerCase()}
                        </strong>
                      </div>
                      <button
                        aria-label={`${hidden.includes(card.id) ? "Include" : "Exclude"} ${card.eyebrow}`}
                        title={
                          hidden.includes(card.id)
                            ? "Include in export"
                            : "Exclude from export"
                        }
                        onClick={() => toggle(card.id)}
                        className={
                          hidden.includes(card.id)
                            ? "check-button"
                            : "check-button checked"
                        }
                      >
                        {!hidden.includes(card.id) && <Check size={12} />}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              {!shown.length && (
                <div className="empty-state">
                  <Pulse />
                  <h3>
                    {cards.length
                      ? "No cards in this category yet."
                      : "Your next great story starts here."}
                  </h3>
                  <p>
                    {cards.length
                      ? "Strength cards appear when descriptions contain recognizable weights and reps."
                      : "Sync your Strava activities or explore the demo to see what’s possible."}
                  </p>
                  <button
                    onClick={() =>
                      cards.length ? setFilter("All cards") : setDemo(true)
                    }
                  >
                    {cards.length ? "Show all cards" : "Explore demo"}
                  </button>
                </div>
              )}
              <div className="deck-bottom">
                <ShieldCheck size={16} />
                <span>Made from your effort. Designed for your story.</span>
                <span>{visible.length} selected</span>
              </div>
            </section>
            <aside className="editor-panel">
              <div className="editor-heading">
                <h2>Make it yours</h2>
                <Settings2 size={17} />
              </div>
              {selected && (
                <>
                  <div className="editor-preview">
                    <CardPreview className="editor-card">
                      <Card
                        {...cardProps}
                        card={selected}
                        headline={headlines[selected.id]}
                        number={cards.indexOf(selected) + 1}
                      />
                    </CardPreview>
                  </div>
                  <div className="preview-controls">
                    <button
                      aria-label="Previous card"
                      onClick={() =>
                        setActive(
                          sorted[
                            (sorted.findIndex((c) => c.id === selected.id) -
                              1 +
                              sorted.length) %
                              sorted.length
                          ].id,
                        )
                      }
                    >
                      <ChevronLeft size={17} />
                    </button>
                    <span>
                      {String(
                        sorted.findIndex((c) => c.id === selected.id) + 1,
                      ).padStart(2, "0")}{" "}
                      <i>/ {String(cards.length).padStart(2, "0")}</i>
                    </span>
                    <button
                      aria-label="Next card"
                      onClick={() =>
                        setActive(
                          sorted[
                            (sorted.findIndex((c) => c.id === selected.id) +
                              1) %
                              sorted.length
                          ].id,
                        )
                      }
                    >
                      <ChevronRight size={17} />
                    </button>
                  </div>
                  <button
                    className="expand-preview"
                    onClick={() => setPreviewOpen(true)}
                  >
                    <Maximize2 size={15} />
                    View full card
                  </button>
                  <div className="editor-options">
                    <label className="field-label" htmlFor="headline">
                      YOUR HEADLINE <span>Optional</span>
                    </label>
                    <textarea
                      id="headline"
                      rows={2}
                      maxLength={65}
                      value={headlines[selected.id] ?? selected.title}
                      onChange={(e) =>
                        saveDeck({
                          headlines: {
                            ...headlines,
                            [selected.id]: e.target.value,
                          },
                        })
                      }
                    />
                    <div className="unit-row">
                      <span>Distance & weight</span>
                      <div className="segmented">
                        <button
                          className={prefs.units === "metric" ? "selected" : ""}
                          onClick={() =>
                            setPrefs({ ...prefs, units: "metric" })
                          }
                        >
                          km / kg
                        </button>
                        <button
                          className={
                            prefs.units === "imperial" ? "selected" : ""
                          }
                          onClick={() =>
                            setPrefs({ ...prefs, units: "imperial" })
                          }
                        >
                          mi / lb
                        </button>
                      </div>
                    </div>
                    <div className="privacy-label">
                      <ShieldCheck size={13} /> SHARING PREFERENCES
                    </div>
                    {(
                      [
                        ["hideName", "Hide my name"],
                        ["hideRoutes", "Hide route artwork"],
                        ["hideTitles", "Hide activity titles"],
                        ["trimRoutes", "Trim routes near start / finish"],
                      ] as const
                    ).map(([key, label]) => (
                      <label className="toggle-row" key={key}>
                        <span>{label}</span>
                        <input
                          type="checkbox"
                          checked={prefs[key]}
                          onChange={(e) =>
                            setPrefs({ ...prefs, [key]: e.target.checked })
                          }
                        />
                        <span className="switch" />
                      </label>
                    ))}
                    <div className="reorder">
                      <span>Card position</span>
                      <div>
                        <button
                          aria-label="Move card earlier"
                          onClick={() => move(selected.id, -1)}
                        >
                          <ChevronLeft size={15} />
                        </button>
                        <GripVertical size={15} />
                        <button
                          aria-label="Move card later"
                          onClick={() => move(selected.id, 1)}
                        >
                          <ChevronRight size={15} />
                        </button>
                      </div>
                    </div>
                    <button
                      className="single-export"
                      disabled={exporting}
                      onClick={() => exportDeck()}
                    >
                      <Download size={15} />
                      {exporting ? "Rendering…" : "Download this card"}
                    </button>
                  </div>
                </>
              )}
            </aside>
          </div>
          <div className="export-bar">
            <div className="export-icon">
              <FolderHeart size={21} />
            </div>
            <div>
              <strong>Your story is ready to leave the studio.</strong>
              <p>
                {visible.length} cards <span>·</span> Instagram Stories{" "}
                <span>·</span> 1080 × 1920 PNG
              </p>
            </div>
            <button
              disabled={exporting || !visible.length}
              onClick={() => exportDeck(true)}
            >
              {exporting ? (
                <LoaderCircle size={17} className="spin" />
              ) : (
                <ArrowDownToLine size={17} />
              )}{" "}
              {exporting ? "Creating your deck…" : "Export story deck"}
            </button>
          </div>
          <footer className="page-footer">
            <span>Built for the joy of looking back.</span>
            <span>
              YEAR IN MOTION <span className="brand-dot">✳</span> LOCAL. OPEN
              SOURCE. YOURS.
            </span>
          </footer>
        </div>
      </main>
      {message && (
        <div className="toast" role="status">
          <Check size={17} />
          {message}
        </div>
      )}
      {modal && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModal(false);
          }}
        >
          <section
            className="setup-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="setup-title"
          >
            <button
              className="modal-close"
              aria-label="Close connection settings"
              onClick={() => setModal(false)}
            >
              <X />
            </button>
            <div className="modal-logo">
              <Link2 size={28} />
            </div>
            <div className="overline">YOUR DATA. YOUR DEVICE.</div>
            <h2 id="setup-title">
              Bring your year
              <br />
              into the picture.
            </h2>
            <p>
              Connect your own Strava account. Activities and credentials stay
              on this computer.
            </p>
            {status.connected ? (
              <div className="connected-box">
                <ShieldCheck />
                <div>
                  <strong>{status.athlete?.firstname} is connected</strong>
                  <p>Choose a year, then sync to generate your deck.</p>
                </div>
              </div>
            ) : (
              <ol className="setup-steps">
                <li>
                  <b>Get your Strava app credentials</b>
                  <span>
                    Open{" "}
                    <a
                      href="https://www.strava.com/settings/api"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Strava API settings
                    </a>
                    . Create an app if needed, with <code>localhost</code> as
                    its authorization callback domain.
                  </span>
                </li>
                <li>
                  <b>Paste them below</b>
                  <span>
                    We save them on this device and handle the connection. No
                    files to edit, and no restart needed.
                  </span>
                </li>
              </ol>
            )}
            {status.connected ? (
              <>
                <button
                  className="primary wide"
                  onClick={() => {
                    setDemo(false);
                    setModal(false);
                  }}
                >
                  Open my Strava year
                </button>
                <button className="danger" onClick={disconnect}>
                  Disconnect & delete local Strava data
                </button>
                <p className="modal-note">
                  To revoke the app’s access as well, remove it in your Strava
                  account settings.
                </p>
              </>
            ) : (
              <>
                {status.configured && (
                  <div className="saved-credentials">
                    <ShieldCheck size={17} />
                    <span>Credentials are saved on this device.</span>
                    <a href="/api/auth/connect" className="primary wide">
                      Connect with Strava
                    </a>
                  </div>
                )}
                <form className="credentials-form" onSubmit={saveConnection}>
                  {status.configured && (
                    <p className="modal-note">Or use a different Strava app:</p>
                  )}
                  <label htmlFor="client-id">Client ID</label>
                  <input
                    id="client-id"
                    name="client-id"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="e.g. 123456"
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    required
                    pattern="[0-9]+"
                    maxLength={20}
                  />
                  <label htmlFor="client-secret">Client secret</label>
                  <input
                    id="client-secret"
                    name="client-secret"
                    type="password"
                    autoComplete="off"
                    placeholder="Paste your Strava client secret"
                    value={clientSecret}
                    onChange={(e) => setClientSecret(e.target.value)}
                    required
                    minLength={16}
                    maxLength={128}
                  />
                  {connectionError && (
                    <p className="connection-error" role="alert">
                      {connectionError}
                    </p>
                  )}
                  <button
                    className="primary wide"
                    disabled={savingCredentials}
                    type="submit"
                  >
                    {savingCredentials ? (
                      <>
                        <LoaderCircle size={16} className="spin" />
                        Saving…
                      </>
                    ) : (
                      "Save & connect Strava"
                    )}
                  </button>
                  <p className="modal-note">
                    Your secret stays on this computer and never appears in
                    exported cards.
                  </p>
                </form>
              </>
            )}
            <button
              className="demo-button"
              onClick={() => {
                setDemo(true);
                setModal(false);
              }}
            >
              Explore with demo data
            </button>
          </section>
        </div>
      )}
      {previewOpen && selected && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewOpen(false);
          }}
        >
          <section
            className="preview-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Full card preview"
          >
            <div className="preview-dialog-toolbar">
              <span>Full card preview</span>
              <button
                onClick={() => setPreviewOpen(false)}
                aria-label="Close full card preview"
              >
                <X size={20} />
              </button>
            </div>
            <CardPreview>
              <Card
                {...cardProps}
                card={selected}
                headline={headlines[selected.id]}
                number={cards.indexOf(selected) + 1}
              />
            </CardPreview>
          </section>
        </div>
      )}
      <div className="export-stage" aria-hidden="true" ref={exportRef}>
        {exportCard && (
          <Card
            {...cardProps}
            card={exportCard}
            headline={headlines[exportCard.id]}
            number={Math.max(
              1,
              visible.findIndex((c) => c.id === exportCard.id) + 1,
            )}
            total={visible.length}
          />
        )}
      </div>
    </div>
  );
}
