import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from "firebase/firestore";
import { readFile } from "node:fs/promises";
import test from "node:test";

const PROJECT_ID = "demo-seatime-rules";
const OWNER_UID = "owner-uid";
const OWNER_EMAIL = "owner@example.com";
const OTHER_UID = "other-uid";
const OTHER_EMAIL = "other@example.com";

let testEnv;

function authenticatedDb(uid, email, claims = {}) {
  return testEnv.authenticatedContext(uid, {
    email,
    email_verified: true,
    ...claims,
  }).firestore();
}

async function seedDocuments(entries) {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    for (const [path, data] of entries) {
      await setDoc(doc(db, path), data);
    }
  });
}

test.before(async () => {
  const rules = await readFile(new URL("../firestore.rules", import.meta.url), "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules },
  });
});

test.after(async () => {
  await testEnv?.cleanup();
});

test.beforeEach(async () => {
  await testEnv.clearFirestore();
});

test("users can read and write only their own voyage records", async () => {
  const ownerDb = authenticatedDb(OWNER_UID, OWNER_EMAIL);
  const otherDb = authenticatedDb(OTHER_UID, OTHER_EMAIL);
  const ownerVoyages = doc(ownerDb, "user_voyages", OWNER_EMAIL);

  await assertSucceeds(setDoc(ownerVoyages, { voyages: [] }));
  await assertSucceeds(getDoc(ownerVoyages));
  await assertFails(getDoc(doc(otherDb, "user_voyages", OWNER_EMAIL)));
  await assertFails(
    setDoc(doc(otherDb, "user_voyages", OWNER_EMAIL), { voyages: [] }),
  );
});

test("regular owner access remains valid when the admin custom claim is absent", async () => {
  const db = testEnv.authenticatedContext(OWNER_UID, {
    email: OWNER_EMAIL,
    email_verified: true,
  }).firestore();
  const voyageRef = doc(db, "user_voyages", OWNER_EMAIL);

  await assertSucceeds(setDoc(voyageRef, { voyages: [] }));
  await assertSucceeds(getDoc(voyageRef));
});

test("users may read their own account status but cannot change privileged fields", async () => {
  await seedDocuments([
    [
      `users/${OWNER_EMAIL}`,
      { status: "active", role: "user", admin: false },
    ],
    [
      `users/${OTHER_EMAIL}`,
      { status: "active", role: "admin", admin: false },
    ],
  ]);

  const ownerDb = authenticatedDb(OWNER_UID, OWNER_EMAIL);
  const otherDb = authenticatedDb(OTHER_UID, OTHER_EMAIL);

  await assertSucceeds(getDoc(doc(ownerDb, "users", OWNER_EMAIL)));
  await assertFails(getDoc(doc(otherDb, "users", OWNER_EMAIL)));
  await assertFails(
    updateDoc(doc(ownerDb, "users", OWNER_EMAIL), { status: "suspended" }),
  );
  await assertFails(
    updateDoc(doc(ownerDb, "users", OWNER_EMAIL), { admin: true }),
  );
  await assertFails(
    setDoc(doc(ownerDb, "users", "new-user@example.com"), { status: "active" }),
  );
  await assertFails(deleteDoc(doc(ownerDb, "users", OWNER_EMAIL)));
  await assertFails(getDocs(collection(ownerDb, "users")));
});

test("only verified administrators with the boolean admin claim can administer users and sessions", async () => {
  await seedDocuments([
    [
      `users/${OWNER_EMAIL}`,
      { status: "active", role: "user", admin: false },
    ],
    [
      `users/${OTHER_EMAIL}`,
      { status: "active", role: "admin", admin: false },
    ],
    [
      `user_voyages/${OWNER_EMAIL}`,
      { voyages: [] },
    ],
    [
      "sessions/owner-session",
      {
        uid: OWNER_UID,
        email: OWNER_EMAIL,
        status: "online",
        loginTime: Timestamp.now(),
        lastActive: Timestamp.now(),
      },
    ],
  ]);

  const adminDb = authenticatedDb("admin-uid", "admin@example.com", {
    admin: true,
    email_verified: true,
  });
  const unverifiedAdminDb = authenticatedDb(
    "unverified-admin",
    "unverified@example.com",
    { admin: true, email_verified: false },
  );
  const stringClaimDb = authenticatedDb("string-claim", "string@example.com", {
    admin: "true",
    email_verified: true,
  });
  const forgedProfileDb = authenticatedDb(OTHER_UID, OTHER_EMAIL, {
    email_verified: true,
  });

  await assertSucceeds(getDocs(collection(adminDb, "users")));
  await assertSucceeds(getDocs(collection(adminDb, "sessions")));
  await assertSucceeds(getDoc(doc(adminDb, "user_voyages", OWNER_EMAIL)));
  await assertSucceeds(
    setDoc(doc(adminDb, "user_voyages", OWNER_EMAIL), { voyages: [{ id: "admin-update" }] }),
  );
  await assertSucceeds(
    updateDoc(doc(adminDb, "sessions", "owner-session"), { status: "kicked" }),
  );
  const kickedSession = await assertSucceeds(
    getDoc(doc(authenticatedDb(OWNER_UID, OWNER_EMAIL), "sessions", "owner-session")),
  );
  if (kickedSession.data()?.status !== "kicked") {
    throw new Error("Owner did not observe the administrator kick-out status");
  }
  await assertSucceeds(
    updateDoc(doc(adminDb, "users", OWNER_EMAIL), { status: "suspended" }),
  );
  await assertSucceeds(
    setDoc(doc(adminDb, "users", "new-user@example.com"), {
      status: "active",
      role: "user",
    }),
  );
  await assertSucceeds(
    deleteDoc(doc(adminDb, "users", "new-user@example.com")),
  );
  await assertFails(getDocs(collection(unverifiedAdminDb, "users")));
  await assertFails(getDocs(collection(stringClaimDb, "users")));
  await assertFails(getDocs(collection(forgedProfileDb, "users")));
  await assertFails(
    updateDoc(doc(forgedProfileDb, "users", OTHER_EMAIL), {
      status: "suspended",
    }),
  );
});

test("session creation requires the authenticated owner and server timestamps", async () => {
  const ownerDb = authenticatedDb(OWNER_UID, OWNER_EMAIL);
  const otherDb = authenticatedDb(OTHER_UID, OTHER_EMAIL);
  const sessionRef = doc(ownerDb, "sessions", "owner-session");

  await assertSucceeds(
    setDoc(sessionRef, {
      uid: OWNER_UID,
      email: OWNER_EMAIL,
      status: "online",
      loginTime: serverTimestamp(),
      lastActive: serverTimestamp(),
    }),
  );
  await assertSucceeds(getDoc(sessionRef));
  await assertSucceeds(
    updateDoc(sessionRef, { lastActive: serverTimestamp() }),
  );
  await assertFails(
    updateDoc(sessionRef, { lastActive: Timestamp.fromMillis(0) }),
  );
  await assertFails(updateDoc(sessionRef, { uid: OTHER_UID }));
  await assertFails(updateDoc(sessionRef, { email: OTHER_EMAIL }));
  await assertFails(
    updateDoc(sessionRef, { loginTime: Timestamp.fromMillis(0) }),
  );
  await assertFails(updateDoc(sessionRef, { status: "kicked" }));
  await assertFails(
    setDoc(doc(ownerDb, "sessions", "client-timestamp-session"), {
      uid: OWNER_UID,
      email: OWNER_EMAIL,
      status: "online",
      loginTime: Timestamp.fromMillis(0),
      lastActive: Timestamp.fromMillis(0),
    }),
  );
  await assertFails(
    getDoc(doc(otherDb, "sessions", "owner-session")),
  );
  await assertFails(
    setDoc(doc(otherDb, "sessions", "forged-owner-session"), {
      uid: OWNER_UID,
      email: OWNER_EMAIL,
      status: "online",
      loginTime: serverTimestamp(),
      lastActive: serverTimestamp(),
    }),
  );
  await assertFails(
    setDoc(doc(ownerDb, "sessions", "forged-email-session"), {
      uid: OWNER_UID,
      email: OTHER_EMAIL,
      status: "online",
      loginTime: serverTimestamp(),
      lastActive: serverTimestamp(),
    }),
  );
  await assertFails(
    setDoc(doc(ownerDb, "sessions", "forged-status-session"), {
      uid: OWNER_UID,
      email: OWNER_EMAIL,
      status: "kicked",
      loginTime: serverTimestamp(),
      lastActive: serverTimestamp(),
    }),
  );
  await assertFails(
    setDoc(doc(ownerDb, "sessions", "extra-field-session"), {
      uid: OWNER_UID,
      email: OWNER_EMAIL,
      status: "online",
      loginTime: serverTimestamp(),
      lastActive: serverTimestamp(),
      admin: true,
    }),
  );
});

test("expired and kicked sessions cannot refresh their heartbeat", async () => {
  const staleTime = Timestamp.fromMillis(Date.now() - 31 * 60 * 1000);
  await seedDocuments([
    [
      "sessions/stale-session",
      {
        uid: OWNER_UID,
        email: OWNER_EMAIL,
        status: "online",
        loginTime: staleTime,
        lastActive: staleTime,
      },
    ],
    [
      "sessions/kicked-session",
      {
        uid: OWNER_UID,
        email: OWNER_EMAIL,
        status: "kicked",
        loginTime: Timestamp.now(),
        lastActive: Timestamp.now(),
      },
    ],
  ]);

  const ownerDb = authenticatedDb(OWNER_UID, OWNER_EMAIL);
  await assertFails(
    updateDoc(doc(ownerDb, "sessions", "stale-session"), {
      lastActive: serverTimestamp(),
    }),
  );
  await assertFails(
    updateDoc(doc(ownerDb, "sessions", "kicked-session"), {
      lastActive: serverTimestamp(),
    }),
  );
});

test("owners and verified administrators can delete sessions, but other users cannot", async () => {
  await seedDocuments([
    [
      "sessions/owner-session",
      {
        uid: OWNER_UID,
        email: OWNER_EMAIL,
        status: "online",
        loginTime: Timestamp.now(),
        lastActive: Timestamp.now(),
      },
    ],
    [
      "sessions/other-session",
      {
        uid: OTHER_UID,
        email: OTHER_EMAIL,
        status: "online",
        loginTime: Timestamp.now(),
        lastActive: Timestamp.now(),
      },
    ],
  ]);

  const ownerDb = authenticatedDb(OWNER_UID, OWNER_EMAIL);
  const otherDb = authenticatedDb(OTHER_UID, OTHER_EMAIL);
  const adminDb = authenticatedDb("admin-uid", "admin@example.com", {
    admin: true,
    email_verified: true,
  });

  await assertFails(deleteDoc(doc(otherDb, "sessions", "owner-session")));
  await assertSucceeds(deleteDoc(doc(ownerDb, "sessions", "owner-session")));
  await assertSucceeds(deleteDoc(doc(adminDb, "sessions", "other-session")));
});


test("suspended accounts cannot access voyage data or maintain sessions", async () => {
  const now = Timestamp.now();
  await seedDocuments([
    [
      `users/${OWNER_EMAIL}`,
      { status: "suspended", role: "user", admin: false },
    ],
    [
      `user_voyages/${OWNER_EMAIL}`,
      { voyages: [] },
    ],
    [
      "sessions/owner-session",
      {
        uid: OWNER_UID,
        email: OWNER_EMAIL,
        status: "online",
        loginTime: now,
        lastActive: now,
      },
    ],
  ]);

  const ownerDb = authenticatedDb(OWNER_UID, OWNER_EMAIL);

  // Suspended users can still read their own status, allowing the client to
  // explain the suspension, but cannot access data or active session records.
  await assertSucceeds(getDoc(doc(ownerDb, "users", OWNER_EMAIL)));
  await assertFails(getDoc(doc(ownerDb, "user_voyages", OWNER_EMAIL)));
  await assertFails(
    setDoc(doc(ownerDb, "user_voyages", OWNER_EMAIL), { voyages: [] }),
  );
  await assertFails(getDoc(doc(ownerDb, "sessions", "owner-session")));
  await assertFails(
    updateDoc(doc(ownerDb, "sessions", "owner-session"), {
      lastActive: serverTimestamp(),
    }),
  );
  await assertFails(
    setDoc(doc(ownerDb, "sessions", "new-session"), {
      uid: OWNER_UID,
      email: OWNER_EMAIL,
      status: "online",
      loginTime: serverTimestamp(),
      lastActive: serverTimestamp(),
    }),
  );
});

test("unverified users cannot access owner data or create sessions", async () => {
  const unverifiedDb = authenticatedDb(OWNER_UID, OWNER_EMAIL, {
    email_verified: false,
  });

  await assertFails(getDoc(doc(unverifiedDb, "user_voyages", OWNER_EMAIL)));
  await assertFails(getDoc(doc(unverifiedDb, "users", OWNER_EMAIL)));
  await assertFails(
    setDoc(doc(unverifiedDb, "sessions", "unverified-session"), {
      uid: OWNER_UID,
      email: OWNER_EMAIL,
      status: "online",
      loginTime: serverTimestamp(),
      lastActive: serverTimestamp(),
    }),
  );

  const missingVerificationDb = testEnv.authenticatedContext(OWNER_UID, {
    email: OWNER_EMAIL,
  }).firestore();
  await assertFails(
    getDoc(doc(missingVerificationDb, "user_voyages", OWNER_EMAIL)),
  );
  await assertFails(
    setDoc(doc(missingVerificationDb, "sessions", "missing-verification-session"), {
      uid: OWNER_UID,
      email: OWNER_EMAIL,
      status: "online",
      loginTime: serverTimestamp(),
      lastActive: serverTimestamp(),
    }),
  );
});

test("a suspended administrator cannot use an otherwise valid admin claim", async () => {
  await seedDocuments([
    [
      "users/admin@example.com",
      { status: "suspended", role: "admin", admin: false },
    ],
    [
      `users/${OWNER_EMAIL}`,
      { status: "active", role: "user", admin: false },
    ],
    [
      "sessions/owner-session",
      {
        uid: OWNER_UID,
        email: OWNER_EMAIL,
        status: "online",
        loginTime: Timestamp.now(),
        lastActive: Timestamp.now(),
      },
    ],
  ]);

  const suspendedAdminDb = authenticatedDb("admin-uid", "admin@example.com", {
    admin: true,
  });

  await assertFails(getDocs(collection(suspendedAdminDb, "users")));
  await assertFails(
    updateDoc(doc(suspendedAdminDb, "sessions", "owner-session"), {
      status: "kicked",
    }),
  );
});

test("users can access only their own UID-scoped cloud backup", async () => {
  const ownerDb = authenticatedDb(OWNER_UID, OWNER_EMAIL);
  const otherDb = authenticatedDb(OTHER_UID, OTHER_EMAIL);
  const backup = {
    version: 1,
    data: {
      profiles: [{ id: 1, name: "Owner" }],
      activeProfileId: 1,
      documents: [],
      settings: { fontScale: 100, usdInrRate: 84, themePreset: "slate-green" },
      lastUpdated: new Date().toISOString(),
    },
    localUpdatedAt: new Date().toISOString(),
    lastBackupAt: serverTimestamp(),
  };

  await assertSucceeds(setDoc(doc(ownerDb, "user_backups", OWNER_UID), backup));
  await assertSucceeds(getDoc(doc(ownerDb, "user_backups", OWNER_UID)));
  await assertFails(getDoc(doc(otherDb, "user_backups", OWNER_UID)));
  await assertFails(setDoc(doc(otherDb, "user_backups", OWNER_UID), backup));
  await assertFails(setDoc(doc(ownerDb, "user_backups", OTHER_UID), backup));
});

test("phone-auth users can back up their own data without an email claim", async () => {
  const phoneDb = testEnv.authenticatedContext("phone-owner-uid", {
    phone_number: "+819012345678",
  }).firestore();
  const backup = {
    version: 1,
    data: {
      profiles: [{ id: 1, name: "Phone owner" }],
      activeProfileId: 1,
      documents: [],
      settings: { fontScale: 100, usdInrRate: 84, themePreset: "slate-green" },
      lastUpdated: new Date().toISOString(),
    },
    localUpdatedAt: new Date().toISOString(),
    lastBackupAt: serverTimestamp(),
  };

  await assertSucceeds(setDoc(doc(phoneDb, "user_backups", "phone-owner-uid"), backup));
  await assertSucceeds(getDoc(doc(phoneDb, "user_backups", "phone-owner-uid")));
});

test("suspended accounts cannot access their UID-scoped cloud backup", async () => {
  await seedDocuments([
    ["users/" + OWNER_EMAIL, { status: "suspended", role: "user", admin: false }],
  ]);
  const ownerDb = authenticatedDb(OWNER_UID, OWNER_EMAIL);
  const backup = {
    version: 1,
    data: {
      profiles: [{ id: 1, name: "Owner" }],
      activeProfileId: 1,
      documents: [],
      settings: { fontScale: 100, usdInrRate: 84, themePreset: "slate-green" },
      lastUpdated: new Date().toISOString(),
    },
    localUpdatedAt: new Date().toISOString(),
    lastBackupAt: serverTimestamp(),
  };

  await assertFails(getDoc(doc(ownerDb, "user_backups", OWNER_UID)));
  await assertFails(setDoc(doc(ownerDb, "user_backups", OWNER_UID), backup));
});

test("unauthenticated requests are denied for private collections", async () => {
  const unauthenticatedDb = testEnv.unauthenticatedContext().firestore();

  await assertFails(
    getDoc(doc(unauthenticatedDb, "user_voyages", OWNER_EMAIL)),
  );
  await assertFails(getDoc(doc(unauthenticatedDb, "users", OWNER_EMAIL)));
  await assertFails(getDoc(doc(unauthenticatedDb, "user_backups", OWNER_UID)));
  await assertFails(
    getDoc(doc(unauthenticatedDb, "sessions", "owner-session")),
  );
  await assertFails(
    setDoc(doc(unauthenticatedDb, "user_voyages", OWNER_EMAIL), {
      voyages: [],
    }),
  );
  await assertFails(setDoc(doc(unauthenticatedDb, "user_backups", OWNER_UID), {
    version: 1,
  }));
  await assertFails(
    setDoc(doc(unauthenticatedDb, "sessions", "anonymous-session"), {
      uid: OWNER_UID,
      email: OWNER_EMAIL,
      status: "online",
      loginTime: serverTimestamp(),
      lastActive: serverTimestamp(),
    }),
  );
});
