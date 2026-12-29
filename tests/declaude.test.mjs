import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker from "../src/worker.js";
import { declaudeSchema, declaudeGuides } from "../src/declaude.js";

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
  assert.ok(
    !html.match(/<header>(.*?)<\/header>/s)[1].includes("by binorytools"),
  );
  assert.ok(
    html
      .match(/<footer>(.*?)<\/footer>/s)[1]
      .includes('href="https://binorytools.com/">by binorytools</a>'),
  );
  assert.match(html, /id="pledge-count" aria-live="polite">78<\/p>/);
  assert.match(
    response.headers.get("set-cookie"),
    /HttpOnly; SameSite=Lax; Max-Age=31536000; Secure/,
  );
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.match(html, /id="comment-form"/);
  assert.doesNotMatch(
    html,
    /#discussion|id="discussion"|community-account|Messages &amp; replies|Declaude community messages/,
  );
  assert.match(html, /id="cancel"/);
  assert.match(html, /id="uninstall"/);
  assert.match(html, /Apple App Store/);
  assert.match(html, /Google Play/);
  assert.match(html, /Claude Desktop on macOS/);
  assert.match(html, /Claude Desktop on Windows/);
  assert.match(html, /npm uninstall -g @anthropic-ai\/claude-code/);
  assert.match(html, /winget uninstall Anthropic.ClaudeCode/);
  assert.match(html, /data-copy-command/);
  for (const slug of [
    "claude-cancel-button-missing",
    "claude-code-still-runs-after-uninstall",
    "declaude",
    "add-mitnc-license-to-website",
  ])
    assert.ok(html.includes(`href="/guides/${slug}/"`));
  for (const term of [
    "time to declaude",
    "cancel claude",
    "claude boycott",
    "anthropic boycott",
  ])
    assert.ok(html.toLowerCase().includes(term));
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
  assert.ok(main.includes("<h1>JSON Workspace</h1>"));
  const local = await (
    await call("/declaude/", {}, "http://localhost:8793")
  ).text();
  assert.ok(local.includes('data-endpoint="/declaude/api/vote"'));
});

test("Declaude sitemap covers five focused, self-canonical pages with the shared visual shell", async () => {
  const { call } = fixture();
  const map = await (await call("/sitemap.xml")).text();
  const urls = [...map.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  assert.deepEqual(urls, [
    origin + "/",
    ...declaudeGuides.map((guide) => `${origin}/guides/${guide.slug}/`),
  ]);
  assert.equal(urls.length, 5);
  const home = await (await call()).text();
  const homepageSchema = JSON.parse(
    home.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1],
  );
  const [site, page] = homepageSchema["@graph"];
  assert.equal(site["@type"], "WebSite");
  assert.equal(site.name, "Declaude");
  assert.equal(site["@id"], origin + "/#website");
  assert.equal(page.isPartOf["@id"], site["@id"]);
  assert.ok(!home.includes("claude-alternatives-json-workflows"));
  assert.ok(!home.includes("JSON Schema"));
  for (const guide of declaudeGuides) {
    const path = `/guides/${guide.slug}/`;
    const response = await call(path);
    const html = await response.text();
    assert.equal(response.status, 200);
    assert.ok(html.includes(`rel="canonical" href="${origin}${path}"`));
    assert.ok(html.includes('href="/declaude.css"'));
    assert.ok(html.includes('class="page guide-page"'));
    assert.equal(html.match(/<h1>/g).length, 1);
    assert.ok(html.includes('aria-label="On this page"'));
    assert.ok(html.includes('href="/#comments"'));
    assert.ok(html.includes("Public sources reviewed on"));
    assert.ok(!html.includes('src="/declaude.js"'));
    assert.ok(!html.includes("/tools/"));
    assert.ok(!html.includes("claude-alternatives-json-workflows"));
    assert.ok(
      !html.match(/<header>(.*?)<\/header>/s)[1].includes("by binorytools"),
    );
    assert.ok(
      html.match(/<footer>(.*?)<\/footer>/s)[1].includes("by binorytools"),
    );
    const schema = JSON.parse(
      html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1],
    );
    assert.equal(schema["@graph"][0].mainEntityOfPage, origin + path);
    assert.equal(schema["@graph"][0]["@type"], "Article");
    assert.equal(schema["@graph"][0].datePublished, guide.date);
    assert.equal(schema["@graph"][0].isPartOf["@id"], site["@id"]);
    assert.deepEqual(schema["@graph"][0].publisher, site.publisher);
    assert.ok(html.includes(`Published <time datetime="${guide.date}">`));
    const head = await call(path, { method: "HEAD" });
    assert.equal(head.status, 200);
    assert.equal(await head.text(), "");
    assert.equal(head.headers.get("set-cookie"), null);
    assert.equal((await call(path, { method: "POST" })).status, 405);
    assert.equal(
      (await call(path.slice(0, -1) + "?from=nav")).headers.get("location"),
      origin + path + "?from=nav",
    );
    for (const match of html.matchAll(/href="(\/guides\/[^"#]+)"/g))
      assert.equal((await call(match[1])).status, 200);
    for (const match of html.matchAll(/href="#([^"]+)"/g))
      assert.ok(html.includes(`id="${match[1]}"`), match[1]);
    const local = await (
      await call("/declaude" + path, {}, "http://127.0.0.1:8793")
    ).text();
    assert.ok(local.includes('href="/declaude/#comments"'));
    assert.ok(local.includes('href="/declaude/guides/'));
  }
  assert.equal(
    (await call("/guides/claude-alternatives-json-workflows/")).status,
    404,
  );
  assert.equal((await call("/guides/unknown/")).status, 404);
});

test("Declaude sharing has a public PNG card and a ready-to-edit X intent before and after pledging", async () => {
  const { call, browser, vote } = fixture();
  const cookie = await browser();
  for (const pledged of [false, true]) {
    if (pledged) await vote(cookie);
    const html = await (
      await call("/?share=uninstall", { headers: { Cookie: cookie } })
    ).text();
    assert.match(
      html,
      /<title>Declaude — AI Belongs to Humanity \| Uninstall Claude<\/title>/,
    );
    assert.match(html, /name="twitter:card" content="summary_large_image"/);
    assert.match(
      html,
      /name="twitter:image" content="https:\/\/declaude.binorytools.com\/declaude-share-v1.png"/,
    );
    assert.match(
      html,
      /property="og:image" content="https:\/\/declaude.binorytools.com\/declaude-share-v1.png"/,
    );
    assert.match(html, /property="og:image:width" content="1200"/);
    assert.match(html, /property="og:image:height" content="630"/);
    assert.match(html, /property="og:image:alt"/);
    assert.match(html, /name="twitter:image:alt"/);
    assert.match(
      html,
      /rel="canonical" href="https:\/\/declaude.binorytools.com\/"/,
    );
    const link = html.match(
      /<a class="share-project" href="([^"]+)" target="_blank" rel="noopener noreferrer"/,
    );
    assert.ok(link);
    const intent = new URL(link[1].replaceAll("&amp;", "&"));
    assert.equal(intent.origin, "https://x.com");
    assert.equal(intent.pathname, "/intent/tweet");
    assert.equal(intent.searchParams.get("url"), origin + "/?share=20261221-2");
    assert.match(
      intent.searchParams.get("text"),
      /cancellation and uninstall guides/,
    );
    const schema = JSON.parse(
      html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1],
    );
    const image = schema["@graph"].find((node) => node["@type"] === "WebPage").image;
    assert.equal(image.url, origin + "/declaude-share-v1.png");
    assert.equal(image.width, 1200);
    assert.equal(image.height, 630);
  }
  const image = readFileSync("dist/declaude-share-v1.png");
  assert.equal(image.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(image.readUInt32BE(16), 1200);
  assert.equal(image.readUInt32BE(20), 630);
  assert.ok(image.length < 5 * 1024 * 1024);
  const graphic = readFileSync("scripts/declaude-share.svg", "utf8");
  assert.match(graphic, /AI belongs/);
  assert.match(graphic, /to humanity\./);
  assert.match(graphic, /Uninstall Claude/);
  assert.match(
    readFileSync("public/declaude.css", "utf8"),
    /\.hero #pledge-button,\s*\.hero \.share-project\s*\{\s*min-height: 64px;\s*height: 64px;/,
  );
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
    total: 79,
    voted: true,
    counted: false,
  });
  const firstVote = await (
    await call("/", { headers: { Cookie: cookie } })
  ).text();
  assert.match(firstVote, /id="pledge-label">pledges to stop using Claude/);
  const others = await Promise.all(Array.from({ length: 20 }, () => browser()));
  await Promise.all(others.map((c) => vote(c)));
  assert.equal(
    db.prepare("SELECT count(*) AS total FROM declaude_votes").get().total,
    21,
  );
  assert.equal(db.prepare("SELECT total FROM declaude_total").get().total, 99);
  for (const sql of declaudeSchema) db.exec(sql);
  for (const sql of seed.seed) db.exec(sql);
  assert.equal(db.prepare("SELECT total FROM declaude_total").get().total, 99);
  const reloaded = await (
    await call("/", { headers: { Cookie: cookie } })
  ).text();
  assert.match(reloaded, /data-endpoint="\/api\/vote" disabled/);
  assert.match(reloaded, /Your pledge is recorded/);
  assert.match(reloaded, /id="pledge-label">pledges to stop using Claude/);
});

test("counter minimum migrates legacy totals to 78 and preserves further increments", async () => {
  const { db, call, browser, vote } = fixture();
  const first = await browser();
  assert.equal((await (await call("/api/vote")).json()).total, 78);
  assert.equal((await (await vote(first)).json()).total, 79);
  db.exec("UPDATE declaude_total SET total=3 WHERE id=1");
  for (const sql of declaudeSchema) db.exec(sql);
  assert.equal((await (await vote(first)).json()).total, 78);
  assert.equal(
    db.prepare("SELECT count(*) AS total FROM declaude_votes").get().total,
    1,
  );
  const second = await browser();
  assert.equal((await (await vote(second)).json()).total, 79);
  for (const sql of declaudeSchema) db.exec(sql);
  assert.equal((await (await vote(second)).json()).total, 79);
  db.exec("UPDATE declaude_total SET total=120 WHERE id=1");
  for (const sql of declaudeSchema) db.exec(sql);
  assert.equal((await (await call("/api/vote")).json()).total, 120);
  const html = await (await call()).text();
  assert.ok(html.includes("administrator-set total of 78"));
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
  assert.equal(db.prepare("SELECT total FROM declaude_total").get().total, 78);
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
  assert.equal(db.prepare("SELECT total FROM declaude_total").get().total, 78);
});

function communityCall(call, path, data, cookie = "", method = "POST") {
  return call(path, {
    method,
    headers: {
      Origin: origin,
      Cookie: cookie,
      "Content-Type": "application/json",
    },
    body: data ? JSON.stringify(data) : undefined,
  });
}

async function signup(call, username) {
  const response = await communityCall(call, "/api/account/register", {
    username,
    password: "A local synthetic password 2026!",
  });
  assert.equal(response.status, 201);
  return response.headers.get("set-cookie").split(";")[0];
}

test("community accounts authenticate, rotate sessions, reject invalid input and revoke logout", async () => {
  const { db, call } = fixture();
  const cookie = await signup(call, "reader_one");
  const stored = db
    .prepare("SELECT password FROM declaude_users")
    .get().password;
  assert.match(stored, /^scrypt\$16384\$8\$5\$/);
  assert.ok(!stored.includes("synthetic password"));
  assert.notEqual(
    db.prepare("SELECT token FROM declaude_sessions").get().token,
    cookie.split("=")[1],
  );
  assert.deepEqual(
    await (await call("/api/account", { headers: { Cookie: cookie } })).json(),
    { user: { username: "reader_one" } },
  );
  const duplicate = await communityCall(call, "/api/account/register", {
    username: "READER_ONE",
    password: "Another synthetic password!",
  });
  assert.equal(duplicate.status, 409);
  const wrong = await communityCall(call, "/api/account/login", {
    username: "reader_one",
    password: "An incorrect synthetic password!",
  });
  assert.equal(wrong.status, 401);
  const invalid = await communityCall(call, "/api/account/register", {
    username: "<script>",
    password: "short",
  });
  assert.equal(invalid.status, 400);
  assert.equal(
    (
      await call("/api/account/register", {
        method: "POST",
        headers: { Origin: "https://external.example" },
      })
    ).status,
    403,
  );
  const login = await communityCall(
    call,
    "/api/account/login",
    { username: "READER_ONE", password: "A local synthetic password 2026!" },
    cookie,
  );
  assert.equal(login.status, 200);
  const rotated = login.headers.get("set-cookie").split(";")[0];
  assert.notEqual(rotated, cookie);
  assert.deepEqual(
    await (await call("/api/account", { headers: { Cookie: cookie } })).json(),
    { user: null },
  );
  assert.equal(
    (await communityCall(call, "/api/account/logout", null, rotated)).status,
    200,
  );
  assert.deepEqual(
    await (await call("/api/account", { headers: { Cookie: rotated } })).json(),
    { user: null },
  );
});

test("messages and replies are idempotent, escaped in server HTML and deletable by their author", async () => {
  const { db, call } = fixture();
  const writer = await signup(call, "writer");
  const reader = await signup(call, "reader");
  const input = {
    body: 'Leaving Claude <script>alert("x")</script> & keeping my tests.',
    requestId: crypto.randomUUID(),
  };
  assert.equal((await communityCall(call, "/api/comments", input)).status, 401);
  const results = await Promise.all(
    Array.from({ length: 8 }, () =>
      communityCall(call, "/api/comments", input, writer),
    ),
  );
  assert.equal(results.filter((r) => r.status === 201).length, 1);
  const posted = await results[0].json();
  assert.equal(
    db.prepare("SELECT count(*) AS n FROM declaude_comments").get().n,
    1,
  );
  assert.equal(
    (
      await communityCall(
        call,
        "/api/comments",
        { ...input, body: "A changed request" },
        writer,
      )
    ).status,
    409,
  );
  const reply = await communityCall(
    call,
    "/api/comments",
    {
      body: "I am comparing my existing workflows.",
      parent: posted.id,
      requestId: crypto.randomUUID(),
    },
    reader,
  );
  assert.equal(reply.status, 201);
  const replyId = (await reply.json()).id;
  assert.equal(
    (
      await communityCall(
        call,
        "/api/comments",
        {
          body: "Nested reply",
          parent: replyId,
          requestId: crypto.randomUUID(),
        },
        reader,
      )
    ).status,
    404,
  );
  assert.equal(
    (
      await communityCall(
        call,
        "/api/comments",
        {
          body: "Invalid parent",
          parent: [posted.id],
          requestId: crypto.randomUUID(),
        },
        reader,
      )
    ).status,
    400,
  );
  const auth = { headers: { Cookie: writer } };
  const home = await (await call("/", auth)).text();
  assert.doesNotMatch(
    home,
    /community-message|community-logout|data-reply=|I am comparing my existing workflows/,
  );
  assert.match(home, /id="comment-form"/);
  const { html } = await (await call("/api/comments", auth)).json();
  assert.match(html, /&lt;script&gt;alert\(&quot;x&quot;\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>alert\(/);
  assert.ok(html.includes("I am comparing my existing workflows."));
  assert.ok(html.includes('data-reply="' + posted.id + '"'));
  assert.equal(
    (
      await communityCall(
        call,
        "/api/comments/" + posted.id,
        null,
        reader,
        "DELETE",
      )
    ).status,
    404,
  );
  assert.equal(
    (
      await communityCall(
        call,
        "/api/comments/" + posted.id,
        null,
        writer,
        "DELETE",
      )
    ).status,
    200,
  );
  const { html: removed } = await (await call("/api/comments")).json();
  assert.match(removed, /This message was removed by its author/);
  assert.ok(removed.includes("I am comparing my existing workflows."));
  assert.ok(!removed.includes("Leaving Claude &lt;script&gt;"));
});

test("community pagination, expiry, rate limits and failed signup preserve account state", async () => {
  const { db, call, env } = fixture();
  const cookie = await signup(call, "pager");
  const user = db
    .prepare("SELECT id FROM declaude_users WHERE username='pager'")
    .get().id;
  const root = crypto.randomUUID();
  const insert = db.prepare(
    "INSERT INTO declaude_comments (id,user,parent,body,created,request) VALUES (?,?,?,?,?,?)",
  );
  for (let i = 0; i < 25; i++)
    insert.run(
      i === 24 ? root : crypto.randomUUID(),
      user,
      null,
      `Message number ${i}`,
      1000 + i,
      crypto.randomUUID(),
    );
  for (let i = 0; i < 5; i++)
    insert.run(
      crypto.randomUUID(),
      user,
      root,
      `Reply number ${i}`,
      2000 + i,
      crypto.randomUUID(),
    );
  const first = await (await call("/api/comments")).json();
  assert.ok(first.next);
  assert.ok(first.html.includes("Message number 24"));
  assert.ok(first.html.includes("Reply number 4"));
  assert.ok(!first.html.includes("Reply number 0"));
  const second = await (
    await call("/api/comments?before=" + encodeURIComponent(first.next))
  ).json();
  assert.equal(second.next, null);
  assert.ok(second.html.includes("Message number 0"));
  assert.ok(!second.html.includes("Message number 24"));
  const replies = await (await call("/api/comments?parent=" + root)).json();
  assert.ok(replies.html.includes("Reply number 0"));
  assert.equal((await call("/api/comments?before=invalid")).status, 400);
  const bucket = Math.floor(Date.now() / 900000);
  db.prepare("INSERT INTO declaude_limits VALUES (?,?,?)").run(
    `login-user:pager:${bucket}`,
    20,
    Date.now() + 900000,
  );
  assert.equal(
    (
      await communityCall(call, "/api/account/login", {
        username: "pager",
        password: "A local synthetic password 2026!",
      })
    ).status,
    429,
  );
  db.exec("UPDATE declaude_sessions SET expires=0");
  assert.deepEqual(
    await (await call("/api/account", { headers: { Cookie: cookie } })).json(),
    { user: null },
  );
  db.exec(
    "CREATE TRIGGER fail_session BEFORE INSERT ON declaude_sessions BEGIN SELECT RAISE(ABORT, 'synthetic failure'); END",
  );
  const failed = await communityCall(call, "/api/account/register", {
    username: "rollback",
    password: "A local synthetic password 2026!",
  });
  assert.equal(failed.status, 503);
  assert.equal(
    db
      .prepare(
        "SELECT count(*) AS n FROM declaude_users WHERE username='rollback'",
      )
      .get().n,
    0,
  );
  env.BURST = { limit: async () => ({ success: false }) };
  assert.equal(
    (
      await communityCall(
        call,
        "/api/comments",
        { body: "Rate limit test", requestId: crypto.randomUUID() },
        cookie,
      )
    ).status,
    429,
  );
});

function postComment(call, cookie, body, requestId = crypto.randomUUID()) {
  return call("/api/anonymous-comments", {
    method: "POST",
    headers: {
      Cookie: cookie,
      Origin: origin,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ body, requestId }),
  });
}

test("Declaude pins its roadmap above the form without inventing an anonymous comment", async () => {
  const { call } = fixture();
  const html = await (await call()).text();
  const section = html.match(
    /id="comments">([\s\S]*?)<form id="comment-form"/,
  )?.[1];
  assert.ok(section?.includes("Pinned by Declaude"));
  assert.ok(
    section.includes(
      "https://github.com/a764506248/declaude-license/blob/v1.0.0/DPL-1.0.md",
    ),
  );
  assert.deepEqual(
    [...section.matchAll(/<dt>(.*?)<\/dt>/g)].map((m) => m[1]),
    [
      "License Generator",
      "GitHub Badge",
      "Repository Directory",
      "Claude Blocker",
      "Developer Pledge",
    ],
  );
  assert.ok(section.includes("No Claude"));
  assert.deepEqual(
    (await (await call("/api/anonymous-comments")).json()).comments,
    [],
  );
});

test("anonymous comments persist, escape markup and keep browser identifiers private", async () => {
  const { db, call, browser, vote } = fixture();
  const cookie = await browser();
  const response = await postComment(
    call,
    cookie,
    'I moved my workflow. <img src=x onerror="alert(1)">',
  );
  assert.equal(response.status, 201);
  const { comment } = await response.json();
  assert.deepEqual(Object.keys(comment).sort(), ["body", "created", "id"]);
  const result = await (await call("/api/anonymous-comments")).json();
  assert.equal(result.comments.length, 1);
  assert.equal(result.comments[0].body, comment.body);
  assert.equal(result.nextBefore, null);
  assert.ok(!JSON.stringify(result).includes(cookie.split("=")[1]));
  const html = await (await call()).text();
  assert.match(html, /Your anonymous comment/);
  assert.match(html, /How comment privacy works/);
  assert.match(html, /&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;/);
  assert.ok(!html.includes('<img src=x onerror="alert(1)">'));
  assert.match(html, /<strong>Anonymous<\/strong>/);
  assert.equal(db.prepare("SELECT total FROM declaude_total").get().total, 78);
  await vote(cookie);
  for (const sql of declaudeSchema) db.exec(sql);
  for (const sql of seed.seed) db.exec(sql);
  assert.equal(
    db
      .prepare("SELECT count(*) AS total FROM declaude_anonymous_comments")
      .get().total,
    1,
  );
  assert.equal(db.prepare("SELECT total FROM declaude_total").get().total, 79);
});

test("comment retries are idempotent and concurrent new messages respect the browser cooldown", async () => {
  const { db, call, browser } = fixture();
  const cookie = await browser();
  const requestId = crypto.randomUUID();
  const retries = await Promise.all(
    Array.from({ length: 12 }, () =>
      postComment(call, cookie, "My workflow changed.", requestId),
    ),
  );
  assert.equal(retries.filter((r) => r.status === 201).length, 1);
  assert.equal(retries.filter((r) => r.status === 200).length, 11);
  assert.equal(
    (await postComment(call, cookie, "Changed payload", requestId)).status,
    409,
  );
  const attempts = await Promise.all(
    Array.from({ length: 8 }, () =>
      postComment(call, cookie, "Another message"),
    ),
  );
  assert.ok(attempts.every((r) => r.status === 429));
  assert.equal(
    db
      .prepare("SELECT count(*) AS total FROM declaude_anonymous_comments")
      .get().total,
    1,
  );
  db.exec("UPDATE declaude_anonymous_comments SET created=created-61000");
  assert.equal(
    (await postComment(call, cookie, "A later message")).status,
    201,
  );
  assert.equal(
    (await postComment(call, await browser(), "A different visitor")).status,
    201,
  );
});

test("comment pages use stable cursors and expose only public fields", async () => {
  const { db, call } = fixture();
  const insert = db.prepare(
    "INSERT INTO declaude_anonymous_comments(request_id,browser,body,created) VALUES(?,?,?,?)",
  );
  for (let i = 1; i <= 65; i++)
    insert.run(
      crypto.randomUUID(),
      "private-browser",
      `Message ${i}`,
      Date.now(),
    );
  const first = await (await call("/api/anonymous-comments")).json();
  assert.equal(first.comments.length, 30);
  assert.equal(first.comments[0].id, 65);
  assert.equal(first.nextBefore, 36);
  const second = await (await call("/api/anonymous-comments?before=36")).json();
  assert.equal(second.comments[0].id, 35);
  assert.equal(second.nextBefore, 6);
  const third = await (await call("/api/anonymous-comments?before=6")).json();
  assert.equal(third.comments.length, 5);
  assert.equal(third.nextBefore, null);
  for (const raw of ["0", "-1", "1.5", "Infinity", "abc", "9007199254740992"])
    assert.equal(
      (await call(`/api/anonymous-comments?before=${raw}`)).status,
      400,
    );
  assert.equal(
    await (await call("/api/anonymous-comments", { method: "HEAD" })).text(),
    "",
  );
  assert.equal(
    (await call("/api/anonymous-comments")).headers.get("x-robots-tag"),
    "noindex, nofollow",
  );
});

test("comment validation, origin checks, limits and database failures leave no partial post", async () => {
  const { db, call, browser, env } = fixture();
  const cookie = await browser();
  for (const body of [
    "",
    " ",
    "a",
    "x".repeat(2001),
    "hello\u0000world",
    null,
    42,
  ])
    assert.equal((await postComment(call, cookie, body)).status, 400);
  assert.equal(
    (await postComment(call, cookie, "valid text", "bad-id")).status,
    400,
  );
  assert.equal((await postComment(call, "invalid", "valid text")).status, 409);
  assert.equal(
    (
      await call("/api/anonymous-comments", {
        method: "POST",
        headers: { Cookie: cookie, Origin: "https://external.example" },
      })
    ).status,
    403,
  );
  assert.equal(
    (await call("/api/anonymous-comments", { method: "DELETE" })).status,
    405,
  );
  assert.equal(
    (
      await call("/api/anonymous-comments", {
        method: "POST",
        headers: { Cookie: cookie, Origin: origin },
        body: "{}",
      })
    ).status,
    415,
  );
  const headers = {
    Cookie: cookie,
    Origin: origin,
    "Content-Type": "application/json",
  };
  assert.equal(
    (
      await call("/api/anonymous-comments", {
        method: "POST",
        headers,
        body: "{",
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await call("/api/anonymous-comments", {
        method: "POST",
        headers,
        body: "x".repeat(17000),
      })
    ).status,
    413,
  );
  env.BURST = { limit: async () => ({ success: false }) };
  assert.equal((await postComment(call, cookie, "A message")).status, 429);
  delete env.BURST;
  db.exec(
    "CREATE TRIGGER fail_comment AFTER INSERT ON declaude_anonymous_comments BEGIN SELECT RAISE(ABORT, 'test failure'); END",
  );
  assert.equal((await postComment(call, cookie, "A message")).status, 503);
  assert.equal(
    db
      .prepare("SELECT count(*) AS total FROM declaude_anonymous_comments")
      .get().total,
    0,
  );
  assert.equal(db.prepare("SELECT total FROM declaude_total").get().total, 78);
});

test("MITNC setup guide is published within the Declaude subsite", async () => {
  const { call } = fixture();
  const path = "/guides/add-mitnc-license-to-website/";
  const home = await (await call()).text();
  assert.ok(home.includes(`class="license-guide" href="${path}"`));
  const response = await call(path);
  assert.equal(response.status, 200);
  const html = await response.text();
  for (const source of [
    "https://github.com/the-shop/mitnc/blob/main/LICENSE",
    "https://opensource.org/osd",
    "https://www.rfc-editor.org/rfc/rfc9309.html",
  ])
    assert.ok(html.includes(source));
  assert.ok(html.includes("source-available"));
  assert.ok(html.includes("Original articles"));
  const markdown = readFileSync(
    "content/developer-guides/add-mitnc-license-to-website.md",
    "utf8",
  );
  const metadata = JSON.parse(markdown.match(/```json\n([\s\S]*?)\n```/)[1]);
  assert.equal(metadata.license, "SEE LICENSE IN LICENSE");
});
