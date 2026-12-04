# Firebase administrator access

Firestore administrator access is controlled by the Firebase Authentication custom claim
`admin: true`. A profile document, localStorage value, email address, or client-side
button cannot grant administrator privileges.

## Grant access

Run this only from a trusted administrator workstation or Cloud Shell that is
authenticated to the Firebase project with permission to manage Authentication users.
Do not put a service-account key in this repository or in browser code.

Install the Admin SDK in a temporary directory:

```bash
mkdir firebase-admin-claims
cd firebase-admin-claims
npm init -y
npm install firebase-admin
```

Create `grant-admin.mjs`:

```js
import { applicationDefault, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

initializeApp({ credential: applicationDefault() });

const email = process.argv[2];
if (!email) {
  throw new Error("Usage: node grant-admin.mjs <verified-email>");
}

const user = await getAuth().getUserByEmail(email);
const existingClaims = user.customClaims ?? {};

await getAuth().setCustomUserClaims(user.uid, {
  ...existingClaims,
  admin: true,
});

console.log(`Administrator claim granted to ${user.email} (${user.uid})`);
```

Authenticate with Application Default Credentials for the correct Firebase project,
then run:

```bash
gcloud auth application-default login
gcloud config set project YOUR_FIREBASE_PROJECT_ID
node grant-admin.mjs YOUR_VERIFIED_ADMIN_EMAIL
```

The administrator must sign out and sign back in, or force-refresh their ID token,
before the new claim is visible to the app.

## Revoke access

Use the Admin SDK to update the user's custom claims and set `admin: false`, while
preserving any other required claims. Never use the client SDK to assign claims.

## Deployment

Deploy the updated `firestore.rules` only after reviewing the rules against the
project's actual Firestore collections and workflows. The rules intentionally deny
unlisted collections and limit `users` and `sessions` administration to trusted
custom-claim administrators. Test with the Firebase Emulator Suite before applying
them to a production Firebase project.
