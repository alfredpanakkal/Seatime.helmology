import React, { Component, useState, useEffect, useRef, lazy, Suspense } from "react";
import {
  Anchor,
  Calendar,
  TrendingUp,
  Coins,
  Compass,
  Edit2,
  Info,
  User,
  BookOpen,
  Cloud,
  ChevronRight,
  MoreHorizontal,
} from "lucide-react";

import { Sailing, Profile, DocumentItem } from "./types";
import { computeAllFYData } from "./utils/calc";
import {
  safeGetLocalStorageItem,
  safeSetLocalStorageItem,
  safeRemoveLocalStorageItem,
} from "./utils/safeStorage.js";
import { auth, isFirebaseConfigured } from "./lib/firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { backupToCloud, restoreFromCloud } from "./lib/cloudSave";

// Core components loaded upfront
import Dashboard from "./components/Dashboard";
import SailingLog from "./components/SailingLog";
import NriStatus from "./components/NriStatus";
import Onboarding from "./components/Onboarding";
import CloudAuthModal from "./components/CloudAuthModal";

// Lazy-loaded heavy components
const FyOverview = lazy(() => import("./components/FyOverview"));
const SeatimeAnalytics = lazy(() => import("./components/SeatimeAnalytics"));
const TaxCalculator = lazy(() => import("./components/TaxCalculator"));
const About = lazy(() => import("./components/About"));
const VoyageModal = lazy(() => import("./components/VoyageModal"));
const ImportModal = lazy(() => import("./components/ImportModal"));
const ProfileModal = lazy(() => import("./components/ProfileModal"));

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", shortLabel: "Home", icon: Compass },
  { id: "log", label: "Sailing Log", shortLabel: "Log", icon: BookOpen },
  { id: "nri", label: "NRI Status", shortLabel: "NRI", icon: Anchor },
  { id: "fy", label: "FY Overview", shortLabel: "FY", icon: Calendar },
  {
    id: "sea",
    label: "Seatime Analytics",
    shortLabel: "Sea",
    icon: TrendingUp,
  },
  { id: "tax", label: "Tax Calculator", shortLabel: "Tax", icon: Coins },
  { id: "about", label: "About & Settings", shortLabel: "About", icon: Info },
] as const;

type PageId = (typeof NAV_ITEMS)[number]["id"];

const MOBILE_PRIMARY_NAV_IDS = [
  "dashboard",
  "log",
  "nri",
  "sea",
] as const;

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ComponentErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: any) {
    console.error("View rendering error:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[300px] p-8 text-center text-muted-app">
          <p className="text-sm font-semibold text-[var(--app-primary)] mb-2">
            Failed to load view module
          </p>
          <button
            onClick={() => {
              this.setState({ hasError: false });
              window.location.reload();
            }}
            className="px-4 py-2 bg-recessed border border-app text-app text-xs font-bold rounded-[var(--app-control-radius)] cursor-pointer"
          >
            Reload App
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const ViewLoader = () => (
  <div className="flex flex-col items-center justify-center min-h-[300px] p-8 text-center text-muted-app">
    <div className="w-8 h-8 border-2 border-[var(--app-primary)] border-t-transparent rounded-full animate-spin mb-3"></div>
    <span className="text-xs font-medium text-muted-app">
      Loading module...
    </span>
  </div>
);

const STORAGE_KEY = "seafarer_calc_data_v2";
const FONT_SCALE_KEY = "seafarer_font_scale";
const EXCH_RATE_KEY = "seafarer_usd_inr_rate";
const THEME_PRESET_KEY = "seafarer_theme_preset";
const ACCESS_MODE_KEY = "seatime_access_mode";
const LOCAL_UPDATED_AT_KEY = "seafarer_local_updated_at";
const CLOUD_LAST_BACKUP_KEY = "seafarer_cloud_last_backup_at";
const UI_MODE_KEY = "seatime_ui_mode";
const SIMPLE_NAV_IDS = ["dashboard", "log"] as const;

export default function App() {
  // Navigation State
  const [currentPage, setCurrentPage] = useState<PageId>("dashboard");
  const [uiMode, setUiMode] = useState<"simple" | "advanced">(() =>
    safeGetLocalStorageItem(UI_MODE_KEY) === "advanced" ? "advanced" : "simple",
  );
  const isAdvancedMode = uiMode === "advanced";
  const handleUiModeChange = (mode: "simple" | "advanced") => {
    setUiMode(mode);
    safeSetLocalStorageItem(UI_MODE_KEY, mode);
    if (mode === "simple" && !SIMPLE_NAV_IDS.includes(currentPage as (typeof SIMPLE_NAV_IDS)[number])) {
      setCurrentPage("dashboard");
    }
  };
  const [isMobileMoreOpen, setIsMobileMoreOpen] = useState(false);
  const mobileMoreButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setIsMobileMoreOpen(false);
  }, [currentPage]);

  // App Settings
  const [fontScale, setFontScale] = useState<number>(() => {
    const saved = Number(safeGetLocalStorageItem(FONT_SCALE_KEY));
    return [90, 100, 110].includes(saved) ? saved : 100;
  });
  const [usdInrRate, setUsdInrRate] = useState<number>(() => {
    const saved = safeGetLocalStorageItem(EXCH_RATE_KEY);
    return saved ? parseFloat(saved) : 84;
  });
  const [themePreset, setThemePreset] = useState<string>(() => {
    const saved = safeGetLocalStorageItem(THEME_PRESET_KEY);
    return saved === "dark-night" || saved === "slate-green" || saved === "system"
      ? saved
      : "system";
  });
  const fontFamily = "font-inter";

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const updateTheme = () => {
      root.setAttribute("data-theme", themePreset);
      const isDark = themePreset === "dark-night" || (themePreset === "system" && media.matches);
      document.querySelector('meta[name="theme-color"]')?.setAttribute(
        "content",
        isDark ? "#0E1210" : "#FAFAF7",
      );
    };
    updateTheme();
    media.addEventListener("change", updateTheme);
    return () => media.removeEventListener("change", updateTheme);
  }, [themePreset]);

  useEffect(() => {
    document.documentElement.style.setProperty(
      "--app-font-scale",
      String(fontScale / 100),
    );
  }, [fontScale]);

  // Seafarer profiles & sailings state
  const [profiles, setProfiles] = useState<Profile[]>([
    {
      id: 1,
      name: "Guest Seafarer",
      rank: "Not set",
      vessel: "Not set",
    },
  ]);
  const [activeProfileId, setActiveProfileId] = useState<number>(1);
  const [sailings, setSailings] = useState<Sailing[]>([]);
  const [sailingIdCounter, setSailingIdCounter] = useState<number>(0);

  // Maritime Document Vault State
  const [documents, setDocuments] = useState<DocumentItem[]>(() => {
    const saved = safeGetLocalStorageItem("seafarer_vault_documents");
    if (!saved) return [];

    try {
      return JSON.parse(saved) as DocumentItem[];
    } catch (error) {
      console.warn("Unable to read saved document vault data", error);
      return [];
    }
  });

  // Sync documents to localStorage whenever updated
  useEffect(() => {
    try {
      localStorage.setItem("seafarer_vault_documents", JSON.stringify(documents));
    } catch (e) {
      console.warn("Error saving documents to localStorage", e);
    }
  }, [documents]);

  const handleAddDocument = (newDoc: Omit<DocumentItem, "id" | "profileId">) => {
    const item: DocumentItem = {
      ...newDoc,
      id: Date.now(),
      profileId: activeProfileId,
    };
    safeSetLocalStorageItem(LOCAL_UPDATED_AT_KEY, new Date().toISOString());
    setDocuments((prev) => [item, ...prev]);
  };

  const handleDeleteDocument = (id: number) => {
    safeSetLocalStorageItem(LOCAL_UPDATED_AT_KEY, new Date().toISOString());
    setDocuments((prev) => prev.filter((d) => d.id !== id));
  };

  const handleUpdateDocument = (updatedDoc: DocumentItem) => {
    safeSetLocalStorageItem(LOCAL_UPDATED_AT_KEY, new Date().toISOString());
    setDocuments((prev) => prev.map((d) => (d.id === updatedDoc.id ? updatedDoc : d)));
  };

  const handleUpdateUsdInrRate = (rate: number) => {
    setUsdInrRate(rate);
    if (!safeSetLocalStorageItem(EXCH_RATE_KEY, rate.toString())) {
      showToast("Exchange rate updated for this session but could not be saved.", "warning");
    } else {
      safeSetLocalStorageItem(LOCAL_UPDATED_AT_KEY, new Date().toISOString());
    }
  };

  const handleSetFontScale = (scale: number) => {
    const safeScale = [90, 100, 110].includes(scale) ? scale : 100;
    setFontScale(safeScale);
    if (!safeSetLocalStorageItem(FONT_SCALE_KEY, safeScale.toString())) {
      showToast("Font size updated for this session but could not be saved.", "warning");
    } else {
      safeSetLocalStorageItem(LOCAL_UPDATED_AT_KEY, new Date().toISOString());
    }
  };

  const handleUpdateThemePreset = (theme: string) => {
    if (!["system", "slate-green", "dark-night"].includes(theme)) return;
    setThemePreset(theme);
    const saved = safeSetLocalStorageItem(THEME_PRESET_KEY, theme);
    if (saved) safeSetLocalStorageItem(LOCAL_UPDATED_AT_KEY, new Date().toISOString());
    showToast(
      saved
        ? `Theme updated: ${theme === "system" ? "system" : theme.replace("-", " ")}`
        : "Theme updated for this session but could not be saved.",
      saved ? "success" : "warning",
    );
  };

  const handleConnectGoogle = (email: string, name: string) => {
    setCloudAccount({ email, name, connectedAt: new Date().toISOString() });
    safeSetLocalStorageItem(ACCESS_MODE_KEY, "online");
    showToast(`Account connected: ${email}`);
  };

  const handleContinueOffline = () => {
    safeSetLocalStorageItem(ACCESS_MODE_KEY, "offline");
    setIsCloudModalOpen(false);
  };

  const handleDisconnectGoogle = async () => {
    try {
      await signOut(auth);
      setCloudAccount(null);
      safeRemoveLocalStorageItem("seafarer_cloud_account");
      safeSetLocalStorageItem(ACCESS_MODE_KEY, "offline");
      showToast("Signed out successfully", "warning");
    } catch (error) {
      console.error("Google sign-out failed", error);
      showToast("Unable to disconnect Google account", "warning");
    }
  };

  // Firebase account state
  const [cloudAccount, setCloudAccount] = useState<{
    email: string;
    name: string;
    avatarUrl?: string;
    connectedAt: string;
  } | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) return;

    return onAuthStateChanged(
      auth,
      (user) => {
        if (!user) {
          setCloudAccount(null);
          safeRemoveLocalStorageItem("seafarer_cloud_account");
          return;
        }

        const accountIdentifier = user.email || user.phoneNumber || "Authenticated account";
        setCloudAccount({
          email: accountIdentifier,
          name: user.displayName || user.email?.split("@")[0] || user.phoneNumber || "Seafarer",
          connectedAt: new Date().toISOString(),
        });
      },
      (error) => {
        console.error("Firebase authentication state failed:", error);
        setCloudAccount(null);
      },
    );
  }, []);

  // Profile switcher dropdown state
  // removed

  // Onboarding State (Optional manual profile setup modal)
  const [isOnboardingOpen, setIsOnboardingOpen] = useState<boolean>(false);

  // Modals
  const [isVoyageModalOpen, setIsVoyageModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isCloudModalOpen, setIsCloudModalOpen] = useState(() => {
    const savedMode = safeGetLocalStorageItem(ACCESS_MODE_KEY);
    return savedMode !== "offline" && savedMode !== "online";
  });
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [editingSailingId, setEditingSailingId] = useState<number | null>(null);

  // Load locally saved profiles and voyages. Firebase is used only for optional Google Authentication.
  useEffect(() => {
    const rawData = safeGetLocalStorageItem(STORAGE_KEY);
    if (!rawData) return;

    try {
      const parsed = JSON.parse(rawData);
      if (parsed.profiles) setProfiles(parsed.profiles);
      if (parsed.activeProfileId) setActiveProfileId(parsed.activeProfileId);

      const activeProfile = parsed.profiles?.find(
        (profile: Profile) => profile.id === parsed.activeProfileId,
      );
      if (activeProfile) {
        setSailings(activeProfile.sailings || []);
        setSailingIdCounter(activeProfile.sailingIdCounter || 0);
      }
    } catch (error) {
      console.error("Failed to parse active state from local storage", error);
    }
  }, []);

  // 2. Synchronize Unified Data to LocalStorage
  const syncToStorage = (
    updatedProfiles: Profile[],
    activeId: number,
    currentSailings: Sailing[],
    currentCounter: number,
  ) => {
    const serializedProfiles = updatedProfiles.map((p) => {
      if (p.id === activeId) {
        return {
          ...p,
          sailings: currentSailings,
          sailingIdCounter: currentCounter,
        };
      }
      return p;
    });

    const rootState = {
      profiles: serializedProfiles,
      activeProfileId: activeId,
      lastUpdated: new Date().toISOString(),
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rootState));
      safeSetLocalStorageItem(LOCAL_UPDATED_AT_KEY, rootState.lastUpdated);
    } catch (e) {
      showToast("⚠️ Storage limit exceeded. Clear old logs.", "warning");
      console.warn("QuotaLimitExceeded during sync", e);
    }
  };

  // Profile Selector updates
  const handleUpdateProfile = (field: keyof Profile, value: string) => {
    const updated = profiles.map((p) => {
      if (p.id === activeProfileId) {
        return { ...p, [field]: value };
      }
      return p;
    });
    setProfiles(updated);
    syncToStorage(updated, activeProfileId, sailings, sailingIdCounter);
  };

  const handleSaveProfile = (id: number, data: Omit<Profile, "id">) => {
    const updated = profiles.map((p) => {
      if (p.id === id) {
        return { ...p, ...data };
      }
      return p;
    });
    setProfiles(updated);
    syncToStorage(updated, activeProfileId, sailings, sailingIdCounter);
    setIsProfileModalOpen(false);
    showToast("Profile updated successfully");
  };

  const handleDeleteProfile = (id: number) => {
    if (profiles.length <= 1) {
      showToast("Cannot delete the last remaining profile.", "warning");
      return;
    }
    const updated = profiles.filter((p) => p.id !== id);
    setProfiles(updated);

    let newActiveId = activeProfileId;
    let newSailings = sailings;
    let newCounter = sailingIdCounter;

    if (activeProfileId === id) {
      newActiveId = updated[0].id;
      const matchedProfile = updated[0];
      newSailings = (matchedProfile as any).sailings || [];
      newCounter = (matchedProfile as any).sailingIdCounter || 0;
      setSailings(newSailings);
      setSailingIdCounter(newCounter);
      setActiveProfileId(newActiveId);
    }

    syncToStorage(updated, newActiveId, newSailings, newCounter);
    setIsProfileModalOpen(false);
    showToast("Profile deleted successfully");
  };

  const handleCompleteOnboarding = (data: {
    name: string;
    rank: string;
    vessel: string;
    dob: string;
    userType: "seafarer" | "nri";
  }) => {
    const updated = profiles.map((p) => {
      if (p.id === activeProfileId) {
        return {
          ...p,
          name: data.name,
          rank: data.rank,
          vessel: data.vessel,
          dob: data.dob,
          userType: data.userType,
        };
      }
      return p;
    });
    setProfiles(updated);
    syncToStorage(updated, activeProfileId, sailings, sailingIdCounter);
    const saved = safeSetLocalStorageItem("seafarer_onboarded", "true");
    setIsOnboardingOpen(false);
    showToast(
      saved
        ? "Profile configured successfully! Welcome aboard."
        : "Profile configured for this session, but browser storage is unavailable.",
      saved ? "success" : "warning",
    );
  };

  const handleSwitchProfile = (id: number) => {
    setActiveProfileId(id);

    // Fetch corresponding profile's records
    const matchedProfile = profiles.find((p) => p.id === id);
    if (matchedProfile) {
      const activeSailings = (matchedProfile as any).sailings || [];
      const activeCounter = (matchedProfile as any).sailingIdCounter || 0;
      setSailings(activeSailings);
      setSailingIdCounter(activeCounter);
      syncToStorage(profiles, id, activeSailings, activeCounter);
      showToast(`Switched to profile: ${matchedProfile.name}`);
    }
  };

  const handleAddNewProfile = () => {
    const nextId = Math.max(...profiles.map((p) => p.id), 0) + 1;
    const newProf: Profile = {
      id: nextId,
      name: `Seafarer ${nextId}`,
      rank: "Not set",
      vessel: "Not set",
    };
    const updated = [...profiles, newProf];
    setProfiles(updated);

    // Switch to new profile immediately
    setActiveProfileId(nextId);
    setSailings([]);
    setSailingIdCounter(0);
    syncToStorage(updated, nextId, [], 0);
    showToast(`Switched to profile: ${newProf.name}`);
  };

  // Voyage CRUD actions
  const handleSaveVoyage = (data: {
    dep: string;
    arr: string;
    vessel: string;
    rank: string;
    portType: "indian" | "foreign";
    monthlySalary?: number;
    usdRate?: number;
  }) => {
    let nextSailings = [...sailings];
    let nextCounter = sailingIdCounter;

    if (editingSailingId) {
      nextSailings = sailings.map((s) => {
        if (s.id === editingSailingId) {
          return {
            ...s,
            ...data,
          };
        }
        return s;
      });
      showToast("Voyage updated successfully");
    } else {
      nextCounter = sailingIdCounter + 1;
      const newVoyage: Sailing = {
        id: nextCounter,
        profileId: activeProfileId,
        ...data,
      };
      nextSailings.push(newVoyage);
      setSailingIdCounter(nextCounter);
      showToast("Voyage logged successfully");
    }

    setSailings(nextSailings);
    syncToStorage(profiles, activeProfileId, nextSailings, nextCounter);
    setIsVoyageModalOpen(false);
    setEditingSailingId(null);
  };

  const handleDeleteVoyage = (id: number) => {
    if (!window.confirm("Are you sure you want to delete this voyage entry?"))
      return;
    const nextSailings = sailings.filter((s) => s.id !== id);
    setSailings(nextSailings);
    syncToStorage(profiles, activeProfileId, nextSailings, sailingIdCounter);
    showToast("Voyage deleted", "warning");
  };

  const handleClearAllVoyages = () => {
    if (!window.confirm("Delete all sailing entries? This cannot be undone."))
      return;
    setSailings([]);
    setSailingIdCounter(0);
    syncToStorage(profiles, activeProfileId, [], 0);
    showToast("All voyage logs wiped", "warning");
  };

  // Data Imports / Restorations
  const handleImportBackup = (jsonStr: string) => {
    try {
      const parsed = JSON.parse(jsonStr);
      if (parsed.profiles && Array.isArray(parsed.profiles)) {
        const nextActiveId = parsed.activeProfileId ?? parsed.profiles[0]?.id;
        const activeProf = parsed.profiles.find(
          (profile: Profile) => profile.id === nextActiveId,
        );
        setProfiles(parsed.profiles);
        if (nextActiveId !== undefined) setActiveProfileId(nextActiveId);
        if (activeProf) {
          setSailings(activeProf.sailings || []);
          setSailingIdCounter(activeProf.sailingIdCounter || 0);
        }

        if (Array.isArray(parsed.documents)) {
          setDocuments(parsed.documents);
          safeSetLocalStorageItem("seafarer_vault_documents", JSON.stringify(parsed.documents));
        }

        if (parsed.settings && typeof parsed.settings === "object") {
          const settings = parsed.settings;
          if ([90, 100, 110].includes(settings.fontScale)) {
            setFontScale(settings.fontScale);
            safeSetLocalStorageItem(FONT_SCALE_KEY, String(settings.fontScale));
          }
          if (Number.isFinite(settings.usdInrRate) && settings.usdInrRate > 0) {
            setUsdInrRate(settings.usdInrRate);
            safeSetLocalStorageItem(EXCH_RATE_KEY, String(settings.usdInrRate));
          }
          if (["system", "dark-night", "slate-green"].includes(settings.themePreset)) {
            setThemePreset(settings.themePreset);
            safeSetLocalStorageItem(THEME_PRESET_KEY, settings.themePreset);
          }
        }

        const coreData = {
          profiles: parsed.profiles,
          activeProfileId: nextActiveId,
          lastUpdated: parsed.lastUpdated || new Date().toISOString(),
        };
        const saved = safeSetLocalStorageItem(STORAGE_KEY, JSON.stringify(coreData));
        if (saved) safeSetLocalStorageItem(LOCAL_UPDATED_AT_KEY, coreData.lastUpdated);
        showToast(
          saved
            ? "Backup restored on this device"
            : "Backup restored in memory, but browser storage is unavailable.",
          saved ? "success" : "warning",
        );
        safeSetLocalStorageItem(ACCESS_MODE_KEY, "offline");
        setIsImportModalOpen(false);
      } else if (parsed.sailings && Array.isArray(parsed.sailings)) {
        setSailings(parsed.sailings);
        setSailingIdCounter(parsed.sailingIdCounter || 0);
        syncToStorage(profiles, activeProfileId, parsed.sailings, parsed.sailingIdCounter || 0);
        showToast("Backup restored successfully");
        safeSetLocalStorageItem(ACCESS_MODE_KEY, "offline");
        setIsImportModalOpen(false);
      } else {
        alert("Format error: Backup does not match valid JSON specifications.");
      }
    } catch {
      alert("Failed to parse backup file. Check that it is a valid HELM.SEATIME JSON export.");
    }
  };

  // Calculations sync
  const activeProfile =
    profiles.find((p) => p.id === activeProfileId) || profiles[0];
  const computedFYData = computeAllFYData(sailings);
  const visibleNavItems = isAdvancedMode
    ? NAV_ITEMS
    : NAV_ITEMS.filter((item) =>
        SIMPLE_NAV_IDS.includes(item.id as (typeof SIMPLE_NAV_IDS)[number]),
      );
  const mobilePrimaryItems = visibleNavItems.filter((item) =>
    MOBILE_PRIMARY_NAV_IDS.includes(
      item.id as (typeof MOBILE_PRIMARY_NAV_IDS)[number],
    ),
  );
  const mobileMoreItems = visibleNavItems.filter(
    (item) =>
      !MOBILE_PRIMARY_NAV_IDS.includes(
        item.id as (typeof MOBILE_PRIMARY_NAV_IDS)[number],
      ),
  );
  const isMorePageActive = mobileMoreItems.some(
    (item) => item.id === currentPage,
  );

  // Build the same persisted data shape for JSON export and cloud backup.
  const buildLocalBackupData = () => {
    const rawData = safeGetLocalStorageItem(STORAGE_KEY);
    let savedProfiles: { profiles: Profile[]; activeProfileId: number } = { profiles, activeProfileId };
    let storedLastUpdated: string | null = null;
    if (rawData) {
      try {
        const parsed = JSON.parse(rawData);
        if (Array.isArray(parsed.profiles)) {
          savedProfiles = { profiles: parsed.profiles, activeProfileId: parsed.activeProfileId ?? activeProfileId };
          storedLastUpdated = typeof parsed.lastUpdated === "string" ? parsed.lastUpdated : null;
        }
      } catch {
        // Use current in-memory state if stored JSON is malformed.
      }
    }
    const localUpdatedAt =
      safeGetLocalStorageItem(LOCAL_UPDATED_AT_KEY) ||
      storedLastUpdated ||
      new Date().toISOString();
    const serializedProfiles = savedProfiles.profiles.map((profile) =>
      profile.id === savedProfiles.activeProfileId
        ? { ...profile, sailings, sailingIdCounter }
        : profile,
    );
    return {
      profiles: serializedProfiles,
      activeProfileId: savedProfiles.activeProfileId,
      documents,
      settings: { fontScale, usdInrRate, themePreset: themePreset as "system" | "dark-night" | "slate-green" },
      lastUpdated: localUpdatedAt,
    };
  };

  // Backup file export
  const handleExportJSON = () => {
    const backup = buildLocalBackupData();
    const dataStr = JSON.stringify(backup, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `seafarer-calc-backup-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("📋 JSON backup downloaded successfully");
  };

  const [isCloudSaveBusy, setIsCloudSaveBusy] = useState(false);
  const [lastCloudBackupAt, setLastCloudBackupAt] = useState<string | null>(() =>
    safeGetLocalStorageItem(CLOUD_LAST_BACKUP_KEY),
  );

  const handleBackupToCloud = async () => {
    setIsCloudSaveBusy(true);
    try {
      const data = buildLocalBackupData();
      const localUpdatedAt = data.lastUpdated;
      const backupAt = await backupToCloud(data, localUpdatedAt);
      setLastCloudBackupAt(backupAt);
      safeSetLocalStorageItem(CLOUD_LAST_BACKUP_KEY, backupAt);
      showToast("Cloud backup completed successfully");
    } catch (error) {
      console.error("Cloud backup failed:", error);
      showToast(error instanceof Error ? error.message : "Cloud backup failed. Local data is unchanged.", "warning");
    } finally {
      setIsCloudSaveBusy(false);
    }
  };

  const handleRestoreFromCloud = async () => {
    setIsCloudSaveBusy(true);
    try {
      const preview = await restoreFromCloud((cloud) => {
        const local = buildLocalBackupData();
        const localVoyageCount = local.profiles.reduce((count, profile) =>
          count + (Array.isArray((profile as any).sailings) ? (profile as any).sailings.length : 0), 0);
        const formatTime = (value: string) => new Date(value).toLocaleString();
        return window.confirm(
          "Replace local data? This replaces all profiles, voyages, documents and saved settings on this device.\n\n" +
          `Local: ${local.profiles.length} profiles, ${localVoyageCount} voyages, ${local.documents.length} documents\n` +
          `Local last changed: ${formatTime(local.lastUpdated)}\n\n` +
          `Cloud: ${cloud.profileCount} profiles, ${cloud.voyageCount} voyages, ${cloud.documentCount} documents\n` +
          `Last cloud backup: ${formatTime(cloud.lastBackupAt)}\n\n` +
          "Continue with replacement?",
        );
      });

      if (!preview) {
        showToast("No cloud backup was found for this account.", "warning");
      } else if (!preview.restored) {
        showToast("Cloud restore cancelled. Local data was not changed.", "warning");
      } else {
        const activeProfile = preview.data.profiles.find(
          (profile) => (profile as any).id === preview.data.activeProfileId,
        ) as any;
        setProfiles(preview.data.profiles as Profile[]);
        setActiveProfileId(preview.data.activeProfileId);
        setSailings(Array.isArray(activeProfile?.sailings) ? activeProfile.sailings : []);
        setSailingIdCounter(Number(activeProfile?.sailingIdCounter) || 0);
        setDocuments(preview.data.documents as DocumentItem[]);
        setFontScale(preview.data.settings.fontScale);
        setUsdInrRate(preview.data.settings.usdInrRate);
        setThemePreset(preview.data.settings.themePreset);
        setLastCloudBackupAt(preview.lastBackupAt);
        safeSetLocalStorageItem(CLOUD_LAST_BACKUP_KEY, preview.lastBackupAt);
        showToast("Cloud backup restored successfully");
      }
    } catch (error) {
      console.error("Cloud restore failed:", error);
      showToast(error instanceof Error ? error.message : "Cloud restore failed. Local data was not changed.", "warning");
    } finally {
      setIsCloudSaveBusy(false);
    }
  };

  const handleExportCSV = () => {
    if (sailings.length === 0) {
      showToast("No voyages logged to export", "warning");
      return;
    }
    const headers = [
      "Vessel",
      "Rank",
      "Sign On / Departure",
      "Sign Off / Arrival",
      "Port Type",
      "Monthly Salary (USD)",
      "USD Rate",
    ];
    const rows = sailings.map((s) => [
      s.vessel || "",
      s.rank || "",
      s.dep || "",
      s.arr || "",
      s.portType === "indian" ? "Indian Port (CDC)" : "Foreign Port (Passport)",
      s.monthlySalary || "",
      s.usdRate || "",
    ]);

    const csvContent = [headers, ...rows]
      .map((row) =>
        row.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(","),
      )
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `seafarer-voyages-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("📊 CSV spreadsheet downloaded successfully");
  };

  return (
    <div
      className={`flex min-h-screen ${fontFamily} select-none antialiased transition-colors bg-surface text-app`}
      style={{ backgroundColor: "var(--app-bg)", color: "var(--app-text)" }}
    >
      {/* Toast notifications */}
      <div
        id="toast-container"
        className="fixed top-4 right-4 z-[999] pointer-events-none"
      ></div>

      {/* ═══════════════════════════════════════════
           SIDEBAR (Tablet & Desktop)
           ═══════════════════════════════════════════ */}
      <aside
        className="hidden md:flex flex-col md:w-20 lg:w-64 py-6 fixed inset-y-0 left-0 z-50 border-r border-app bg-surface transition-all duration-300"
      >
        <div
          className="flex items-center md:justify-center lg:justify-start gap-3 px-0 lg:px-6 pb-6 border-b border-app mb-6"
        >
          <svg className="h-6 w-auto shrink-0 block text-app" viewBox="0 0 1008.0 711.3" fill="currentColor" aria-hidden="true" focusable="false"><path d="M390.5 5.0L390.5 9.5L380.5 10.7C324.7 17.6 292.3 45.3 280.9 96.0C277.6 111.0 276.9 135.1 277.2 228.5L277.5 317.5L365.7 317.8L453.9 318.0L454.2 347.8C454.4 364.1 454.4 381.2 454.2 385.7L453.8 394.0L365.5 394.0L277.2 394.0L277.1 476.7C277.0 525.5 277.4 565.9 278.0 575.0C280.8 615.4 292.8 647.9 312.7 669.1C329.2 686.6 355.9 698.7 382.9 700.9L390.5 701.5L390.8 706.2L391.1 711.0L198.8 711.2C93.0 711.4 5.0 711.3 3.3 711.1C0.1 710.8 0.0 710.6 0.0 706.5C0.0 701.9 0.9 701.0 6.1 701.0C11.1 701.0 28.1 696.9 35.5 694.0C43.6 690.8 53.3 685.4 60.0 680.5C80.4 665.5 93.4 636.9 99.2 594.0C101.1 579.8 101.1 119.9 99.2 105.6C93.0 60.0 69.2 29.0 30.3 16.0C23.1 13.6 5.5 10.0 0.8 10.0C0.3 10.0 0.0 7.7 0.0 5.0L0.0 0.0L195.3 0.2L390.5 0.5L390.5 5.0ZM1008.0 4.8L1008.0 9.7L998.2 11.3C966.6 16.5 939.9 31.9 925.0 53.5C915.8 66.8 909.0 87.6 907.0 108.4C905.7 122.5 905.7 561.0 907.0 579.3C908.9 604.9 914.0 625.1 923.5 644.0C929.4 655.9 934.2 662.6 942.8 671.3C957.7 686.5 981.4 698.3 1001.9 700.6L1008.0 701.3L1008.0 706.1L1008.0 710.9L997.3 711.2C991.3 711.4 903.3 711.4 801.7 711.2L616.9 711.0L617.2 706.2L617.5 701.5L625.5 700.8C650.6 698.5 676.1 686.9 692.6 670.4C704.3 658.6 713.6 642.4 719.9 623.0C727.9 598.0 728.2 594.5 728.9 502.6L729.5 422.7L758.0 404.9C773.7 395.0 797.6 380.2 811.2 371.8C824.8 363.4 835.9 356.3 836.0 356.0C836.0 355.7 827.6 350.4 817.3 344.1C797.2 331.9 788.5 326.5 752.3 304.0L729.2 289.5L728.7 201.5C728.3 104.5 728.2 103.0 721.8 83.0C708.6 41.6 675.5 16.3 627.6 10.9L617.0 9.7L617.0 5.5C617.0 3.2 617.3 1.0 617.7 0.7C618.0 0.3 706.0 0.0 813.2 0.0L1008.0 0.0L1008.0 4.8ZM476.2 202.9C478.0 203.9 486.7 208.7 495.5 213.5C525.2 229.8 608.3 276.0 676.5 314.0C693.6 323.5 717.6 336.8 729.8 343.6C749.4 354.3 751.9 356.0 750.2 356.9C749.1 357.5 747.5 357.8 746.8 357.7C746.1 357.5 745.9 357.5 746.3 357.8C747.4 358.4 745.3 359.7 733.0 366.5C727.2 369.7 714.0 377.1 703.5 383.0C693.1 388.9 669.9 402.0 652.0 412.1C634.1 422.1 599.7 441.6 575.5 455.3C551.3 469.0 522.5 485.3 511.5 491.5C500.5 497.7 485.7 506.1 478.5 510.2C471.4 514.4 465.4 517.6 465.2 517.5C464.9 517.2 470.7 503.1 505.7 419.5C511.5 405.7 519.7 385.9 524.0 375.4L531.8 356.3L524.0 335.9C516.1 314.9 477.8 215.6 474.1 206.2C473.0 203.4 472.2 201.0 472.5 201.0C472.7 201.0 474.4 201.8 476.2 202.9Z"/></svg>
          <span
            className="font-semibold tracking-wide leading-none text-base hidden lg:block text-app"
            style={{ fontFamily: "Cinzel, serif" }}
          >
            HELM.SEATIME
          </span>
        </div>

        {/* Navigation Section */}
        <nav
          aria-label="Main navigation"
          className="flex-1 px-3 lg:px-4 space-y-1.5 overflow-x-hidden"
        >
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentPage(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`w-full min-h-11 flex items-center md:justify-center lg:justify-start gap-3 px-3 lg:px-4 py-2.5 rounded-xl font-medium text-xs tracking-wide transition-all border-none text-left cursor-pointer ${
                  isActive
                    ? "bg-recessed text-app lg:border-l-4 lg:border-l-[var(--app-primary)] lg:pl-3.5 font-bold"
                    : "text-muted-app hover:bg-recessed hover:text-app"
                }`}
                title={item.label}
                aria-label={item.label}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 ${isActive ? "text-[var(--app-primary)]" : "text-muted-app"}`}
                />
                <span className="hidden lg:block truncate">{item.label}</span>
              </button>
            );
          })}

          {/* Google Account Status Button */}
          <button
            onClick={() => setIsCloudModalOpen(true)}
            className="w-full min-h-11 flex items-center md:justify-center lg:justify-between px-3 lg:px-4 py-2.5 rounded-xl font-medium text-xs tracking-wide transition-all border border-app bg-recessed hover:border-app text-app mt-2 cursor-pointer"
            title={cloudAccount ? "Google Account" : "Device Storage"}
            aria-label={cloudAccount ? "Open Google account settings" : "Open device storage settings"}
          >
            <div className="flex items-center gap-2.5">
              <Cloud
                className={`w-5 h-5 shrink-0 ${cloudAccount ? "text-[var(--app-secondary)]" : "text-muted-app"}`}
              />
              <span className="hidden lg:block truncate">
                {cloudAccount ? "Google Account" : "Device Storage"}
              </span>
            </div>
            <span
              className="hidden lg:block text-[10px] px-1.5 py-0.5 rounded border border-app bg-surface text-muted-app"
            >
              {cloudAccount ? "Google" : "Local"}
            </span>
          </button>
        </nav>

        {/* Sidebar Footer - Profile Info (Links to About/Settings) */}
        <div
          className="px-2 lg:px-4 border-t border-app pt-5 mt-auto relative"
        >
          <button
            onClick={() => setCurrentPage("about")}
            className="w-full min-h-11 flex items-center md:justify-center lg:justify-start gap-3 px-2 lg:px-3 py-2 border border-app bg-recessed hover:bg-surface text-app rounded-xl transition-all cursor-pointer text-left font-sans select-none"
            title={activeProfile.name || "Seafarer"}
            aria-label={`Profile and settings for ${activeProfile.name || "Seafarer"}`}
          >
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-surface border border-app"
            >
              <User
                className="w-4 h-4 text-muted-app"
              />
            </div>
            <div className="hidden lg:block min-w-0 flex-1">
              <div
                className="text-xs font-bold truncate text-app"
              >
                {activeProfile.name || "Seafarer"}
              </div>
              <div className="text-[10px] text-muted-app truncate">
                {activeProfile.rank || "Officer"}
              </div>
            </div>
            <span className="hidden lg:block text-muted-app text-xs shrink-0">
              <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      </aside>

      {/* ═══════════════════════════════════════════
           MAIN SECTION VIEWPORT
           ═══════════════════════════════════════════ */}
      <main className="flex-grow md:pl-20 lg:pl-64 min-h-screen relative flex flex-col justify-start pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-8 w-full max-w-full overflow-x-hidden transition-all duration-300">
        {/* Mobile Sticky Top Navigation Header */}
        <header
          className="md:hidden sticky top-0 z-40 min-h-14 backdrop-blur-md px-4 py-2.5 flex items-center justify-between transition-colors border-b border-app bg-surface/95 text-app"
        >
          <div className="flex items-center gap-2.5">
            <svg className="h-6 w-auto shrink-0 block text-app" viewBox="0 0 1008.0 711.3" fill="currentColor" aria-hidden="true" focusable="false"><path d="M390.5 5.0L390.5 9.5L380.5 10.7C324.7 17.6 292.3 45.3 280.9 96.0C277.6 111.0 276.9 135.1 277.2 228.5L277.5 317.5L365.7 317.8L453.9 318.0L454.2 347.8C454.4 364.1 454.4 381.2 454.2 385.7L453.8 394.0L365.5 394.0L277.2 394.0L277.1 476.7C277.0 525.5 277.4 565.9 278.0 575.0C280.8 615.4 292.8 647.9 312.7 669.1C329.2 686.6 355.9 698.7 382.9 700.9L390.5 701.5L390.8 706.2L391.1 711.0L198.8 711.2C93.0 711.4 5.0 711.3 3.3 711.1C0.1 710.8 0.0 710.6 0.0 706.5C0.0 701.9 0.9 701.0 6.1 701.0C11.1 701.0 28.1 696.9 35.5 694.0C43.6 690.8 53.3 685.4 60.0 680.5C80.4 665.5 93.4 636.9 99.2 594.0C101.1 579.8 101.1 119.9 99.2 105.6C93.0 60.0 69.2 29.0 30.3 16.0C23.1 13.6 5.5 10.0 0.8 10.0C0.3 10.0 0.0 7.7 0.0 5.0L0.0 0.0L195.3 0.2L390.5 0.5L390.5 5.0ZM1008.0 4.8L1008.0 9.7L998.2 11.3C966.6 16.5 939.9 31.9 925.0 53.5C915.8 66.8 909.0 87.6 907.0 108.4C905.7 122.5 905.7 561.0 907.0 579.3C908.9 604.9 914.0 625.1 923.5 644.0C929.4 655.9 934.2 662.6 942.8 671.3C957.7 686.5 981.4 698.3 1001.9 700.6L1008.0 701.3L1008.0 706.1L1008.0 710.9L997.3 711.2C991.3 711.4 903.3 711.4 801.7 711.2L616.9 711.0L617.2 706.2L617.5 701.5L625.5 700.8C650.6 698.5 676.1 686.9 692.6 670.4C704.3 658.6 713.6 642.4 719.9 623.0C727.9 598.0 728.2 594.5 728.9 502.6L729.5 422.7L758.0 404.9C773.7 395.0 797.6 380.2 811.2 371.8C824.8 363.4 835.9 356.3 836.0 356.0C836.0 355.7 827.6 350.4 817.3 344.1C797.2 331.9 788.5 326.5 752.3 304.0L729.2 289.5L728.7 201.5C728.3 104.5 728.2 103.0 721.8 83.0C708.6 41.6 675.5 16.3 627.6 10.9L617.0 9.7L617.0 5.5C617.0 3.2 617.3 1.0 617.7 0.7C618.0 0.3 706.0 0.0 813.2 0.0L1008.0 0.0L1008.0 4.8ZM476.2 202.9C478.0 203.9 486.7 208.7 495.5 213.5C525.2 229.8 608.3 276.0 676.5 314.0C693.6 323.5 717.6 336.8 729.8 343.6C749.4 354.3 751.9 356.0 750.2 356.9C749.1 357.5 747.5 357.8 746.8 357.7C746.1 357.5 745.9 357.5 746.3 357.8C747.4 358.4 745.3 359.7 733.0 366.5C727.2 369.7 714.0 377.1 703.5 383.0C693.1 388.9 669.9 402.0 652.0 412.1C634.1 422.1 599.7 441.6 575.5 455.3C551.3 469.0 522.5 485.3 511.5 491.5C500.5 497.7 485.7 506.1 478.5 510.2C471.4 514.4 465.4 517.6 465.2 517.5C464.9 517.2 470.7 503.1 505.7 419.5C511.5 405.7 519.7 385.9 524.0 375.4L531.8 356.3L524.0 335.9C516.1 314.9 477.8 215.6 474.1 206.2C473.0 203.4 472.2 201.0 472.5 201.0C472.7 201.0 474.4 201.8 476.2 202.9Z"/></svg>
            <div>
              <span
                className="font-semibold text-xs tracking-wide block leading-tight text-app"
                style={{ fontFamily: "Cinzel, serif" }}
              >
                HELM.SEATIME
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsCloudModalOpen(true)}
              aria-label={cloudAccount ? "Open Google account settings" : "Open device storage settings"}
              className={`btn-neu min-h-11 px-3 py-2 rounded-full text-[11px] font-semibold flex items-center gap-1.5 transition-all border cursor-pointer ${
                cloudAccount
                  ? "bg-recessed border-app text-app"
                  : "bg-recessed border-app text-app hover:bg-surface"
              }`}
            >
              <Cloud
                className={`w-3.5 h-3.5 ${cloudAccount ? "text-[var(--app-secondary)]" : "text-muted-app"}`}
              />
              <span className="truncate max-w-[110px]">
                {cloudAccount ? "Google Account" : "Device Storage"}
              </span>
            </button>
          </div>
        </header>

        {/* Render Active View */}
        <div className="flex-grow">
          <div className="flex justify-end mb-3" aria-label="Interface complexity">
            <div className="inline-flex items-center gap-1 rounded-xl border border-app bg-recessed p-1" role="group" aria-label="Interface mode">
              <button type="button" onClick={() => handleUiModeChange("simple")} aria-pressed={!isAdvancedMode} className={`min-h-10 px-3 rounded-lg text-xs font-semibold transition-colors ${!isAdvancedMode ? "bg-surface text-app shadow-sm" : "text-muted-app hover:text-app"}`}>Simple</button>
              <button type="button" onClick={() => handleUiModeChange("advanced")} aria-pressed={isAdvancedMode} className={`min-h-10 px-3 rounded-lg text-xs font-semibold transition-colors ${isAdvancedMode ? "bg-surface text-app shadow-sm" : "text-muted-app hover:text-app"}`}>Advanced</button>
            </div>
          </div>

          {currentPage === "dashboard" && (
            <Dashboard
              cloudAccount={cloudAccount}
              profile={activeProfile}
              sailings={sailings}
              fyData={computedFYData}
              onNavigate={setCurrentPage as any}
              onOpenVoyageModal={() => {
                setEditingSailingId(null);
                setIsVoyageModalOpen(true);
              }}
              onOpenCloudModal={() => setIsCloudModalOpen(true)}
              advancedMode={isAdvancedMode}
            />
          )}

          {currentPage === "log" && (
            <SailingLog
              profile={activeProfile}
              sailings={sailings}
              onUpdateProfile={handleUpdateProfile}
              onOpenVoyageModal={(id) => {
                setEditingSailingId(id || null);
                setIsVoyageModalOpen(true);
              }}
              onDeleteVoyage={handleDeleteVoyage}
              onClearAll={handleClearAllVoyages}
              onImportPrompt={() => setIsImportModalOpen(true)}
              onExportJSON={handleExportJSON}
              onExportCSV={handleExportCSV}
              onExportPDF={() => window.print()}
            />
          )}

          {currentPage === "nri" && (
            <NriStatus sailings={sailings} fyData={computedFYData} />
          )}

          <ComponentErrorBoundary>
            <Suspense fallback={<ViewLoader />}>
              {currentPage === "fy" && (
                <FyOverview
                  fyData={computedFYData}
                  sailings={sailings}
                  usdInrRate={usdInrRate}
                />
              )}

              {currentPage === "sea" && (
                <SeatimeAnalytics
                  sailings={sailings}
                  fyData={computedFYData}
                  usdInrRate={usdInrRate}
                  onUpdateUsdInrRate={handleUpdateUsdInrRate}
                  
                />
              )}

              {currentPage === "tax" && (
                <TaxCalculator
                  sailings={sailings}
                  fyData={computedFYData}
                  usdInrRate={usdInrRate}
                />
              )}

              {currentPage === "about" && (
                <About
                  fontScale={fontScale}
                  onUpdateFontScale={handleSetFontScale}
                  themePreset={themePreset}
                  onUpdateThemePreset={handleUpdateThemePreset}
                  onExportBackup={handleExportJSON}
                  onOpenCloudModal={() => setIsCloudModalOpen(true)}
                  cloudAccount={cloudAccount}
                  profiles={profiles}
                  activeProfileId={activeProfileId}
                  onSwitchProfile={handleSwitchProfile}
                  onAddProfile={handleAddNewProfile}
                  documents={documents}
                  onAddDocument={handleAddDocument}
                  onDeleteDocument={handleDeleteDocument}
                  onUpdateDocument={handleUpdateDocument}
                  onEditProfile={(id) => {
                    if (id !== activeProfileId) {
                      handleSwitchProfile(id);
                    }
                    setIsProfileModalOpen(true);
                  }}
                />
              )}
            </Suspense>
          </ComponentErrorBoundary>
        </div>

        {/* ═══════════════════════════════════════════
             BOTTOM NAVIGATION BAR (Mobile Ports)
             ═══════════════════════════════════════════ */}
        {isMobileMoreOpen && (
          <button
            type="button"
            aria-label="Close additional navigation"
            className="md:hidden fixed inset-0 z-40 cursor-default bg-transparent"
            onClick={() => {
              setIsMobileMoreOpen(false);
              mobileMoreButtonRef.current?.focus();
            }}
          />
        )}
        <nav
          aria-label="Primary navigation"
          onKeyDown={(event) => {
            if (event.key === "Escape" && isMobileMoreOpen) {
              setIsMobileMoreOpen(false);
              mobileMoreButtonRef.current?.focus();
            }
          }}
          className="md:hidden fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md h-[calc(4.25rem+env(safe-area-inset-bottom))] z-50 flex items-center justify-around gap-0.5 px-1 pb-[env(safe-area-inset-bottom)] border-t border-app bg-surface text-app"
        >
          {mobilePrimaryItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setCurrentPage(item.id);
                  setIsMobileMoreOpen(false);
                }}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-w-0 min-h-11 flex-1 flex-col items-center justify-center gap-0.5 h-full border-none bg-transparent cursor-pointer transition-colors ${
                  isActive
                    ? "text-[var(--app-primary)] font-bold"
                    : "text-muted-app hover:text-app font-medium"
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={2.2} />
                <span className="text-xs font-medium tracking-tight truncate max-w-full px-0.5">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}

          {isAdvancedMode && (
            <>
          <button
            ref={mobileMoreButtonRef}
            type="button"
            onClick={() => setIsMobileMoreOpen((open) => !open)}
            aria-label="More navigation"
            aria-expanded={isMobileMoreOpen}
            aria-controls={isMobileMoreOpen ? "mobile-more-menu" : undefined}
            aria-current={isMorePageActive ? "page" : undefined}
            className={`flex min-w-0 min-h-11 flex-1 flex-col items-center justify-center gap-0.5 h-full border-none bg-transparent cursor-pointer transition-colors ${
              isMobileMoreOpen || isMorePageActive
                ? "text-[var(--app-primary)] font-bold"
                : "text-muted-app hover:text-app font-medium"
            }`}
          >
            <MoreHorizontal className="h-5 w-5" strokeWidth={2.2} />
            <span className="text-xs font-medium tracking-tight">More</span>
          </button>

          {isMobileMoreOpen && (
            <div
              id="mobile-more-menu"
              role="group"
              aria-label="Additional navigation"
              className="absolute bottom-full right-2 mb-2 w-56 rounded-[var(--app-card-radius)] border border-app bg-surface p-2 shadow-lg"
            >
              {mobileMoreItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setCurrentPage(item.id);
                      setIsMobileMoreOpen(false);
                      mobileMoreButtonRef.current?.focus();
                    }}
                    aria-current={isActive ? "page" : undefined}
                    className={`w-full min-h-11 flex items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                      isActive
                        ? "bg-recessed text-[var(--app-primary)] font-semibold"
                        : "text-app hover:bg-recessed"
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}
            </>
          )}
        </nav>

        {/* Mobile Floating Action Button (FAB) */}
        {(currentPage === "dashboard" || currentPage === "log") && (
          <button
            onClick={() => {
              setEditingSailingId(null);
              setIsVoyageModalOpen(true);
            }}
            aria-label="Log a voyage"
            className="md:hidden fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 w-12 h-12 rounded-full bg-[var(--app-primary)] text-[var(--app-primary-contrast)] flex items-center justify-center font-bold text-2xl btn-neu-fab active:scale-90 transition-all z-40 border-none cursor-pointer"
            title="Log Voyage"
          >
            +
          </button>
        )}
      </main>

      {/* ═══════════════════════════════════════════
           MODAL PORTS (DIALOG WRAPPERS)
           ═══════════════════════════════════════════ */}
      <Suspense fallback={null}>
        {isVoyageModalOpen && (
          <VoyageModal
            isOpen={isVoyageModalOpen}
            onClose={() => {
              setIsVoyageModalOpen(false);
              setEditingSailingId(null);
            }}
            onSave={handleSaveVoyage}
            editingSailing={
              editingSailingId
                ? sailings.find((s) => s.id === editingSailingId) || null
                : null
            }
            defaultVessel={activeProfile.vessel}
            defaultRank={activeProfile.rank}
          />
        )}

        {isProfileModalOpen && (
          <ProfileModal
            isOpen={isProfileModalOpen}
            onClose={() => setIsProfileModalOpen(false)}
            onSave={handleSaveProfile}
            onDelete={handleDeleteProfile}
            editingProfile={
              profiles.find((p) => p.id === activeProfileId) || null
            }
            profilesCount={profiles.length}
          />
        )}

        {isImportModalOpen && (
          <ImportModal
            isOpen={isImportModalOpen}
            onClose={() => setIsImportModalOpen(false)}
            onImport={handleImportBackup}
          />
        )}
      </Suspense>

      {isCloudModalOpen && (
        <CloudAuthModal
          isOpen={isCloudModalOpen}
          onClose={() => setIsCloudModalOpen(false)}
          cloudAccount={cloudAccount}
          onConnectGoogle={handleConnectGoogle}
          onDisconnectGoogle={handleDisconnectGoogle}
          onExportJSON={handleExportJSON}
          onImportBackup={() => {
            setIsCloudModalOpen(false);
            setIsImportModalOpen(true);
          }}
          onContinueOffline={handleContinueOffline}
          onBackupToCloud={handleBackupToCloud}
          onRestoreFromCloud={handleRestoreFromCloud}
          isCloudSaveBusy={isCloudSaveBusy}
          lastBackupAt={lastCloudBackupAt}
          totalVoyagesCount={sailings.length}
        />
      )}

      {isOnboardingOpen && <Onboarding onComplete={handleCompleteOnboarding} />}
    </div>
  );
}

// Global toast alert helper
function showToast(message: string, type: "success" | "warning" = "success") {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toastEl = document.createElement("div");
  toastEl.className = `flex items-center gap-2.5 px-4 py-3 rounded-2xl border text-xs font-semibold shadow-2xl transition-all duration-300 transform translate-y-2 opacity-0 pointer-events-auto mb-2 ${
    type === "success"
      ? "bg-emerald-950/90 border-emerald-800 text-[var(--app-primary)]"
      : "bg-red-950/90 border-red-900 text-red-400"
  }`;
  const iconSpan = document.createElement("span");
  iconSpan.textContent = type === "success" ? "✓" : "⚠";

  const msgSpan = document.createElement("span");
  msgSpan.textContent = message;

  toastEl.appendChild(iconSpan);
  toastEl.appendChild(msgSpan);

  container.appendChild(toastEl);

  // Trigger entering transition
  setTimeout(() => {
    toastEl.classList.remove("translate-y-2", "opacity-0");
  }, 10);

  // Trigger leaving transition
  setTimeout(() => {
    toastEl.classList.add("translate-y-[-10px]", "opacity-0");
    setTimeout(() => toastEl.remove(), 300);
  }, 3000);
}
