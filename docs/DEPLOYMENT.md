# Vercel and Firebase deployment

## Build model

This repository is a Vite single-page application. Vite reads `VITE_*` environment variables when it builds the browser bundle. Those values are not fetched dynamically by an already-deployed site.

After adding or changing a Vercel environment variable, trigger a new deployment for each affected target. Preview deployments use Preview variables; Production uses Production variables.

## Firebase web configuration

Configure these values in the Vercel project:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_FIRESTORE_DATABASE_ID` (optional)

Use values from one Firebase Web app. The first four values enable optional Google Authentication. The database ID selects a named Firestore database; blank uses the default database.

These are public client values. Never use a service-account JSON file, Admin SDK private key, or other server credential as a Vite variable. Enable Google sign-in in Firebase Authentication and add each deployed host to its authorized domains.

## Pull request workflow

1. Open a PR against `main`.
2. Wait for CI: dependency audit, unit tests, Firestore Emulator tests, TypeScript check, and production build.
3. Open the generated Vercel Preview URL.
4. Confirm React replaces the static HTML loading shell.
5. Test guest mode both with Firebase configured and without Firebase configured.
6. Test Google sign-in only when valid Firebase configuration and authorized domains are available.
7. Check browser console errors and failed network requests.
8. Merge only after preview verification and required checks pass.

## Post-merge production verification

1. Confirm Vercel created a new Production deployment from the merge commit.
2. Confirm its state is Ready and its source commit is the expected merge commit.
3. Open the production URL in a fresh browser session.
4. Verify dashboard rendering, local record creation/export, and navigation.
5. Verify Google sign-in only if enabled for that deployment.
6. Check mobile and desktop viewports.

## Persistent loading screen triage

- Check that the built JavaScript entry and referenced assets return successful responses.
- Check the browser console for module import, chunk loading, Firebase configuration, and runtime errors.
- Identify whether the URL is Preview or Production and confirm its source commit.
- Confirm the deployment was built after relevant environment variables were added.
- Check for stale service-worker caches; unregister the worker and reload once as a diagnostic, not as a permanent workaround.
- An HTTP 200 response for `index.html` does not prove that React mounted.

The application bootstrap should render a visible startup error for module-load or React-render failures. Preserve that diagnostic path when changing the entry point.
