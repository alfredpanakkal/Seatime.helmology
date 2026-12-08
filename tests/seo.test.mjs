import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const html = read("../index.html");
const robots = read("../public/robots.txt");
const sitemap = read("../public/sitemap.xml");
const llms = read("../public/llms.txt");

test("homepage exposes descriptive SEO metadata", () => {
  assert.match(html, /<title>HELM\.SEATIME – NRI Calculator &amp; Sea Time Tracker for Seafarers<\/title>/);
  assert.match(html, /<meta name="description" content="[^"]+"\s*\/>/);
  assert.equal((html.match(/rel="canonical"/g) || []).length, 1);
  assert.match(html, /rel="canonical" href="https:\/\/seatime\.helmology\.com\/"\s*\/>/);
});

test("homepage includes social sharing metadata", () => {
  assert.match(html, /property="og:type" content="website"/);
  assert.match(html, /property="og:title"/);
  assert.match(html, /property="og:description"/);
  assert.match(html, /property="og:url" content="https:\/\/seatime\.helmology\.com\//);
  assert.match(html, /name="twitter:card" content="summary"/);
  assert.match(html, /name="twitter:title"/);
  assert.match(html, /name="twitter:description"/);
});

test("robots.txt declares the public XML sitemap", () => {
  assert.match(robots, /^User-agent: \*/m);
  assert.match(robots, /^Allow: \/$/m);
  assert.match(robots, /^Sitemap: https:\/\/seatime\.helmology\.com\/sitemap\.xml$/m);
});

test("XML sitemap contains only the canonical public homepage", () => {
  assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(sitemap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.match(sitemap, /<loc>https:\/\/seatime\.helmology\.com\/</);
  assert.equal((sitemap.match(/<url>/g) || []).length, 1);
});

test("static product introduction is outside the React mount root", () => {
  const rootEnd = html.indexOf('    </div>\n    <section class="seo-guide"');
  assert.notEqual(rootEnd, -1, "SEO content should follow the React root closing tag");
  assert.match(html, /<section class="seo-guide" aria-labelledby="seo-guide-title">/);\n  assert.match(html, /<h2 id="seo-guide-title">NRI Calculator and Sea Time Tracker for Indian Seafarers<\\/h2>/);
  assert.match(html, /NRI Calculator and Sea Time Tracker for Indian Seafarers/);
  assert.match(html, /Frequently asked questions/);
  assert.match(html, /<details>/);
});

test("AI discovery file uses the current domain and accurate backup wording", () => {
  assert.match(llms, /Website: https:\/\/seatime\.helmology\.com\//);
  assert.doesNotMatch(llms, /helm-nri\.vercel\.app/);
  assert.match(llms, /manually back up and restore/);
  assert.match(llms, /not automatic synchronization/);
});
