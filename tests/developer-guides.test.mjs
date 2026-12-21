import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { developerGuides } from "../src/developer-guides.js";
import { developerTools } from "../src/developer-tool-config.js";
import { developerCases } from "../src/developer-cases.js";
import { jwtGuides } from "../src/jwt-guides.js";
import { formatterGuides } from "../src/formatter-guides.js";
import worker from "../src/worker.js";
const seed = JSON.parse(fs.readFileSync("generated/seed.json", "utf8"));
const db = new DatabaseSync(":memory:");
for (const sql of seed.seed) db.exec(sql);
const DB = {
  prepare(sql) {
    const stmt = db.prepare(sql);
    let args = [];
    return {
      bind(...values) {
        args = values;
        return this;
      },
      first: (k) => stmt.get(...args)?.[k],
      all: () => ({ results: stmt.all(...args) }),
    };
  },
};
const origin = "https://test.example";
const request = (path) => worker.fetch(new Request(origin + path), { DB });
test("every original researched long-tail has one or two canonical guide destinations", () => {
  const coverage = JSON.parse(
    fs.readFileSync("docs/seo-keyword-coverage.json", "utf8"),
  );
  const all = new Set(
    [...developerGuides, ...jwtGuides, ...formatterGuides].map(
      (g) => "/guides/" + g.slug + "/",
    ),
  );
  assert.ok(coverage.keywords.length > 40);
  const seen = new Set();
  for (const item of coverage.keywords) {
    assert.ok(!seen.has(item.keyword));
    seen.add(item.keyword);
    assert.ok(item.articles.length >= 1 && item.articles.length <= 2);
    for (const path of item.articles) assert.ok(all.has(path), path);
  }
});
test("new guides have distinct long-form content, runnable links and truthful English-only SEO", async () => {
  const titles = new Set(),
    descriptions = new Set(),
    paragraphs = new Set();
  for (const guide of developerGuides) {
    const md = fs.readFileSync(
      "content/developer-guides/" + guide.slug + ".md",
      "utf8",
    );
    assert.ok(md.split(/\s+/).length >= 450, guide.slug);
    for (const paragraph of md
      .split(/\n\n/)
      .filter(
        (p) => p.length > 180 && !p.startsWith("```") && !p.startsWith("|"),
      )) {
      assert.ok(!paragraphs.has(paragraph), guide.slug);
      paragraphs.add(paragraph);
    }
    assert.ok(guide.preset || guide.fixtures?.length || developerCases[guide.slug]);
    const path = "/guides/" + guide.slug + "/";
    const res = await request(path);
    assert.equal(res.status, 200);
    const html = await res.text();
    const title = html.match(/<title>(.*?)<\/title>/)[1];
    const description = html.match(/name="description" content="([^"]*)"/)[1];
    assert.ok(!titles.has(title));
    titles.add(title);
    assert.ok(!descriptions.has(description));
    descriptions.add(description);
    assert.ok(html.includes('rel="canonical" href="' + origin + path + '"'));
    assert.equal(html.match(/<h1>/g).length, 1);
    assert.equal(html.match(/hreflang=/g).length, 2);
    assert.equal((await request("/zh" + path)).status, 404);
    const fragment = guide.family === "media" ? "#work" : "#case=" + guide.slug;
    assert.ok(html.includes("/tools/" + guide.tool + "/" + fragment));
    assert.ok(!/>undefined<|\[object Object\]/.test(html), guide.slug);
    const graph = JSON.parse(
      [
        ...html.matchAll(
          /<script type="application\/ld\+json">(.*?)<\/script>/gs,
        ),
      ].at(-1)[1],
    );
    const article = graph["@graph"][0];
    assert.equal(article["@type"], "TechArticle");
    assert.equal(article.datePublished, guide.date);
    assert.equal(article.mainEntityOfPage, origin + path);
    for (const match of html.matchAll(
      /<a[^>]+href="(\/(?:tools|guides)\/[a-z0-9-]+\/)(?:#[^"]*)?"/g,
    ))
      assert.equal((await request(match[1])).status, 200, match[1]);
  }
  const index = await (await request("/guides/")).text();
  for (const g of developerGuides)
    assert.ok(index.includes("/guides/" + g.slug + "/"));
  const sitemap = await (await request("/sitemap-en-guides.xml")).text();
  for (const g of developerGuides)
    assert.ok(sitemap.includes(origin + "/guides/" + g.slug + "/"));
});
