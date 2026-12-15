import { test } from "node:test";
import assert from "node:assert/strict";
import { indexTree, pathOf, editSource } from "../src/json-tree.js";
test("paths distinguish array indices, punctuation, escaped names and empty keys", () => {
  const source = JSON.stringify({
    items: [{ "a.b": { 0: { '"x"': { "": false } } } }],
    中文: null,
  });
  const nodes = indexTree(source);
  assert.deepEqual(
    nodes.map((n) => n.type),
    [
      "object",
      "array",
      "object",
      "object",
      "object",
      "object",
      "boolean",
      "null",
    ],
  );
  assert.equal(
    pathOf(nodes[6]),
    String.raw`$.items[0]["a.b"]["0"]["\"x\""][""]`,
  );
  assert.equal(pathOf(nodes[7]), '$["中文"]');
  assert.equal(nodes[1].after, 7);
  assert.equal(nodes[0].count, 2);
  assert.equal(pathOf(nodes[0]), "$");
});
test("editing one duplicate key leaves number lexemes, other keys and whitespace untouched", () => {
  const src = String.raw`{ "id":9007199254740993, "id" : 1, "a":[1.200e-8,"\u1234","{}",false] }`;
  const nodes = indexTree(src);
  assert.equal(
    editSource(src, nodes[2], "new.key", "-7"),
    src.replace('"id" : 1', '"new.key" : -7'),
  );
  assert.equal(
    editSource(src, nodes[3], "a", "null"),
    src.replace(/\[.*\]/, "null"),
  );
  assert.throws(() => editSource(src, nodes[1], "id", "1,2"));
  assert.equal(editSource("true", indexTree("true")[0], null, "[]"), "[]");
});
test("large and deeply nested input can be indexed without recursive traversal", () => {
  const n = 5000;
  const tree = indexTree("[".repeat(n) + "0" + "]".repeat(n));
  assert.equal(tree[n].depth, n);
  assert.equal(tree[0].after, n + 1);
  assert.throws(() => indexTree("[" + "0,".repeat(100000) + "0]"), RangeError);
});
