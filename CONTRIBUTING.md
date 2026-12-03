# Contributing to Your Grind Mode

Use Node.js 22.16+ and run `npm ci`. Work from fictional or sanitized fixtures; never commit real activity exports, GPS tracks, client secrets, or tokens.

For a new card, add its content to `lib/stats.ts`, its presentation to `app/components/Card.tsx`, and styling to `app/globals.css`. Omit cards when required data is missing. Verify both a 1080 × 1920 export and the mobile preview.

For strength parser changes, include a sanitized format fixture and a test. Do not infer ambiguous weights, bodyweight, equipment multipliers, or assisted loads.

Before submitting, run `npm test`, `npm run typecheck`, and `npm run build`. Describe the user-visible result and validation in your pull request.

Phone mode is a private, single-library local service. Preserve the pairing requirement on every data API and the studio page. Never expose pairing tokens in request logs, diagnostic output, status responses, source, or build output. The launcher deliberately displays the private pairing link to the local owner; automated tests suppress it with GRIND_QUIET=1. Phone-link tokens belong only in URL fragments and HttpOnly cookies. Test custom cards without `crypto.randomUUID`, because HTTP Wi-Fi origins may not expose it.

Use the isolated phone integration configuration for authentication changes. Keep the detailed beginner guide and in-app Help & phone text aligned with the actual launcher and import behaviour.
