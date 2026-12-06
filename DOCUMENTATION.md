# HELM.SEAFARER — Development Documentation

## Overview

HELM.SEAFARER is a React single-page application for Indian seafarers. It combines sailing-day records, NRI financial-year tracking, career seatime summaries, and Indian income-tax estimates.

The application is local-first: voyage, profile, salary, tax-input, and document records are stored in browser localStorage on the current device. These records are not uploaded to Firebase by the current application code. Google sign-in is optional authentication; Firebase Authentication receives account identity, while Firestore stores authenticated session metadata (UID, email, status, login time, last-active time) and may be queried for account status. No voyage cloud backup or cross-device synchronization is implemented.

## Architecture

- **UI:** React 19 and TypeScript
- **Build:** Vite 6
- **Styling:** Tailwind CSS 4 through the Vite plugin
- **Icons:** Lucide React
- **Charts:** Chart.js
- **Authentication:** Optional Firebase Authentication with Google sign-in
- **Firestore:** Used for authenticated session and account-status checks; not voyage synchronization
- **Persistence:** Browser localStorage with guarded storage helpers; user voyage/profile/tax records remain local
- **Navigation:** Lightweight state-based navigation in `src/App.tsx`; no React Router

## Runtime and startup

`index.html` contains the static loading shell. `src/main.tsx` asynchronously imports the React application and mounts it into `#root`. Import and render failures are logged and shown as a visible startup error rather than leaving the static loading shell indefinitely.

Firebase web configuration is read from Vite's `VITE_FIREBASE_*` variables at build time. Guest mode and local calculations must remain usable when optional Firebase Authentication is not configured. The app does not start Auth state observers when required Firebase configuration is absent.

Required for optional Firebase Authentication:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_APP_ID`

The messaging sender ID and storage bucket complete the web-app configuration. The Firestore database ID is optional; blank selects the default database. Never put service-account credentials in Vite variables.

## Core features

1. Dashboard with NRI progress, career seatime, deadlines, and recent voyages.
2. Sailing Log for voyage records.
3. NRI Status with financial-year day-count breakdown.
4. FY Overview with aggregated voyages and seatime.
5. Seatime Analytics for career, rank, and vessel summaries.
6. Tax Calculator for Indian old/new regime estimates.
7. Multiple local profiles.
8. Manual JSON backup and restore.
9. Optional Google Authentication.
10. Responsive phone, tablet, and desktop layouts with light/dark themes.

## Important code locations

- `src/App.tsx`: Main state, navigation, local data loading/saving, optional auth/session lifecycle.
- `src/main.tsx`: React bootstrap and visible startup failure handling.
- `src/lib/firebase.ts`: Firebase client configuration and initialization.
- `src/utils/calc.ts`: Sailing-day and financial-year calculations.
- `src/utils/safeStorage.js`: Guarded browser storage operations.
- `src/components/`: Screens and dialogs.
- `firestore.rules`: Firestore access policy.
- `tests/`: Unit and Firestore Emulator tests.

## Development commands

```bash
npm ci
npm run dev
npm test
npm run lint
npm run build
```

Run `npm run test:rules` when changing Firestore rules. CI runs dependency audit checks, unit tests, Firestore Emulator tests, TypeScript checking, and a production build.

## Engineering constraints

1. Preserve state-based navigation; do not introduce React Router without an approved architectural change.
2. Preserve existing localStorage keys and serialized data shapes. Any migration requires dedicated tests and a documented plan.
3. Keep the calculator usable without Firebase configuration and while offline.
4. Treat Firebase web configuration as public client configuration; never add Admin SDK credentials to the client.
5. Keep authentication optional. Do not imply that Google sign-in backs up or synchronizes voyage records.
6. Preserve date-boundary correctness. Financial years run April 1 through March 31; test leap years and voyages crossing March 31.
7. Use shared design tokens in `src/index.css` and `design-system.md`.
8. Verify phone, tablet, and desktop layouts for UI changes.
9. Make narrow changes, reuse existing helpers, and avoid unrelated refactoring.
10. Do not modify production Firebase rules, environment variables, or deployment settings in an application-only change.

## Deployment

Vite replaces `VITE_*` variables during the build. After changing Vercel environment variables, create a new deployment; an existing build does not receive the updated values. Test the Preview build before merging and verify the resulting Production deployment after merge.

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) and [docs/FIREBASE_ADMIN_CLAIMS.md](docs/FIREBASE_ADMIN_CLAIMS.md).
