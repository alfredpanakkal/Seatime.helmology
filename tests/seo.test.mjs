import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const html = read("../index.html");
const robots = read("../public/robots.txt");
const sitemap = read("../public/sitemap.xml");
const llms = read("../public/llms.txt");
const guideSlugs = [
  "indian-nri-day-count-for-seafarers",
  "documents-for-seafarer-day-count",
  "indian-financial-year-for-seafarers",
  "indian-tax-estimates-for-seafarers",
  "track-sailing-days",
  "sign-on-vs-sign-off-dates",
  "sea-time-tracker-for-merchant-navy",
  "prepare-sea-service-records",
];
const guidePages = [
  "../public/guides/index.html",
  ...guideSlugs.map((slug) => `../public/guides/${slug}/index.html`),
].map(read);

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

test("XML sitemap contains all canonical public pages", () => {
  assert.ok(sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(sitemap.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'));
  const expectedUrls = [
    "https://seatime.helmology.com/",
    "https://seatime.helmology.com/guides/",
    "https://seatime.helmology.com/guides/indian-nri-day-count-for-seafarers/",
    "https://seatime.helmology.com/guides/documents-for-seafarer-day-count/",
    "https://seatime.helmology.com/guides/indian-financial-year-for-seafarers/",
    "https://seatime.helmology.com/guides/indian-tax-estimates-for-seafarers/",
    "https://seatime.helmology.com/guides/track-sailing-days/",
    "https://seatime.helmology.com/guides/sign-on-vs-sign-off-dates/",
    "https://seatime.helmology.com/guides/sea-time-tracker-for-merchant-navy/",
    "https://seatime.helmology.com/guides/prepare-sea-service-records/",
  ];
  for (const url of expectedUrls) assert.ok(sitemap.includes(`<loc>${url}</loc>`), url);
  assert.equal((sitemap.match(/<url>/g) || []).length, expectedUrls.length);
});

test("static product introduction is outside the React mount root", () => {
  const rootEnd = html.indexOf('    </div>\n    <section class="seo-guide"');
  assert.notEqual(rootEnd, -1, "SEO content should follow the React root closing tag");
  assert.match(html, /<section class="seo-guide" aria-labelledby="seo-guide-title">/);
  assert.match(html, /<h1 id="seo-guide-title">NRI Calculator and Sea Time Tracker for Indian Seafarers/);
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

test("structured data describes the website, page, and application", () => {
  const marker = '<script type="application/ld+json">';
  const start = html.indexOf(marker);
  assert.notEqual(start, -1, "JSON-LD script should be present");
  const end = html.indexOf("</script>", start);
  assert.notEqual(end, -1, "JSON-LD script should be closed");
  const schema = JSON.parse(html.slice(start + marker.length, end).trim());
  assert.equal(schema["@context"], "https://schema.org");
  assert.ok(Array.isArray(schema["@graph"]));
  const types = schema["@graph"].map((entry) => entry["@type"]);
  assert.ok(types.includes("WebSite"));
  assert.ok(types.includes("WebPage"));
  assert.ok(types.includes("SoftwareApplication"));
  const application = schema["@graph"].find((entry) => entry["@type"] === "SoftwareApplication");
  assert.equal(application.url, "https://seatime.helmology.com/");
  assert.ok(Array.isArray(application.featureList));
  assert.equal("aggregateRating" in application, false);
  assert.equal("offers" in application, false);
});

test("guide pages have unique canonical URLs and valid page metadata", () => {
  const canonicalUrls = guidePages.map((page) => {
    assert.ok(page.includes("<title>") && page.includes("</title>"));
    assert.match(page, /<meta name="description" content="[^"]+"/);
    assert.ok(page.includes("<h1>") && page.includes("</h1>"));
    assert.ok(page.includes('href="/guides/guides.css"'));
    const canonical = page.match(/<link rel="canonical" href="([^"]+)"/);
    assert.ok(canonical, "Each guide must declare a canonical URL");
    const marker = '<script type="application/ld+json">';
    const start = page.indexOf(marker);
    const end = page.indexOf("</script>", start);
    assert.notEqual(start, -1);
    assert.notEqual(end, -1);
    const schema = JSON.parse(page.slice(start + marker.length, end).trim());
    assert.equal(schema.url, canonical[1]);
    assert.ok(["WebPage", "CollectionPage", "Article"].includes(schema["@type"]));
    assert.equal(schema.url, canonical[1]);
    return canonical[1];
  });
  assert.equal(new Set(canonicalUrls).size, guidePages.length);
  for (const url of canonicalUrls) assert.ok(sitemap.includes(`<loc>${url}</loc>`));
});

test("guide hub and homepage link to each educational guide", () => {
  for (const slug of guideSlugs) {
    assert.ok(guidePages[0].includes(`/guides/${slug}/`), `Guide hub missing ${slug}`);
    assert.ok(html.includes(`/guides/${slug}/`), `Homepage missing ${slug}`);
    assert.ok(llms.includes(`https://seatime.helmology.com/guides/${slug}/`), `llms.txt missing ${slug}`);
  }
});

test("all eight articles show review dates and Article structured data", () => {
  for (const page of guidePages.slice(1)) {
    assert.match(page, /Reviewed: 8 December 2026/);
    const marker = '<script type="application/ld+json">';
    const start = page.indexOf(marker);
    const end = page.indexOf("</script>", start);
    const schema = JSON.parse(page.slice(start + marker.length, end).trim());
    assert.equal(schema["@type"], "Article");
    assert.equal(schema.dateModified, "2026-12-08");
  }
});

test("guide-to-guide internal links use known public guide paths", () => {
  const known = new Set(guideSlugs);
  for (const page of guidePages.slice(1)) {
    for (const match of page.matchAll(/href="\\/guides\\/([^/]+)\\/"/g)) {
      assert.ok(known.has(match[1]), `Unknown guide link: ${match[1]}`);
    }
  }
});
