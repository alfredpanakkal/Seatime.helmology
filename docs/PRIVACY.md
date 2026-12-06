# Privacy and data handling

## Current application behaviour

HELM.SEAFARER is local-first. User-entered information is stored in the browser's localStorage on the current device, including:

- Seafarer profiles and profile settings
- Voyage and sailing-day records
- Salary values and tax-calculation inputs saved with profiles
- Document-vault metadata and other saved calculator state

The application does not upload these records to Firebase or any application database. The client does not initialize Cloud Firestore and does not create server-side user/session records.

## What is sent to Firebase

Only when a user deliberately chooses Google sign-in:

- Firebase Authentication processes the Google identity and account information required to authenticate the user (such as Firebase UID and available email/display name).
- Firebase Authentication maintains the authentication account/session required by its service.

The application does not write voyage, profile, salary, tax, document, or app-session records to Firebase. Guest use does not intentionally create a Firebase Authentication account.

Firebase Authentication is an external service, so its provider-side processing and retention are governed by Google's/Firebase's applicable terms and privacy documentation. The app operator should disclose this optional authentication processing to users.

## Local storage and backups

Browser localStorage is persistent browser-profile storage, not an encrypted vault. It is generally accessible to scripts running on the same origin and to someone with access to the user's unlocked browser profile/device. The app does not encrypt these records at rest.

- Use a personal device with a strong device passcode and browser profile protection.
- Avoid entering sensitive information on shared/public computers.
- Use the app's JSON export to create a portable backup and store it in an encrypted location controlled by the user.
- JSON backup files are readable and are not encrypted by the app.
- Importing a JSON backup restores it into local browser storage; it does not upload it to Firebase.
- Clearing browser data, losing the device, or browser storage failure may permanently erase local records if no backup exists.

## Offline use

The service worker caches the application shell and same-origin static assets after a successful online visit. Previously downloaded app code and local calculations/imports can work without a network connection. Some screens are lazy-loaded; a screen's code must have been downloaded at least once before it is guaranteed to work offline. First-time loading and updates require a connection. Google sign-in requires a network connection.

## Privacy-by-design commitments

- No account is required for local calculations and record keeping.
- Google sign-in is optional and is not a prerequisite for using the app or importing/exporting JSON backups.
- Do not add analytics, advertising trackers, cloud databases, or uploads of sensitive records without a separate privacy and security review and clear user notice/choice.
- If remote storage is ever introduced, update this document, provide a clear purpose-specific notice and lawful basis, implement access controls and deletion/export workflows, and review applicable privacy laws before release.

## Legal note

This document describes current code behaviour; it is not a legal opinion or a guarantee that the service has no privacy obligations. Hosting providers may process ordinary request/security logs and Firebase Authentication processes account information when users opt into Google sign-in. The operator should publish a user-facing privacy notice identifying the operator, purposes, providers, retention, contact/rights process, and applicable jurisdictions before public launch.
