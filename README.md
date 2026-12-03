# Your Grind Mode

Your training, wrapped. A local, open-source studio that turns a Strava account archive into Ember-themed Instagram story cards. **No subscription, API application, or credentials required.**

## Start here — no coding required

Read the [step-by-step PC and phone guide](START_HERE.md). It explains app installation, Strava's free download, where to find the ZIP, how to import it, and how to save your story images.

1. Install [Node.js LTS](https://nodejs.org/en/download), version **22.16 or newer**.
2. Use **Code → Download ZIP** on this repository, then extract the **app ZIP** into a folder.
3. Open the launcher for your computer:

| Computer | Start file                                              |
| -------- | ------------------------------------------------------- |
| Windows  | `Start Grind Mode.cmd`                                  |
| macOS    | `Start Grind Mode.command`                              |
| Linux    | Run `sh "Start Grind Mode.sh"` from the project folder. |

Choose **1** for this computer or **2** for computer + phone. The launcher installs dependencies on the first run, prepares the app, and opens the browser. Keep its terminal window open. If a Mac/Linux launcher cannot be opened, use the Linux shell command from the extracted folder.

For existing terminal users:

```sh
cd Strava-Wrapped
npm start       # prepares and opens the production app
npm run phone   # adds paired same-Wi-Fi phone access
npm run dev     # developer mode, PC only
```

## Phones and PCs

| Use                            | How it works                                                                                                            |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| PC / Mac / Linux               | The app runs locally on that computer and opens in its browser.                                                         |
| Phone                          | Start Phone mode on the computer, connect both devices to the same trusted Wi-Fi, then scan the QR in **Help & phone**. |
| Phone with no computer running | Not supported by this local release. It is not a hosted website or native phone app.                                    |

In Phone mode, library pages and APIs require a paired device. Links change when Phone mode restarts. Pair only your own devices: all paired devices share one imported activity library and can replace/delete it. Draft cards and preferences remain separate in each browser. HTTP Wi-Fi traffic is not encrypted; use trusted home Wi-Fi and do not expose this single-user server to the public internet.

## Import your Strava archive

1. On Strava's website, open https://www.strava.com/account and request your account download. [Official export instructions](https://support.strava.com/en-us/articles/15401919-how-do-i-export-my-strava-data).
2. Download the ZIP from Strava's email. Keep it intact so its activity files remain available for maps.
3. Open **Import Strava archive** in the app. Enter the name you want on your cards and choose your time zone.
4. Select the ZIP and press **Import archive**. The app imports all years and opens the newest year automatically.
5. Review any import notes, choose your year, personalize the deck, and export PNG cards or a ZIP.

You can also import `activities.csv` alone for summaries and strength descriptions; route artwork requires the activity files in the original ZIP.

Importing a newer archive replaces the existing library atomically, preventing duplicates and reflecting removed activities. A malformed or unreadable archive leaves the existing library intact. There is no background syncing or contact with Strava after import.

## What is imported

- `activities.csv`: activity names, IDs, sports, dates, descriptions, distance, moving/elapsed time, elevation, heart rate, and power where present.
- Duplicate CSV columns are handled explicitly. The later raw `Distance` field is metres; the first display-distance field is treated as kilometres only when the raw field is unavailable.
- GPX, TCX, and FIT activity files, optionally gzipped (`.gpx.gz`, `.tcx.gz`, `.fit.gz`), provide simplified routes. Filenames are matched using the CSV's `Filename` column.
- Account photos and unrelated files are ignored. Files are read directly from the ZIP rather than extracted to arbitrary filesystem paths.
- The uploaded ZIP is streamed to a temporary local file and deleted after processing. Only normalized activities, descriptions, simplified polylines, and the import report are retained in `.data/wrapped.sqlite`.

Archive imports support ZIP files up to **2 GB**, summaries up to **64 MB**, and individual route files up to **32 MB** after decompression. For a larger archive, import the CSV alone or make a ZIP with `activities.csv` and its `activities/` folder, leaving out photos. Damaged, absent, or unsupported route files keep their activity summaries and appear in the import report. No GPS data means a deliberately designed fallback card.

Archive dates without an explicit timezone are interpreted as UTC, then converted to the time zone selected during import. The browser's zone is selected initially. This chosen zone governs calendar days, streaks, training rhythm, and year boundaries; the CSV does not reliably supply per-activity time zones for travel. Reimport with a different zone if needed. English month-name dates and ISO timestamps are supported; invalid IDs/dates are skipped with a report, not guessed.

## Cards and sharing

The deck includes annual running/cycling summaries, most-done sport, top-five sports, first activity of the year, top-five activities, record spotlights, consistency, peak month, training rhythm, route collage, strength summaries, and a final scorecard. Cards appear only when their supporting data exists.

When one activity wins multiple records (for example longest run and longest elapsed activity), those achievements are combined into one spotlight. The true record holder is preserved; runners-up are never presented as annual records. The first-activity card remains a separate chronological story even if that activity also wins a record.

Most-done sport and top-five sports use session count; ties use moving time, then name. Running and cycling variants are grouped into their sport families, while e-bike activities stay separate. The top-five activity card ranks unique activity IDs by elapsed duration and states that basis on the card.

The route collage selects up to **20 longer, distinct routes**, prefers larger recorded distances, and skips tiny or unusable outlines. Approximate forward/reverse route fingerprints reduce repeated paths. The longest selected route gets a larger featured position. If fewer routes qualify, the app uses the real available routes and states the displayed count. Trimmed artwork fits its visible points so hidden endpoints do not shrink the route into a tiny mark.

### Custom cards

Select **Create custom card**, choose an activity spotlight, sport summary, or top-five activity list, then choose a sport and metric (distance, moving/elapsed time, elevation, or session count for summaries). Search activities by name or date and optionally add a headline. Custom cards use the imported data, follow unit/privacy settings, and export like other cards. There is no app-imposed custom-card limit; you can also make multiple headline versions from the same data. Browser storage and device memory still apply.

Definitions are saved in browser localStorage separately for each year and for demo/imported data. Deleting a custom card removes its definition, ordering entry, visibility preference, and headline. Reimporting data regenerates custom cards against the current library; missing activities do not create invented cards.

- Larger Ember statistics and supporting values with smaller headlines.
- Headline editing, card selection/order, metric/imperial units, and sharing preferences.
- Complete previews in Chromium and Firefox, plus a larger viewer fitted to the screen.
- Individual **1080 × 1920 PNG** downloads and selected-card ZIP export, rendered locally in your browser.
- Bundled fonts, no external map service, and no cloud upload.
- Delete the imported library from the import dialog. Your original ZIP is unaffected.

## Strength data from descriptions

The `Activity Description` column is preserved, including multiline Hevy-synced text. No Hevy connection is needed. The parser recognizes explicit entries such as:

```text
Bench Press (Barbell)
1: 80 kg x 8
2: 85 kg × 6 reps
Squat
3 sets x 100 lb x 10
```

Volume is recorded load × reps. Unsupported text, bodyweight and assisted movements are excluded. Dumbbell load follows the logged value and is not doubled automatically. These cards summarize **parsed descriptions**, not verified lifetime records. Check an actual synced description against your results; format variants can be added with sanitized fixtures and tests. Missing descriptions cannot be reconstructed.

## Definitions and privacy

- Running includes run, trail run, and virtual run. Cycling includes ride, gravel, mountain bike, and virtual ride. E-bike activities are included in overall totals but excluded from cycling records.
- Longest run/ride uses distance. Longest activity uses elapsed time. Training hours and monthly comparisons use moving time. Missing moving time contributes zero and is reported; elapsed time is not silently substituted.
- Active-day streaks count distinct consecutive dates in the selected import time zone.
- Routes are simplified to at most 1,800 points. Optional trimming removes all points within 300m of either endpoint, including later passes. It is a sharing aid, not a guarantee of location anonymity; hide routes when needed.
- PC-only mode binds to loopback. Phone mode binds to the local network and requires pairing for the studio and data APIs. Only explicitly enabled local addresses are accepted.
- Local activity data is protected by filesystem permissions, not encrypted at rest. `.data/`, ZIPs, CSVs, FIT/GPX/TCX files, and `.env*` are excluded from Git. Never commit personal exports.
- The former Strava API connection endpoints and credential form have been removed. A successful archive import removes old API settings from the local database. No subscription is needed for this workflow.

## Architecture

```text
Browser: local ZIP / CSV file picker + import progress
  └── Local import endpoint
        ├── Stream to temporary private file
        ├── Read activities.csv and referenced GPX / TCX / FIT files
        ├── Normalize units, dates, descriptions and routes
        └── Atomic SQLite library replacement + import report
              └── Pure statistics engine
                    └── Shared React/SVG cards → local PNG / ZIP export
```

`scripts/launch.cjs` checks Node, prepares dependencies, and starts PC/Phone mode. `proxy.ts` protects Phone mode with a pairing cookie. `lib/archive-csv.ts` normalizes CSV data. `lib/archive-routes.ts` reads routes. `lib/archive.ts` matches ZIP entries and creates the import report. `lib/stats.ts` computes card content independently of rendering. `lib/strength.ts` parses descriptions. `app/components/Card.tsx` renders fixed-size cards and `CardPreview.tsx` fits them to the viewport.

## Development

```sh
npm test
npm run typecheck
npm run build
GRIND_NO_OPEN=1 npm start
```

Browser checks use synthetic archives in an isolated library:

```sh
npx playwright install chromium firefox
npm run build
GRIND_NO_OPEN=1 WRAPPED_DATA_DIR=/tmp/wrapped-browser-tests npm start
# In another terminal:
WRAPPED_TEST_ISOLATED=1 npx playwright test
```

For a different test port, pass `-- --port 3001` to `npm start` and set `PLAYWRIGHT_BASE_URL=http://localhost:3001` when running Playwright. Never run import integration tests against your personal library.

## Docker

```sh
docker compose up --build
```

Open http://localhost:3000 and import your ZIP in the app. No environment file is needed. A named volume retains imported data; deleting the volume deletes the library.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). MIT licensed. This independent project is compatible with Strava and is not endorsed by Strava or Spotify.

## Release validation

Node 22.16+ runtime checks, CSV/ZIP/GPX/TCX/FIT imports, record selection, unlimited custom-card persistence, PNG/ZIP export, and Chromium/Firefox desktop/mobile-sized flows have automated coverage. Paired Phone mode has a separate integration suite in `tests/phone/` using synthetic credentials and a separate data directory. Physical phones and native Windows/macOS launcher interaction require on-device verification. Docker is an optional PC-only packaging path; it is not the QR Phone mode launcher.
