import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/index.css", import.meta.url), "utf8");

test("mobile working pages use a consistent compact gutter and safe bottom space", () => {
  assert.match(css, /\.page:not\(#page-dashboard\) > \.max-w-7xl\s*\{[^}]*padding-inline:\s*1rem/s);
  assert.match(css, /padding-bottom:\s*calc\(5\.5rem \+ env\(safe-area-inset-bottom\)\)/);
});

test("mobile input and data tables stay within the viewport", () => {
  assert.match(css, /#page-log input,[\s\S]*?#page-nri select\s*\{[^}]*max-width:\s*100%/);
  assert.match(css, /overscroll-behavior-inline:\s*contain/);
});

test("tablet and narrow-phone breakpoints have deliberate spacing", () => {
  assert.match(css, /@media \(min-width:\s*640px\) and \(max-width:\s*1023px\)/);
  assert.match(css, /@media \(max-width:\s*359px\)/);
});

test("simple dashboard keeps recent voyages visible while advanced chart stays gated", () => {
  const dashboard = readFileSync(new URL("../src/components/Dashboard.tsx", import.meta.url), "utf8");
  assert.match(dashboard, /Recent voyages stay visible in Simple mode/);
  assert.match(dashboard, /\{advancedMode && \(/);
  assert.match(dashboard, /advancedMode \? "lg:col-span-5" : "lg:col-span-12"/);
});

test("NRI progress ring is compact on phones", () => {
  const nri = readFileSync(new URL("../src/components/NriStatus.tsx", import.meta.url), "utf8");
  assert.match(nri, /nri-progress-card/);
  assert.match(nri, /nri-progress-ring/);
  assert.match(css, /#page-nri \.nri-progress-ring\s*\{[^}]*width:\s*8\.5rem/s);
});
