# Year in Motion

Your training, wrapped. A local, open-source studio that turns your Strava year into Ember-themed Instagram story cards.

## Run locally

Requires Node.js 22.16+ and npm. Node.js 24 LTS is recommended. On Linux, native SQLite installation may require Python 3, make, and a C++ compiler if a prebuilt binary is unavailable.

```sh
git clone https://github.com/Manthan-Halande/Strava-Wrapped.git
cd Strava-Wrapped
npm ci
npm run dev
```

Open http://localhost:3000. Demo mode works without an account or credentials. All demo activities are fictional.

## Connect Strava

1. Create your own application at https://www.strava.com/settings/api. Use `localhost` as the Authorization Callback Domain.
2. Copy `.env.example` to `.env.local`.
3. Set `STRAVA_CLIENT_ID` and `STRAVA_CLIENT_SECRET` to your app credentials. Leave `APP_URL=http://localhost:3000` unless changing the local port.
4. Restart the app, open **Connect Strava**, and authorize activity read access including private activities.
5. Choose a year and select **Sync / resume**. The app saves progress and caches data in `.data/wrapped.sqlite`.

Use the same hostname as APP_URL when authorizing. No Strava password is entered in this application. Each user supplies their own API app credentials; do not share client secrets or tokens.

## Features

- Running/cycling summaries, longest run/ride/activity, biggest climb, consistency, peak month, training rhythm, route collage, strength summaries, and final scorecard.
- Headline editing, filters, ordering, selected-card export, metric/imperial units, and sharing preferences.
- Individual 1080 × 1920 PNG downloads and ZIP export of selected cards. Cards render locally in your browser using the same component as the previews.
- Local OAuth token refresh, paginated import, cached strength descriptions, and resumable rate-limit handling.
- Demo mode and locally persisted deck preferences.
- Disconnect and delete local Strava data. To revoke provider access too, remove the application at https://www.strava.com/settings/apps.

## Strength data from descriptions

No Hevy API connection is required. The app fetches detailed descriptions for `WeightTraining` and `Workout` activities, then conservatively parses explicit entries such as:

```text
Bench Press (Barbell)
1: 80 kg x 8
2: 85 kg × 6 reps
Squat
3 sets x 100 lb x 10
```

Volume is recorded load × reps. Unsupported text, bodyweight and assisted movements are excluded. Dumbbell load follows the logged value and is not doubled automatically. These cards summarize **parsed descriptions**, not verified lifetime records or comprehensive strength performance. An actual Hevy-synced description should be checked before relying on your totals; format variants can be added with fixtures and tests. Descriptions missing from Strava cannot be reconstructed.

## Definitions and limits

- A year follows each activity's local start date. Current-year cards represent the year so far.
- Running includes run, trail run, and virtual run. Cycling includes ride, gravel, mountain bike, and virtual ride. E-bike activities remain in overall totals but are excluded from cycling records.
- Longest run/ride uses distance. Longest activity uses elapsed time. Training hours and monthly comparisons use moving time.
- Active-day streaks count distinct consecutive local dates, not sessions.
- Routes use Strava summary polylines, without background map tiles. Trimming removes points within 300m of both endpoints, including later passes through those areas. It is a sharing aid, not a guarantee of location anonymity; hide routes when needed.
- Missing route data receives a fallback design. Missing strength entries produce no strength cards.
- Refresh re-reads annual summaries; cached detailed descriptions are retained. To pick up edited descriptions or remove deleted activities from cache, delete local data and reconnect. This initial release does not reconcile provider deletions automatically.
- A partial import is labelled in the interface. Resume to complete it before exporting final totals.
- The app binds to loopback and is designed for one user on a trusted local computer, not public hosting. Tokens are stored in a local SQLite file protected by filesystem permissions, not encrypted at rest. `.data/` and `.env*` are ignored by Git.

## Architecture

```text
Next.js browser studio
  ├── Shared React/SVG card renderer → local PNG / ZIP export
  ├── Pure statistics + strength description parser
  └── Local API routes
        ├── Strava OAuth and refresh
        ├── Resumable paginated sync
        └── SQLite activity / token cache
```

`lib/stats.ts` computes card content independently of rendering. `lib/strength.ts` parses descriptions. `lib/route.ts` handles polylines and trimming. `app/components/Card.tsx` renders fixed-size cards. `app/components/Studio.tsx` provides the editor and export workflow.

Fonts are bundled, and no external map service is used. After importing data, previews and exports work without contacting Strava. Syncing and authorization require internet access.

## Development

```sh
npm test
npm run typecheck
npm run build
npm start
```

Optional browser checks:

```sh
npx playwright install chromium
npm run build
npm start
# In another terminal:
npx playwright test
```

## Docker

```sh
docker compose up --build
```

Open http://localhost:3000. Copy `.env.example` to `.env.local` first (empty credentials are fine for demo mode). The named volume retains local activity data. Deleting the volume deletes cached data and tokens.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). MIT licensed. This independent project is compatible with Strava and is not endorsed by Strava or Spotify.
