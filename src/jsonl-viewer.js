import { parseTree, printParseErrorCode } from "jsonc-parser";
export const JSONL_LIMITS = {
  fileBytes: 100 * 1024 * 1024,
  lineBytes: 1024 * 1024,
  lines: 500000,
  pageSize: 100,
};
const decoder = () =>
  new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
const normalizeLevel = (value) =>
  ({ WARNING: "WARN", ERR: "ERROR" })[String(value).toUpperCase()] ||
  String(value).toUpperCase();
function levelOf(tree) {
  while (tree?.type === "object") {
    const fields = tree.children || [];
    for (const key of ["level", "severity"]) {
      const members = fields.filter((prop) => prop.children[0].value === key);
      if (members.length > 1) return "";
      const value = members[0]?.children[1];
      if (value?.type === "string") return normalizeLevel(value.value);
    }
    const logs = fields.filter((prop) => prop.children[0].value === "log");
    tree = logs.length === 1 ? logs[0].children[1] : undefined;
  }
  return "";
}
export async function scanJsonl(file, filters = {}, progress = () => {}) {
  if (file.size > JSONL_LIMITS.fileBytes)
    throw Error("Maximum file size is 100 MiB");
  const rows = [],
    stats = { lines: 0, valid: 0, invalid: 0, matches: 0, bytes: file.size };
  const query = String(filters.query || "").toLowerCase(),
    level = String(filters.level || "").toUpperCase();
  let parts = [],
    length = 0,
    start = 0;
  function consume() {
    stats.lines++;
    if (stats.lines > JSONL_LIMITS.lines)
      throw Error("Maximum physical line count is 500000");
    const data = new Uint8Array(length);
    let offset = 0;
    for (const part of parts) {
      data.set(part, offset);
      offset += part.length;
    }
    let source = "",
      error = "",
      foundLevel = "";
    try {
      source = decoder().decode(data).replace(/\r$/, "");
    } catch {
      error = "Invalid UTF-8";
    }
    if (!error && stats.lines === 1 && source.startsWith("\uFEFF"))
      error = "Byte order mark is not permitted in JSON Lines";
    if (!error && !source.trim()) error = "Blank line is not a JSON value";
    if (!error) {
      const errors = [];
      const tree = parseTree(source, errors, {
        disallowComments: true,
        allowTrailingComma: false,
      });
      if (!tree || errors.length)
        error = errors.length
          ? printParseErrorCode(errors[0].error) +
            " at column " +
            (errors[0].offset + 1)
          : "Invalid JSON";
      else foundLevel = levelOf(tree);
    }
    if (error) stats.invalid++;
    else stats.valid++;
    if (
      (!filters.errorsOnly || error) &&
      (!query || source.toLowerCase().includes(query)) &&
      (!level || foundLevel === level)
    )
      rows.push({
        line: stats.lines,
        offset: start,
        length,
        error,
        level: foundLevel,
      });
    parts = [];
    length = 0;
  }
  const chunkSize = 256 * 1024;
  for (let position = 0; position < file.size; position += chunkSize) {
    const chunk = new Uint8Array(
      await file.slice(position, position + chunkSize).arrayBuffer(),
    );
    let head = 0;
    for (let i = 0; i < chunk.length; i++)
      if (chunk[i] === 10) {
        const part = chunk.subarray(head, i);
        parts.push(part);
        length += part.length;
        if (length > JSONL_LIMITS.lineBytes)
          throw Error("Maximum line size is 1 MiB");
        consume();
        head = i + 1;
        start = position + i + 1;
      }
    if (head < chunk.length) {
      const part = chunk.slice(head);
      parts.push(part);
      length += part.length;
    }
    if (length > JSONL_LIMITS.lineBytes)
      throw Error("Maximum line size is 1 MiB");
    if (position % (4 * 1024 * 1024) === 0)
      progress({
        ...stats,
        processed: Math.min(position + chunk.length, file.size),
      });
  }
  if (length) consume();
  stats.matches = rows.length;
  return { rows, stats };
}
export async function readJsonlRow(file, row) {
  try {
    return decoder()
      .decode(
        await file.slice(row.offset, row.offset + row.length).arrayBuffer(),
      )
      .replace(/\r$/, "");
  } catch {
    return "[Invalid UTF-8 bytes]";
  }
}
export async function jsonlPage(file, rows, page = 0) {
  const totalPages = Math.ceil(rows.length / JSONL_LIMITS.pageSize);
  if (
    !Number.isSafeInteger(page) ||
    page < 0 ||
    page >= Math.max(1, totalPages)
  )
    throw Error("Invalid page");
  const result = [];
  for (const row of rows.slice(
    page * JSONL_LIMITS.pageSize,
    (page + 1) * JSONL_LIMITS.pageSize,
  ))
    result.push({
      ...row,
      preview: (await readJsonlRow(file, row)).slice(0, 400),
    });
  return { page, totalPages, rows: result };
}
