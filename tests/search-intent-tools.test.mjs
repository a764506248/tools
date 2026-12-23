import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveDiscordDate } from "../src/discord-time-client.js";
import { discordStyles } from "../src/discord-timestamp.js";
import { compareLines } from "../src/text-diff.js";
import { patternFromExamples, regexMatches } from "../src/regex-pattern.js";
import { convert } from "../src/convert.js";

test("Discord generates one instant and requires a choice during clock changes", () => {
  assert.deepEqual(resolveDiscordDate("2027-01-15T19:00", "America/New_York"), {
    seconds: 1800057600,
    offset: "-05:00",
  });
  assert.deepEqual(resolveDiscordDate("2027-03-14T02:30", "America/New_York"), {
    missing: true,
  });
  const repeated = "2027-11-07T01:30",
    zone = "America/New_York";
  assert.deepEqual(resolveDiscordDate(repeated, zone), {
    offsets: ["-04:00", "-05:00"],
  });
  assert.equal(
    resolveDiscordDate(repeated, zone, "later").seconds -
      resolveDiscordDate(repeated, zone, "earlier").seconds,
    3600,
  );
  assert.throws(() => resolveDiscordDate(repeated, "Not/AZone"));
  assert.deepEqual(
    discordStyles.map(([style]) => style),
    ["t", "T", "d", "D", "f", "F", "s", "S", "R"],
  );
});

test("line diff handles insertions from empty input, normalized matching and large common sections", () => {
  assert.deepEqual(compareLines("", "first\nsecond"), ["+ first", "+ second"]);
  assert.deepEqual(
    compareLines("Keep\r\n Foo   Bar ", "Keep\nfoo bar", {
      spacing: true,
      foldCase: true,
    }),
    ["  Keep", "   Foo   Bar "],
  );
  const prefix = "same\n".repeat(4000);
  const diff = compareLines(
    prefix + "before\ncommon",
    prefix + "after\ncommon",
  );
  assert.deepEqual(diff.slice(-3), ["- before", "+ after", "  common"]);
  assert.throws(
    () => compareLines("A\n".repeat(2100), "B\n".repeat(2100)),
    /too many/i,
  );
});

test("JSON comparison keeps values structured and flags ambiguous or rounded values", async () => {
  assert.equal(
    await convert("json-diff", '{"a":1,"b":2}', { extra: '{"b":2,"a":1}' }),
    "[]",
  );
  assert.match(
    await convert("json-diff", '{"x":1}', { extra: '{"x":2}' }),
    /"path": "\/x"/,
  );
  await assert.rejects(
    convert("json-diff", '{"a":1,"a":2}', { extra: "{}" }),
    /Duplicate JSON keys/,
  );
  await assert.rejects(
    convert("json-diff", '{"id":9007199254740993}', { extra: "{}" }),
    /safe precision/,
  );
});

test("regex flags and generation distinguish literal and fixed-width identifiers", () => {
  assert.equal(regexMatches("^order", "gim", "Order 1\norder 2").length, 2);
  assert.equal(regexMatches("^order", "gi", "Order 1\norder 2").length, 1);
  assert.equal(regexMatches("order", "i", "Order 1 order 2").length, 1);
  const exact = new RegExp(patternFromExamples("release.1\npath/a"), "u");
  assert.ok(exact.test("release.1"));
  assert.ok(!exact.test("releaseX1"));
  assert.ok(!exact.test("release.1\n"));
  const ids = new RegExp(patternFromExamples("ORD-123\nORD-456", true), "u");
  assert.ok(ids.test("ORD-999"));
  assert.ok(!ids.test("ORD-99"));
  assert.ok(!ids.test("ERR-123"));
});

test("chmod round trips regular and special permission modes", async () => {
  for (const [octal, symbolic] of [
    ["0755", "rwxr-xr-x"],
    ["0644", "rw-r--r--"],
    ["1777", "rwxrwxrwt"],
    ["4644", "rwSr--r--"],
    ["2755", "rwxr-sr-x"],
  ]) {
    assert.ok(
      (await convert("chmod-calculator", octal)).includes(
        "Symbolic: " + symbolic,
      ),
    );
    assert.ok(
      (await convert("chmod-calculator", symbolic)).includes("Octal: " + octal),
    );
  }
  await assert.rejects(convert("chmod-calculator", "rwxr-xrwq"));
});
