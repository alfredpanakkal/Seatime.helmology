/**
 * Safely access browser storage when it is unavailable or blocked by the
 * browser's privacy settings. Callers can continue with in-memory defaults.
 */
export function safeGetLocalStorageItem(key) {
  try {
    return globalThis.localStorage.getItem(key);
  } catch (error) {
    console.warn(`Unable to read local storage item "${key}"`, error);
    return null;
  }
}

export function safeSetLocalStorageItem(key, value) {
  try {
    globalThis.localStorage.setItem(key, value);
    return true;
  } catch (error) {
    console.warn(`Unable to write local storage item "${key}"`, error);
    return false;
  }
}

export function safeRemoveLocalStorageItem(key) {
  try {
    globalThis.localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.warn(`Unable to remove local storage item "${key}"`, error);
    return false;
  }
}
