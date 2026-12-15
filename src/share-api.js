import { dailyLimits, maxImageBytes } from "./sharing.js";

const dayMs = 86400000,
  offset = 8 * 3600000;
export const quotaDay = (now) => Math.floor((now + offset) / dayMs);
const encoder = new TextEncoder();
const headers = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};
const error = (status, reason, delay) =>
  Response.json(
    { error: reason },
    {
      status,
      headers: {
        ...headers,
        ...(delay ? { "Retry-After": String(delay) } : {}),
      },
    },
  );
const random = (bytes) =>
  btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(bytes))))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
const hex = (buffer) =>
  Array.from(new Uint8Array(buffer), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
const digest = async (text) =>
  hex(await crypto.subtle.digest("SHA-256", encoder.encode(text)));
const formats = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

async function readBody(req, max) {
  if (Number(req.headers.get("Content-Length")) > max) return null;
  const reader = req.body?.getReader();
  if (!reader) return new Uint8Array();
  const parts = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    parts.push(value);
  }
  const data = new Uint8Array(size);
  let pos = 0;
  for (const part of parts) {
    data.set(part, pos);
    pos += part.length;
  }
  return data;
}

function destination(data, own) {
  try {
    const { url } = JSON.parse(new TextDecoder().decode(data));
    if (
      typeof url !== "string" ||
      !/^https?:\/\//i.test(url) ||
      /[\x00-\x1f\\]/.test(url)
    )
      return;
    const u = new URL(url);
    const host = u.hostname.replace(/\.$/, "");
    if (
      u.username ||
      u.password ||
      u.href.length > 4096 ||
      !host.includes(".") ||
      !/^[a-z\d.-]+$/.test(host) ||
      host.includes("..") ||
      /(?:^|\.)(?:localhost|internal|local|lan|home|invalid|test|\d+)$/.test(
        host,
      ) ||
      (own.includes(host) && /^\/s\//i.test(u.pathname))
    )
      return;
    return u.href;
  } catch {
    return;
  }
}

// Accept only bounded raster containers, never serve user-provided MIME types.
export function imageMime(data) {
  const len = data.length;
  if (len < 32) return;
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const at = (i, ...bytes) => bytes.every((b, j) => data[i + j] === b);
  const size = (w, h) => w > 0 && h > 0 && w * h <= 40000000;
  if (
    at(0, 137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82) &&
    size(view.getUint32(16), view.getUint32(20)) &&
    at(len - 12, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130)
  ) {
    for (let i = 8; i + 12 <= len;) {
      const n = view.getUint32(i);
      if (i + n + 12 > len) return;
      if (at(i + 4, 73, 68, 65, 84) && n > 0) return "image/png";
      i += n + 12;
    }
  }
  if (at(0, 255, 216, 255) && at(len - 2, 255, 217)) {
    let frame = false;
    for (let i = 2; i + 9 < len;) {
      if (data[i] !== 255) return;
      const tag = data[i + 1],
        n = view.getUint16(i + 2);
      if (n < 2 || i + n + 2 > len) return;
      if ([192, 193, 194].includes(tag))
        frame = size(view.getUint16(i + 5), view.getUint16(i + 7));
      if (tag === 218 && frame) return "image/jpeg";
      i += n + 2;
    }
  }
  if (
    at(0, 82, 73, 70, 70) &&
    view.getUint32(4, true) === len - 8 &&
    at(8, 87, 69, 66, 80, 86, 80, 56)
  ) {
    if (view.getUint32(16, true) > len - 20) return;
    if (
      data[15] === 32 &&
      at(23, 157, 1, 42) &&
      size(view.getUint16(26, true) & 16383, view.getUint16(28, true) & 16383)
    )
      return "image/webp";
    const packed = view.getUint32(21, true);
    if (
      data[15] === 76 &&
      data[20] === 47 &&
      size(1 + (packed & 16383), 1 + ((packed >>> 14) & 16383))
    )
      return "image/webp";
    if (
      data[15] === 88 &&
      size(
        (view.getUint32(24, true) & 0xffffff) + 1,
        (view.getUint32(27, true) & 0xffffff) + 1,
      )
    )
      return "image/webp";
  }
}

const counts = `SELECT MAX(
 (SELECT count(*) FROM share_usage WHERE day=?1 AND kind=?2 AND network=?3),
 (SELECT count(*) FROM share_usage WHERE day=?1 AND kind=?2 AND browser=?4)
) AS used`;

async function create(req, env, kind, origin, ip) {
  const image = kind === "images",
    limit = dailyLimits[kind];
  if (image && !env.IMAGES) return error(503, "storage");
  const fp = req.headers.get("X-Browser-Digest");
  if (!/^[a-f0-9]{64}$/.test(fp || "")) return error(400, "browser");
  const type = req.headers.get("content-type")?.split(";")[0].toLowerCase();
  if (image ? !Object.hasOwn(formats, type) : type !== "application/json")
    return error(415, "format");
  const data = await readBody(req, image ? maxImageBytes : 16384);
  if (!data) return error(413, "size");
  const dest = image
    ? null
    : destination(data, [new URL(req.url).hostname, new URL(origin).hostname]);
  if (image ? imageMime(data) !== type : !dest)
    return error(400, image ? "format" : "url");
  const db = env.DB;
  const now = Date.now(),
    day = quotaDay(now);
  const secret = await db
    .prepare("SELECT secret FROM share_key WHERE id=1")
    .first("secret");
  if (!secret) throw Error("No quota key");
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mask = async (value) =>
    hex(
      await crypto.subtle.sign("HMAC", key, encoder.encode(day + ":" + value)),
    );
  const keys = [day, kind, await mask("ip:" + ip), await mask("fp:" + fp)];
  const code = random(image ? 15 : 7),
    token = random(24);
  // D1 serializes this batch. A rejected claim creates neither a record nor a charge.
  const [claim, , usage] = await db.batch([
    db
      .prepare(
        `INSERT INTO share_usage (code,day,kind,network,browser)
      SELECT ?5,?1,?2,?3,?4 WHERE (${counts}) < ?6 RETURNING code`,
      )
      .bind(...keys, code, limit),
    db
      .prepare(
        `INSERT INTO shares (code,kind,destination,mime,bytes,created,owner)
      SELECT code,kind,?2,?3,?4,?5,?6 FROM share_usage WHERE code=?1 AND day=?7 AND kind=?8`,
      )
      .bind(
        code,
        dest,
        image ? type : null,
        image ? data.length : null,
        now,
        await digest(token),
        day,
        kind,
      ),
    db.prepare(counts).bind(...keys),
  ]);
  const reset = (day + 1) * dayMs - offset;
  if (!claim.results.length)
    return error(429, "daily", Math.ceil((reset - now) / 1000));
  if (image) {
    try {
      if (
        !(await env.IMAGES.put(code, data, {
          httpMetadata: { contentType: type },
        }))
      )
        throw Error("Upload failed");
    } catch {
      await db.batch(
        ["shares", "share_usage"].map((table) =>
          db.prepare("DELETE FROM " + table + " WHERE code=?").bind(code),
        ),
      );
      return error(503, "storage");
    }
  }
  const path = image ? "/i/" + code + "." + formats[type] : "/s/" + code;
  return Response.json(
    {
      url: origin + path,
      code,
      token,
      remaining: limit - usage.results[0].used,
      reset,
    },
    { status: 201, headers },
  );
}

async function lookup(req, env, match) {
  const [, path, code, ext] = match;
  const row = await env.DB.prepare(
    "SELECT kind,destination,mime,bytes FROM shares WHERE code=? AND disabled=0",
  )
    .bind(code)
    .first();
  if (!row) return error(404, "missing");
  if (path === "s" && row.kind === "links" && !ext) {
    return new Response(null, {
      status: 302,
      headers: { ...headers, Location: row.destination },
    });
  }
  if (path !== "i" || row.kind !== "images" || ext !== formats[row.mime])
    return error(404, "missing");
  const file =
    req.method === "HEAD"
      ? await env.IMAGES.head(code)
      : await env.IMAGES.get(code);
  if (!file) return error(404, "missing");
  return new Response(req.method === "HEAD" ? null : file.body, {
    headers: {
      ...headers,
      "Content-Type": row.mime,
      "Content-Length": String(file.size),
      "Content-Disposition": 'inline; filename="' + code + "." + ext + '"',
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=300",
    },
  });
}

async function remove(req, env, code) {
  const token = req.headers.get("X-Delete-Token");
  if (!/^[\w-]{32}$/.test(token || "")) return error(403, "token");
  const item = await env.DB.prepare(
    "UPDATE shares SET disabled=1 WHERE code=? AND owner=? RETURNING kind",
  )
    .bind(code, await digest(token))
    .first();
  if (!item) return error(404, "missing");
  if (item.kind === "images") await env.IMAGES.delete(code);
  await env.DB.prepare("DELETE FROM shares WHERE code=?").bind(code).run();
  return new Response(null, { status: 204, headers });
}

export async function handleSharing(req, env, origin, ensureCatalog) {
  const u = new URL(req.url);
  if (
    !env.IMAGES &&
    (u.pathname === "/api/images" || u.pathname.startsWith("/i/"))
  )
    return error(404, "missing");
  const read = u.pathname.match(
    /^\/(s|i)\/([\w-]{10,20})(?:\.(jpg|png|webp))?$/,
  );
  const write = u.pathname.match(/^\/api\/(links|images)$/);
  const del = u.pathname.match(/^\/api\/shares\/([\w-]{10,20})$/);
  try {
    if (read) {
      if (!["GET", "HEAD"].includes(req.method)) return error(405, "method");
      return await lookup(req, env, read);
    }
    if (!write && !del) return error(404, "missing");
    if (req.method !== (del ? "DELETE" : "POST")) return error(405, "method");
    if (req.headers.get("Origin") !== u.origin) return error(403, "origin");
    const ip =
      req.headers.get("CF-Connecting-IP") ||
      (["localhost", "127.0.0.1", "[::1]"].includes(u.hostname)
        ? "127.0.0.1"
        : null);
    if (!ip) return error(403, "network");
    if (env.BURST && !(await env.BURST.limit({ key: ip })).success)
      return error(429, "burst", 10);
    await ensureCatalog(env.DB);
    if (del) return await remove(req, env, del[1]);
    return await create(req, env, write[1], origin, ip);
  } catch (e) {
    if (read && e.message.includes("no such table: shares"))
      return error(404, "missing");
    return error(503, "unavailable");
  }
}
