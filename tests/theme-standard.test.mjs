import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("Moss semantic tokens expose the required light and dark foundations", () => {
  const css = read("../src/index.css");
  for (const token of ["#FAFAF7", "#0E1210", "#2F6B4F", "#8FCBA8", "#151A17", "#1B211E", "#E9EDE9", "#9FA69F"]) {
    assert.ok(css.includes(token), `Missing required design token ${token}`);
  }
  assert.match(css, /\[data-theme="slate-green"\]/);
  assert.match(css, /\[data-theme="dark-night"\]/);
  assert.match(css, /\[data-theme="system"\]/);
  assert.match(css, /prefers-color-scheme:\s*dark/);
  assert.match(css, /min-height:\s*44px/);
});

test("theme bootstrap runs in the document head and preserves the established key", () => {
  const html = read("../index.html");
  const head = html.slice(0, html.indexOf("</head>"));
  assert.ok(head.includes("seafarer_theme_preset"));
  assert.ok(head.includes("document.documentElement.dataset.theme = theme"));
  assert.ok(head.includes('window.matchMedia("(prefers-color-scheme: dark)")'));
  assert.ok(head.includes("#0E1210"));
  assert.ok(!head.includes("Cinzel"));
});

test("backup import and export retain System and legacy theme values", () => {
  const app = read("../src/App.tsx");
  assert.match(app, /THEME_PRESET_KEY\s*=\s*"seafarer_theme_preset"/);
  assert.match(app, /\["system",\s*"dark-night",\s*"slate-green"\]\.includes\(settings\.themePreset\)/);
  assert.match(app, /themePreset:\s*themePreset as "system" \| "dark-night" \| "slate-green"/);
});

test("startup recovery does not render internal diagnostics", () => {
  const main = read("../src/main.tsx");
  const failure = main.slice(main.indexOf("function StartupFailure"), main.indexOf("const rootElement"));
  assert.ok(failure.includes("We couldn't open your sea-time workspace."));
  assert.ok(failure.includes("Reload HELM.SEATIME"));
  assert.ok(!failure.includes("stack"));
  assert.ok(!failure.includes("textarea"));
  assert.ok(!failure.includes("navigator.userAgent"));
});

test("standalone 404 uses the saved theme and Helm Moss palette", () => {
  const page = read("../public/404.html");
  assert.ok(page.includes("seafarer_theme_preset"));
  assert.ok(page.includes("#FAFAF7"));
  assert.ok(page.includes("#0E1210"));
  assert.ok(page.includes("#2F6B4F"));
  assert.ok(page.includes("#8FCBA8"));
  assert.ok(page.includes('[data-theme="system"]'));
});

test("shared brand fallbacks no longer use the retired Ports blue", () => {
  const css = read("../src/index.css");
  const dashboard = read("../src/components/Dashboard.tsx");
  const analytics = read("../src/components/SeatimeAnalytics.tsx");
  for (const retired of ["#1DA1F2", "#1688CC", "#0879B9", "#147DBA", "#55B8EE", "#78C9F3"]) {
    assert.ok(!css.includes(retired), `Retired brand token remains in CSS: ${retired}`);
    assert.ok(!dashboard.includes(retired), `Retired dashboard fallback remains: ${retired}`);
    assert.ok(!analytics.includes(retired), `Retired analytics fallback remains: ${retired}`);
  }
});
