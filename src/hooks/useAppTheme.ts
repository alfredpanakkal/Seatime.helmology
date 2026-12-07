import { useEffect, useState } from "react";

export type AppTheme = "light" | "dark";

function readAppTheme(): AppTheme {
  if (typeof document === "undefined") return "light";
  const root = document.documentElement;
  if (root.dataset.theme === "dark-night") return "dark";
  if (root.dataset.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }
  return "light";
}

/**
 * Tracks the effective appearance selected in application settings.
 * The root data-theme attribute is the shared source of truth for CSS and JS.
 */
export function useAppTheme(): AppTheme {
  const [theme, setTheme] = useState<AppTheme>(readAppTheme);

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const syncTheme = () => setTheme(readAppTheme());

    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    media.addEventListener("change", syncTheme);

    return () => {
      observer.disconnect();
      media.removeEventListener("change", syncTheme);
    };
  }, []);

  return theme;
}
