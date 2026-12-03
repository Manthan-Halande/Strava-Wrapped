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
  UploadCloud,
  LoaderCircle,
  LockKeyhole,
  Plus,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Sparkles,
  X,
  FolderHeart,
  CheckCheck,
  ExternalLink,
  Maximize2,
  HelpCircle,
} from "lucide-react";
import { buildCards } from "@/lib/stats";
import { buildCustomCard } from "@/lib/card-data";
import CustomCardBuilder from "./CustomCardBuilder";
import { demoActivities } from "@/lib/demo";
import type {
  Activity,
  Preferences,
  StoryCard,
  ArchiveInfo,
  CustomCardDefinition,
} from "@/lib/types";
import Card from "./Card";
import CardPreview from "./CardPreview";
import HelpGuide from "./HelpGuide";
const defaultPrefs: Preferences = {
  units: "metric",
  hideName: false,
  hideRoutes: false,
  hideTitles: false,
  trimRoutes: true,
};
interface Status {
  archive: ArchiveInfo | null;
}
export default function Studio() {
  const [year, setYear] = useState(new Date().getFullYear() - 1),
    [demo, setDemo] = useState(true),
    [activities, setActivities] = useState<Activity[]>([]),
    [status, setStatus] = useState<Status>({ archive: null });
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
  const [displayName, setDisplayName] = useState("My training year"),
    [timeZone, setTimeZone] = useState("UTC"),
    [zones, setZones] = useState<string[]>(["UTC"]),
    [selectedFile, setSelectedFile] = useState<File | null>(null),
    [uploadProgress, setUploadProgress] = useState(0),
    [importError, setImportError] = useState("");
  const [customCards, setCustomCards] = useState<CustomCardDefinition[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const embeddedFonts = useRef<string | undefined>(undefined);
  const exportRef = useRef<HTMLDivElement>(null),
    [exportCard, setExportCard] = useState<StoryCard | null>(null);
  const source = useMemo(
    () => (demo ? demoActivities(year) : activities),
    [demo, year, activities],
  );
  const cards = useMemo(
    () => [
      ...buildCards(source, year, prefs.units === "imperial"),
      ...customCards
        .map((def) =>
          buildCustomCard(def, source, year, prefs.units === "imperial"),
        )
        .filter((card): card is StoryCard => card !== null),
    ],
    [source, year, prefs.units, customCards],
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
    "Custom",
  ];
  const shown = sorted.filter(
    (c) =>
      filter === "All cards" ||
      (filter === "Highlights" &&
        ["intro", "record", "final", "routes", "sport", "ranking"].includes(
          c.kind,
        )) ||
      (filter === "Endurance" &&
        ["running", "cycling", "record"].includes(c.kind)) ||
      (filter === "Strength" &&
        (["strength", "heaviest"].includes(c.kind) ||
          c.achievements?.some((a) => /LIFTING|HEAVIEST/.test(a.label)))) ||
      (filter === "Consistency" &&
        ["consistency", "month", "rhythm"].includes(c.kind)) ||
      (filter === "Custom" && c.custom),
  );
  const athleteName = demo
    ? "Alex Morgan"
    : status.archive?.displayName || "My training year";
  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem("yim-preferences") || "null");
      if (p) setPrefs({ ...defaultPrefs, ...p });
    } catch {}
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    setTimeZone(zone);
    setZones([
      ...new Set(["UTC", zone, ...Intl.supportedValuesOf("timeZone")]),
    ]);
    setReady(true);
    fetch("/api/status")
      .then((r) => r.json())
      .then((s) => {
        setStatus(s);
        if (s.archive) {
          setDemo(false);
          setDisplayName(s.archive.displayName);
          setTimeZone(s.archive.timeZone);
          if (s.archive.years.length) setYear(s.archive.years[0]);
        }
      })
      .catch(() => setError("Could not reach the local server."));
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
      setCustomCards(Array.isArray(saved.customCards) ? saved.customCards : []);
    } catch {}
  }, [ready, demo, year]);
  useEffect(() => {
    if (!demo) {
      let valid = true;
      setActivities([]);

      fetch(`/api/activities?year=${year}`)
        .then((r) => r.json())
        .then((d) => {
          if (valid) {
            setActivities(d.activities || []);
          }
        })
        .catch(() => setError("Could not load cached activities."));
      return () => {
        valid = false;
      };
    }
  }, [demo, year, status.archive?.importedAt]);
  function saveDeck(next: {
    hidden?: string[];
    order?: string[];
    headlines?: Record<string, string>;
    customCards?: CustomCardDefinition[];
  }) {
    const data = { hidden, order, headlines, customCards, ...next };
    localStorage.setItem(
      `yim-deck-${demo ? "demo" : "strava"}-${year}`,
      JSON.stringify(data),
    );
    if (next.hidden) setHidden(next.hidden);
    if (next.order) setOrder(next.order);
    if (next.headlines) setHeadlines(next.headlines);
    if (next.customCards) setCustomCards(next.customCards);
  }
  function createCustomCard(definition: CustomCardDefinition) {
    if (
      !buildCustomCard(definition, source, year, prefs.units === "imperial")
    ) {
      setMessage(
        "No activities have a positive value for that ranking. Choose another metric.",
      );
      return;
    }
    saveDeck({ customCards: [...customCards, definition] });
    setActive(definition.id);
    setFilter("Custom");
  }
  function deleteCustomCard(id: string) {
    const nextHeadlines = { ...headlines };
    delete nextHeadlines[id];
    saveDeck({
      customCards: customCards.filter((c) => c.id !== id),
      hidden: hidden.filter((key) => key !== id),
      order: order.filter((key) => key !== id),
      headlines: nextHeadlines,
    });
    setActive("intro");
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
  async function startImport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedFile) {
      setImportError("Choose the ZIP downloaded from Strava first.");
      return;
    }
    if (selectedFile.size > 2 * 1024 * 1024 * 1024) {
      setImportError(
        "This archive is larger than 2 GB. Choose activities.csv, or a ZIP containing only activities.csv and the activities folder.",
      );
      return;
    }
    setBusy(true);
    setImportError("");
    setError("");
    setUploadProgress(0);
    try {
      const result = await new Promise<{ archive: ArchiveInfo }>(
        (resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("POST", "/api/import");
          xhr.setRequestHeader("Content-Type", "application/octet-stream");
          xhr.setRequestHeader(
            "X-Archive-Name",
            selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, "_"),
          );
          xhr.setRequestHeader("X-Time-Zone", timeZone);
          xhr.setRequestHeader(
            "X-Display-Name",
            encodeURIComponent(displayName),
          );
          xhr.upload.onprogress = (event) => {
            if (event.lengthComputable)
              setUploadProgress(Math.round((event.loaded / event.total) * 100));
          };
          xhr.onload = () => {
            try {
              const data = JSON.parse(xhr.responseText);
              if (xhr.status >= 200 && xhr.status < 300) resolve(data);
              else
                reject(new Error(data.error || "Could not read this archive."));
            } catch (error) {
              reject(error);
            }
          };
          xhr.onerror = () =>
            reject(
              new Error(
                "Could not reach the local server. Your previous library is unchanged.",
              ),
            );
          xhr.send(selectedFile);
        },
      );
      setStatus({ archive: result.archive });
      setYear(result.archive.years[0]);
      setDemo(false);
      setActive("intro");
      setSelectedFile(null);
      setModal(false);
      setMessage(
        `Imported ${result.archive.activityCount} activities and ${result.archive.routeCount} routes. Your year is ready.`,
      );
    } catch (error) {
      setImportError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function disconnect() {
    if (
      !window.confirm(
        "Delete the imported activities and descriptions from this app? Your original ZIP is not changed.",
      )
    )
      return;
    try {
      const r = await fetch("/api/disconnect", { method: "POST" });
      if (!r.ok) throw new Error("Could not delete local data.");
      setStatus({ archive: null });
      setActivities([]);
      setDemo(true);

      setModal(false);
      setMessage("Imported library deleted. Demo mode is on.");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function renderPng(card: StoryCard) {
    setExportCard(card);
    await new Promise((r) => setTimeout(r, 150));
    await document.fonts.ready;
    const { toBlob, getFontEmbedCSS } = await import("html-to-image");
    const node = exportRef.current?.firstElementChild as HTMLElement;
    if (!node) throw new Error("Card is not ready.");
    if (embeddedFonts.current === undefined)
      embeddedFonts.current = await getFontEmbedCSS(node, {
        preferredFontFormat: "woff2",
      });
    const blob = await toBlob(node, {
      width: 1080,
      height: 1920,
      pixelRatio: 1,
      cacheBust: false,
      fontEmbedCSS: embeddedFonts.current,
      preferredFontFormat: "woff2",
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
          `your-grind-mode-${year}.zip`,
        );
      } else
        download(
          await renderPng(selected),
          `your-grind-mode-${year}-${selected.id}.png`,
        );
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
    if (!modal && !previewOpen && !helpOpen) return;
    const previous = document.activeElement as HTMLElement;
    const panel = document.querySelector(
      helpOpen ? ".help-modal" : modal ? ".setup-modal" : ".preview-dialog",
    ) as HTMLElement;
    const focusable = () =>
      Array.from(
        panel.querySelectorAll<HTMLElement>(
          "button,a[href],input,select,textarea,summary",
        ),
      );
    focusable()[0]?.focus();
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setModal(false);
        setPreviewOpen(false);
        setHelpOpen(false);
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
  }, [modal, previewOpen, helpOpen]);
  const cardProps = { year, name: athleteName, prefs, total: cards.length };
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a href="/" className="wordmark">
          <span className="logo">
            <Pulse size={24} />
          </span>
          <span>
            YOUR GRIND
            <br />
            <b>
              MODE<span className="brand-dot">.</span>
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
          <UploadCloud size={19} /> Import archive
        </button>
        <div className="sidebar-bottom">
          <div className="local-badge">
            <ShieldCheck size={18} />
            <div>
              Yours. Locally.<small>Your archive stays on your computer.</small>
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
                {demo ? "Exploring demo data" : "Imported from Strava"}
              </small>
            </div>
            <button
              aria-label="Archive settings"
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
            <button
              className="help-button"
              onClick={() => setHelpOpen(true)}
              aria-label="Help & phone"
            >
              <HelpCircle size={16} />
              <span>Help & phone</span>
            </button>
            <span className="private-label">
              <LockKeyhole size={13} /> Local & private
            </span>
            <button
              className="connection-button"
              onClick={() => setModal(true)}
            >
              <UploadCloud size={15} />
              {status.archive ? "Archive imported" : "Import Strava archive"}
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
                Your <em>Grind Mode.</em>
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
                  : "Your training year, ready to tell."}
              </strong>
              <span>
                {busy
                  ? uploadProgress < 100
                    ? `Copying archive locally… ${uploadProgress}%`
                    : "Reading activity summaries and routes…"
                  : demo
                    ? "You’re viewing fictional demo data. Import your Strava archive to make it yours."
                    : `${activities.length} activities this year. ${status.archive?.routeCount || 0} routes imported across your archive.`}
              </span>
            </div>
            <button
              disabled={busy || exporting}
              onClick={() =>
                demo && status.archive ? setDemo(false) : setModal(true)
              }
            >
              {busy ? (
                <LoaderCircle className="spin" size={15} />
              ) : (
                <UploadCloud size={15} />
              )}{" "}
              {busy
                ? "Importing…"
                : demo && status.archive
                  ? "Open my year"
                  : status.archive
                    ? "Import newer archive"
                    : "Import my archive"}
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
          {!demo && status.archive?.warnings.length ? (
            <div className="archive-notes">
              <details>
                <summary>
                  Import notes · {status.archive.warnings.length}
                </summary>
                <ul>
                  {status.archive.warnings.map((warning, i) => (
                    <li key={i}>{warning}</li>
                  ))}
                </ul>
              </details>
            </div>
          ) : null}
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
              <CustomCardBuilder
                key={`${year}-${demo}`}
                activities={source.filter((a) =>
                  a.start_date_local.startsWith(String(year)),
                )}
                count={customCards.length}
                onCreate={createCustomCard}
              />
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
                          number={sorted.findIndex((c) => c.id === card.id) + 1}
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
                      : "Import your Strava archive or explore the demo to see what’s possible."}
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
                        number={
                          sorted.findIndex((c) => c.id === selected.id) + 1
                        }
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
                    {selected.custom && (
                      <button
                        className="delete-custom"
                        onClick={() => deleteCustomCard(selected.id)}
                      >
                        <X size={14} />
                        Delete custom card
                      </button>
                    )}
                    {!!selected.achievements?.length && (
                      <p className="merged-record-note">
                        {selected.achievements.length + 1} records, one
                        activity. Related achievements are included on this
                        card.
                      </p>
                    )}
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
              YOUR GRIND MODE <span className="brand-dot">✳</span> LOCAL. OPEN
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
              aria-label="Close archive import"
              onClick={() => setModal(false)}
            >
              <X />
            </button>
            <div className="modal-logo">
              <UploadCloud size={28} />
            </div>
            <div className="overline">NO SUBSCRIPTION. JUST YOUR STORY.</div>
            <h2 id="setup-title">
              Your archive. <br />
              Your year.
            </h2>
            <p>
              Your Strava ZIP contains the activities for your cards. Choose the
              file from Strava’s download email—no subscription, API key, or
              coding needed.
            </p>
            {status.archive && (
              <div className="connected-box">
                <ShieldCheck />
                <div>
                  <strong>
                    {status.archive.activityCount} activities imported
                  </strong>
                  <p>
                    {status.archive.routeCount} routes ·{" "}
                    {status.archive.descriptionCount} descriptions ·{" "}
                    {status.archive.years.join(", ")}
                  </p>
                </div>
              </div>
            )}
            <div className="import-quick-guide">
              <b>Ready in three steps</b>
              <ol>
                <li>
                  Find the ZIP downloaded from Strava’s email in{" "}
                  <b>Downloads</b> (or <b>Files</b> on your phone).
                </li>
                <li>
                  Enter your name, check your time zone, and choose that ZIP
                  below. <b>Keep it zipped</b> so maps are included.
                </li>
                <li>
                  Press <b>Import archive</b>. When it finishes, select a year
                  and make your cards.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => {
                  setModal(false);
                  setHelpOpen(true);
                }}
              >
                Show the full download and import guide
              </button>
            </div>
            <form className="archive-form" onSubmit={startImport}>
              <label htmlFor="display-name">Name on your cards</label>
              <input
                id="display-name"
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                disabled={busy}
              />
              <label htmlFor="import-timezone">Time zone for your year</label>
              <select
                id="import-timezone"
                value={timeZone}
                onChange={(e) => setTimeZone(e.target.value)}
                disabled={busy}
              >
                {zones.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
              <p className="modal-note">
                This controls which calendar day each activity belongs to. Keep
                the suggested zone if you trained there; you can change it and
                reimport later.
              </p>
              <label
                className="archive-dropzone"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (!busy) {
                    setSelectedFile(e.dataTransfer.files[0] || null);
                    setImportError("");
                  }
                }}
              >
                <UploadCloud size={30} />
                <strong>
                  {selectedFile
                    ? selectedFile.name
                    : "Choose or drop your Strava ZIP"}
                </strong>
                <span>
                  {selectedFile
                    ? `${(selectedFile.size / 1024 / 1024).toFixed(1)} MB · ready to import`
                    : "ZIP preferred · activities.csv also supported"}
                </span>
                <input
                  aria-label="Strava archive file"
                  type="file"
                  accept=".zip,.csv,application/zip,text/csv"
                  disabled={busy}
                  onChange={(e) => {
                    setSelectedFile(e.target.files?.[0] || null);
                    setImportError("");
                  }}
                />
              </label>
              {status.archive && (
                <p className="modal-note">
                  A successful import replaces your current library. An
                  unreadable archive leaves it unchanged.
                </p>
              )}
              {importError && (
                <p className="connection-error" role="alert">
                  {importError}
                </p>
              )}
              {busy && (
                <div className="import-progress" role="status">
                  <progress max={100} value={uploadProgress} />
                  <span>
                    {uploadProgress < 100
                      ? `Copying locally… ${uploadProgress}%`
                      : "Reading activities and route files. Large archives can take a minute."}
                  </span>
                </div>
              )}
              <button
                className="primary wide"
                type="submit"
                disabled={busy || !selectedFile}
              >
                {busy ? (
                  <>
                    <LoaderCircle className="spin" size={16} />
                    Importing…
                  </>
                ) : (
                  <>
                    <UploadCloud size={16} />
                    Import archive
                  </>
                )}
              </button>
            </form>
            <details className="archive-help">
              <summary>Need to download your archive first?</summary>
              <ol>
                <li>
                  Use Strava’s <b>website</b> in your browser and sign in.
                </li>
                <li>
                  Open{" "}
                  <a
                    href="https://www.strava.com/account"
                    target="_blank"
                    rel="noreferrer"
                  >
                    account settings
                  </a>{" "}
                  → <b>Download your account</b> → <b>Get Started</b> →{" "}
                  <b>Request download</b>.
                </li>
                <li>
                  Wait for the email, follow its download link, and save the
                  ZIP. It may take a few hours to arrive.
                </li>
                <li>
                  Return here and select that ZIP from Downloads or Files. You
                  do not need to install the data or edit any files.
                </li>
              </ol>
            </details>
            <p className="modal-note">
              Only activity summaries, descriptions, and simplified routes are
              saved. Photos and other account files are ignored; the temporary
              ZIP copy is deleted.
            </p>
            {status.archive && (
              <>
                <button
                  className="primary wide"
                  disabled={busy}
                  onClick={() => {
                    setDemo(false);
                    setModal(false);
                  }}
                >
                  Open my imported year
                </button>
                <button className="danger" disabled={busy} onClick={disconnect}>
                  Delete imported library
                </button>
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
      {helpOpen && <HelpGuide onClose={() => setHelpOpen(false)} />}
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
                number={sorted.findIndex((c) => c.id === selected.id) + 1}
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
