import { initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, type Auth } from "firebase/auth";

// Firebase web configuration is public client configuration. Vite exposes VITE_*
// values in the browser bundle; never put service-account keys or other server
// secrets here. Firebase Authentication is optional and never stores voyage or profile records.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "",
};

// Guest mode must remain usable when optional Firebase sign-in is not configured.
// These four values are required for Firebase Authentication.
export const isFirebaseConfigured = [
  firebaseConfig.apiKey,
  firebaseConfig.authDomain,
  firebaseConfig.projectId,
  firebaseConfig.appId,
].every((value) => value.trim().length > 0);

// Do not initialise Firebase with an empty config. Preview deployments without
// optional Firebase variables must still load the local-first application.
const app = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;
export const auth = (app ? getAuth(app) : null) as Auth;
export const googleProvider = new GoogleAuthProvider();

// Cloud backup code is only reachable after Firebase authentication succeeds.
export default app as FirebaseApp;
