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
