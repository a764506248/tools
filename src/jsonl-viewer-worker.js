import { scanJsonl, jsonlPage, readJsonlRow } from "./jsonl-viewer.js";
let file, index;
self.onmessage = async ({ data }) => {
  try {
    if (data.action === "scan") {
      file = data.file;
      index = await scanJsonl(file, data.filters, (progress) =>
        self.postMessage({ request: data.request, progress }),
      );
      self.postMessage({
        request: data.request,
        stats: index.stats,
        ...(await jsonlPage(file, index.rows, 0)),
      });
    } else if (data.action === "page")
      self.postMessage({
        request: data.request,
        ...(await jsonlPage(file, index.rows, data.page)),
      });
    else if (data.action === "detail") {
      const row = index.rows[data.index];
      if (!row) throw Error("Unknown row");
      self.postMessage({
        request: data.request,
        detail: await readJsonlRow(file, row),
        line: row.line,
      });
    }
  } catch (error) {
    self.postMessage({ request: data.request, error: error.message });
  }
};
