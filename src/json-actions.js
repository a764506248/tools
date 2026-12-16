import { layoutJSON } from "./format.js";
import { indexTree } from "./json-tree.js";
export function sortSource(source, indent = "  ") {
  layoutJSON(source, "");
  const nodes = indexTree(source),
    children = new Map();
  for (const n of nodes) {
    if (n.parent) {
      const list = children.get(n.parent.id) || [];
      list.push(n);
      children.set(n.parent.id, list);
    }
  }
  const built = new Map();
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i];
    if (n.type === "object" || n.type === "array") {
      const list = children.get(n.id) || [];
      if (n.type === "object")
        list.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
      built.set(
        n.id,
        (n.type === "array" ? "[" : "{") +
          list
            .map(
              (c) =>
                (c.key ? source.slice(c.key.start, c.key.end) + ":" : "") +
                built.get(c.id),
            )
            .join(",") +
          (n.type === "array" ? "]" : "}"),
      );
    } else built.set(n.id, source.slice(n.start, n.end));
  }
  return layoutJSON(built.get(0), indent);
}
