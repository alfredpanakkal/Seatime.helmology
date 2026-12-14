import { doc, getDoc, getFirestore, serverTimestamp, setDoc } from "firebase/firestore";
import app, { auth } from "./firebase";

const STORAGE_KEY = "seafarer_calc_data_v2";
const DOCUMENTS_KEY = "seafarer_vault_documents";
const FONT_SCALE_KEY = "seafarer_font_scale";
const EXCH_RATE_KEY = "seafarer_usd_inr_rate";
const THEME_PRESET_KEY = "seafarer_theme_preset";
const LOCAL_UPDATED_AT_KEY = "seafarer_local_updated_at";
const MAX_BACKUP_BYTES = 900 * 1024;

export interface CloudBackupData {
  profiles: unknown[];
  activeProfileId: number;
  documents: unknown[];
  settings: {
    fontScale: number;
    usdInrRate: number;
    themePreset: "system" | "dark-night" | "slate-green";
  };
  lastUpdated: string;
}

export interface CloudBackupPreview {
  data: CloudBackupData;
  localUpdatedAt: string;
  lastBackupAt: string;
  profileCount: number;
  voyageCount: number;
  documentCount: number;
  restored: boolean;
}

function requireUser() {
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in before using cloud backup.");
  return user;
}

function isRecord(value: unknown): value is Record<string, any> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateBackup(value: unknown): CloudBackupData {
  if (!isRecord(value)) throw new Error("Cloud backup data is invalid.");
  const { profiles, activeProfileId, documents, settings, lastUpdated } = value;

  if (!Array.isArray(profiles) || profiles.some((profile) =>
    !isRecord(profile) || !Number.isFinite(profile.id) ||
    typeof profile.name !== "string" ||
    (profile.sailings !== undefined && !Array.isArray(profile.sailings))
  )) {
    throw new Error("Cloud backup contains invalid profile or voyage data.");
  }

  if (!Number.isFinite(activeProfileId) ||
      !profiles.some((profile) => profile.id === activeProfileId)) {
    throw new Error("Cloud backup has no matching active profile.");
  }

  if (!Array.isArray(documents) || documents.some((item) => !isRecord(item))) {
    throw new Error("Cloud backup contains invalid document records.");
  }

  if (!isRecord(settings) ||
      ![90, 100, 110].includes(settings.fontScale) ||
      !Number.isFinite(settings.usdInrRate) || settings.usdInrRate <= 0 ||
      !["system", "dark-night", "slate-green"].includes(settings.themePreset)) {
    throw new Error("Cloud backup contains invalid application settings.");
  }

  if (typeof lastUpdated !== "string" || Number.isNaN(Date.parse(lastUpdated))) {
    throw new Error("Cloud backup is missing a valid local modification time.");
  }

  return {
    profiles,
    activeProfileId,
    documents,
    settings: {
      fontScale: settings.fontScale,
      usdInrRate: settings.usdInrRate,
      themePreset: settings.themePreset,
    },
    lastUpdated,
  };
}

export async function backupToCloud(
  data: CloudBackupData,
  localUpdatedAt: string,
): Promise<string> {
  const user = requireUser();
  if (!Number.isFinite(Date.parse(localUpdatedAt))) {
    throw new Error("Local modification time is invalid. Please reload and try again.");
  }

  const backup = { version: 1, data, localUpdatedAt };
  const size = new TextEncoder().encode(JSON.stringify(backup)).byteLength;
  if (size > MAX_BACKUP_BYTES) {
    throw new Error("Backup is too large for one cloud document (maximum 900 KiB). Export a JSON copy instead.");
  }

  await setDoc(doc(getFirestore(app), "user_backups", user.uid), {
    ...backup,
    lastBackupAt: serverTimestamp(),
  });

  return new Date().toISOString();
}

export async function restoreFromCloud(
  confirmReplace: (preview: CloudBackupPreview) => boolean,
): Promise<CloudBackupPreview | null> {
  const user = requireUser();
  const snapshot = await getDoc(doc(getFirestore(app), "user_backups", user.uid));
  if (!snapshot.exists()) return null;

  const stored = snapshot.data();
  if (stored.version !== 1) {
    throw new Error("This cloud backup uses an unsupported version. Your local data was not changed.");
  }

  const data = validateBackup(stored.data);
  const localUpdatedAt = typeof stored.localUpdatedAt === "string"
    ? stored.localUpdatedAt
    : data.lastUpdated;
  if (Number.isNaN(Date.parse(localUpdatedAt))) {
    throw new Error("Cloud backup modification time is invalid. Your local data was not changed.");
  }

  const lastBackupAt = stored.lastBackupAt?.toDate?.();
  if (!(lastBackupAt instanceof Date) || Number.isNaN(lastBackupAt.getTime())) {
    throw new Error("Cloud backup timestamp is invalid. Your local data was not changed.");
  }

  const preview: CloudBackupPreview = {
    data,
    localUpdatedAt,
    lastBackupAt: lastBackupAt.toISOString(),
    profileCount: data.profiles.length,
    voyageCount: data.profiles.reduce<number>((count, profile) =>
      count + (isRecord(profile) && Array.isArray(profile.sailings) ? profile.sailings.length : 0), 0),
    documentCount: data.documents.length,
    restored: false,
  };

  if (!confirmReplace(preview)) return preview;

  const writes: Array<[string, string]> = [
    [STORAGE_KEY, JSON.stringify({
      profiles: data.profiles,
      activeProfileId: data.activeProfileId,
      lastUpdated: localUpdatedAt,
    })],
    [DOCUMENTS_KEY, JSON.stringify(data.documents)],
    [FONT_SCALE_KEY, String(data.settings.fontScale)],
    [EXCH_RATE_KEY, String(data.settings.usdInrRate)],
    [THEME_PRESET_KEY, data.settings.themePreset],
    [LOCAL_UPDATED_AT_KEY, localUpdatedAt],
  ];

  const previous = new Map<string, string | null>();
  try {
    for (const [key] of writes) previous.set(key, localStorage.getItem(key));
    for (const [key, value] of writes) localStorage.setItem(key, value);
  } catch {
    for (const [key, oldValue] of previous) {
      try {
        if (oldValue === null) localStorage.removeItem(key);
        else localStorage.setItem(key, oldValue);
      } catch {
        // Best-effort rollback if browser storage itself is failing.
      }
    }
    throw new Error("Restore could not be saved to this device. Existing local data was preserved.");
  }

  return { ...preview, restored: true };
}
