import { test } from "node:test";
import assert from "node:assert/strict";
import { indexTree, removeNode, appendNode } from "../src/json-tree.js";
import { sortSource } from "../src/json-actions.js";
import { queryJSON } from "../src/json-query.js";
test("structural edits preserve untouched large numbers, duplicate keys and lexical decimals", () => {
  const src = '{ "z":9007199254740993,"a":1.00,"a":2,"items":[0,1,2]}';
  let ns = indexTree(src);
  assert.equal(removeNode(src, ns[1], ns), '{ "a":1.00,"a":2,"items":[0,1,2]}');
  assert.equal(
    removeNode(src, ns[2], ns),
    '{ "z":9007199254740993,"a":2,"items":[0,1,2]}',
  );
  assert.equal(
    removeNode(src, ns[6], ns),
    '{ "z":9007199254740993,"a":1.00,"a":2,"items":[0,2]}',
  );
  const added = appendNode(src, ns[0], "__proto__", '{"safe":true}', ns);
  assert.equal(JSON.parse(added).__proto__.safe, true);
  assert.ok(added.includes("9007199254740993"));
  assert.throws(() => appendNode(src, ns[0], "a", "null", ns));
  assert.throws(() => removeNode(src, ns[0], ns));
  const empty = '{"items":[]}';
  ns = indexTree(empty);
  assert.equal(appendNode(empty, ns[1], "", "1e-6", ns), '{"items":[1e-6]}');
  assert.equal(
    sortSource('{"z":9007199254740993,"a":1.00,"a":2}', ""),
    ' {"a":1.00,"a":2,"z":9007199254740993}'.trim(),
  );
});
test("JSONPath queries support filters, recursion and slices while retaining result number tokens", () => {
  const source =
    '{"items":[{"id":9007199254740993,"qty":2},{"id":4,"qty":1}],"x":{"name":"tea"}}';
  assert.equal(
    queryJSON(source, "$.items[?@.qty > 1].id").text,
    "[\n  9007199254740993\n]",
  );
  assert.deepEqual(JSON.parse(queryJSON(source, "$..name").text), ["tea"]);
  assert.equal(queryJSON(source, "$.items[1:]").count, 1);
  assert.deepEqual(JSON.parse(queryJSON(source, "$.missing").text), []);
  assert.throws(() => queryJSON(source, "$[?globalThis.alert(1)]"));
  assert.throws(() => queryJSON("bad", "$"));
});
