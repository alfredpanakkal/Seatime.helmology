import { useEffect, useState } from "react";

export type AppTheme = "light" | "dark";

function readAppTheme(): AppTheme {
  if (typeof document === "undefined") return "light";
  return document.documentElement.dataset.theme === "dark-night"
    ? "dark"
    : "light";
}

/**
 * Tracks the theme selected in application settings.
 * The root data-theme attribute is the shared source of truth for CSS and JS.
 */
export function useAppTheme(): AppTheme {
  const [theme, setTheme] = useState<AppTheme>(readAppTheme);

  useEffect(() => {
    const root = document.documentElement;
    const syncTheme = () => {
      setTheme(root.dataset.theme === "dark-night" ? "dark" : "light");
    };

    // Read again after mount in case App applies the saved theme in its effect.
    syncTheme();

    const observer = new MutationObserver(syncTheme);
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => observer.disconnect();
  }, []);

  return theme;
}
