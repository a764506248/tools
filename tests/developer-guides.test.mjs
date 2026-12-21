import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import Ajv2020 from "ajv/dist/2020.js";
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
    assert.ok(
      guide.family === "reference" ||
        guide.preset ||
        guide.fixtures?.length ||
        developerCases[guide.slug],
    );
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
    const fragment = ["media", "reference"].includes(guide.family)
      ? "#work"
      : "#case=" + guide.slug;
    if (guide.tool)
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
    assert.equal(
      article["@type"],
      guide.family === "reference" ? "Article" : "TechArticle",
    );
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

test("Declaude reference guide has source review, working tool links and a portable synthetic note", async () => {
  const guide = developerGuides.find((g) => g.slug === "declaude");
  const markdown = fs.readFileSync(
    "content/developer-guides/declaude.md",
    "utf8",
  );
  const example = JSON.parse(markdown.match(/```json\n([\s\S]*?)\n```/)[1]);
  assert.equal(example.expected.ticket_id, "0042");
  assert.equal(example.expected.needs_reply, true);
  assert.equal(guide.family, "reference");
  const path = "/guides/declaude/";
  const html = await (await request(path)).text();
  assert.match(html, /Public sources reviewed on 2026-12-21/);
  assert.match(html, /AI workflows<\/div>/);
  assert.doesNotMatch(
    html,
    /Worked examples checked|Node\.js 26\.5\.0|#case=declaude/,
  );
  assert.ok(html.includes("/tools/json-viewer/#work"));
  assert.ok(
    html.includes(
      "https://www.anthropic.com/news/expanding-safeguards-ai-research",
    ),
  );
  assert.ok(
    html.includes(
      "https://support.claude.com/en/articles/8325617-cancel-your-pro-max-or-ultra-subscription",
    ),
  );
  const directory = await (await request("/guides/")).text();
  assert.match(directory, /AI workflow guides/);
  assert.equal(directory.match(/href="\/guides\/declaude\/"/g)?.length, 1);
  const tool = await (await request("/tools/json-viewer/")).text();
  assert.ok(tool.includes('href="' + path + '"'));
  const sitemap = await (await request("/sitemap-en-guides.xml")).text();
  assert.ok(
    sitemap.includes(
      `<loc>${origin + path}</loc><lastmod>${guide.date}</lastmod>`,
    ),
  );
});

test("Declaude support guides connect specific search intents to the community and sitemap", async () => {
  const slugs = [
    "claude-cancel-button-missing",
    "claude-code-still-runs-after-uninstall",
    "claude-alternatives-json-workflows",
  ];
  for (const slug of slugs) {
    const html = await (await request(`/guides/${slug}/`)).text();
    assert.ok(
      html.includes('href="https://declaude.binorytools.com/#discussion"'),
    );
    assert.ok(html.includes('href="/guides/declaude/"'));
    if (slug !== "claude-alternatives-json-workflows") {
      assert.ok(!html.includes("Tools for this guide"));
      assert.ok(!html.includes("Try the related tool"));
    }
  }
});

test("support article fixtures reproduce PATH ordering and invoice validation outcomes", () => {
  const paths = fs.readFileSync(
    "content/developer-guides/claude-code-still-runs-after-uninstall.md",
    "utf8",
  );
  const script = paths.match(/```python\n([\s\S]*?)\n```/)[1];
  assert.match(
    execFileSync("python3", ["-c", script], {
      encoding: "utf8",
      timeout: 10000,
    }),
    /Temporary PATH ordering check passed/,
  );
  const migration = fs.readFileSync(
    "content/developer-guides/claude-alternatives-json-workflows.md",
    "utf8",
  );
  const [valid, schema] = [
    ...migration.matchAll(/```json\n([\s\S]*?)\n```/g),
  ].map((m) => JSON.parse(m[1]));
  const validate = new Ajv2020().compile(schema);
  assert.equal(validate(valid), true);
  const cases = [
    { ...valid, amount: "19.50" },
    { invoice_id: "0007", amount: 19.5 },
    { ...valid, invoice_id: "7" },
    { ...valid, explanation: "extra" },
  ];
  for (const input of cases) assert.equal(validate(input), false);
});

test("MITNC website guide has scoped examples, primary sources and a public route", async () => {
  const path = "/guides/add-mitnc-license-to-website/";
  const response = await request(path);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.ok(
    html.includes("https://github.com/the-shop/mitnc/blob/main/LICENSE"),
  );
  assert.ok(html.includes("Original articles"));
  assert.ok(html.includes("source-available"));
  assert.ok(html.includes("https://opensource.org/osd"));
  assert.ok(html.includes("https://www.rfc-editor.org/rfc/rfc9309.html"));
  const markdown = fs.readFileSync(
    "content/developer-guides/add-mitnc-license-to-website.md",
    "utf8",
  );
  const metadata = JSON.parse(markdown.match(/```json\n([\s\S]*?)\n```/)[1]);
  assert.equal(metadata.license, "SEE LICENSE IN LICENSE");
  assert.ok(
    (await (await request("/sitemap-en-guides.xml")).text()).includes(
      origin + path,
    ),
  );
});
