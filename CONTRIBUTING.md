# Contributing

Use Node.js 22.16+ and run `npm ci`. Work from fictional or sanitized fixtures; never commit real activity exports, GPS tracks, client secrets, or tokens.

For a new card, add its content to `lib/stats.ts`, its presentation to `app/components/Card.tsx`, and styling to `app/globals.css`. Omit cards when required data is missing. Verify both a 1080 × 1920 export and the mobile preview.

For strength parser changes, include a sanitized format fixture and a test. Do not infer ambiguous weights, bodyweight, equipment multipliers, or assisted loads.

Before submitting, run `npm test`, `npm run typecheck`, and `npm run build`. Describe the user-visible result and validation in your pull request.
