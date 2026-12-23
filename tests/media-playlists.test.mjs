import { test } from "node:test";
import assert from "node:assert/strict";
import { convert } from "../src/convert.js";
import { m3uPlaylist } from "../src/m3u.js";
import { qrURLs } from "../src/qr-reader.js";
import { performDeveloperTool } from "../src/developer-tools.js";
import { developerTools } from "../src/developer-tool-config.js";
import { mediaGuides, mediaGuideDetails } from "../src/media-guides.js";
import { jwtGuides } from "../src/jwt-guides.js";
import { readFileSync } from "node:fs";

test("M3U preserves media URL bytes, order, duplicate entries and query strings", async () => {
  const source =
    "\r\nhttps://example.org/%E8%AF%BE%E7%A8%8B.mp4?key=a%2Bb&v=2\r\nhttps://example.org/b.mp4\r\nhttps://example.org/b.mp4\n";
  const result = m3uPlaylist(source);
  assert.match(result, /^#EXTM3U\n#EXTINF:-1,课程.mp4\n/);
  assert.equal(
    result
      .split("\n")
      .filter((line) => line.startsWith("https:"))
      .join("\n"),
    source.trim().replaceAll("\r", ""),
  );
  assert.equal(
    await performDeveloperTool("m3u-playlist-generator", source),
    result,
  );
  const config = developerTools.find(
    (tool) => tool.id === "m3u-playlist-generator",
  );
  assert.equal(config.extension, "m3u");
  assert.match(m3uPlaylist(config.sample), /lesson-2.mp4\?version=2/);
  assert.equal(
    m3uPlaylist("https://example.org/a%0A%23EXTINF%3A.mp4").match(/^#EXTINF:/gm)
      .length,
    1,
  );
});

test("M3U validates protocols, URL count, control characters and credentials", () => {
  for (const value of [
    "",
    "lesson.mp4",
    "https:example.org/a.mp4",
    "javascript:alert(1)",
    "file:///a.mp4",
    "https://name:secret@example.org/a",
    "https://example.org/a b.mp4",
    "https://example.org/a\tb.mp4",
  ])
    assert.throws(() => m3uPlaylist(value));
  assert.equal(
    m3uPlaylist(Array(1000).fill("https://example.org/a.mp4").join("\n")).match(
      /#EXTINF/g,
    ).length,
    1000,
  );
  assert.throws(() =>
    m3uPlaylist(Array(1001).fill("https://example.org/a.mp4").join("\n")),
  );
});

test("QR web links are explicit and preserve the complete raw decoded payload", () => {
  assert.deepEqual(qrURLs("https://example.org/docs?tag=a%2Bb&x=2"), [
    "https://example.org/docs?tag=a%2Bb&x=2",
  ]);
  assert.deepEqual(qrURLs("WIFI:T:WPA;S:Demo;P:password;;"), []);
  assert.deepEqual(qrURLs("javascript:alert(1)"), []);
  assert.deepEqual(qrURLs("https://user:password@example.org/"), []);
  assert.deepEqual(
    qrURLs(
      "https://example.org/a\nhttps://example.org/b\nhttps://example.org/a",
    ),
    ["https://example.org/a", "https://example.org/b"],
  );
});

test("long-tail content keeps existing guide URLs and gives new articles distinct destinations", () => {
  const csv = readFileSync("generated/keywords.csv", "utf8");
  for (const term of [
    "mp4 to m3u8",
    "mp4 to m3u8 converter",
    "video to m3u8 converter",
    "convert to m3u8",
  ])
    assert.ok(csv.includes('"' + term + '",/tools/video-to-m3u8/'));
  assert.ok(
    csv.includes('"video to m3u converter",/tools/m3u-playlist-generator/'),
  );
  assert.ok(csv.includes('"m3u8 play online",/tools/m3u8-player/'));
  assert.equal(new Set(mediaGuides.map((guide) => guide.slug)).size, mediaGuides.length);
  assert.deepEqual(Object.keys(mediaGuideDetails).sort(), [
    "extract-url-from-qr-code",
    "m3u8-playback-errors",
    "mp4-to-hls",
  ]);
  const jwt = jwtGuides.find((guide) => guide.slug === "can-a-jwt-be-decoded");
  assert.ok(jwt.terms.includes("can the jwt token decoded"));
  assert.ok(jwt.existing);
});

test("JWT inspection reports encrypted format and malformed dates without losing readable claims", async () => {
  const b64 = (value) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const jwt =
    b64({ alg: "HS256" }) +
    "." +
    b64({ sub: "example", exp: "1700000000", iat: 1e100 }) +
    ".demo";
  const result = JSON.parse(await convert("jwt-decoder", jwt));
  assert.equal(result.payload.sub, "example");
  assert.equal(result.UTC.exp, "Invalid NumericDate");
  assert.equal(result.warnings.length, 2);
  assert.match(result.notice, /not verified/);
  const invalidDate =
    b64({ alg: "HS256" }) +
    "." +
    b64({ sub: "example", exp: { valueOf: null, toString: null } }) +
    ".demo";
  assert.equal(
    JSON.parse(await convert("jwt-decoder", invalidDate)).warnings.length,
    1,
  );
  await assert.rejects(convert("jwt-decoder", "a.b.c.d.e"), /encrypted JWE/);
});
