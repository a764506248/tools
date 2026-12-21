import {
  createHash,
  createHmac,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { Buffer } from "node:buffer";
import { readBody } from "./share-api.js";

export const communitySchema = [
  `CREATE TABLE IF NOT EXISTS declaude_users (
    id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password TEXT NOT NULL, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS declaude_sessions (
    token TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES declaude_users(id), expires INTEGER NOT NULL)`,
  "CREATE INDEX IF NOT EXISTS declaude_session_expiry ON declaude_sessions(expires)",
  `CREATE TABLE IF NOT EXISTS declaude_comments (
    id TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES declaude_users(id),
    parent TEXT REFERENCES declaude_comments(id), body TEXT NOT NULL,
    created INTEGER NOT NULL, deleted INTEGER NOT NULL DEFAULT 0,
    request TEXT NOT NULL, UNIQUE(user,request))`,
  "CREATE INDEX IF NOT EXISTS declaude_comment_thread ON declaude_comments(parent,created DESC,id DESC)",
  "CREATE TABLE IF NOT EXISTS declaude_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL)",
];

const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const sessionAge = 14 * 86400;
const hash = (text) => createHash("sha256").update(text).digest("hex");
const sessionName = (local) =>
  local ? "declaude-session" : "__Host-declaude-session";
const cookie = (req, name) =>
  req.headers
    .get("Cookie")
    ?.split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith(name + "="))
    ?.slice(name.length + 1);
const sessionToken = (req, local) => {
  const token = cookie(req, sessionName(local));
  return typeof token === "string" && /^[a-f0-9]{64}$/.test(token)
    ? token
    : null;
};
const escape = (text) =>
  String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

function derive(password, salt) {
  return new Promise((resolve, reject) =>
    scrypt(
      password,
      salt,
      32,
      { N: 16384, r: 8, p: 5, maxmem: 32 * 1024 * 1024 },
      (error, result) => (error ? reject(error) : resolve(result)),
    ),
  );
}

async function passwordRecord(password) {
  const salt = randomBytes(16).toString("hex");
  const value = await derive(password, salt);
  return `scrypt$16384$8$5$${salt}$${value.toString("hex")}`;
}

async function checkPassword(password, record) {
  const [scheme, n, r, p, salt, expected] = record.split("$");
  if (
    scheme !== "scrypt" ||
    n !== "16384" ||
    r !== "8" ||
    p !== "5" ||
    !/^[a-f0-9]{32}$/.test(salt) ||
    !/^[a-f0-9]{64}$/.test(expected)
  )
    return false;
  const actual = await derive(password, salt);
  return timingSafeEqual(actual, Buffer.from(expected, "hex"));
}

async function account(req, db, local) {
  const token = sessionToken(req, local);
  if (!token) return null;
  return (
    (await db
      .prepare(
        `SELECT u.id,u.username FROM declaude_sessions s
    JOIN declaude_users u ON u.id=s.user WHERE s.token=? AND s.expires>?`,
      )
      .bind(hash(token), Date.now())
      .first()) || null
  );
}

async function reserve(db, key, maximum, window) {
  const now = Date.now();
  const bucket = Math.floor(now / window);
  const row = await db
    .prepare(
      `INSERT INTO declaude_limits (key,count,expires) VALUES (?,1,?)
    ON CONFLICT(key) DO UPDATE SET count=count+1 WHERE count<? RETURNING count`,
    )
    .bind(`${key}:${bucket}`, (bucket + 1) * window, maximum)
    .first();
  return !!row;
}

const columns = "c.id,c.parent,c.body,c.created,c.deleted,u.username,c.user";

function publicComment(row, user) {
  return {
    id: row.id,
    parent: row.parent,
    username: row.username,
    body: row.deleted ? "This message was removed by its author." : row.body,
    created: row.created,
    deleted: !!row.deleted,
    canDelete: row.user === user?.id && !row.deleted,
  };
}

async function comments(db, user, parent = null, before = null, limit = 20) {
  const parts = before?.match(/^(\d{1,16}):([a-f0-9-]{36})$/);
  if (
    before &&
    (!parts || !uuid.test(parts[2]) || !Number.isSafeInteger(Number(parts[1])))
  )
    return null;
  const boundary = parts ? Number(parts[1]) : Number.MAX_SAFE_INTEGER;
  const boundaryId = parts ? parts[2] : "~";
  const { results } = await db
    .prepare(
      `SELECT ${columns} FROM declaude_comments c
    JOIN declaude_users u ON u.id=c.user WHERE c.parent IS ?
    AND (c.deleted=0 OR (c.parent IS NULL AND EXISTS(SELECT 1 FROM declaude_comments r WHERE r.parent=c.id AND r.deleted=0)))
    AND (c.created<? OR (c.created=? AND c.id<?))
    ORDER BY c.created DESC,c.id DESC LIMIT ?`,
    )
    .bind(parent, boundary, boundary, boundaryId, limit + 1)
    .all();
  const shown = results.slice(0, limit);
  const last = shown.at(-1);
  return {
    comments: shown.map((row) => publicComment(row, user)),
    next: results.length > limit ? `${last.created}:${last.id}` : null,
  };
}

export async function communityState(req, db, local) {
  const user = await account(req, db, local);
  const feed = await comments(db, user);
  const threads = await Promise.all(
    feed.comments.map(async (post) => ({
      ...post,
      replies: await comments(db, user, post.id, null, 3),
    })),
  );
  return { user, comments: threads, next: feed.next };
}

export async function cleanCommunity(db, now) {
  for (const table of ["declaude_sessions", "declaude_limits"]) {
    try {
      await db.prepare(`DELETE FROM ${table} WHERE expires<?`).bind(now).all();
    } catch (error) {
      if (!error.message.includes("no such table: " + table)) throw error;
    }
  }
}

function postHtml(post, user, reply = false) {
  const time = new Date(post.created).toISOString();
  const actions = user
    ? `<div class="comment-actions">${!reply ? `<button type="button" data-reply="${post.id}">Reply</button>` : ""}${post.canDelete ? `<button type="button" data-delete="${post.id}">Delete</button>` : ""}</div>`
    : "";
  const replyForm =
    user && !reply
      ? `<form class="reply-form" data-parent="${post.id}" method="post" hidden><label>Reply to @${escape(post.username)}<textarea name="body" maxlength="1500" minlength="1" required></textarea></label><button type="submit">Post reply</button><button type="button" data-close-reply>Cancel</button><p role="status"></p></form>`
      : "";
  return `<article class="community-post${reply ? " comment-reply" : ""}" id="comment-${post.id}" data-comment-id="${post.id}"><header><strong>@${escape(post.username)}</strong><time datetime="${time}">${time.slice(0, 10)}</time></header><p class="comment-body">${escape(post.body)}</p>${actions}${replyForm}${!reply ? `<div class="replies">${post.replies.comments.map((item) => postHtml(item, user, true)).join("")}</div>${post.replies.next ? `<button type="button" data-more-replies="${post.id}" data-cursor="${post.replies.next}">More replies</button>` : ""}` : ""}</article>`;
}

export function communityHtml(state, base) {
  const { user } = state;
  return `<section class="guide-section community" id="discussion" data-api="${base}/api">
    <h2>Declaude community messages and comments</h2><p>Share why you are leaving, ask about cancelling Claude, or discuss a Claude alternative. Replies appear under each message. Your username and message are public.</p>
    <div class="account-panel">${user ? `<p>Signed in as <strong>@${escape(user.username)}</strong></p><button id="community-logout" type="button">Sign out</button>` : `<form id="community-account" method="post" action="${base}/api/account/login"><h3>Declaude community account</h3><div class="account-fields"><label>Username<input name="username" autocomplete="username" pattern="[a-zA-Z0-9_]{3,24}" minlength="3" maxlength="24" required></label><label>Password<input name="password" type="password" autocomplete="current-password" minlength="12" maxlength="128" required></label></div><p class="field-help">Use 3–24 letters, numbers or underscores for your public username. Choose a new community password with at least 12 characters.</p><div class="account-buttons"><button name="action" value="login" type="submit">Sign in</button><button name="action" value="register" type="submit">Create account</button></div><p role="status"></p></form>`}</div>
    ${user ? `<form id="community-message" method="post" action="${base}/api/comments"><label>Your message<textarea name="body" minlength="1" maxlength="1500" required></textarea></label><button type="submit">Post message</button><p role="status"></p></form>` : `<p class="field-help">Sign in to post a message or reply.</p>`}
    <p id="community-status" role="status"></p><div id="community-comments">${state.comments.length ? state.comments.map((post) => postHtml(post, user)).join("") : `<p class="empty-comments">No messages yet.</p>`}</div>
    ${state.next ? `<button type="button" id="more-messages" data-cursor="${state.next}">More messages</button>` : ""}
  </section>`;
}

export async function communityApi(req, env, path, local, originalHeaders) {
  const url = new URL(req.url);
  const headers = new Headers(originalHeaders);
  headers.set("X-Robots-Tag", "noindex, nofollow");
  headers.set("Content-Type", "application/json; charset=utf-8");
  const send = (body, status = 200) =>
    new Response(req.method === "HEAD" ? null : JSON.stringify(body), {
      status,
      headers,
    });
  const db = env.DB;
  const write = ["POST", "DELETE"].includes(req.method);
  if (write && req.headers.get("Origin") !== url.origin)
    return send({ error: "Open this page to continue." }, 403);
  if (
    write &&
    env.BURST &&
    !(
      await env.BURST.limit({
        key: "community:" + (req.headers.get("CF-Connecting-IP") || "local"),
      })
    ).success
  )
    return send({ error: "Please wait a few seconds and try again." }, 429);
  const user = await account(req, db, local);
  if (path === "/api/account" && ["GET", "HEAD"].includes(req.method))
    return send({ user: user ? { username: user.username } : null });
  if (path === "/api/comments" && ["GET", "HEAD"].includes(req.method)) {
    const parent = url.searchParams.get("parent");
    if (parent && !uuid.test(parent))
      return send({ error: "Invalid message." }, 400);
    const feed = await comments(
      db,
      user,
      parent,
      url.searchParams.get("before"),
    );
    if (!feed) return send({ error: "Invalid page cursor." }, 400);
    if (!parent) {
      feed.comments = await Promise.all(
        feed.comments.map(async (post) => ({
          ...post,
          replies: await comments(db, user, post.id, null, 3),
        })),
      );
    }
    return send({
      html: feed.comments
        .map((post) => postHtml(post, user, !!parent))
        .join(""),
      next: feed.next,
    });
  }
  if (path === "/api/account/logout" && req.method === "POST") {
    const token = sessionToken(req, local);
    if (token)
      await db
        .prepare("DELETE FROM declaude_sessions WHERE token=?")
        .bind(hash(token))
        .all();
    headers.append(
      "Set-Cookie",
      `${sessionName(local)}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${local ? "" : "; Secure"}`,
    );
    return send({ user: null });
  }
  const deletion = path.match(/^\/api\/comments\/([a-f0-9-]{36})$/);
  if (deletion && req.method === "DELETE") {
    if (!user) return send({ error: "Sign in to delete your message." }, 401);
    const { results } = await db
      .prepare(
        "UPDATE declaude_comments SET body='',deleted=1 WHERE id=? AND user=? RETURNING id",
      )
      .bind(deletion[1], user.id)
      .all();
    return results.length
      ? send({ deleted: true })
      : send({ error: "Message not found." }, 404);
  }
  const auth = path.match(/^\/api\/account\/(register|login)$/);
  if (req.method !== "POST" || (!auth && path !== "/api/comments"))
    return send({ error: "Endpoint not found." }, 404);
  if (!req.headers.get("Content-Type")?.startsWith("application/json"))
    return send({ error: "Send JSON data." }, 415);
  const raw = await readBody(req, 8192);
  if (!raw) return send({ error: "Message is too large." }, 413);
  let data;
  try {
    data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(raw));
  } catch {
    return send({ error: "Invalid JSON data." }, 400);
  }
  if (!data || typeof data !== "object" || Array.isArray(data))
    return send({ error: "Invalid request." }, 400);
  if (auth) {
    const username =
      typeof data.username === "string"
        ? data.username.trim().toLowerCase()
        : "";
    const password = data.password;
    if (
      !/^[a-z0-9_]{3,24}$/.test(username) ||
      typeof password !== "string" ||
      [...password].length < 12 ||
      password.length > 128 ||
      new TextEncoder().encode(password).length > 512
    )
      return send(
        { error: "Use a valid username and a password of 12–128 characters." },
        400,
      );
    const secret = await db
      .prepare("SELECT secret FROM share_key WHERE id=1")
      .first("secret");
    const network = createHmac("sha256", secret)
      .update(req.headers.get("CF-Connecting-IP") || "local")
      .digest("hex");
    const registration = auth[1] === "register";
    const maximum = registration ? 5 : 20;
    const window = registration ? 3600000 : 900000;
    if (
      !(await reserve(db, `${auth[1]}:${network}`, maximum, window)) ||
      (!registration &&
        !(await reserve(db, `login-user:${username}`, 20, window)))
    )
      return send({ error: "Too many attempts. Please try again later." }, 429);
    const token = randomBytes(32).toString("hex");
    const expires = Date.now() + sessionAge * 1000;
    let id;
    if (registration) {
      id = crypto.randomUUID();
      const record = await passwordRecord(password);
      try {
        await db.batch([
          db
            .prepare(
              "INSERT INTO declaude_users (id,username,password,created) VALUES (?,?,?,?)",
            )
            .bind(id, username, record, Date.now()),
          db
            .prepare(
              "INSERT INTO declaude_sessions (token,user,expires) VALUES (?,?,?)",
            )
            .bind(hash(token), id, expires),
        ]);
      } catch (error) {
        if (
          /UNIQUE constraint failed: declaude_users.username/.test(
            error.message,
          )
        )
          return send({ error: "That username is already in use." }, 409);
        throw error;
      }
    } else {
      const existing = await db
        .prepare("SELECT id,password FROM declaude_users WHERE username=?")
        .bind(username)
        .first();
      const dummy = "scrypt$16384$8$5$" + "0".repeat(32) + "$" + "0".repeat(64);
      const valid = await checkPassword(password, existing?.password || dummy);
      if (!existing || !valid)
        return send({ error: "Username or password is incorrect." }, 401);
      id = existing.id;
      const previous = sessionToken(req, local);
      await db.batch([
        db
          .prepare(
            "INSERT INTO declaude_sessions (token,user,expires) VALUES (?,?,?)",
          )
          .bind(hash(token), id, expires),
        db
          .prepare("DELETE FROM declaude_sessions WHERE token=? OR expires<?")
          .bind(previous ? hash(previous) : "", Date.now()),
      ]);
    }
    headers.append(
      "Set-Cookie",
      `${sessionName(local)}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${sessionAge}${local ? "" : "; Secure"}`,
    );
    return send({ user: { username } }, registration ? 201 : 200);
  }
  if (!user) return send({ error: "Sign in to post a message." }, 401);
  const body = typeof data.body === "string" ? data.body.trim() : "";
  const parent = data.parent ?? null;
  if (
    body.length < 1 ||
    body.length > 1500 ||
    /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(body) ||
    !uuid.test(data.requestId) ||
    (parent !== null && (typeof parent !== "string" || !uuid.test(parent)))
  )
    return send(
      { error: "Write 1–1500 characters and retry with a valid message." },
      400,
    );
  if (
    parent &&
    !(await db
      .prepare("SELECT id FROM declaude_comments WHERE id=? AND parent IS NULL")
      .bind(parent)
      .first())
  )
    return send({ error: "The original message was not found." }, 404);
  const prior = await db
    .prepare(
      "SELECT id,parent,body FROM declaude_comments WHERE user=? AND request=?",
    )
    .bind(user.id, data.requestId)
    .first();
  if (prior)
    return prior.body === body && prior.parent === parent
      ? send({ id: prior.id, parent, created: false })
      : send(
          { error: "This request was already used. Reload to continue." },
          409,
        );
  if (!(await reserve(db, `comment:${user.id}`, 20, 3600000)))
    return send(
      { error: "You have posted several messages. Please try again later." },
      429,
    );
  const id = crypto.randomUUID();
  const { results } = await db
    .prepare(
      "INSERT OR IGNORE INTO declaude_comments (id,user,parent,body,created,request) VALUES (?,?,?,?,?,?) RETURNING id",
    )
    .bind(id, user.id, parent, body, Date.now(), data.requestId)
    .all();
  const saved = await db
    .prepare(
      "SELECT id,parent,body FROM declaude_comments WHERE user=? AND request=?",
    )
    .bind(user.id, data.requestId)
    .first();
  if (saved.body !== body || saved.parent !== parent)
    return send(
      { error: "This request was already used. Reload to continue." },
      409,
    );
  return send(
    { id: saved.id, parent: saved.parent, created: results.length === 1 },
    results.length ? 201 : 200,
  );
}
