# Privacy and data handling

## Current application behaviour

HELM.SEAFARER is local-first. The current application stores the following user-entered records in browser `localStorage` under the `seafarer_calc_data_v2` key:

- Seafarer profiles and profile settings
- Voyage and sailing-day records
- Salary values and related tax-calculation inputs saved with profiles
- Other calculator state included in the exported profile backup

The app does not currently write voyage, profile, salary, or tax records to Firestore. The source includes a Firestore `user_voyages` security rule, but the current client application does not call that collection.

## What is sent to Firebase

Only when a user chooses Google sign-in:

- Firebase Authentication processes the Google identity and account details needed to authenticate the user (including Firebase UID and available email/display name).
- The app creates and monitors a Firestore `sessions` document containing UID, email, status, login timestamp, and last-active timestamp.
- The app may read the signed-in user's account-status profile to enforce suspension.

Guest use does not intentionally create a Firebase Auth account or Firestore session. Firebase client configuration is embedded in the web app, but configuration alone does not mean voyage data is uploaded.

## Local storage limitations

Browser localStorage is persistent browser-profile storage, not an encrypted vault. It is generally accessible to scripts running on the same origin and to someone with access to the user's unlocked browser profile/device. The app does not encrypt these records at rest.

- Use a personal device with a strong device passcode and browser profile protection.
- Do not use a shared/public computer for sensitive voyage or salary records.
- Export JSON backups periodically and store them in an encrypted location controlled by the user.
- JSON backup files are readable and are not encrypted by the app.
- Clearing browser data, losing the device, or browser storage failure may permanently erase records if no backup exists.

## Offline use

The service worker caches the application shell and same-origin static assets after a successful online visit. Previously downloaded app code and local calculations/imports can work without a network connection. However, some screens are lazy-loaded; a screen's code must have been downloaded at least once before that screen is guaranteed to work offline. First-time loading and updates require a connection. Firebase sign-in requires a network connection. This is offline-capable after caching, not a guarantee of a complete first-launch offline installation.

## Privacy-by-design commitments

- No account is required for local calculations and record keeping.
- Google sign-in is optional and is not a prerequisite for importing JSON backups.
- No voyage/profile/salary/tax cloud sync is currently implemented.
- Do not add analytics, advertising trackers, or cloud uploads of sensitive records without a separate privacy and security review and clear user notice/choice.
- If cloud storage is introduced later, update this document, provide a clear purpose-specific notice and lawful basis, implement access controls and deletion/export workflows, and review applicable privacy laws before release.

## Legal note

This document describes current code behaviour; it is not a legal opinion or a guarantee that the service has no privacy obligations. Hosting, authentication, session metadata, server access logs, and user location/IP information may be processed by service providers under their own terms. The operator should publish a user-facing privacy notice identifying the operator, purposes, providers, retention, contact/rights process, and applicable jurisdictions before public launch.
