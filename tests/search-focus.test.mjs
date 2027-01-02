import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { XMLParser } from "fast-xml-parser";
import { queryJSON } from "../src/json-query.js";
import { convert } from "../src/convert.js";
import worker from "../src/worker.js";
import { indexNowKey, indexNowKeyPath } from "../src/indexnow.js";
import { zhSearchMetadata } from "../src/zh-search-metadata.js";
import { priorityTools } from "../src/topics.js";
import { developerGuides } from "../src/developer-guides.js";
import { developerTools } from "../src/developer-tool-config.js";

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
const request = (path) =>
  worker.fetch(new Request(origin + path), { DB, SITE_ORIGIN: origin });

test("IndexNow serves the public verification key at the site root", async () => {
  const response = await request(indexNowKeyPath);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /^text\/plain/);
  assert.equal(await response.text(), indexNowKey);
  const head = await worker.fetch(new Request(origin + indexNowKeyPath, { method: "HEAD" }), {
    SITE_ORIGIN: origin,
  });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
  assert.doesNotMatch(await (await request("/sitemap.xml")).text(), new RegExp(indexNowKey));
});

test("Chinese SEO descriptions and titles render on their canonical pages", async () => {
  for (const [path, { description, title }] of Object.entries(zhSearchMetadata)) {
    const url = origin + "/zh" + path;
    const response = await request("/zh" + path);
    assert.equal(response.status, 200, url);
    const html = await response.text();
    assert.ok(html.includes(`<meta name="description" content="${description}">`), url);
    assert.ok(html.includes(`<meta property="og:description" content="${description}">`), url);
    assert.ok(html.includes(`<link rel="canonical" href="${url}">`), url);
    if (title) assert.ok(html.includes(`<title>${title} | binorytools</title>`), url);
  }
});

test("HTTP pages redirect to the configured HTTPS origin while keeping path and query", async () => {
  for (const path of [
    "/",
    "/tools/json-to-zod/?source=a%20b",
    "/ja/tools/m3u8-player/",
    "/sitemap.xml",
    "//external.example/path?source=internal",
  ]) {
    for (const method of ["GET", "HEAD"]) {
      const response = await worker.fetch(
        new Request("http://binorytools.com" + path, { method }),
        { DB, SITE_ORIGIN: origin },
      );
      assert.equal(response.status, 301);
      assert.equal(response.headers.get("location"), origin + path);
      assert.equal(await response.text(), "");
    }
  }
  assert.equal(
    (
      await worker.fetch(new Request("http://localhost:8793/"), {
        DB,
        SITE_ORIGIN: origin,
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await worker.fetch(new Request("https://tools.example.workers.dev/"), {
        DB,
        SITE_ORIGIN: origin,
      })
    ).status,
    200,
  );
});

test("legacy token generator URLs redirect directly to the canonical tool", async () => {
  const search = "?source=a%20b&next=%2Fdocs%2F";
  const path = "/tools/token-generator/";
  for (const host of ["http://binorytools.com", origin]) {
    for (const legacy of ["/token-generator", "/token-generator/", "/en/token-generator", "/en/token-generator/"]) {
      for (const method of ["GET", "HEAD"]) {
        const response = await worker.fetch(
          new Request(host + legacy + search, { method }),
          { SITE_ORIGIN: origin },
        );
        assert.equal(response.status, 301);
        assert.equal(response.headers.get("location"), origin + path + search);
      }
    }
  }
  const destination = await request(path + search);
  assert.equal(destination.status, 200);
  assert.ok((await destination.text()).includes(`rel="canonical" href="${origin + path}"`));
});

test("localized homepages and directories expose priority tools and current catalog counts", async () => {
  assert.equal(priorityTools.length, 10);
  const toolCount = String(118 + developerTools.length);
  for (const prefix of ["", "/zh", "/ja"]) {
    for (const path of ["/", "/tools/"]) {
      const html = await (await request(prefix + path)).text();
      assert.ok(
        html
          .match(/name="description" content="([^"]*)"/)[1]
          .includes(toolCount),
      );
      if (path === "/tools/") {
        const focus = html.match(/id="focus-tools"(.*?)<\/div><\/div>/s)?.[1];
        assert.ok(focus);
        const links = [...focus.matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]);
        assert.deepEqual(
          links,
          priorityTools.slice(0, 2).map((id) => prefix + "/tools/" + id + "/"),
        );
        assert.ok(html.match(/<title>(.*?)<\/title>/)[1].includes(toolCount));
      } else {
        const shortcuts = html.match(/<div class="guides">(.*?)<\/div>/s)[1];
        for (const id of priorityTools)
          assert.ok(shortcuts.includes(prefix + "/tools/" + id + "/"), id);
        assert.ok(
          html.indexOf('class="json-desk') < html.indexOf('class="home-links"'),
        );
        assert.ok(!html.includes('id="focus-tools"'));
      }
    }
    for (const id of priorityTools.slice(0, 2)) {
      const html = await (await request(prefix + "/tools/" + id + "/")).text();
      assert.ok(html.includes('id="worked-checks"'));
      assert.ok(
        html.includes(
          id === "json-to-zod" ? "schema.safeParse" : "part0000.ts",
        ),
      );
      assert.equal(html.match(/<h1>/g).length, 1);
      assert.ok(
        html.includes(`rel="canonical" href="${origin}${prefix}/tools/${id}/"`),
      );
    }
  }
});

test("homepages demonstrate a working order query and leave formatting to a distinct landing page", async () => {
  for (const [prefix, heading] of [
    ["", "JSON Workspace"],
    ["/zh", "JSON 工作台"],
    ["/ja", "JSON ワークスペース"],
  ]) {
    const home = await (await request(prefix + "/")).text();
    const formatter = await (await request(prefix + "/tools/json-formatter/")).text();
    assert.ok(home.includes(`<h1>${heading}</h1>`));
    assert.ok(!formatter.includes(heading));
    const sample = home.match(/<textarea id="input"[^>]*>(.*?)<\/textarea>/s)[1];
    const path = home.match(/id="json-path" value="([^"]+)"/)[1];
    assert.ok(home.includes(`<code>${path}</code>`));
    assert.deepEqual(JSON.parse(queryJSON(sample, path).text), ["tea"]);
    const edited = JSON.parse(sample);
    edited.items[1].qty = 3;
    assert.deepEqual(JSON.parse(queryJSON(JSON.stringify(edited), path).text), ["tea", "coffee"]);
    assert.ok(!formatter.includes(sample));
    assert.ok(formatter.includes('id="json-path" value="$..name"'));
  }
});

test("localized redirect guides link to a HAR with two hops that return to the start", async () => {
  const fixture = "/fixtures/redirect-loop.har";
  const sample = readFileSync("dist" + fixture, "utf8");
  const { entries } = JSON.parse(sample).log;
  assert.deepEqual(entries.map(({ response }) => response.status), [301, 302]);
  for (const [i, { request, response }] of entries.entries()) {
    const location = response.headers.find((header) => header.name === "Location").value;
    assert.equal(new URL(location, request.url).href, entries[(i + 1) % entries.length].request.url);
  }
  const preview = await convert("har-file-viewer", sample);
  assert.match(preview, /GET\s+301[^\n]+\/start/);
  assert.match(preview, /GET\s+302[^\n]+\/next/);
  for (const prefix of ["", "/zh", "/ja"]) {
    const page = await request(prefix + "/guides/redirect-final-url/");
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.ok(html.includes('href="' + fixture + '" download'));
    assert.ok(html.includes('href="' + prefix + '/tools/har-file-viewer/"'));
  }
});

test("sitemap lastmod marks changed existing pages and preserves the public URL set", async () => {
  const parser = new XMLParser();
  let count = 0;
  for (const locale of ["en", "zh", "ja"]) {
    for (const kind of ["pages", "tools", "guides"]) {
      const xml = await (
        await request(`/sitemap-${locale}-${kind}.xml`)
      ).text();
      const rows = parser.parse(xml).urlset.url;
      count += rows.length;
      const changed = {
        pages: [["/", "2026-12-28"], ["/tools/", "2026-12-21"]],
        tools: [
          ...priorityTools.slice(0, 2).map((id) => [`/tools/${id}/`, "2026-12-31"]),
          ["/tools/decimal-to-hex/", "2026-12-31"],
          ["/tools/video-to-m3u8/", "2026-12-31"],
        ],
        guides: [
          ["/guides/unix-seconds-milliseconds/", "2026-12-23"],
          ["/guides/redirect-final-url/", "2027-01-02"],
        ],
      }[kind];
      const prefix = locale === "en" ? "" : "/" + locale;
      for (const [path, date] of changed)
        assert.equal(
          rows.find((r) => r.loc === origin + prefix + path)?.lastmod,
          date,
        );
    }
  }
  assert.equal(
    count,
    471 +
      developerTools.length * 3 +
      developerGuides.filter((guide) => guide.site !== "declaude").length,
  );
});
