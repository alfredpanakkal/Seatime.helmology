<div align="center">

<img src="public/logo.svg" alt="Helm Seafarer" width="420"/>

# Seatime.Helmology

**NRI & Seatime Tracker for Indian seafarers**

A local-first sailing-day and Indian NRI tax-planning calculator. Voyage records and profiles are stored in the browser on the current device. Google sign-in is optional and does not currently provide voyage cloud backup or cross-device sync.

</div>

## Features

- Voyage and sailing-day log with financial-year breakdowns
- NRI day-count progress and financial-year overview
- Career seatime analytics
- Indian income-tax estimates for old and new regimes
- Multiple local seafarer profiles
- JSON export/import for manual backup and transfer
- Optional Google Authentication
- Offline-friendly local calculations and responsive mobile interface

> Tax calculations are planning estimates, not tax or legal advice. Verify current rules and individual circumstances with a qualified professional.

## Requirements

- Node.js 22 (CI uses Node.js 22)
- npm
- Firebase project only if optional Google sign-in is required

## Local development

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Vite serves the development app at `http://localhost:3000`. Core local calculator features work without Firebase configuration.

## Firebase configuration

Set these Vite variables in `.env.local` and in the Vercel project's Production, Preview, and Development environments as appropriate:

| Variable | Purpose |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | Firebase web API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase Authentication domain |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project ID |
| `VITE_FIREBASE_APP_ID` | Firebase web app ID |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Messaging sender ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Storage bucket |
| `VITE_FIREBASE_FIRESTORE_DATABASE_ID` | Optional named database; blank uses default |

The first four values are required for optional Google Authentication. Use the actual Web app configuration from one Firebase project. Never use a service-account key or Admin SDK credential.

Enable Google as a sign-in provider in Firebase Authentication and authorize each deployed host in Firebase Authentication's authorized domains.

**Vite embeds `VITE_*` values during the build.** Changing Vercel environment variables does not change an existing deployment. Create a new deployment after changing them. Preview builds use Preview variables; Production builds use Production variables.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run build` | Create production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run TypeScript checking |
| `npm test` | Run Node.js unit tests |
| `npm run test:rules` | Run Firestore rules tests with the Firebase Emulator |

Run before opening a PR:

```bash
npm test
npm run lint
npm run build
```

Run `npm run test:rules` when changing Firestore rules.

## Data and privacy

- Voyage, profile, salary, tax-input, and document data is stored in browser localStorage on the current device. The app does not currently upload these records to Firebase.
- Firebase Authentication receives Google account identity information when a user signs in. The app also writes an authenticated session document to Firestore containing the Firebase UID, email, status, login timestamp, and last-activity timestamp. This is authentication/session data, not voyage data.
- Browser localStorage is not an encrypted vault. Anyone who can use the same unlocked browser profile or access the device may be able to read the data. Browser cleanup, device loss, profile deletion, or storage failure can permanently remove local records.
- JSON exports contain the user's records in readable form and are not encrypted by the app. Store exported files securely and do not email or share them casually.
- Clearing browser storage can remove local records. Export JSON backups regularly and keep them secure.
- Google sign-in authenticates an account but does not currently upload voyage records or provide cloud sync.
- Firebase web configuration is public client configuration. Firestore Rules and Firebase Authentication enforce access; hiding a browser API key is not a security boundary.
- Do not commit credentials, private keys, personal voyage exports, or sensitive user data.

## Project structure

- `src/App.tsx` — application state, navigation, local persistence, and optional authentication
- `src/components/` — screens and dialogs
- `src/lib/firebase.ts` — Firebase client initialization
- `src/utils/` — date, calculation, storage, and session helpers
- `tests/` — unit and Firestore rules tests
- `firestore.rules` — Firestore security rules
- `docs/` — operational and security documentation

See [DOCUMENTATION.md](DOCUMENTATION.md), [PRD.md](PRD.md), and [design-system.md](design-system.md).

## Deployment

The project is a Vite single-page application. The connected Vercel integration should create Preview deployments for pull requests and Production deployments from the configured production branch.

Before merging:
1. Confirm the Preview build uses the intended environment variables.
2. Verify the preview URL reaches the React application, not only the static HTML shell.
3. Test guest mode and, when configured, Google sign-in.
4. Check browser console errors and failed network requests.

After merge, verify the new Production deployment and test the production URL. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Contributing

Keep changes focused, preserve existing local-data formats, and avoid unrelated refactors. Add or update tests for behavioural changes. Do not deploy Firebase rules or change production configuration as part of an ordinary application PR without explicit review.
