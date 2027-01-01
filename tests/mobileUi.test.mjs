import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
test("mobile page gutters are not duplicated by the global page shell", () => {
  const css = read("../src/index.css");
  assert.match(css, /\.page:not\(#page-dashboard\)\s*\{[^}]*padding:\s*0;/s);
  assert.match(css, /\.dashboard-metrics\s*\{\s*grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(css, /\.dashboard-nri-panel\s*\{\s*grid-column:\s*1\s*\/\s*-1/);
});
test("mobile navigation has four primary destinations plus More", () => {
  const app = read("../src/App.tsx");
  const ids = app.slice(app.indexOf("const MOBILE_PRIMARY_NAV_IDS"), app.indexOf("interface ErrorBoundaryProps"));
  assert.equal((ids.match(/"dashboard"|"log"|"nri"|"sea"/g) || []).length, 4);
  assert.doesNotMatch(ids, /"tax"/);
  assert.match(app, /text-xs font-medium tracking-tight/);
});
test("Sailing Log row actions have accessible names and 44px targets", () => {
  const log = read("../src/components/SailingLog.tsx");
  assert.match(log, /w-11 h-11 shrink-0[\s\S]*?aria-label=/);
  assert.match(log, /aria-label=\{"Edit voyage/);
  assert.match(log, /aria-label=\{"Delete voyage/);
});
test("voyage sheet uses the dynamic mobile viewport height", () => {
  const modal = read("../src/components/VoyageModal.tsx");
  assert.match(modal, /max-sm:max-h-\[92dvh\]/);
});

 
test("simple-first mode persists and limits navigation without changing page identifiers", () => {
  const app = read("../src/App.tsx");
  assert.match(app, /const UI_MODE_KEY = "seatime_ui_mode"/);
  assert.match(app, /safeGetLocalStorageItem\(UI_MODE_KEY\) === "advanced" \? "advanced" : "simple"/);
  assert.match(app, /safeSetLocalStorageItem\(UI_MODE_KEY, mode\)/);
  assert.match(app, /const SIMPLE_NAV_IDS = \["dashboard", "log"\] as const/);
  assert.match(app, /const visibleNavItems = isAdvancedMode\s*\? NAV_ITEMS/);
  assert.match(app, /aria-label="Interface mode"/);
});
test("dashboard keeps the contract calculator in simple mode and hides secondary quick links", () => {
  const dashboard = read("../src/components/Dashboard.tsx");
  assert.match(dashboard, /advancedMode\?: boolean/);
  assert.match(dashboard, /\{advancedMode && <div[\s\S]*?dashboard-actions/);
  assert.match(dashboard, /<ActiveContractTracker fyData=\{Object\.values\(fyData\)\} advancedMode=\{advancedMode\} \/>/);
});

test("simple mode does not show an empty More navigation control", () => {
  const app = read("../src/App.tsx");
  assert.match(app, /\{isAdvancedMode && \(\s*<>[\s\S]*?aria-label="More navigation"/);
});

test("simple contract calculator hides NRI-specific advanced controls", () => {
  const tracker = read("../src/components/ActiveContractTracker.tsx");
  assert.match(tracker, /advancedMode\?: boolean/);
  assert.match(tracker, /Active Contract Calculator/);
  assert.match(tracker, /\{advancedMode && \([\s\S]*?nri-target-days/);
  assert.match(tracker, /\{advancedMode && \([\s\S]*?NRI target estimate/);
});


test("mobile hides long-form SEO guides and FAQs while retaining desktop content", () => {
  const html = read("../index.html");
  assert.match(html, /\.seo-guide\s*\{\s*display:\s*none;\s*\}/);
  assert.match(html, /@media\s*\(max-width:\s*767px\)/);
  assert.match(html, /Guides for Indian seafarers/);
  assert.match(html, /Frequently asked questions/);
  assert.match(html, /\/guides\/indian-nri-day-count-for-seafarers\//);
});

test("mobile card density is reduced without shrinking accessible controls", () => {
  const css = read("../src/index.css");
  assert.match(css, /Mobile UX follow-up: compact information density/);
  assert.match(css, /\.page:not\(#page-dashboard\) \.card-surface,[\s\S]*?padding:\s*0\.875rem/);
  assert.match(css, /\.dashboard-stat\s*\{\s*min-height:\s*88px;\s*padding:\s*0\.75rem/);
  assert.match(css, /min-height:\s*44px/);
});
