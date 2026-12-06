import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Cloud,
  Database,
  Download,
  LockKeyhole,
  Mail,
  Phone,
  Smartphone,
  X,
} from "lucide-react";
import {
  createUserWithEmailAndPassword,
  OAuthProvider,
  RecaptchaVerifier,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  type ConfirmationResult,
} from "firebase/auth";
import { auth, googleProvider, isFirebaseConfigured } from "../lib/firebase";

interface CloudAccount {
  email: string;
  name: string;
  avatarUrl?: string;
  connectedAt: string;
}

interface CloudAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  cloudAccount: CloudAccount | null;
  onConnectGoogle: (email: string, name: string) => void;
  onDisconnectGoogle: () => void;
  onExportJSON: () => void;
  onImportBackup: () => void;
  onContinueOffline: () => void;
  onBackupToCloud: () => void;
  onRestoreFromCloud: () => void;
  isCloudSaveBusy: boolean;
  lastBackupAt: string | null;
  totalVoyagesCount: number;
}

type Screen = "choice" | "offline" | "online" | "email" | "phone";

const providerError: Record<string, string> = {
  "auth/unauthorized-domain": "This website domain is not authorised in Firebase Authentication.",
  "auth/operation-not-allowed": "This sign-in provider is not enabled in the Firebase project.",
  "auth/popup-blocked": "The browser blocked the sign-in popup. Allow popups and try again.",
  "auth/popup-closed-by-user": "The sign-in window was closed before authentication completed.",
  "auth/cancelled-popup-request": "Another sign-in popup is already open. Close it and try again.",
  "auth/network-request-failed": "The network request failed. Check your connection and try again.",
  "auth/invalid-api-key": "The Firebase web API key is invalid for this deployment.",
  "auth/invalid-credential": "The email, password or sign-in details are incorrect.",
  "auth/email-already-in-use": "An account already exists with this email. Choose Sign in instead.",
  "auth/weak-password": "Choose a stronger password with at least 6 characters.",
  "auth/invalid-phone-number": "Enter a valid phone number, including the country code.",
  "auth/too-many-requests": "Too many attempts. Wait a while before trying again.",
  "auth/code-expired": "That verification code has expired. Request a new code.",
  "auth/invalid-verification-code": "The verification code is incorrect.",
};

function getAuthError(error: unknown) {
  const authError = error as { code?: string; message?: string };
  const code = authError.code || "auth/unknown";
  return `Firebase error: ${code} — ${providerError[code] || authError.message || "Sign-in could not be completed."}`;
}

export default function CloudAuthModal({
  isOpen,
  onClose,
  cloudAccount,
  onConnectGoogle,
  onDisconnectGoogle,
  onExportJSON,
  onImportBackup,
  onContinueOffline,
  onBackupToCloud,
  onRestoreFromCloud,
  isCloudSaveBusy,
  lastBackupAt,
  totalVoyagesCount,
}: CloudAuthModalProps) {
  const [screen, setScreen] = useState<Screen>("choice");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    if (screen !== "phone") {
      recaptchaRef.current?.clear();
      recaptchaRef.current = null;
    }
  }, [screen]);

  useEffect(() => () => {
    recaptchaRef.current?.clear();
    recaptchaRef.current = null;
  }, []);

  if (!isOpen) return null;

  const completeSignIn = (user: { email: string | null; phoneNumber: string | null; displayName: string | null; uid: string }) => {
    const identifier = user.email || user.phoneNumber || user.uid;
    onConnectGoogle(identifier, user.displayName || user.email?.split("@")[0] || "Seafarer");
    onClose();
  };

  const runAuth = async (action: () => Promise<{ user: { email: string | null; phoneNumber: string | null; displayName: string | null; uid: string } }>) => {
    setAuthError(null);
    if (!isFirebaseConfigured) {
      setAuthError("Online sign-in is unavailable because Firebase is not configured for this deployment. You can continue offline.");
      return;
    }
    setIsAuthenticating(true);
    try {
      const result = await action();
      completeSignIn(result.user);
    } catch (error) {
      console.warn("Firebase sign-in failed:", error);
      setAuthError(getAuthError(error));
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleGoogle = () => runAuth(() => signInWithPopup(auth, googleProvider));
  const handleApple = () => runAuth(() => signInWithPopup(auth, new OAuthProvider("apple.com")));

  const handleEmail = () => runAuth(() =>
    isCreatingAccount
      ? createUserWithEmailAndPassword(auth, email.trim(), password)
      : signInWithEmailAndPassword(auth, email.trim(), password),
  );

  const handlePasswordReset = async () => {
    setAuthError(null);
    if (!email.trim()) {
      setAuthError("Enter your email address first, then choose Forgot password.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setAuthError("Password reset email sent. Check your inbox.");
    } catch (error) {
      setAuthError(getAuthError(error));
    }
  };

  const handleSendPhoneCode = async () => {
    setAuthError(null);
    if (!isFirebaseConfigured) {
      setAuthError("Firebase is not configured for this deployment.");
      return;
    }
    setIsAuthenticating(true);
    try {
      if (!recaptchaRef.current) {
        recaptchaRef.current = new RecaptchaVerifier(auth, "phone-recaptcha-container", {
          size: "invisible",
        });
      }
      const result = await signInWithPhoneNumber(auth, phoneNumber.trim(), recaptchaRef.current);
      setConfirmation(result);
    } catch (error) {
      recaptchaRef.current?.clear();
      recaptchaRef.current = null;
      setAuthError(getAuthError(error));
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleVerifyPhoneCode = async () => {
    if (!confirmation) return;
    setAuthError(null);
    setIsAuthenticating(true);
    try {
      const result = await confirmation.confirm(verificationCode.trim());
      completeSignIn(result.user);
    } catch (error) {
      setAuthError(getAuthError(error));
    } finally {
      setIsAuthenticating(false);
    }
  };

  const panelClass = "rounded-2xl border border-app bg-recessed p-4";
  const buttonClass = "w-full min-h-12 rounded-xl border border-app bg-surface px-4 py-3 text-left text-sm font-semibold text-app transition-colors hover:bg-recessed disabled:cursor-not-allowed disabled:opacity-60";
  const primaryButtonClass = "w-full min-h-12 rounded-xl border border-transparent bg-[var(--app-primary)] px-4 py-3 text-sm font-bold text-[var(--app-primary-contrast)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--overlay-bg)] p-3 backdrop-blur-md sm:p-4">
      <button className="fixed inset-0 cursor-default" onClick={onClose} aria-label="Close access dialog" />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="access-dialog-title"
        className="relative z-10 flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-app bg-surface text-app shadow-2xl"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-app bg-recessed px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-app bg-surface text-[var(--app-link)]">
              {screen === "offline" ? <Smartphone className="h-4 w-4" /> : <Cloud className="h-4 w-4" />}
            </div>
            <div>
              <h2 id="access-dialog-title" className="text-sm font-bold">
                {screen === "choice" ? "Welcome to Helm.seatime" : screen === "offline" ? "Offline mode" : screen === "online" ? "Online sign-in" : screen === "email" ? "Email & password" : "Phone verification"}
              </h2>
              <p className="text-[11px] text-muted-app">
                {screen === "choice" ? "Choose how you want to use the app" : "Your records stay local unless you choose a manual cloud backup"}
              </p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close dialog" className="flex h-9 w-9 items-center justify-center rounded-full border border-app bg-surface text-muted-app hover:text-app">
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-4 overflow-y-auto p-5">
          {screen === "choice" && (
            <>
              <p className="text-sm leading-relaxed text-muted-app">
                Start without an account, or sign in using one of the available providers.
              </p>
              <button className={buttonClass} onClick={() => setScreen("offline")}>
                <span className="flex items-center gap-3">
                  <Smartphone className="h-5 w-5 text-[var(--app-secondary)]" />
                  <span className="flex-1">
                    <span className="block">Offline</span>
                    <span className="mt-0.5 block text-xs font-normal text-muted-app">Use this device without signing in</span>
                  </span>
                  <span className="text-xs text-muted-app">Continue</span>
                </span>
              </button>
              <button className={primaryButtonClass} onClick={() => setScreen("online")}>
                <span className="flex items-center gap-3">
                  <Cloud className="h-5 w-5" />
                  <span className="flex-1 text-left">
                    <span className="block">Online</span>
                    <span className="mt-0.5 block text-xs font-normal opacity-80">Sign in with Email, Phone, Google or Apple</span>
                  </span>
                  <span aria-hidden="true">→</span>
                </span>
              </button>
              {cloudAccount && (
                <p className="text-center text-xs text-muted-app">Currently signed in as {cloudAccount.email}</p>
              )}
            </>
          )}

          {screen === "offline" && (
            <>
              <div className={panelClass}>
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
                  <LockKeyhole className="h-4 w-4 text-[var(--app-secondary)]" />
                  Your data stays on this device
                </div>
                <p className="text-xs leading-relaxed text-muted-app">
                  Your profiles, voyages, documents and calculations are saved in this browser only. Nothing is uploaded. Export a JSON backup regularly if you may change or lose this device.
                </p>
                <p className="mt-2 text-xs text-muted-app">{totalVoyagesCount} voyage entries currently stored on this device.</p>
              </div>
              <button className={buttonClass} onClick={onImportBackup}>
                <span className="flex items-center gap-3">
                  <Database className="h-4 w-4 text-[var(--app-link)]" />
                  <span>
                    <span className="block">Import previous backup</span>
                    <span className="mt-0.5 block text-xs font-normal text-muted-app">Restore an exported .JSON file</span>
                  </span>
                </span>
              </button>
              <button className={primaryButtonClass} onClick={onContinueOffline}>Continue Offline</button>
            </>
          )}

          {screen === "online" && (
            <>
              <p className="text-xs leading-relaxed text-muted-app">
                Firebase authenticates your account and stores optional manual backups. Your local data remains primary; nothing syncs automatically.
              </p>
              <div className={panelClass + " space-y-2"}>
                <div className="grid grid-cols-[1fr_auto] gap-3 border-b border-app pb-2 text-[10px] font-bold uppercase tracking-wider text-muted-app">
                  <span>Provider</span><span>Status</span>
                </div>
                {[
                  { name: "Email / Password", icon: Mail, action: () => setScreen("email") },
                  { name: "Phone", icon: Phone, action: () => setScreen("phone") },
                  { name: "Google", icon: Cloud, action: handleGoogle },
                  { name: "Apple", icon: Smartphone, action: handleApple },
                ].map(({ name, icon: Icon, action }) => (
                  <button key={name} onClick={action} disabled={isAuthenticating} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left text-xs font-medium text-app hover:bg-surface disabled:opacity-60">
                    <Icon className="h-4 w-4 text-muted-app" />
                    <span className="flex-1">{name}</span>
                    <span className="rounded-full bg-[var(--app-light-accent)] px-2 py-1 text-[10px] font-semibold text-[var(--app-link)]">Enabled</span>
                    <span className="text-muted-app">›</span>
                  </button>
                ))}
              </div>
              {cloudAccount && (
                <>
                  <div className={panelClass}>
                    <p className="text-xs font-semibold">Signed in as {cloudAccount.name}</p>
                    <p className="text-xs text-muted-app">{cloudAccount.email}</p>
                    <button onClick={onDisconnectGoogle} className="mt-3 text-xs font-semibold text-[var(--app-link)]">Sign out</button>
                  </div>
                  <div className={panelClass + " space-y-3"}>
                    <div>
                      <p className="text-xs font-semibold">Cloud backup</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-app">Manual backup only. Local storage remains the primary copy.</p>
                      {lastBackupAt && <p className="mt-2 text-[11px] text-muted-app">Last successful backup: {new Date(lastBackupAt).toLocaleString()}</p>}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={onBackupToCloud} disabled={isCloudSaveBusy} className={primaryButtonClass}>
                        {isCloudSaveBusy ? "Please wait…" : "Backup now"}
                      </button>
                      <button onClick={onRestoreFromCloud} disabled={isCloudSaveBusy} className={buttonClass}>
                        {isCloudSaveBusy ? "Please wait…" : "Restore from cloud"}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {screen === "email" && (
            <div className="space-y-3">
              <div className="flex rounded-xl border border-app bg-recessed p-1">
                <button onClick={() => setIsCreatingAccount(false)} className={`min-h-10 flex-1 rounded-lg text-xs font-semibold ${!isCreatingAccount ? "bg-surface text-app shadow-sm" : "text-muted-app"}`}>Sign in</button>
                <button onClick={() => setIsCreatingAccount(true)} className={`min-h-10 flex-1 rounded-lg text-xs font-semibold ${isCreatingAccount ? "bg-surface text-app shadow-sm" : "text-muted-app"}`}>Create account</button>
              </div>
              <label className="block space-y-1.5 text-xs font-medium">Email address
                <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="min-h-11 w-full rounded-xl border border-app bg-recessed px-3 text-sm text-app outline-none focus:border-[var(--app-focus)]" placeholder="you@example.com" />
              </label>
              <label className="block space-y-1.5 text-xs font-medium">Password
                <input type="password" autoComplete={isCreatingAccount ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} className="min-h-11 w-full rounded-xl border border-app bg-recessed px-3 text-sm text-app outline-none focus:border-[var(--app-focus)]" placeholder="At least 6 characters" />
              </label>
              <button className={primaryButtonClass} onClick={handleEmail} disabled={isAuthenticating || !email.trim() || !password}>{isAuthenticating ? "Please wait…" : isCreatingAccount ? "Create account" : "Sign in"}</button>
              {!isCreatingAccount && <button onClick={handlePasswordReset} className="w-full py-1 text-xs font-medium text-[var(--app-link)]">Forgot password?</button>}
            </div>
          )}

          {screen === "phone" && (
            <div className="space-y-3">
              <label className="block space-y-1.5 text-xs font-medium">Phone number (include country code)
                <input type="tel" autoComplete="tel" value={phoneNumber} onChange={(event) => setPhoneNumber(event.target.value)} disabled={!!confirmation} className="min-h-11 w-full rounded-xl border border-app bg-recessed px-3 text-sm text-app outline-none focus:border-[var(--app-focus)]" placeholder="+1 555 123 4567" />
              </label>
              {confirmation && (
                <label className="block space-y-1.5 text-xs font-medium">SMS verification code
                  <input inputMode="numeric" autoComplete="one-time-code" value={verificationCode} onChange={(event) => setVerificationCode(event.target.value)} className="min-h-11 w-full rounded-xl border border-app bg-recessed px-3 text-sm text-app outline-none focus:border-[var(--app-focus)]" placeholder="Enter the code" />
                </label>
              )}
              <div id="phone-recaptcha-container" />
              {!confirmation ? (
                <button className={primaryButtonClass} onClick={handleSendPhoneCode} disabled={isAuthenticating || !phoneNumber.trim()}>{isAuthenticating ? "Sending code…" : "Send SMS code"}</button>
              ) : (
                <button className={primaryButtonClass} onClick={handleVerifyPhoneCode} disabled={isAuthenticating || !verificationCode.trim()}>{isAuthenticating ? "Verifying…" : "Verify and sign in"}</button>
              )}
            </div>
          )}

          {authError && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs leading-relaxed text-red-400">{authError}</p>}
          {!isFirebaseConfigured && screen !== "choice" && screen !== "offline" && <p className="text-xs text-amber-500">Firebase is not configured in this deployment.</p>}
        </div>

        <footer className="flex shrink-0 items-center justify-between border-t border-app bg-recessed px-5 py-3">
          <button
            onClick={() => {
              setAuthError(null);
              setScreen(screen === "choice" ? "choice" : screen === "email" || screen === "phone" ? "online" : "choice");
              setConfirmation(null);
            }}
            className="flex min-h-9 items-center gap-1.5 text-xs font-medium text-muted-app hover:text-app"
          >
            {screen !== "choice" && <ArrowLeft className="h-3.5 w-3.5" />}
            {screen === "choice" ? (
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-[var(--app-link)]" /> Local-first data</span>
            ) : screen === "email" || screen === "phone" ? "Back to providers" : "Back"}
          </button>
          <div className="flex items-center gap-3">
            {cloudAccount && screen !== "choice" && (
              <button onClick={onExportJSON} className="flex items-center gap-1 text-xs font-medium text-muted-app hover:text-app"><Download className="h-3.5 w-3.5" /> Export JSON</button>
            )}
            <button onClick={onClose} className="min-h-9 rounded-lg px-3 text-xs font-semibold text-muted-app hover:bg-surface hover:text-app">Close</button>
          </div>
        </footer>
      </section>
    </div>
  );
}
