import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";

const origin = "https://expo-playground.ivanovishado.dev";
const sitemap = readFileSync("out/sitemap.xml", "utf8");
const pages = new Map();
for (const [, entry] of sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
  const url = new URL(entry.match(/<loc>([^<]+)<\/loc>/)[1]);
  assert.equal(url.origin, origin);
  assert(!pages.has(url.pathname), url.href);
  pages.set(url.pathname, entry.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1]);
}
assert(
  pages.has("/") && pages.has("/en/concepts") && pages.has("/es/concepts")
);
const titles = new Set();
const descriptions = new Set();
for (const language of ["en", "es"]) {
  const dir = "content/concepts/" + language;
  for (const file of readdirSync(dir).filter((name) => name.endsWith(".mdx"))) {
    const path = "/" + language + "/concepts/" + file.slice(0, -4);
    const commit = execFileSync(
      "git",
      ["log", "-1", "--format=%cI", "--", dir + "/" + file],
      { encoding: "utf8" }
    );
    assert(
      Date.parse(pages.get(path)) >= Date.parse(commit.trim()),
      "Stale or missing sitemap entry " + path
    );
  }
}
for (const [path, date] of pages) {
  assert(Date.parse(date) <= Date.now(), path);
  const html = readFileSync(
    "out" + (path === "/" ? "/index" : path) + ".html",
    "utf8"
  );
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = html.match(
    /<meta name="description" content="([^"]+)"/
  )?.[1];
  assert(title && !titles.has(title), "Missing or duplicate title " + path);
  assert(
    description && !descriptions.has(description),
    "Missing or duplicate description " + path
  );
  titles.add(title);
  descriptions.add(description);
  assert.equal(html.match(/<h1\b/g)?.length, 1, path);
  assert(
    html.includes(
      'rel="canonical" href="' + origin + (path === "/" ? "" : path) + '"'
    ),
    path
  );
  assert(!html.includes('content="noindex'), path);
  for (const [, href] of html.matchAll(/<a\b[^>]* href="([^"]+)"/g)) {
    const link = new URL(href, origin + path);
    if (link.origin === origin)
      assert(pages.has(link.pathname), path + " → " + href);
  }
  for (const lang of ["en", "es"]) {
    const alternate =
      path === "/" ? "/" + lang + "/concepts" : "/" + lang + path.slice(3);
    if (path === "/" || !path.startsWith("/" + lang + "/"))
      assert(html.includes('href="' + alternate + '"'), alternate);
    if (path !== "/") {
      assert(
        html.includes(`hrefLang="${lang}" href="${origin}${alternate}"`),
        path
      );
    }
  }
}
console.log("Verified", pages.size, "Expo pages");
