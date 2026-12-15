import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";
import { quotaDay, imageMime } from "../src/share-api.js";
import sharp from "sharp";

const origin = "https://tools.example";
const url = "https://example.org/shop?q=tea%20time&tag=1#stock";
const image = sharp({
  create: { width: 10, height: 10, channels: 3, background: "blue" },
});
const png = await image.png().toBuffer();

function database() {
  const db = new DatabaseSync(":memory:");
  const DB = {
    prepare(sql) {
      let args = [];
      return {
        bind(...values) {
          args = /\?\d/.test(sql)
            ? [Object.fromEntries(values.map((v, i) => [i + 1, v]))]
            : values;
          return this;
        },
        first(col) {
          const row = db.prepare(sql).get(...args);
          return col ? row?.[col] : row;
        },
        all() {
          return {
            results: db.prepare(sql).all(...args),
            meta: { size_after: DB.size },
          };
        },
        run() {
          if (DB.failure && sql.startsWith("INSERT INTO shares"))
            throw DB.failure;
          return db.prepare(sql).run(...args);
        },
      };
    },
    batch(statements) {
      db.exec("BEGIN");
      try {
        const results = statements.map((s) => s.all());
        db.exec("COMMIT");
        return results;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  };
  return { DB, db };
}

function enableShards(env) {
  env.LINK_DB_LIMIT_BYTES = "475000000";
  const shards = [env.DB];
  for (let i = 2; i <= 5; i++) {
    const { DB } = database();
    env["LINKS_" + i] = DB;
    shards.push(DB);
  }
  return shards;
}

async function fixture() {
  const { db, DB } = database();
  const files = new Map();
  const env = {
    DB,
    IMAGES: {
      async put(id, body) {
        files.set(id, { body, size: body.length });
        return files.get(id);
      },
      async get(id) {
        return files.get(id);
      },
      async head(id) {
        return files.get(id);
      },
      async delete(id) {
        files.delete(id);
      },
    },
  };
  const call = (path, options) =>
    worker.fetch(new Request(new URL(path, origin), options), env);
  await call("/");
  const post = (
    kind = "links",
    ip = "192.0.2.4",
    fp = "a",
    body,
    headers = {},
  ) =>
    call("/api/" + kind, {
      method: "POST",
      headers: {
        Origin: origin,
        "CF-Connecting-IP": ip,
        "X-Browser-Digest": fp.repeat(64),
        "Content-Type": kind === "links" ? "application/json" : "image/png",
        ...headers,
      },
      body: body ?? (kind === "links" ? JSON.stringify({ url }) : png),
    });
  const remove = (code, token) =>
    call("/api/shares/" + code, {
      method: "DELETE",
      headers: {
        Origin: origin,
        "CF-Connecting-IP": "192.0.2.4",
        "X-Delete-Token": token,
      },
    });
  return { env, db, files, call, post, remove };
}

test("concurrent D1 quota claims stop at 50 links and 20 images for either identifier", async () => {
  const { db, post, env } = await fixture();
  for (const [kind, total] of [
    ["links", 50],
    ["images", 20],
  ]) {
    const results = await Promise.all(
      Array.from({ length: total + 5 }, () => post(kind)),
    );
    assert.equal(results.filter((r) => r.status === 201).length, total);
    assert.equal(results.filter((r) => r.status === 429).length, 5);
    assert.equal((await post(kind, "192.0.2.5")).status, 429);
    const exhausted = await post(kind, "192.0.2.4", "b");
    assert.equal(exhausted.status, 429);
    assert.ok(+exhausted.headers.get("Retry-After") > 0);
    assert.equal((await post(kind, "192.0.2.5", "b")).status, 201);
  }
  assert.equal(db.prepare("SELECT count(*) n FROM shares").get().n, 72);
  const row = db.prepare("SELECT * FROM share_usage LIMIT 1").get();
  assert.match(row.network, /^[0-9a-f]{64}$/);
  assert.notEqual(row.browser, "a".repeat(64));
  const midnight = Date.parse("2026-12-16T00:00:00+08:00");
  assert.equal(quotaDay(midnight) - quotaDay(midnight - 1), 1);
  db.exec("UPDATE share_usage SET day=day-1");
  assert.equal((await post()).status, 201);
  await worker.scheduled({ scheduledTime: Date.now() }, env);
  assert.equal(db.prepare("SELECT count(*) n FROM share_usage").get().n, 1);
  assert.equal(db.prepare("SELECT count(*) n FROM shares").get().n, 73);
});

test("anonymous readers get a redirect or original image, deletion needs the owner key", async () => {
  const { db, post, call, remove, files } = await fixture();
  for (const kind of ["links", "images"]) {
    const created = await post(kind);
    assert.equal(created.status, 201);
    const item = await created.json();
    const response = await call(item.url);
    assert.match(response.headers.get("X-Robots-Tag"), /noindex/);
    if (kind === "links") {
      assert.equal(response.status, 302);
      assert.equal(response.headers.get("location"), url);
    } else {
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("content-type"), "image/png");
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), png);
      assert.equal((await call(item.url.replace(".png", ".jpg"))).status, 404);
    }
    const head = await call(item.url, { method: "HEAD" });
    assert.equal(head.status, response.status);
    assert.equal(head.body, null);
    assert.equal((await remove(item.code, "x".repeat(32))).status, 404);
    assert.equal((await call(item.url)).status, response.status);
    assert.equal((await remove(item.code, item.token)).status, 204);
    assert.equal((await call(item.url)).status, 404);
  }
  assert.equal(files.size, 0);
  assert.equal(db.prepare("SELECT count(*) n FROM share_usage").get().n, 2);
});

test("reject unsafe submissions and release image quota on R2 failure", async () => {
  const { db, post, env } = await fixture();
  for (const bad of [
    "javascript:alert(1)",
    "file:///a",
    "http://127.0.0.1/",
    "http://[::1]/",
    "https://a:b@example.com",
    "https://tools.example/s/1234567890",
    "http://localhost:8000",
  ])
    assert.equal(
      (await post("links", undefined, undefined, JSON.stringify({ url: bad })))
        .status,
      400,
    );
  assert.equal((await post("links", undefined, "")).status, 400);
  assert.equal(
    (
      await post("links", undefined, "a", undefined, {
        Origin: "https://example.org",
      })
    ).status,
    403,
  );
  assert.equal(
    (await post("images", undefined, "a", Buffer.alloc(5242881))).status,
    413,
  );
  assert.equal(
    (
      await post(
        "images",
        undefined,
        "a",
        Buffer.from("<svg onload='alert(1)'/>"),
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await post("images", undefined, "a", png, {
        "Content-Type": "image/jpeg",
      })
    ).status,
    400,
  );
  assert.equal(imageMime(await image.jpeg().toBuffer()), "image/jpeg");
  assert.equal(imageMime(await image.webp().toBuffer()), "image/webp");
  env.IMAGES.put = () => {
    throw Error("unavailable");
  };
  assert.equal((await post("images")).status, 503);
  env.BURST = { limit: async () => ({ success: false }) };
  assert.equal((await post()).status, 429);
  assert.equal(db.prepare("SELECT count(*) n FROM share_usage").get().n, 0);
  assert.equal(db.prepare("SELECT count(*) n FROM shares").get().n, 0);
});

test("20,000 byte URL limit applies before and after encoding and excludes JSON overhead", async () => {
  const { env, db, call, post } = await fixture();
  enableShards(env);
  const send = (url) => post("links", undefined, "a", JSON.stringify({ url }));
  const raw = "https://example.org/茶";
  const exact = raw + "a".repeat(20000 - new URL(raw).href.length);
  const item = await (await send(exact)).json();
  assert.equal(item.remaining, 49);
  assert.equal(
    (await call(item.url)).headers.get("Location"),
    new URL(exact).href,
  );
  assert.equal(db.prepare("SELECT bytes FROM shares").get().bytes, 20000);
  for (const long of [
    exact + "x",
    "https://example.org/".padEnd(20001, "z"),
    "https://example.org/" + "a/../".repeat(4000),
  ]) {
    const rejected = await send(long);
    assert.equal(rejected.status, 413);
    assert.equal((await rejected.json()).error, "size");
  }
  assert.equal((await (await send(url)).json()).remaining, 48);
});

test("five D1 stores fill in order, preserve prior links and route owner deletes", async () => {
  const { env, call, post, remove } = await fixture();
  const links = [await (await post()).json()];
  const shards = enableShards(env);
  for (const [i, db] of shards.entries()) {
    const item = await (await post()).json();
    assert.equal(item.remaining, 48 - i);
    assert.equal(item.code.length, i ? 11 : 10);
    if (i) assert.equal(item.code[0], String(i + 1));
    assert.equal(
      db
        .prepare("SELECT destination FROM shares WHERE code=?")
        .bind(item.code)
        .first("destination"),
      url,
    );
    links.push(item);
    db.size = Number(env.LINK_DB_LIMIT_BYTES);
  }
  assert.equal((await post()).status, 503);
  for (const item of links) {
    assert.equal((await call(item.url)).headers.get("location"), url);
    assert.equal((await call(item.url, { method: "HEAD" })).status, 302);
    assert.equal((await remove(item.code, "x".repeat(32))).status, 404);
    assert.equal((await remove(item.code, item.token)).status, 204);
    assert.equal((await call(item.url)).status, 404);
  }
  shards[4].size = 0;
  assert.equal((await (await post()).json()).remaining, 43);
});

test("only database capacity errors select another store, failed writes release the reservation", async () => {
  const { env, post } = await fixture();
  const shards = enableShards(env);
  env.DB.failure = Error("D1_ERROR: Exceeded maximum DB size.");
  shards[1].failure = Error("SQLITE_FULL");
  const saved = await (await post()).json();
  assert.equal(saved.code[0], "3");
  assert.equal(saved.remaining, 49);
  for (const message of [
    "D1_ERROR: timeout",
    "Your account has exceeded D1's maximum account storage limit",
  ]) {
    env.DB.failure = Error(message);
    assert.equal((await post()).status, 503);
  }
  env.DB.failure = null;
  assert.equal((await (await post()).json()).remaining, 48);
});

test("IP and browser totals stay separate and atomic across deployment and rollover", async () => {
  const { env, post, call } = await fixture();
  const legacy = await (await post()).json();
  await post("links", "192.0.2.5", "b");
  const shards = enableShards(env);
  const next = await (await post("links", "192.0.2.4", "b")).json();
  assert.equal(next.remaining, 48);
  shards[0].size = 500000000;
  const results = await Promise.all(
    Array.from({ length: 55 }, () => post("links", "192.0.2.4", "b")),
  );
  assert.equal(results.filter((r) => r.status === 201).length, 48);
  assert.equal(results.filter((r) => r.status === 429).length, 7);
  shards[1].size = 500000000;
  assert.equal((await post("links", "192.0.2.7", "b")).status, 429);
  assert.equal((await post("links", "192.0.2.4", "c")).status, 429);
  assert.equal((await post("links", "192.0.2.7", "c")).status, 201);
  await worker.scheduled({ scheduledTime: Date.now() + 86400000 }, env);
  for (const db of [env.DB, env.LINKS_5])
    assert.equal(
      db.prepare("SELECT count(*) n FROM share_usage").first("n"),
      0,
    );
  assert.equal((await call(legacy.url)).status, 302);
  assert.equal((await call(next.url)).status, 302);
});
