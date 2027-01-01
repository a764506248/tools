import test from "node:test";
import assert from "node:assert/strict";
import { convert } from "../src/convert.js";

const expand = (s, opts = {}) =>
  convert("csv-to-json", s, { mode: "repeat-csv", ...opts });

test("expand unit labels without changing SKU, row order, or quoted cells", async () => {
  const csv = 'sku,qty,item\n0007,2,"blue, red"\n8,0,unused\n7,1,green';
  let summary;
  assert.equal(
    await expand(csv, { onSummary: (s) => (summary = s) }),
    'sku,qty,item\r\n0007,1,"blue, red"\r\n0007,1,"blue, red"\r\n7,1,green',
  );
  assert.match(summary, /3 → 3.*1$/);
  assert.equal(await expand("sku,qty\n7,0"), "sku,qty");
  assert.equal(await expand("sku,数量\n7,0", { mode: "repeat-json" }), "[]");
  assert.equal(await expand("sku,qty\n=2+2,1"), 'sku,qty\r\n"\'=2+2",1');
});

test("choose custom headers and keep all unrelated columns in expanded JSON", async () => {
  const data = "sku\tpacks\ttotal\n0007\t2\t12";
  await assert.rejects(expand(data), /Choose/);
  assert.deepEqual(
    JSON.parse(await expand(data, { mode: "repeat-json", quantity: "packs" })),
    Array(2).fill({ sku: "0007", packs: "1", total: "12" }),
  );
  await assert.rejects(expand("sku,qty,count\n1,2,3"), /Choose/);
});

test("reject ambiguous headers, malformed counts, mismatched fields and excessive output", async () => {
  for (const n of ["", "-2", "1.5", "1e2"]) {
    await assert.rejects(expand("sku,qty\n0007,1\n8," + n), /Record 2/);
  }
  await assert.rejects(expand("sku,qty,qty\n7,2,3"), /headers/);
  await assert.rejects(expand("sku,qty\n7"), /Column count/);
  await assert.rejects(expand("sku,qty\n7,10000\n8,1"), /10,000/);
  await assert.rejects(
    expand("sku,qty\n" + "A".repeat(512) + ",10000"),
    /too large/,
  );
  assert.equal((await expand("sku,qty\n7,10000")).split("\n").length, 10001);
});

test("pasting a different layout resets a previously selected quantity", async () => {
  await assert.rejects(
    expand("qty,count,sku\n3,5,9", {
      quantity: "qty",
      previousHeaders: ["sku", "qty", "city"],
    }),
    /Choose/,
  );
});
