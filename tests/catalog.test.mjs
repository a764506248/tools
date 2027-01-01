import { developerTools } from "../src/developer-tool-config.js";
import { developerGuides } from "../src/developer-guides.js";
import { jwtGuides } from "../src/jwt-guides.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import { parse as parseYaml } from "yaml";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";
import { cleanJSON } from "../src/home-json.js";
import { formatterGuides } from "../src/formatter-guides.js";
import { formatterSamples } from "../src/formatter-samples.js";
import { convert } from "../src/convert.js";
import { sampleFor } from "../src/workspace.js";
import { toolQA } from "../src/tool-qa.js";
import { readFileSync } from "node:fs";
const origin = "https://test.example";
const db = new DatabaseSync(":memory:");
let writes = 0;
const DB = {
  prepare(sql) {
    const statement = db.prepare(sql);
    let args = [];
    return {
      sql,
      bind(...values) {
        args = values;
        return this;
      },
      first: (k) => statement.get(...args)?.[k],
      all: () => ({ results: statement.all(...args) }),
    };
  },
  batch(queries) {
    writes++;
    for (const q of queries) db.exec(q.sql);
  },
};
test("first visit seeds D1 and renders every localized canonical page", async () => {
  // D1 defers preparing SQL until first/all/batch; use the same timing in SQLite.
  const env = {
    IMAGES: {},
    DB: {
      ...DB,
      prepare: (sql) => ({
        sql,
        bind: (...args) => DB.prepare(sql).bind(...args),
        first: (k) => DB.prepare(sql).first(k),
        all: () => DB.prepare(sql).all(),
      }),
    },
  };
  const fetch = (path) => worker.fetch(new Request(new URL(path, origin)), env);
  const parser = new XMLParser();
  const readMap = async (path) => {
    const res = await fetch(path);
    assert.equal(res.status, 200, path);
    assert.match(res.headers.get("content-type"), /^application\/xml/);
    const xml = await res.text();
    assert.equal(XMLValidator.validate(xml), true, path);
    return parser.parse(xml);
  };
  const robots = await (await fetch("/robots.txt")).text();
  assert.ok(robots.includes("Sitemap: " + origin + "/sitemap.xml"));
  const index = await readMap("/sitemap.xml");
  const maps = index.sitemapindex.sitemap.map((m) => m.loc);
  assert.equal(maps.length, 9);
  assert.equal(new Set(maps).size, 9);
  const urls = [];
  for (const lang of ["en", "zh", "ja"]) {
    const root = origin + (lang === "en" ? "" : "/" + lang);
    for (const [kind, n] of Object.entries({
      pages: 6,
      tools: 119 + developerTools.length,
      guides:
        lang === "en"
          ? 37 +
            developerGuides.filter((guide) => guide.site !== "declaude").length
          : 31,
    })) {
      const map = origin + `/sitemap-${lang}-${kind}.xml`;
      assert.ok(maps.includes(map), map);
      const child = await readMap(map);
      const locations = child.urlset.url.map((r) => r.loc);
      assert.equal(locations.length, n, map);
      if (kind === "pages")
        assert.deepEqual(
          locations,
          ["/", "/tools/", "/guides/", "/about/", "/updates/", "/roadmap/"].map(
            (path) => root + path,
          ),
        );
      else
        for (const loc of locations) {
          assert.ok(loc.startsWith(root + "/" + kind + "/"), loc);
          assert.match(
            loc.slice(root.length),
            /^\/(tools|guides)\/[a-z0-9-]+\/$/,
          );
        }
      urls.push(...locations);
    }
  }
  assert.equal((await fetch("/sitemap-fr-tools.xml")).status, 404);
  assert.equal((await fetch("/sitemap-zh-private.xml")).status, 404);
  assert.equal(
    urls.length,
    474 +
      developerTools.length * 3 +
      developerGuides.filter((guide) => guide.site !== "declaude").length,
  );
  assert.equal(
    new Set(urls).size,
    474 +
      developerTools.length * 3 +
      developerGuides.filter((guide) => guide.site !== "declaude").length,
  );
  const titles = new Set();
  const edges = new Map();
  const intros = new Set(),
    questions = new Set();
  for (const url of urls) {
    const res = await fetch(url);
    assert.equal(res.status, 200, url);
    const html = await res.text();
    assert.doesNotMatch(html, /xxf|browser tools|ウェブツール|在线工具/i, url);
    assert.ok(html.includes('property="og:site_name" content="binorytools"'));
    assert.equal(html.match(/alt="">binorytools<\/a>/g)?.length, 2);
    const footers = [...html.matchAll(/<footer>(.*?)<\/footer>/gs)];
    assert.equal(footers.length, 1, url);
    const footer = footers[0][1];
    const external = [...footer.matchAll(/<a href="(https:[^"]+)"[^>]*>/g)];
    assert.deepEqual(
      external.map((link) => link[1]),
      ["https://christmasgiftbox.org/", "https://chinacarselect.com/"],
      url,
    );
    for (const [link] of external) {
      assert.match(link, /target="_blank"/);
      assert.match(link, /rel="noopener"/);
    }
    const locale = new URL(url).pathname.match(/^\/(zh|ja)\//)?.[1] || "en";
    const prefix = locale === "en" ? "" : "/" + locale;
    const navigation = html.match(/<nav>(.*?)<\/nav>/s)[1];
    assert.equal(navigation.match(/class="nav-group"/g)?.length, 6, url);
    const destinations = [
      ...navigation.matchAll(/href="([^"#]*\/tools\/[\w-]+\/)"/g),
    ].map((m) => origin + m[1]);
    const toolPages = urls.filter(
      (u) =>
        u.startsWith(origin + prefix + "/tools/") && !u.endsWith("/tools/"),
    );
    assert.deepEqual(destinations.sort(), toolPages.sort(), url);
    if (url === origin + prefix + "/tools/") {
      const directory = html.match(/<div id="directory"(.*?)id="empty"/s)[1];
      const listed = [
        ...directory.matchAll(/<article class="tool"[^>]*><a href="([^"]+)"/g),
      ].map((m) => origin + m[1]);
      assert.deepEqual(listed.sort(), toolPages.sort());
      assert.doesNotMatch(html, /class="legacy-tools"/);
    }
    for (const [, href] of footer.matchAll(/<a href="(\/[^"]+)"/g)) {
      if (href !== "/sitemap.xml")
        assert.equal(href.match(/^\/(zh|ja)\//)?.[1] || "en", locale, url);
    }
    for (const path of [
      "/tools/json-viewer/",
      "/tools/json-formatter/",
      "/guides/url-encode-special-characters/",
      "/guides/fix-json-syntax/",
    ]) {
      assert.ok(footer.includes('href="' + prefix + path + '"'), url);
    }
    assert.ok(html.includes('rel="canonical" href="' + url + '"'));
    const englishOnly =
      developerGuides.some((g) => url === origin + "/guides/" + g.slug + "/") ||
      jwtGuides.some(
        (g) => !g.existing && url === origin + "/guides/" + g.slug + "/",
      );
    assert.equal(html.match(/hreflang=/g)?.length, englishOnly ? 2 : 4);
    const title = html.match(/<title>(.*?)<\/title>/)[1];
    const blocks = Array.from(
      html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs),
      ([, json]) => JSON.parse(json),
    );
    const home = url === origin + prefix + "/";
    const siteHome = home && locale === "en";
    assert.equal(blocks.length, siteHome ? 2 : 1);
    const main = blocks.at(-1)["@graph"]?.[0] || blocks.at(-1);
    assert.equal(main.url, url);
    assert.equal(main.inLanguage, locale === "zh" ? "zh-Hans" : locale);
    assert.equal(main.publisher.name, "binorytools");
    assert.equal(main.publisher.url, origin + "/");
    assert.equal(main.publisher.logo, origin + "/mark.svg");
    assert.equal(main.isPartOf["@id"], origin + "/#website");
    if (siteHome) {
      const [site] = blocks;
      assert.equal(site["@context"], "https://schema.org");
      assert.equal(site["@type"], "WebSite");
      assert.equal(site["@id"], main.isPartOf["@id"]);
      assert.equal(site.name, "binorytools");
      assert.equal(site.url, origin + "/");
      assert.ok(site.description.startsWith("binorytools"));
      assert.deepEqual(site.inLanguage, ["en", "zh-Hans", "ja"]);
      assert.deepEqual(site.publisher, main.publisher);
    }
    if (home || toolPages.includes(url)) {
      assert.equal(main["@type"], "WebApplication");
      assert.equal(main["@id"], url + "#application");
      assert.equal(main.mainEntityOfPage, url);
      assert.equal(main.isAccessibleForFree, true);
      assert.equal(main.offers.price, 0);
      assert.equal(main.offers.priceCurrency, "USD");
    }
    if (/^\/(?:zh\/|ja\/)?guides\/[^/]+\/$/.test(new URL(url).pathname)) {
      assert.ok(["Article", "TechArticle"].includes(main["@type"]), url);
      assert.equal(main["@id"], url + "#article");
      assert.equal(main.mainEntityOfPage, url);
      assert.deepEqual(main.author, main.publisher);
      assert.ok(html.includes(`<div class="byline"><a href="${prefix}/about/">binorytools</a>`), url);
      for (const date of [main.datePublished, main.dateModified].filter(Boolean))
        assert.ok(html.includes(`<time datetime="${date}">`), url);
    }
    if (home) {
      assert.match(title, /^JSON .* \| binorytools$/);
      assert.doesNotMatch(
        html,
        /URL Encoder &(?:amp;)? JSON Formatter|free browser tools/i,
      );
      if (locale === "en") {
        assert.equal(
          title,
          "JSON Workspace – Edit &amp; Query API Responses | binorytools",
        );
        assert.ok(html.includes("<h1>JSON Workspace</h1>"));
        assert.equal(main.name, "JSON Workspace");
        assert.ok(html.includes("run JSONPath queries"));
      }
      assert.doesNotMatch(html, /data-share=|id="quick-share"/);
      const shortcuts = html.match(/<div class="guides">(.*?)<\/div>/s)[1];
      const hrefs = [...shortcuts.matchAll(/<a href="([^"]+)"/g)].map(
        (m) => m[1],
      );
      const services = ["url-shortener", "image-hosting"].map(
        (id) => prefix + "/tools/" + id + "/",
      );
      assert.equal(hrefs.length, 36);
      assert.equal(hrefs[2], prefix + "/tools/json-formatter/");
      assert.ok(!html.includes('name="keywords"'));
      assert.ok(html.includes('href="' + prefix + '/guides/m3u8-playback-errors/"'));
      for (const id of [
        "json-viewer",
        "url-encoder-decoder",
        "qr-code-generator",
        "image-compressor",
        "m3u8-player",
        "word-counter",
      ]) {
        assert.ok(hrefs.includes(prefix + "/tools/" + id + "/"));
      }
      assert.ok(services.every((href) => hrefs.includes(href)));
      assert.ok(html.includes(`property="og:title" content="${title}"`));
      assert.ok(html.includes(`name="twitter:title" content="${title}"`));
      assert.equal(new Set(hrefs).size, hrefs.length);

      assert.match(html, /class="json-desk no-wrap"/);
      assert.match(html, /<textarea id="input"/);
      assert.match(html, /<pre id="output"/);
      assert.equal(html.match(/"@type":"WebApplication"/g)?.length, 1);
      assert.ok(
        html.includes('href="' + prefix + '/guides/json-formatter-vscode/"'),
      );
    }
    assert.doesNotMatch(title, /\bFree\b|免费|無料/i);
    if (
      url.endsWith("/tools/json-viewer/") ||
      url.endsWith("/tools/json-formatter/") ||
      home
    ) {
      assert.match(html, /id="tree-view"/);
      assert.ok(html.includes('href="' + prefix + '/roadmap/"'));
      if (url.endsWith("/tools/json-viewer/"))
        assert.match(html, /data-mode-active="tree"/);
    }
    if (url.endsWith("/roadmap/")) {
      assert.match(html, /JSON to Excel/);
      assert.ok(html.includes('href="' + prefix + '/tools/json-viewer/"'));
      assert.doesNotMatch(html, /href="[^"]*json-to-excel/);
    }
    if (url === origin + "/tools/json-formatter/") {
      assert.equal(
        title,
        "JSON Formatter &amp; Validator Online | binorytools",
      );
      assert.ok(html.includes("<h1>JSON Formatter &amp; Validator</h1>"));
      const description = html.match(
        /<meta name="description" content="([^"]+)"/,
      )[1];
      const keywords = html.match(/<meta name="keywords" content="([^"]+)"/)[1];
      assert.ok(
        description.length <= 160 && description.includes("line and column"),
      );
      assert.ok(keywords.length <= 100 && keywords.includes("JSON Beautifier"));
      assert.match(html, /<h2>How to format JSON /);
      assert.doesNotMatch(html, /json formater|jsonformatter/i);
      for (const field of ['property="og', 'name="twitter']) {
        assert.ok(html.includes(`${field}:title" content="${title}"`));
        assert.ok(
          html.includes(`${field}:description" content="${description}"`),
        );
      }
    }
    assert.ok(!titles.has(title), title);
    titles.add(title);
    assert.ok(html.includes('property="og:url" content="' + url + '"'));
    assert.ok(
      html.includes(
        'hreflang="' +
          html.match(/<html lang="(.*?)"/)[1] +
          '" href="' +
          url +
          '"',
      ),
    );
    if (
      url.endsWith("/tools/url-encoder-decoder/") ||
      url.endsWith("/tools/json-formatter/")
    ) {
      assert.ok(html.includes('id="input"'));
      assert.ok(html.includes('id="output"'));
    }
    if (url.includes("/tools/") && !url.endsWith("/tools/")) {
      const manual = html.match(
        /<article class="manual">(.*?)<\/article>/s,
      )?.[1];
      assert.ok(manual, url);
      const intro = manual.match(/<section id="how">.*?<p>(.*?)<\/p>/s)[1];
      assert.ok(!intros.has(intro), url);
      intros.add(intro);
      assert.equal(manual.match(/<li>/g)?.length, 3, url);
      assert.match(
        manual,
        /<figure>.*?<pre><code>.+?<\/code><\/pre><\/figure>/s,
        url,
      );
      const faq = [
        ...manual.matchAll(/class="answer"><h3>(.+?)<\/h3><p>(.+?)<\/p>/g),
      ];
      const slug = new URL(url).pathname.split("/").at(-2);
      const community = toolQA[slug];
      const baseCount = { "diff-checker": 6, "yaml-validator": 4 }[slug] ?? 3;
      assert.ok(html.includes('id="work"') && html.indexOf('id="work"') < html.indexOf('id="faq"'), url);
      assert.ok(manual.indexOf('id="faq"') < manual.indexOf('id="how"'), url);
      assert.doesNotMatch(manual, /What input limits apply to|如何处理输入？|の入力制限は？/);
      for (const [index, [, q, a]] of faq.entries()) {
        assert.ok(manual.includes(`id="faq-${index + 1}" class="answer"`), url);
        assert.match(q, /[?？]$/, url + " " + q);
        assert.ok(a.trim(), url);
      }
      assert.ok(faq.length >= baseCount + Number(Boolean(community)), url);
      if (community) {
        const [question] = community.localized[["en", "zh", "ja"].indexOf(locale)];
        assert.equal(faq.at(-1)[1], question, url);
        assert.ok(manual.includes(`href="${community.source[1]}"`), url);
      }
      for (const [, q] of faq) {
        assert.ok(!questions.has(q), "Repeated question on " + url + ": " + q);
        questions.add(q);
      }
      assert.ok(
        manual.includes('class="next-tool" href="' + prefix + "/tools/"),
        url,
      );
      assert.ok(
        !manual.includes(
          'class="next-tool" href="' + new URL(url).pathname + '"',
        ),
        url,
      );
      if (locale === "en")
        assert.ok(manual.match(/<section/g).length >= 3, url);
    }
    const article = formatterGuides.find((g) =>
      url.endsWith("/guides/" + g.slug + "/"),
    );
    if (article) {
      const { slug } = article;
      assert.ok(
        html.includes(
          'href="' + prefix + "/tools/json-formatter/#example=" + slug + '"',
        ),
        url,
      );
      assert.ok(html.includes('"@type":"TechArticle"'), url);
      for (const id of article.related)
        assert.ok(
          html.includes('href="' + prefix + "/guides/" + id + '/"'),
          url,
        );
    }
    const outgoing = [];
    edges.set(url, outgoing);
    assert.equal(html.match(/<h1>/g)?.length, 1);
    for (const [, href] of html.matchAll(/<a [^>]*href="(\/[^"#]*)"/g)) {
      if (href.startsWith("/fixtures/")) {
        assert.deepEqual(
          readFileSync("dist" + href),
          readFileSync("public" + href),
        );
        continue;
      }
      if (href !== "/sitemap.xml") outgoing.push(origin + href);
      if (href !== "/sitemap.xml")
        assert.ok(urls.includes(origin + href), href);
    }
  }
  assert.equal(intros.size, 357 + developerTools.length * 3);

  const reached = new Set([origin + "/"]);
  for (const url of reached)
    for (const target of edges.get(url)) reached.add(target);
  assert.equal(reached.size, urls.length);
  assert.ok(edges.get(origin + "/").includes(origin + "/tools/"));
  assert.ok(
    edges.get(origin + "/").includes(origin + "/tools/json-formatter/"),
  );
  assert.ok(edges.get(origin + "/").includes(origin + "/tools/json-viewer/"));
  const notFound = await fetch("/token-generator-missing/");
  assert.equal(notFound.status, 404);
  assert.doesNotMatch(await notFound.text(), /application\/ld\+json/);
  assert.equal((await fetch("/zh")).status, 301);
  // Without the IMAGES binding, image hosting is excluded from public tools.
  const production = "https://binorytools.com";
  const withoutImages = (path) =>
    worker.fetch(
      new Request(new URL(path, "https://tools.764506248.workers.dev")),
      { DB: env.DB, SITE_ORIGIN: production },
    );
  for (const path of [
    "/api/images",
    "/i/123456789012.png",
    "/tools/image-hosting/",
    "/zh/tools/image-hosting/",
    "/ja/tools/image-hosting/",
  ]) {
    assert.equal((await withoutImages(path)).status, 404, path);
  }
  for (const lang of ["en", "zh", "ja"]) {
    const root = lang === "en" ? "" : "/" + lang;
    const xml = await (
      await withoutImages("/sitemap-" + lang + "-tools.xml")
    ).text();
    assert.equal(
      parser.parse(xml).urlset.url.length,
      118 + developerTools.length,
    );
    assert.doesNotMatch(xml, /image-hosting|workers\.dev/);
    for (const path of [
      "/",
      "/tools/",
      "/updates/",
      "/about/",
      "/tools/url-shortener/",
    ]) {
      const res = await withoutImages(root + path);
      assert.equal(res.status, 200);
      const html = await res.text();
      assert.doesNotMatch(
        html,
        /image-hosting|image hosting|图床|画像アップロード|workers\.dev/i,
      );
      assert.ok(
        html.includes(
          'rel="canonical" href="' + production + root + path + '"',
        ),
      );
      if (path === "/") {
        const nav = html.match(/<nav>(.*?)<\/nav>/s)[1];
        assert.equal(
          nav.match(/href="[^"#]*\/tools\/[\w-]+\/"/g)?.length,
          118 + developerTools.length,
        );
        const shortcuts = html.match(/<div class="guides">(.*?)<\/div>/s)[1];
        assert.equal(shortcuts.match(/<a href=/g)?.length, 36);
        assert.ok(shortcuts.startsWith(`<a href="${root}/tools/json-to-zod/"`));
        assert.ok(html.includes("JSONPath"));
        const summary = html.match(
          /<meta name="description" content="([^"]+)"/,
        )[1];
        assert.ok(
          summary.length <= 160 &&
            summary.includes("JSON") &&
            summary.includes("JSONPath"),
        );
      }
    }
  }
  assert.equal(writes, 1);
  assert.equal(
    db
      .prepare(
        "SELECT COUNT(*) AS n FROM xxf_keywords WHERE volume IS NOT NULL",
      )
      .get().n,
    9,
  );
  const metrics = db.prepare(
    "SELECT destination, volume, cpc_usd FROM xxf_keywords WHERE keyword=?",
  );
  for (const [term, volume, cpc] of [
    ["json formatter", 192300, 1.48],
    ["format json", 13540, 1.68],
    ["json formater", 3120, 4.53],
    ["jsonformatter", 3250, 3.52],
    ["json validator", 23290, 2.36],
  ]) {
    const path =
      term === "json validator"
        ? "/tools/json-validator/"
        : "/tools/json-formatter/";
    assert.deepEqual(
      { ...metrics.get(term) },
      { destination: path, volume, cpc_usd: cpc },
    );
  }
  for (const [term, path] of [
    ["http 503 errors", "/guides/http-503-service-unavailable/"],
    ["uri vs url", "/guides/uri-vs-url/"],
    ["yaml formatter", "/tools/yaml-validator/"],
    ["title case converter", "/tools/case-converter/"],
    ["token counter", "/tools/llm-token-counter/"],
    ["yaml to json", "/tools/yaml-to-json/"],
  ]) {
    assert.deepEqual(
      { ...metrics.get(term) },
      { destination: path, volume: null, cpc_usd: null },
    );
  }
});
test("text converters accept samples", async () => {
  for (const row of readFileSync("src/tools.txt", "utf8").trim().split("\n")) {
    const [id, category] = row.split("|");
    if (
      ["image", "video"].includes(category) ||
      [
        "regex-tester",
        "redirect-checker",
        "url-shortener",
        "json-viewer",
        "image-to-base64",
        "color-contrast-checker",
        "jsonpath-tester",
        "webrtc-ice-test",
        "webrtc-leak-test",
      ].includes(id)
    )
      continue;
    const result = await convert(id, sampleFor(id), {
      extra: "[]",
      n: id === "token-generator" ? 32 : 2,
      mode: id === "token-generator" ? "hex" : "auto",
    });
    assert.equal(typeof result, "string", id);
  }
});
test("colour contrast uses the displayed text colour over an opaque background", async () => {
  const contrast = (text, extra = "#ffffff") =>
    convert("color-contrast-checker", text, { extra });

  const displayed = await contrast("#999999");
  assert.match(displayed, /^contrast 2\.85:1\nfails WCAG AA normal text/);
  assert.equal(await contrast("rgba(0, 0, 0, 0.4)"), displayed);
  assert.equal(await contrast("#0006"), displayed);
  assert.match(await contrast("#000"), /^contrast 21\.00:1\npasses WCAG AA normal text/);
  assert.match(await contrast("transparent", "#2371a3"), /^contrast 1\.00:1/);
  assert.equal(
    await contrast("rgba(255, 0, 0, 0.2)", "#0000ff"),
    await contrast("#3300cc", "#0000ff"),
  );
  await assert.rejects(
    contrast("#000", "rgba(255, 255, 255, 0.5)"),
    /opaque background colour/,
  );
});

test("YAML formatting retains document data, comments and aliases", async () => {
  const fixture = '# defaults\ndefaults: &base\n    active: true\n    text: |-\n      hello\n      world\njob: *base\nname: "true"\n';
  const format = (source) => convert("yaml-validator", source, { mode: "format" });
  const result = await format(fixture);
  assert.match(result, /^# defaults\ndefaults: &base\n {2}active: true/m);
  assert.match(result, /^job: \*base$/m);
  assert.deepEqual(parseYaml(result), parseYaml(fixture));
  assert.equal(await format(result), result);
  await assert.rejects(format("name: 1\nname: 2"));
  await assert.rejects(format("name: Ada\n---\nname: Lin"));
  assert.match(await convert("yaml-validator", "name: Ada"), /^Valid YAML\n/);
});
test("YAML tools report unresolved application tags instead of changing them to strings", async () => {
  const included = "service:\n  config: !include sensors.yaml\n";
  for (const [id, options] of [
    ["yaml-to-json", {}],
    ["yaml-validator", {}],
    ["yaml-validator", { mode: "format" }],
  ]) {
    await assert.rejects(
      convert(id, included, options),
      /cannot resolve custom YAML tags[\s\S]*!include at line 2, column 11/,
    );
  }
  assert.deepEqual(
    JSON.parse(await convert("yaml-to-json", 'value: "!include sensors.yaml"\n')),
    { value: "!include sensors.yaml" },
  );
  await assert.rejects(
    convert("yaml-to-json", "name: Ada\n---\nname: Lin"),
    /multiple documents/,
  );
});
test("English title case preserves punctuation and legacy identifier modes", async () => {
  const heading = 'a guide to local tools: "getting started"\nwar and peace — a re-read';
  assert.equal(
    await convert("case-converter", heading, { mode: "heading" }),
    'A Guide to Local Tools: "Getting Started"\nWar and Peace — A Re-Read',
  );
  assert.equal(await convert("case-converter", "userProfileName", { mode: "title" }), "User Profile Name");
  assert.equal(await convert("case-converter", "userProfileName", { mode: "snake" }), "user_profile_name");
});
test("Unicode round trips, query strings, JWT dates and invalid content", async () => {
  const input = "上海 A+B & ☃";
  for (const id of [
    "url-encoder-decoder",
    "base64-encoder-decoder",
    "base64url",
    "json-escape-unescape",
    "html-entity-encoder-decoder",
  ]) {
    assert.equal(
      await convert(id, await convert(id, input), { mode: "decode" }),
      input,
    );
  }
  assert.equal(await convert("url-query-builder", "q=A+B C"), "q=A%2BB+C");
  const jwt = JSON.parse(
    await convert("jwt-decoder", sampleFor("jwt-decoder")),
  );
  assert.equal(jwt.UTC.exp, "2023-11-14T22:13:20.000Z");
  assert.equal(jwt.payload.sub, "42");
  await assert.rejects(convert("jwt-decoder", "bad"));
  await assert.rejects(
    convert("url-encoder-decoder", "%zz", { mode: "decode" }),
  );
  await assert.rejects(convert("json-validator", '{"x":1,}'));
  assert.equal(
    await convert("sha256-generator", "abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
});
test("URL modes preserve components, forms and full addresses", async () => {
  const samples = [
    ["component", "A+B & C", "A%2BB%20%26%20C"],
    ["form", "A+B & C", "A%2BB+%26+C"],
    [
      "uri",
      "https://example.org/tea shop?q=green",
      "https://example.org/tea%20shop?q=green",
    ],
    ["strict", "!'()*", "%21%27%28%29%2A"],
  ];
  for (const [scope, raw, encoded] of samples) {
    assert.equal(await convert("url-encoder-decoder", raw, { scope }), encoded);
    assert.equal(
      await convert("url-encoder-decoder", encoded, { scope, mode: "decode" }),
      raw,
    );
  }
});
test("formatting and minifying preserve JSON tokens", async () => {
  const sample = String.raw`{"id":9007199254740993,"id":1.200e-8,"name":"a } , \" b","items":[{},[],true,null],"1":"\u00ff"}`;
  const out = await convert("json-formatter", sample, { n: "tab" });
  assert.ok(out.includes('\n\t"id": 9007199254740993,'));
  assert.equal(await convert("json-minifier", out), sample);
  assert.equal(
    await convert("json-formatter", out, { mode: "minify" }),
    sample,
  );
  await assert.rejects(
    convert("json-formatter", '{\n"key":,}'),
    /Line 2, column 7/,
  );
});

test("CSV reports duplicate header mappings while preserving JSON rows", async () => {
  const warnings = [];
  const options = { onWarning: (warning) => warnings.push(warning) };
  const repeated = 'id,"value, USD","value, USD"\n007,planned,actual';
  assert.deepEqual(JSON.parse(await convert("csv-to-json", repeated, options)), [
    { id: "007", "value, USD": "planned", "value, USD_1": "actual" },
  ]);
  assert.deepEqual(warnings, [
    'Duplicate headers renamed · "value, USD" → "value, USD_1"',
  ]);
  warnings.length = 0;
  await convert("csv-to-json", "id,planned,actual\n007,8,9", options);
  await assert.rejects(convert("csv-to-json", "id,value,value\n007,one", options));
  assert.deepEqual(warnings, []);
});

test("CSV reports the field error when delimiter detection falls back to a comma", async () => {
  await assert.rejects(
    convert("csv-to-json", "sku,qty\n001\n002,1"),
    /Too few fields: expected 2 fields but parsed 1/,
  );
  assert.deepEqual(JSON.parse(await convert("csv-to-json", "sku\n001\n002")), [
    { sku: "001" },
    { sku: "002" },
  ]);
});

test("worked examples match the browser converters", async () => {
  const book = readFileSync("src/handbook.txt", "utf8")
    .trim()
    .split(/\r?\n\s*\r?\n/);
  const examples = new Map(
    book.map((block) => {
      const [id, , ...example] = block.split(/\r?\n/)[0].split("|");
      return [id, example.join("|").replaceAll("↵", "\n")];
    }),
  );
  for (const id of [
    "json-to-csv",
    "url-query-builder",
    "duplicate-line-remover",
    "json-minifier",
    "json-escape-unescape",
    "base64-encoder-decoder",
    "sha256-generator",
    "html-entity-encoder-decoder",
    "css-formatter-minifier",
    "json-to-typescript",
    "json-to-zod",
    "json-to-xml",
    "json-to-html-table",
    "json-to-markdown-table",
    "json-to-yaml",
    "yaml-to-json",
    "csv-to-json",
    "xml-to-json",
    "json-key-sorter",
    "json-validator",
    "json-to-json-schema",
  ]) {
    const [input, expected] = examples.get(id).split(/\s*→ /);
    const result = await convert(id, input, {
      mode: id === "css-formatter-minifier" ? "decode" : "encode",
    });
    if (
      [
        "json-to-xml",
        "json-to-html-table",
        "json-to-markdown-table",
        "json-to-yaml",
        "json-to-json-schema",
      ].includes(id)
    ) {
      const compact = (s) => s.replace(/\s+/g, "");
      assert.ok(compact(result).includes(compact(expected)), id);
    } else if (
      [
        "yaml-to-json",
        "csv-to-json",
        "xml-to-json",
        "json-key-sorter",
        "json-validator",
      ].includes(id)
    ) {
      assert.deepEqual(JSON.parse(result), JSON.parse(expected), id);
    } else assert.equal(result.replaceAll("\r\n", "\n"), expected, id);
  }
  for (const line of examples.get("base64url").split("\n")) {
    const [input, expected] = line.split(" → ");
    assert.equal(await convert("base64url", input), expected);
  }
  assert.equal(
    "return_to=" +
      (await convert(
        "url-encoder-decoder",
        "https://example.org/shop?q=tea&page=2",
      )),
    examples.get("url-encoder-decoder"),
  );
});

test("formatter guides have distinct examples, local backlinks and query targets", async () => {
  const seed = JSON.parse(readFileSync("generated/seed.json", "utf8"));
  const catalog = new DatabaseSync(":memory:");
  for (const statement of seed.seed) catalog.exec(statement);
  const page = catalog.prepare(
    "SELECT * FROM xxf_pages WHERE locale=? AND path=?",
  );
  const target = catalog.prepare(
    "SELECT destination FROM xxf_keywords WHERE keyword=?",
  );
  assert.equal(formatterGuides.length, 10);
  assert.equal(new Set(Object.values(formatterSamples)).size, 10);
  const descriptions = new Set(),
    paragraphs = new Set();
  for (const { slug, terms } of formatterGuides) {
    const path = "/guides/" + slug + "/";
    for (const key of terms) assert.equal(target.get(key).destination, path);
    for (const locale of ["en", "zh", "ja"]) {
      const record = page.get(locale, path);
      assert.equal(record.related, "json-formatter");
      descriptions.add(record.description);
      const article = JSON.parse(record.example);
      for (const p of [article.lead, article.action, article.conclusion]) {
        assert.ok(p);
        paragraphs.add(p);
      }
      assert.equal(article.sample, formatterSamples[slug]);
    }
  }
  assert.equal(descriptions.size, 30);
  assert.equal(paragraphs.size, 90);
  for (const key of [
    "json-formatter",
    "json formatter online",
    "json formatter and validator",
  ])
    assert.equal(target.get(key).destination, "/tools/json-formatter/");
  await assert.rejects(
    convert(
      "json-formatter",
      formatterSamples["json-formatter-and-validator-errors"],
    ),
    /Line 1, column 8 .*ColonExpected/,
  );
  const unescaped = await convert(
    "json-escape-unescape",
    formatterSamples["format-escaped-json-string"],
    { mode: "decode" },
  );
  assert.equal(JSON.parse(unescaped).note, "first\nsecond");
  const large = formatterSamples["format-json-large-integers"];
  assert.equal(
    await convert("json-formatter", large, { mode: "minify" }),
    large,
  );
  catalog.close();
});

test("homepage JSON repair removes only comments and trailing commas", () => {
  const data =
    '{"url":"https://a.test/*text*/","n":9007199254740993,"n":[1e+12,],// note';
  const result = cleanJSON(data + "\n}");
  assert.equal(
    result,
    '{"url":"https://a.test/*text*/","n":9007199254740993,"n":[1e+12] \n}',
  );
  assert.equal(cleanJSON("[1, /* ok */ ]"), "[1   ]");
  for (const bad of [
    "[1,,]",
    "[,]",
    "{ /* empty */ ,}",
    "1/* break */2",
    '{"k":1 /*',
    '{"k":}',
    "[1,2]",
    "invalid",
  ]) {
    assert.equal(cleanJSON(bad), null, bad);
  }
});
