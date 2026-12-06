# Repository instructions for coding agents

Read this file before changing code. These instructions apply to all agents and automated coding tools in this repository.

## Product facts

- HELM.SEAFARER is a local-first NRI and seatime calculator for Indian seafarers.
- Voyage, profile, and document records are stored in browser storage on the current device.
- Firebase Authentication is optional. Signed-in users can manually back up and restore persisted profiles, voyages, document records and saved settings through Firestore; local storage remains primary and there is no automatic sync.
- Tax outputs are estimates, not professional tax or legal advice.

## Required workflow

1. Inspect relevant implementation, tests, and documentation before editing.
2. State assumptions when requirements are ambiguous; do not invent configuration values.
3. Make the smallest change that solves the stated problem.
4. Preserve existing data formats and established architecture.
5. Add or update tests for behaviour changes.
6. Run `npm test`, `npm run lint`, and `npm run build`; run `npm run test:rules` for Firestore rules changes.
7. Review the final diff for unrelated changes, secrets, and inaccurate documentation.
8. Report commands run and checks that could not be run.

## Architecture constraints

- Keep navigation state-based in `src/App.tsx`; do not add React Router without an approved change.
- Keep core calculator workflows usable without Firebase configuration and offline.
- Treat Firebase web config (`VITE_*`) as public browser configuration. Never add service-account credentials or Admin SDK private keys to client code or committed environment files.
- Do not imply Google sign-in enables cloud sync.
- Preserve localStorage keys and serialized profile/voyage shapes unless a separately reviewed migration is included.
- Keep financial-year and sailing-date calculations timezone-safe and test boundary cases.
- Follow `design-system.md` and shared CSS tokens.

## Firebase and deployment

- Optional Firebase Authentication requires API key, auth domain, project ID, and app ID from the same Firebase Web app.
- Vite embeds `VITE_*` values at build time. Existing deployments do not receive environment changes; rebuild/redeploy.
- Never modify production Firebase rules, environment variables, or deployment settings as an incidental code change.
- Do not claim a deployment is verified based only on a successful HTML response. Confirm browser-side React rendering.

## Scope discipline

Do not perform broad refactors, redesigns, dependency upgrades, schema changes, or production actions unless explicitly requested. Keep changes surgical and preserve working surrounding code.
