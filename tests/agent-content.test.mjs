import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker from "../src/worker.js";
import { pageMarkdown, prefersMarkdown } from "../src/agent-content.js";

const db = new DatabaseSync(":memory:");
const catalog = JSON.parse(readFileSync("generated/seed.json", "utf8"));
for (const sql of catalog.seed) db.exec(sql);
const DB = {
  prepare(sql) {
    const statement = db.prepare(sql);
    let values = [];
    return {
      bind(...args) {
        values = args;
        return this;
      },
      first: (key) => statement.get(...values)?.[key],
      all: () => ({ results: statement.all(...values) }),
    };
  },
};
const origin = "https://binorytools.com";
const request = (path, options) =>
  worker.fetch(new Request(origin + path, options), {
    DB,
    SITE_ORIGIN: origin,
  });

test("Markdown conversion preserves code, entities, nested lists, tables and absolute links", () => {
  const html = `<html><head><script>secretHead()</script></head><body><header>Global navigation</header><main><h1>JSON &amp; IDs</h1><div id="work"><textarea>private editor</textarea><button>Run</button></div><p>Compare <code>9007199254740993</code>.</p><pre><code class="language-json">{&quot;id&quot;:9007199254740993,&quot;html&quot;:&quot;&lt;b&gt;&quot;}</code></pre><ol><li>First<ul><li>Nested</li></ul></li></ol><table><thead><tr><th>Field</th><th>Type</th></tr></thead><tbody><tr><td>id</td><td>string</td></tr></tbody></table><a href="../json-viewer/#tree">Viewer</a><script>secretMain()</script></main><footer>Global footer</footer></body></html>`;
  const markdown = pageMarkdown(html, origin + "/tools/json-formatter/");
  assert.match(markdown, /# JSON & IDs/);
  assert.match(markdown, /```json\n\{"id":9007199254740993,"html":"<b>"\}/);
  assert.match(markdown, /1\. First/);
  assert.match(markdown, /\* Nested/);
  assert.match(markdown, /\| Field\s*\| Type/);
  assert.ok(markdown.includes(origin + "/tools/json-viewer/#tree"));
  assert.doesNotMatch(
    markdown,
    /Global navigation|Global footer|secretHead|secretMain|private editor/,
  );
});

test("Accept negotiation respects explicit Markdown quality and the HTML default", () => {
  for (const accept of [
    "",
    "*/*",
    "text/html",
    "text/markdown;q=0",
    "text/html, text/markdown;q=0.5",
    "text/markdown;q=invalid",
  ])
    assert.equal(prefersMarkdown(accept), false, accept);
  for (const accept of [
    "text/markdown",
    "text/markdown, text/html;q=0.9",
    "TEXT/MARKDOWN; charset=utf-8",
    "text/html;q=0, text/markdown;q=0.8",
  ])
    assert.equal(prefersMarkdown(accept), true, accept);
});

test("Every localized llms.txt link resolves to a published Markdown page", async () => {
  for (const root of ["", "/zh", "/ja"]) {
    const response = await request(root + "/llms.txt");
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /^text\/plain/);
    const index = await response.text();
    assert.ok(index.startsWith("# binorytools\n"));
    assert.ok(index.includes(root + "/tools/json-to-zod/index.md"));
    assert.ok(index.includes(root + "/tools/base64url/index.md"));
    assert.ok(!index.includes("/tools/image-hosting/"));
    for (const [, href] of index.matchAll(
      /\]\((https:\/\/[^)]+index\.md)\)/g,
    )) {
      const page = await request(new URL(href).pathname);
      assert.equal(page.status, 200, href);
      assert.match(page.headers.get("content-type"), /^text\/markdown/);
      assert.match(page.headers.get("link"), /rel="canonical"/);
      const markdown = await page.text();
      assert.match(markdown, /# /, href);
      if (/\/tools\/[^/]+\/index\.md$/.test(href)) {
        const faq = markdown.match(
          /^## (?:Frequently asked questions|常见问题|よくある質問)\n([\s\S]*?)^## /m,
        );
        assert.ok(faq, href);
        const pairs = [...faq[1].matchAll(/^### (.+[?？])\n\n(\S.*)/gm)];
        assert.ok(pairs.length >= 3, href);
        assert.doesNotMatch(faq[1], /What input limits apply to|的输入限制是什么？|の入力制限は？/);
      }
    }
  }
});

test("HTML and Markdown share their content, canonical URL and discovery links", async () => {
  for (const root of ["", "/zh", "/ja"]) {
    const path = root + "/tools/json-formatter/";
    const html = await request(path);
    assert.equal(html.status, 200);
    assert.equal(html.headers.get("vary"), "Accept");
    assert.ok(
      (await html.text()).includes(
        `rel="alternate" type="text/markdown" href="${origin + path}index.md"`,
      ),
    );
    assert.ok(
      html.headers.get("link").includes(`<${origin + path}>; rel="canonical"`),
    );
    const explicit = await request(path + "index.md");
    const negotiated = await request(path, {
      headers: { Accept: "text/markdown" },
    });
    assert.equal(await explicit.text(), await negotiated.text());
    assert.equal(negotiated.headers.get("vary"), "Accept");
    const head = await request(path + "index.md", { method: "HEAD" });
    assert.equal(head.status, 200);
    assert.match(head.headers.get("content-type"), /^text\/markdown/);
    assert.equal(await head.text(), "");
    assert.equal(
      (await request(root + "/llms.txt", { method: "HEAD" })).status,
      200,
    );
  }
  const alias = await request("/tools/json-formatter.md");
  assert.equal(alias.status, 200);
  assert.equal(
    (await request("/en/tools/json-formatter/index.md")).headers.get(
      "location",
    ),
    origin + "/tools/json-formatter/index.md",
  );
});

test("Unknown Markdown pages return 404 and private API routes retain their behavior", async () => {
  for (const path of [
    "/missing/index.md",
    "/fr/llms.txt",
    "/tools/image-hosting/index.md",
    "/api/index.md",
  ])
    assert.equal((await request(path)).status, 404, path);
  assert.equal((await request("/llms.txt", { method: "POST" })).status, 405);
  const html404 = await request("/missing/");
  assert.equal(html404.status, 404);
  assert.doesNotMatch(await html404.text(), /type="text\/markdown"/);
});
