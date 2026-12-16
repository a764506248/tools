import { JSONPathJS } from "jsonpath-js";
import { layoutJSON } from "./format.js";
import { indexTree } from "./json-tree.js";
export function queryJSON(source, expression) {
  layoutJSON(source, "");
  if (!expression.trim()) throw Error("Enter a JSONPath expression");
  const paths = new JSONPathJS(expression).pathSegments(JSON.parse(source));
  if (paths.length > 10000)
    throw Error("Query returned over 10,000 matches. Narrow the expression.");
  const index = new Map();
  for (const n of indexTree(source)) {
    const parts = [];
    for (let a = n; a.parent; a = a.parent) parts.push(a.name);
    index.set(JSON.stringify(parts.reverse()), n);
  }
  return {
    count: paths.length,
    text: layoutJSON(
      "[" +
        paths
          .map((p) => {
            const n = index.get(JSON.stringify(p.segments));
            if (!n) throw Error("Unable to locate query result");
            return source.slice(n.start, n.end);
          })
          .join(",") +
        "]",
      "  ",
    ),
  };
}
