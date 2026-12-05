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

const projectId =
  process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT;
if (!projectId) {
  throw new Error("Set GOOGLE_CLOUD_PROJECT to the target Firebase project ID.");
}

initializeApp({
  credential: applicationDefault(),
  projectId,
});

const email = process.argv[2]?.trim();
if (!email) {
  throw new Error("Usage: node grant-admin.mjs <verified-email>");
}

const user = await getAuth().getUserByEmail(email);
if (!user.emailVerified) {
  throw new Error(`Refusing to grant admin to unverified account: ${user.email}`);
}
if (user.disabled) {
  throw new Error(`Refusing to grant admin to disabled account: ${user.email}`);
}

const existingClaims = user.customClaims ?? {};

await getAuth().setCustomUserClaims(user.uid, {
  ...existingClaims,
  admin: true,
});

console.log(`Administrator claim granted to ${user.email} (${user.uid})`);
```

Set the target project explicitly, authenticate with Application Default Credentials,
and use an identity with permission to manage Firebase Authentication users:

```bash
export GOOGLE_CLOUD_PROJECT=YOUR_FIREBASE_PROJECT_ID
gcloud auth application-default login
gcloud config set project "$GOOGLE_CLOUD_PROJECT"
node grant-admin.mjs YOUR_VERIFIED_ADMIN_EMAIL
```

The script refuses unverified or disabled accounts and passes the explicit project ID
to the Admin SDK so it cannot silently target a different project.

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


## Firestore enforcement

The Firestore `isAdmin()` rule requires both custom token claims:

- `admin: true`
- `email_verified: true`

The provisioning procedure must verify the Firebase Auth user's email before assigning the administrator claim. After changing claims, the administrator must refresh the Firebase ID token (or sign out and sign in again) before using administrator operations.


## Account suspension records

Firestore treats an account without a `users/{email}` profile as active. Once an
administrator provisions that profile with `status: "suspended"`, the rules deny
the account's voyage-data and session access while still allowing the owner to read
their own profile status.

The Admin Dashboard lists existing user profiles but does not create them. An
administrator must provision a `users/{lowercase-email}` profile through trusted
administrative tooling or the Firebase Console before using the in-app suspension
control. Users cannot create or modify these profile documents themselves.
