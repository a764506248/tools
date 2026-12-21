import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker from "../src/worker.js";
import { declaudeSchema } from "../src/declaude.js";

const origin = "https://declaude.binorytools.com";
const seed = JSON.parse(readFileSync("generated/seed.json", "utf8"));

function fixture() {
  const db = new DatabaseSync(":memory:");
  for (const sql of seed.seed) db.exec(sql);
  const DB = {
    prepare(sql) {
      let args = [];
      return {
        sql,
        bind(...values) {
          args = values;
          return this;
        },
        first(key) {
          const row = db.prepare(sql).get(...args);
          return key ? row?.[key] : row;
        },
        all() {
          return { results: db.prepare(sql).all(...args) };
        },
      };
    },
    batch(statements) {
      db.exec("BEGIN");
      try {
        const values = statements.map((s) => s.all());
        db.exec("COMMIT");
        return values;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  };
  const env = { DB, SITE_ORIGIN: "https://binorytools.com" };
  const call = (path = "/", options = {}, host = origin) =>
    worker.fetch(new Request(host + path, options), env);
  const browser = async () =>
    (await call()).headers.get("set-cookie").split(";")[0];
  const vote = (cookie, source = origin) =>
    call("/api/vote", {
      method: "POST",
      headers: { Cookie: cookie, Origin: source },
    });
  return { db, env, call, browser, vote };
}

test("Declaude subdomain has independent SEO, server-rendered totals and isolated routing", async () => {
  const { call } = fixture();
  const response = await call();
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(
    html,
    /rel="canonical" href="https:\/\/declaude.binorytools.com\/"/,
  );
  assert.equal(html.match(/<h1>/g).length, 1);
  assert.match(html, /id="pledge-count" aria-live="polite">0<\/p>/);
  assert.match(
    response.headers.get("set-cookie"),
    /HttpOnly; SameSite=Lax; Max-Age=31536000; Secure/,
  );
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.match(html, /id="cancel"/);
  assert.match(html, /id="uninstall"/);
  assert.match(html, /Apple App Store/);
  assert.match(html, /Google Play/);
  assert.match(html, /Claude Desktop on macOS/);
  assert.match(html, /Claude Desktop on Windows/);
  assert.match(html, /npm uninstall -g @anthropic-ai\/claude-code/);
  assert.match(html, /winget uninstall Anthropic.ClaudeCode/);
  assert.match(html, /data-copy-command/);
  assert.match(
    await (await call("/sitemap.xml")).text(),
    /<loc>https:\/\/declaude.binorytools.com\/<\/loc>/,
  );
  assert.match(await (await call("/robots.txt")).text(), /Disallow: \/api\//);
  assert.equal((await call("/tools/")).status, 404);
  assert.equal((await call("/", { method: "HEAD" })).status, 200);
  assert.equal(await (await call("/", { method: "HEAD" })).text(), "");
  assert.equal(
    (await call("/", {}, "http://declaude.binorytools.com")).headers.get(
      "location",
    ),
    origin + "/",
  );
  const main = await (await call("/", {}, "https://binorytools.com")).text();
  assert.ok(main.includes("<h1>JSON Formatter</h1>"));
  const local = await (
    await call("/declaude/", {}, "http://localhost:8793")
  ).text();
  assert.ok(local.includes('data-endpoint="/declaude/api/vote"'));
});

test("concurrent votes and retries add one pledge per browser and survive schema redeployment", async () => {
  const { db, browser, vote, call } = fixture();
  const cookie = await browser();
  const attempts = await Promise.all(
    Array.from({ length: 40 }, () => vote(cookie)),
  );
  assert.equal(attempts.filter((r) => r.status === 201).length, 1);
  assert.equal(attempts.filter((r) => r.status === 200).length, 39);
  assert.deepEqual(await (await vote(cookie)).json(), {
    total: 1,
    voted: true,
    counted: false,
  });
  const firstVote = await (await call("/", { headers: { Cookie: cookie } })).text();
  assert.match(firstVote, /id="pledge-label">pledge to stop using Claude/);
  const others = await Promise.all(Array.from({ length: 20 }, () => browser()));
  await Promise.all(others.map((c) => vote(c)));
  assert.equal(
    db.prepare("SELECT count(*) AS total FROM declaude_votes").get().total,
    21,
  );
  assert.equal(db.prepare("SELECT total FROM declaude_total").get().total, 21);
  for (const sql of declaudeSchema) db.exec(sql);
  for (const sql of seed.seed) db.exec(sql);
  assert.equal(db.prepare("SELECT total FROM declaude_total").get().total, 21);
  const reloaded = await (
    await call("/", { headers: { Cookie: cookie } })
  ).text();
  assert.match(reloaded, /data-endpoint="\/api\/vote" disabled/);
  assert.match(reloaded, /Your pledge is recorded/);
  assert.match(reloaded, /id="pledge-label">pledges to stop using Claude/);
});

test("invalid origins, missing cookies, rate limits and storage failures preserve the vote total", async () => {
  const { db, env, call, browser, vote } = fixture();
  const cookie = await browser();
  assert.equal((await vote(cookie, "https://external.example")).status, 403);
  assert.equal((await vote("invalid")).status, 409);
  assert.equal((await call("/api/vote", { method: "DELETE" })).status, 405);
  env.BURST = { limit: async () => ({ success: false }) };
  assert.equal((await vote(cookie)).status, 429);
  delete env.BURST;
  assert.equal(db.prepare("SELECT total FROM declaude_total").get().total, 0);
  db.exec("DROP TRIGGER declaude_vote_added");
  db.exec(
    "CREATE TRIGGER force_failure AFTER INSERT ON declaude_votes BEGIN SELECT RAISE(ABORT, 'test failure'); END",
  );
  const failed = await vote(cookie);
  assert.equal(failed.status, 503);
  assert.equal(
    db.prepare("SELECT count(*) AS total FROM declaude_votes").get().total,
    0,
  );
  assert.equal(db.prepare("SELECT total FROM declaude_total").get().total, 0);
});
