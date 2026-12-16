import { test } from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { jwtGuides, jwtGuideSlugs } from "../src/jwt-guides.js";
import { jwtSample, jwtExampleSlugs } from "../src/jwt-samples.js";
import { convert } from "../src/convert.js";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import worker from "../src/worker.js";
test("JWT articles remain English-only and sample links use the public fixture", async () => {
  const db = new DatabaseSync(":memory:");
  const seed = JSON.parse(fs.readFileSync("generated/seed.json", "utf8"));
  for (const sql of seed.seed) db.exec(sql);
  const DB = {
    prepare(sql) {
      const stmt = db.prepare(sql);
      let args = [];
      return {
        bind(...x) {
          args = x;
          return this;
        },
        first: (k) => stmt.get(...args)?.[k],
        all: () => ({ results: stmt.all(...args) }),
      };
    },
  };
  const request = (path) =>
    worker.fetch(new Request("https://test.example" + path), { DB });
  for (const a of jwtGuides) {
    const path = "/guides/" + a.slug + "/";
    const res = await request(path);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(
      html.includes('href="/tools/jwt-decoder/#jwt-example=' + a.slug + '"'),
    );
    assert.match(html, /datePublished.*2026-12-16/);
    for (const lang of ["zh", "ja"]) {
      assert.equal(
        (await request("/" + lang + path)).status,
        a.existing ? 200 : 404,
      );
      const map = await (
        await request("/sitemap-" + lang + "-guides.xml")
      ).text();
      if (!a.existing) {
        assert.ok(!map.includes(path));
        assert.ok(
          !html.includes(
            'hreflang="' + (lang === "zh" ? "zh-Hans" : lang) + '"',
          ),
        );
        assert.ok(!html.includes('href="/' + lang + path + '"'));
      }
    }
    for (const word of a.terms)
      assert.equal(
        db
          .prepare("SELECT destination FROM xxf_keywords WHERE keyword=?")
          .get(word).destination,
        path,
      );
  }
  assert.deepEqual(jwtGuideSlugs, jwtExampleSlugs);
  const tool = await (await request("/tools/jwt-decoder/")).text();
  for (const a of jwtGuides)
    assert.ok(tool.includes('href="/guides/' + a.slug + '/"'));
  assert.match(tool, /<h1>JWT Decoder<\/h1>/);
  for (const term of ["jwtdecoder", "jwt decoder", "jwt token decoder"])
    assert.equal(
      db
        .prepare("SELECT destination FROM xxf_keywords WHERE keyword=?")
        .get(term).destination,
      "/tools/jwt-decoder/",
    );
  db.close();
});
test("JavaScript article decodes Unicode and rejects malformed inputs", async () => {
  const fn = jwtGuides.find((a) => a.slug === "decode-jwt-javascript")
    .sections[0].code;
  const decode = runInNewContext(fn + ";decodeJwtPayload", {
    atob,
    TextDecoder,
    Uint8Array,
  });
  const result = decode("Bearer " + jwtSample);
  assert.equal(result.name, "Zoë 上海");
  assert.equal(result.sub, "demo-42");
  for (const bad of ["hello", "x.a.x", "x.W10.x", "x.####.x"])
    assert.throws(() => decode(bad));
  const tool = JSON.parse(await convert("jwt-decoder", jwtSample));
  assert.equal(tool.payload.name, result.name);
  assert.equal(tool.UTC.exp, "2023-11-14T23:13:20.000Z");
  assert.equal(tool.notice, "Signature not verified");
});
