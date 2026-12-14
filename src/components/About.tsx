import React, { useEffect, useState } from "react";
import { onAuthStateChanged, getIdTokenResult } from "firebase/auth";
import { auth, isFirebaseConfigured } from "../lib/firebase";
import {
  Anchor,
  Download,
  Cloud,
  ChevronRight,
  ShieldAlert,
  Terminal,
  Mail,
  Info,
  ShieldCheck,
  Database,
  Users,
  Edit2,
  User,
  Plus,
  CreditCard,
  Globe,
  ExternalLink
} from "lucide-react";
import { Profile, DocumentItem } from "../types";
import DocumentVault from "./DocumentVault";

interface AboutProps {
  fontScale: number;
  onUpdateFontScale: (scale: number) => void;
  themePreset?: string;
  onUpdateThemePreset?: (theme: string) => void;
  onExportBackup: () => void;
  onOpenCloudModal?: () => void;
  cloudAccount?: { email: string; name: string } | null;
  profiles?: Profile[];
  activeProfileId?: number;
  onSwitchProfile?: (id: number) => void;
  onAddProfile?: () => void;
  onEditProfile?: (id: number) => void;
  documents?: DocumentItem[];
  onAddDocument?: (doc: Omit<DocumentItem, "id" | "profileId">) => void;
  onDeleteDocument?: (id: number) => void;
  onUpdateDocument?: (doc: DocumentItem) => void;
}

export default function About({
  fontScale,
  onUpdateFontScale,
  themePreset = "system",
  onUpdateThemePreset = () => {},
  onExportBackup,
  onOpenCloudModal,
  cloudAccount,
  profiles = [],
  activeProfileId = 1,
  onSwitchProfile,
  onAddProfile,
  onEditProfile,
  documents = [],
  onAddDocument = () => {},
  onDeleteDocument = () => {},
  onUpdateDocument = () => {},
}: AboutProps) {
  const [activeTab, setActiveTab] = useState<"info" | "documents" | "profiles" | "admin">("info");
  const [showDebugState, setShowDebugState] = useState(false);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [showPrivacyChoices, setShowPrivacyChoices] = useState(false);

  useEffect(() => {
    // Firebase is optional in preview/offline deployments. Do not pass a
    // missing Auth instance to the Firebase listener; About must still render.
    if (!isFirebaseConfigured || !auth) {
      setIsAdminLoggedIn(false);
      return;
    }

    let isActive = true;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        if (isActive) setIsAdminLoggedIn(false);
        return;
      }

      try {
        const token = await getIdTokenResult(user, true);
        if (isActive && auth.currentUser?.uid === user.uid) {
          setIsAdminLoggedIn(token.claims.admin === true);
        }
      } catch (error) {
        console.error("Unable to verify administrator claim", error);
        if (isActive && auth.currentUser?.uid === user.uid) {
          setIsAdminLoggedIn(false);
        }
      }
    });

    return () => {
      isActive = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isAdminLoggedIn && activeTab === "admin") {
      setActiveTab("info");
    }
  }, [isAdminLoggedIn, activeTab]);

  const getStorageSize = () => {
    try {
      let total = 0;
      for (const key in localStorage) {
        if (Object.prototype.hasOwnProperty.call(localStorage, key)) {
          total += (localStorage[key].length + key.length) * 2;
        }
      }
      return (total / 1024).toFixed(1) + " KB";
    } catch {
      return "Unavailable";
    }
  };

  const getRawData = () => {
    try {
      const data = localStorage.getItem("seafarer_calc_data_v2");
      return data
        ? JSON.stringify(JSON.parse(data), null, 2)
        : "No data found in localStorage";
    } catch {
      return "Error reading localStorage payload";
    }
  };

  return (
    <div id="page-about" className="page active animate-fadeUp">
      <div className="max-w-4xl mx-auto p-4 md:p-6 lg:p-8 pb-4 md:pb-6">
        {/* Header & Section Navigation Tabs */}
        <div className="page-header mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-app mb-1">
              About &amp; Settings
            </h1>
            <p className="text-sm text-muted-app flex items-center gap-1.5 flex-wrap">
              Built with <Anchor className="w-4 h-4 text-[var(--app-link)] inline" />{" "}
              for seafarers &bull; System Controls
            </p>
          </div>

          <div className="flex bg-recessed border border-app rounded-xl p-1 self-start sm:self-auto overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveTab("info")}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "info"
                  ? "bg-[var(--app-primary)] text-[var(--app-primary-contrast)] shadow-sm"
                  : "text-muted-app hover:text-app"
              }`}
            >
              <Info className="w-3.5 h-3.5" />
              <span>Info &amp; Settings</span>
            </button>
            <button
              onClick={() => setActiveTab("documents")}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "documents"
                  ? "bg-[var(--app-primary)] text-[var(--app-primary-contrast)] shadow-sm"
                  : "text-muted-app hover:text-app"
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Document Vault</span>
            </button>
            <button
              onClick={() => setActiveTab("profiles")}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "profiles"
                  ? "bg-[var(--app-primary)] text-[var(--app-primary-contrast)] shadow-sm"
                  : "text-muted-app hover:text-app"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Profiles</span>
            </button>
            {isAdminLoggedIn && (
              <button
                onClick={() => setActiveTab("admin")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === "admin"
                    ? "bg-[var(--app-primary)] text-[var(--app-primary-contrast)] shadow-sm"
                    : "text-muted-app hover:text-app"
                }`}
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Administration</span>
              </button>
            )}
          </div>
        </div>

        {/* TAB 1: INFO & SETTINGS */}
        {activeTab === "info" && (
          <div className="space-y-6">
            {/* Data & Account */}
            <div className="card-surface rounded-2xl p-5 shadow-sm">
              <h2 className="text-base font-bold text-app mb-4 flex items-center gap-2">
                <span className="w-1.5 h-4 bg-[var(--app-primary)] rounded-sm"></span>{" "}
                Data &amp; Account
              </h2>
              <div className="flex flex-col gap-3">
                <button
                  onClick={onOpenCloudModal}
                  className="w-full flex items-center justify-between px-4 py-3 bg-recessed border border-app hover:border-[var(--app-focus)] rounded-xl transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Cloud
                      className={`w-5 h-5 ${cloudAccount ? "text-[var(--app-link)]" : "text-muted-app"}`}
                    />
                    <div className="text-left">
                      <div className="text-sm font-bold text-app">
                        Google Account
                      </div>
                      <div className="text-[11px] text-muted-app">
                        {cloudAccount
                          ? `Connected as ${cloudAccount.email}`
                          : "Google sign-in (voyage data stays on this device)"}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`px-2 py-1 rounded-md text-[10px] font-bold ${cloudAccount ? "bg-[var(--app-light-accent)] text-[var(--app-link)] border border-app" : "bg-surface text-muted-app border border-app"}`}
                  >
                    {cloudAccount ? "Connected" : "Connect"}
                  </div>
                </button>

                <button
                  onClick={onExportBackup}
                  className="w-full flex items-center gap-3 px-4 py-3 bg-recessed border border-app hover:border-[var(--app-focus)] rounded-xl transition-all cursor-pointer"
                >
                  <Download className="w-5 h-5 text-muted-app" />
                  <div className="text-left">
                    <div className="text-sm font-bold text-app">
                      Export Local JSON Backup
                    </div>
                    <div className="text-[11px] text-muted-app">
                      Download a standard JSON backup (not encrypted)
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* Appearance & Design System Settings */}
            <div className="card-surface rounded-2xl p-5 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-app flex items-center gap-2">
                <span className="w-1.5 h-4 bg-[var(--app-primary)] rounded-sm"></span>{" "}
                Design System &amp; Appearance
              </h2>

              {/* Light and dark appearance */}
              <div className="bg-recessed p-4 rounded-xl border border-app space-y-3">
                <div>
                  <div className="text-xs font-semibold text-app">Appearance</div>
                  <p className="text-xs text-muted-app mt-1">Follow your device appearance or choose a fixed display.</p>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "system", label: "System" },
                    { id: "slate-green", label: "Light" },
                    { id: "dark-night", label: "Dark" },
                  ].map((theme) => (
                    <button
                      key={theme.id}
                      type="button"
                      aria-pressed={themePreset === theme.id}
                      onClick={() => onUpdateThemePreset(theme.id)}
                      className={`min-h-11 px-3 py-2.5 rounded-lg text-sm font-medium border transition-colors ${
                        themePreset === theme.id
                          ? "bg-surface border-app text-app"
                          : "bg-surface border-app text-muted-app hover:text-app"
                      }`}
                    >
                      {theme.label}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted-app">Typeface: Inter</p>
              </div>

              {/* Text Scale */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-recessed p-3 rounded-xl border border-app gap-3">
                <span className="text-sm font-semibold text-app">
                  Text Scale
                </span>
                <div className="flex items-center gap-1 bg-surface p-1 rounded-lg border border-app">
                  <button
                    onClick={() => onUpdateFontScale(90)}
                    className={`min-h-11 min-w-11 px-3 py-1.5 flex items-center justify-center rounded-md text-xs font-bold cursor-pointer transition-all border-none ${fontScale <= 90 ? "bg-[var(--app-primary)] text-[var(--app-primary-contrast)] shadow-sm" : "bg-transparent text-muted-app hover:text-app"}`}
                  >
                    Small
                  </button>
                  <button
                    onClick={() => onUpdateFontScale(100)}
                    className={`px-3 py-1.5 flex items-center justify-center rounded-md text-xs font-bold cursor-pointer transition-all border-none ${fontScale > 90 && fontScale < 110 ? "bg-[var(--app-primary)] text-[var(--app-primary-contrast)] shadow-sm" : "bg-transparent text-muted-app hover:text-app"}`}
                  >
                    Normal
                  </button>
                  <button
                    onClick={() => onUpdateFontScale(110)}
                    className={`px-3 py-1.5 flex items-center justify-center rounded-md text-xs font-bold cursor-pointer transition-all border-none ${fontScale >= 110 ? "bg-[var(--app-primary)] text-[var(--app-primary-contrast)] shadow-sm" : "bg-transparent text-muted-app hover:text-app"}`}
                  >
                    Large
                  </button>
                </div>
              </div>
            </div>

            {/* Architecture & Privacy */}
            <div className="card-surface rounded-2xl p-5 shadow-sm text-xs">
              <h3 className="text-xs font-bold tracking-widest text-app uppercase flex items-center gap-2 mb-3">
                <ShieldCheck className="w-4 h-4 text-[var(--app-link)]" />{" "}
                Architecture &amp; Privacy First
              </h3>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {["React 19", "Vite 6", "TypeScript", "Tailwind CSS v4", "Chart.js", "localStorage API", "PWA Offline Capable"].map((tech) => (
                  <span key={tech} className="text-[10px] bg-recessed border border-app rounded px-2 py-0.5 text-app font-medium">
                    {tech}
                  </span>
                ))}
              </div>
              <p className="mt-3 leading-relaxed text-muted-app text-xs">
                Voyage records, documents and saved settings remain stored in this browser. Signed-in users can create a manual Firestore backup; there is no automatic sync. Exported JSON files are not encrypted; store them securely.
              </p>
            </div>

            {/* Feedback & Contact */}
            <div className="card-surface rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h4 className="text-sm font-bold text-app mb-0.5">
                  Feedback &amp; Calculation Support
                </h4>
                <p className="text-xs text-muted-app leading-normal max-w-sm">
                  Encountered a calculation mismatch or want to suggest a
                  feature? Drop an email.
                </p>
              </div>

              <div className="flex gap-2 flex-shrink-0 w-full sm:w-auto">
                <button
                  onClick={onExportBackup}
                  className="flex-1 px-4 py-2 rounded-xl text-xs font-semibold bg-recessed border border-app text-app hover:bg-surface cursor-pointer flex items-center justify-center gap-1.5 transition-all"
                >
                  <Download className="w-3.5 h-3.5 text-muted-app" /> Backup Data
                </button>
                <a
                  href="mailto:alphaprime7@protonmail.com"
                  className="flex-1 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--app-primary)] text-[var(--app-primary-contrast)] hover:bg-[var(--app-primary-hover)] text-center select-none flex items-center justify-center gap-1.5 transition-all shadow-sm"
                >
                  <Mail className="w-3.5 h-3.5" /> Send Feedback
                </a>
              </div>
            </div>

            {/* Helmology ecosystem, privacy choices, and ownership */}
            <div className="card-surface rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-recessed border border-app flex items-center justify-center shrink-0">
                    <Globe className="w-5 h-5 text-[var(--app-link)]" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-app">
                      Explore the Helmology ecosystem
                    </h4>
                    <p className="text-xs text-muted-app mt-1 leading-relaxed">
                      Discover more useful web applications built by Helmology.
                    </p>
                  </div>
                </div>
                <a
                  href="https://helmology.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--app-primary)] text-[var(--app-primary-contrast)] hover:bg-[var(--app-primary-hover)] flex items-center justify-center gap-2 transition-colors"
                >
                  Explore more apps
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="border-t border-app pt-3">
                <button
                  type="button"
                  onClick={() => setShowPrivacyChoices((visible) => !visible)}
                  aria-expanded={showPrivacyChoices}
                  aria-controls="privacy-choices-panel"
                  className="w-full min-h-11 flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-sm font-semibold text-app">
                    <ShieldCheck className="w-4 h-4 text-[var(--app-link)]" />
                    Your Privacy Choices
                  </span>
                  <ChevronRight className={`w-4 h-4 text-muted-app transition-transform ${showPrivacyChoices ? "rotate-90" : ""}`} />
                </button>

                {showPrivacyChoices && (
                  <div
                    id="privacy-choices-panel"
                    className="mt-3 rounded-xl border border-app bg-recessed p-4 space-y-3"
                  >
                    <p className="text-xs text-muted-app leading-relaxed">
                      Your profiles, voyages, salary and tax inputs, and document records are stored in this browser. This app does not upload those records to Firebase.
                    </p>
                    <p className="text-xs text-muted-app leading-relaxed">
                      Google sign-in is optional and is used only to authenticate your account. You can use Seatime without signing in.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setShowPrivacyChoices(false);
                        onOpenCloudModal?.();
                      }}
                      disabled={!onOpenCloudModal}
                      className="w-full sm:w-auto px-3 py-2 rounded-lg border border-app bg-surface text-app text-xs font-semibold hover:border-[var(--app-focus)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      Manage Google sign-in
                    </button>
                    <p className="text-[10px] text-muted-app leading-relaxed">
                      This app does not currently offer separate advertising or analytics consent controls.
                    </p>
                  </div>
                )}
              </div>

              <div className="border-t border-app pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p className="text-[11px] text-muted-app">
                  © {new Date().getFullYear()} Helmology. All rights reserved.
                </p>
                <a
                  href="https://helmology.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-semibold text-[var(--app-link)] hover:text-[var(--app-link)] inline-flex items-center gap-1"
                >
                  helmology.com
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* TAB: DOCUMENT VAULT */}
        {activeTab === "documents" && (
          <DocumentVault
            documents={documents}
            activeProfileId={activeProfileId}
            onAddDocument={onAddDocument}
            onDeleteDocument={onDeleteDocument}
            onUpdateDocument={onUpdateDocument}
          />
        )}

        {/* TAB 2: PROFILES */}
        {activeTab === "profiles" && (
          <div className="space-y-6">
            <div className="card-surface rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-base font-bold text-app flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-[var(--app-primary)] rounded-sm"></span>
                  Manage Profiles
                </h2>
                <button
                  onClick={onAddProfile}
                  className="flex items-center gap-1.5 bg-[var(--app-primary)] hover:bg-[var(--app-primary-hover)] text-[var(--app-primary-contrast)] text-xs font-bold py-1.5 px-3 rounded-lg transition-colors cursor-pointer shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  Add Profile
                </button>
              </div>

              <div className="space-y-3">
                {profiles.map((p) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between p-4 rounded-xl border ${
                      p.id === activeProfileId
                        ? "bg-[var(--app-light-accent)] border-app"
                        : "bg-recessed border-app"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                          p.id === activeProfileId
                            ? "bg-[var(--app-primary)] text-[var(--app-primary-contrast)] shadow-sm"
                            : "bg-surface text-muted-app border border-app"
                        }`}
                      >
                        <User className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-app flex items-center gap-2">
                          {p.name}
                          {p.id === activeProfileId && (
                            <span className="text-[10px] bg-[var(--app-light-accent)] text-[var(--app-link)] px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-muted-app mt-0.5">
                          {p.rank} • {p.vessel}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {p.id !== activeProfileId && onSwitchProfile && (
                        <button
                          onClick={() => onSwitchProfile(p.id)}
                          className="px-3 py-1.5 bg-surface border border-app hover:bg-recessed text-app text-xs font-bold rounded-lg transition-colors cursor-pointer"
                        >
                          Switch
                        </button>
                      )}
                      {onEditProfile && (
                        <button
                          onClick={() => onEditProfile(p.id)}
                          className="p-2 bg-surface border border-app hover:bg-recessed text-app hover:text-[var(--app-link)] rounded-lg transition-colors cursor-pointer"
                          title="Edit Profile"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: ADMINISTRATION */}
        {activeTab === "admin" && (
          <div className="space-y-6">
            {isAdminLoggedIn ? (
              <div className="space-y-6">
                {/* Admin Status Header */}
                <div className="bg-[var(--app-light-accent)] border border-app rounded-2xl p-5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[var(--app-light-accent)] text-[var(--app-link)] flex items-center justify-center font-bold">
                      <Terminal className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[var(--app-link)] flex items-center gap-2">
                        <span>Admin Session Active</span>
                        <span className="text-[10px] bg-[var(--app-light-accent)] text-[var(--app-link)] border border-app px-2 py-0.5 rounded-full font-mono">
                          {cloudAccount?.email || "Verified administrator"}
                        </span>
                      </div>
                      <div className="text-xs text-muted-app">
                        System diagnostics and inspection unlocked
                      </div>
                    </div>
                  </div>
                </div>

                {/* Diagnostics & Overrides */}
                <div className="bg-surface border border-app rounded-2xl p-5 shadow-lg space-y-4">
                  <h3 className="text-sm font-bold text-app flex items-center gap-2">
                    <Database className="w-4 h-4 text-[var(--app-link)]" /> System
                    Storage Diagnostics
                  </h3>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="bg-recessed p-3 rounded-xl border border-app">
                      <div className="text-[10px] text-muted-app font-bold uppercase">
                        Storage Footprint
                      </div>
                      <div className="text-base font-bold text-app font-mono mt-0.5">
                        {getStorageSize()}
                      </div>
                    </div>
                    <div className="bg-recessed p-3 rounded-xl border border-app col-span-2 sm:col-span-1">
                      <div className="text-[10px] text-muted-app font-bold uppercase">
                        Google Account
                      </div>
                      <div className="text-xs font-bold text-app truncate mt-1">
                        {cloudAccount?.email || "Not connected"}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <button
                      onClick={() => setShowDebugState(!showDebugState)}
                      className="p-3.5 bg-recessed hover:bg-recessed border border-app hover:border-app rounded-xl text-left transition-all cursor-pointer flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-bold text-app flex items-center gap-2">
                          <Terminal className="w-3.5 h-3.5 text-amber-400" />{" "}
                          Toggle JSON Inspector
                        </div>
                        <p className="text-[11px] text-muted-app mt-0.5">
                          Inspect raw localStorage payload in JSON format
                        </p>
                      </div>
                      <ChevronRight
                        className={`w-4 h-4 text-muted-app transition-transform ${showDebugState ? "rotate-90" : ""}`}
                      />
                    </button>


                  </div>

                  {/* Debug Console Display */}
                  {showDebugState && (
                    <div className="mt-4 p-4 bg-recessed rounded-xl border border-app">
                      <div className="flex items-center justify-between mb-2 pb-2 border-b border-app">
                        <span className="text-[11px] font-mono text-amber-400 font-bold flex items-center gap-1.5">
                          <Terminal className="w-3.5 h-3.5" /> localStorage Key:
                          seafarer_calc_data_v2
                        </span>
                        <button
                          onClick={() =>
                            navigator.clipboard.writeText(getRawData())
                          }
                          className="text-[10px] text-muted-app hover:text-app bg-surface px-2.5 py-1 rounded border border-app cursor-pointer"
                        >
                          Copy Raw JSON
                        </button>
                      </div>
                      <pre className="text-[10px] font-mono text-app overflow-x-auto max-h-60 p-3 bg-surface rounded-lg">
                        {getRawData()}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Shown until a Firebase administrator claim is verified */
              <div className="bg-surface border border-app rounded-2xl p-8 text-center space-y-4 max-w-lg mx-auto my-6 shadow-xl">
                <div className="w-16 h-16 rounded-2xl bg-[var(--app-light-accent)] border border-app text-[var(--app-link)] flex items-center justify-center mx-auto">
                  <ShieldAlert className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-app">
                    Access Restricted
                  </h3>
                  <p className="text-xs text-muted-app mt-1 leading-relaxed">
                    The Administration tab contains local storage diagnostics and a
                    raw data inspector. Access is restricted to{" "}
                    <code className="text-[var(--app-link)] font-mono bg-recessed px-1.5 py-0.5 rounded">
                      administrators
                    </code>
                    .
                  </p>
                </div>
                <div className="pt-2">
                  <button
                    onClick={onOpenCloudModal}
                    className="w-full bg-recessed hover:bg-recessed text-app font-bold py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2 text-xs cursor-pointer"
                  >
                    <Cloud className="w-4 h-4 text-amber-400" />
                    <span>Sign in with Google</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
