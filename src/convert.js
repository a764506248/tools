import { compareLines } from "./text-diff.js";
import { generateTokens } from "./token.js";
import { layoutJSON, urlText } from "./format.js";
import Color from "color";
const pretty = (v) => JSON.stringify(v, null, 2);
const bytes = (s) => new TextEncoder().encode(s);
const text = (data) => new TextDecoder("utf8", { fatal: true }).decode(data);
function base64(s, decode, url = false) {
  if (decode) {
    const data = s.trim();
    if (url && !/^[\w-]*={0,2}$/.test(data)) throw Error("Base64URL");
    return text(
      Uint8Array.from(
        atob(url ? data.replaceAll("-", "+").replaceAll("_", "/") : data),
        (c) => c.charCodeAt(0),
      ),
    );
  }
  const encoded = btoa(
    Array.from(bytes(s), (b) => String.fromCharCode(b)).join(""),
  );
  return url
    ? encoded.replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "")
    : encoded;
}
const type = (x) =>
  x === null ? "null" : Array.isArray(x) ? "array" : typeof x;
function sorted(x) {
  if (Array.isArray(x)) return x.map(sorted);
  if (type(x) === "object")
    return Object.fromEntries(
      Object.keys(x)
        .sort()
        .map((k) => [k, sorted(x[k])]),
    );
  return x;
}
function diff(a, b, path = "") {
  if (Object.is(a, b)) return [];
  if (type(a) === type(b) && ["array", "object"].includes(type(a))) {
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) =>
      diff(
        Object.hasOwn(a, k) ? a[k] : undefined,
        Object.hasOwn(b, k) ? b[k] : undefined,
        path + "/" + k.replaceAll("~", "~0").replaceAll("/", "~1"),
      ),
    );
  }
  return [{ path, before: a, after: b }];
}
function infer(x, mode) {
  const t = type(x),
    schema = mode === "schema",
    z = mode === "zod";
  if (t === "array") {
    const types = [
      ...new Set(x.map((v) => JSON.stringify(infer(v, mode)))),
    ].map((s) => JSON.parse(s));
    if (schema)
      return {
        type: t,
        items:
          types.length === 1 ? types[0] : types.length ? { anyOf: types } : {},
      };
    if (z)
      return (
        "z.array(" +
        (types.length === 1
          ? types[0]
          : types.length
            ? "z.union([" + types.join(", ") + "])"
            : "z.unknown()") +
        ")"
      );
    return "Array<" + (types.join(" | ") || "unknown") + ">";
  }
  if (t === "object") {
    const props = Object.entries(x).map(([k, v]) => [k, infer(v, mode)]);
    if (schema)
      return {
        type: t,
        properties: Object.fromEntries(props),
        required: Object.keys(x),
      };
    const body =
      "{ " +
      props.map(([k, v]) => JSON.stringify(k) + ": " + v).join(", ") +
      " }";
    return z ? "z.object(" + body + ")" : body;
  }
  return schema ? { type: t } : z ? "z." + t + "()" : t;
}
function xmlNames(x) {
  if (Array.isArray(x)) return x.forEach(xmlNames);
  if (type(x) === "object")
    for (const [k, v] of Object.entries(x)) {
      if (!/^(?:@_)?[a-zA-Z_][a-zA-Z0-9_.-]*$/.test(k)) throw Error("XML key");
      xmlNames(v);
    }
}
const radixDigits = {
  2: /^[01]+$/,
  8: /^[0-7]+$/,
  10: /^[0-9]+$/,
  16: /^[0-9a-f]+$/i,
};
function radixValue(input, base) {
  let s = input.trim().replace(/[\s_,]/g, "");
  if (!s) throw Error("number");
  const negative = s.startsWith("-");
  if (negative || s.startsWith("+")) s = s.slice(1);
  const prefix = { 2: "0b", 8: "0o", 16: "0x" }[base];
  if (prefix && s.toLowerCase().startsWith(prefix)) s = s.slice(2);
  if (!radixDigits[base].test(s)) throw Error("base " + base);
  const literal =
    (base === 16 ? "0x" : base === 8 ? "0o" : base === 2 ? "0b" : "") + s;
  const value = BigInt(literal);
  return negative ? -value : value;
}
function radixText(value, base) {
  const negative = value < 0n,
    digits = (negative ? -value : value).toString(base);
  return (negative ? "-" : "") + digits.toUpperCase();
}
function bitsToText(input) {
  const bits = input.replace(/\s+/g, "");
  if (!/^[01]+$/.test(bits) || bits.length % 8)
    throw Error("eight-bit groups");
  const data = new Uint8Array(bits.length / 8);
  for (let i = 0; i < data.length; i++)
    data[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
  return text(data);
}
function textToBits(input) {
  return Array.from(bytes(input), (b) => b.toString(2).padStart(8, "0")).join(
    " ",
  );
}
function binaryValue(src) {
  const t = src.replace(/\s+/g, "");
  const tokens = t.match(/<<|>>|[()+\-*/%&|^~]|[01]+/g);
  if (!tokens || tokens.join("") !== t) throw Error("binary expression");
  let i = 0;
  const peek = () => tokens[i];
  const next = () => tokens[i++];
  function primary() {
    const tk = next();
    if (tk === "(") {
      const v = expr();
      if (next() !== ")") throw Error("parentheses");
      return v;
    }
    if (tk === "~") return ~primary();
    if (tk === "-") return -primary();
    if (tk && /^[01]+$/.test(tk)) return BigInt("0b" + tk);
    throw Error("binary expression");
  }
  function term() {
    let v = primary();
    while (peek() === "*" || peek() === "/" || peek() === "%") {
      const op = next(),
        r = primary();
      if ((op === "/" || op === "%") && r === 0n)
        throw Error("divide by zero");
      v = op === "*" ? v * r : op === "/" ? v / r : v % r;
    }
    return v;
  }
  function sum() {
    let v = term();
    while (peek() === "+" || peek() === "-") {
      const op = next(),
        r = term();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  }
  function shift() {
    let v = sum();
    while (peek() === "<<" || peek() === ">>") {
      const op = next(),
        r = sum();
      v = op === "<<" ? v << r : v >> r;
    }
    return v;
  }
  function band() {
    let v = shift();
    while (peek() === "&") {
      next();
      v = v & shift();
    }
    return v;
  }
  function xor() {
    let v = band();
    while (peek() === "^") {
      next();
      v = v ^ band();
    }
    return v;
  }
  function expr() {
    let v = xor();
    while (peek() === "|") {
      next();
      v = v | xor();
    }
    return v;
  }
  const value = expr();
  if (i !== tokens.length) throw Error("binary expression");
  return value;
}
const WORD = (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
function splitWords(line) {
  return line
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/[\s_\-.]+/)
    .filter(Boolean);
}
const titleMinorWords = new Set("a an the and but for nor or so yet as at by in of on per to via".split(" "));
function titleCaseHeading(line) {
  const word = /\p{L}[\p{L}\p{M}\p{N}]*(?:['’]\p{L}[\p{L}\p{M}\p{N}]*)*/gu;
  const matches = [...line.matchAll(word)];
  let index = 0;
  return line.replace(word, (text, offset) => {
    const previous = matches[index - 1];
    const gap = previous ? line.slice(previous.index + previous[0].length, offset) : "";
    const capitalize =
      index === 0 ||
      index === matches.length - 1 ||
      /[:!?—]\s*["“‘(]*$/u.test(gap) ||
      !titleMinorWords.has(text.toLowerCase());
    index++;
    return capitalize ? WORD(text) : text.toLowerCase();
  });
}
function convertCase(line, style) {
  const words = splitWords(line);
  const key = style || "camel";
  if (key === "camel")
    return words.map((w, i) => (i ? WORD(w) : w.toLowerCase())).join("");
  if (key === "pascal") return words.map(WORD).join("");
  if (key === "snake")
    return words.map((w) => w.toLowerCase()).join("_");
  if (key === "kebab")
    return words.map((w) => w.toLowerCase()).join("-");
  if (key === "constant")
    return words.map((w) => w.toUpperCase()).join("_");
  if (key === "title") return words.map(WORD).join(" ");
  if (key === "heading") return titleCaseHeading(line);
  if (key === "sentence") {
    const s = words.join(" ").toLowerCase();
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  if (key === "lower") return line.toLowerCase();
  if (key === "upper") return line.toUpperCase();
  return line;
}
const LOREM =
  "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum".split(
    " ",
  );
function loremText(count) {
  let seed = 20240607;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const pick = () => LOREM[Math.floor(rnd() * LOREM.length)];
  const paragraphs = [];
  for (let p = 0; p < count; p++) {
    const sentences = [];
    const total = 4 + Math.floor(rnd() * 3);
    for (let k = 0; k < total; k++) {
      const length = 8 + Math.floor(rnd() * 7);
      const ws = Array.from({ length }, pick);
      if (p === 0 && k === 0)
        ws.splice(0, 5, "lorem", "ipsum", "dolor", "sit", "amet");
      ws[0] = ws[0].charAt(0).toUpperCase() + ws[0].slice(1);
      sentences.push(ws.join(" ") + ".");
    }
    paragraphs.push(sentences.join(" "));
  }
  return paragraphs.join("\n\n");
}
function sortLines(s, mode) {
  const lines = s.split(/\r?\n/);
  const rows = lines.filter((line) => line.trim());
  const blanks = lines.length - rows.length;
  const numeric = (line) => {
    const v = parseFloat(line);
    return Number.isFinite(v) ? v : 0;
  };
  const order = {
    asc: (a, b) => a.localeCompare(b),
    desc: (a, b) => b.localeCompare(a),
    numeric: (a, b) => numeric(a) - numeric(b),
    length: (a, b) => a.length - b.length,
  }[mode || "asc"];
  if (!order) throw Error("order");
  rows.sort(order);
  return [...rows, ...Array(blanks).fill("")].join("\n");
}
function pxConvert(src, toRem, base) {
  if (!(base > 0)) throw Error("base");
  const round = (n) => String(Math.round(n * 10000) / 10000);
  const unit = toRem ? "rem" : "px";
  if (!/(px|rem)\b/i.test(src)) {
    const v = Number(src.trim());
    if (!Number.isFinite(v)) throw Error("number");
    return round(toRem ? v / base : v * base) + unit;
  }
  return src.replace(/(\d*\.?\d+)\s*(px|rem)\b/gi, (_, num, u) => {
    const v = parseFloat(num);
    const px = u.toLowerCase() === "px" ? v : v * base;
    return round(toRem ? px / base : px) + unit;
  });
}
function gradientCSS(src) {
  const lines = src
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) throw Error("type and stops");
  const m = lines[0].match(/^(linear|radial|conic)(?:\s+(.*))?$/i);
  if (!m) throw Error("linear, radial or conic");
  const kind = m[1].toLowerCase(),
    direction = (m[2] || "").trim();
  const stops = lines.slice(1).join(", ").trim();
  if (!stops) throw Error("stops");
  return (
    "background: " +
    kind +
    "-gradient(" +
    (direction ? direction + ", " : "") +
    stops +
    ");"
  );
}
function shadowCSS(src) {
  const layers = src
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!layers.length) throw Error("shadow");
  for (const layer of layers)
    if (layer.split(/\s+/).length < 3) throw Error("offset, blur, colour");
  return "box-shadow: " + layers.join(", ") + ";";
}
function asciiTable(src) {
  let from = 0,
    to = 127;
  const filter = src.trim();
  if (filter) {
    const m = filter.match(/^(\d+)\s*-\s*(\d+)$/);
    if (m) {
      from = +m[1];
      to = +m[2];
    } else if (/^\d+$/.test(filter)) from = to = +filter;
    else throw Error("range");
    if (from < 0 || to > 127 || to < from) throw Error("0-127");
  }
  const rows = ["dec  hex  oct  bin       char"];
  for (let i = from; i <= to; i++) {
    const ch = i < 32 || i === 127 ? "" : String.fromCharCode(i);
    rows.push(
      String(i).padStart(3) +
        "  0x" +
        i.toString(16).toUpperCase().padStart(2, "0") +
        "  " +
        i.toString(8).padStart(3, "0") +
        "  " +
        i.toString(2).padStart(8, "0") +
        "  " +
        ch,
    );
  }
  return rows.join("\n");
}
const HTTP_CODES = [
  [100, "Continue", "The request headers were received; the client should continue."],
  [101, "Switching Protocols", "The server is switching to a protocol requested by the client."],
  [102, "Processing", "A long-running request is still being processed."],
  [103, "Early Hints", "The server is sending preliminary headers before the final response."],
  [200, "OK", "The request succeeded and the response carries the result."],
  [201, "Created", "A new resource was created and its location is in the response."],
  [202, "Accepted", "The request was accepted but processing is not finished."],
  [203, "Non-Authoritative Information", "The response is from a proxy rather than the origin."],
  [204, "No Content", "The request succeeded and there is no response body."],
  [205, "Reset Content", "The client should reset the form or view that sent the request."],
  [206, "Partial Content", "The response contains part of a resource, as asked by a range request."],
  [207, "Multi-Status", "Several status values are reported inside the body."],
  [208, "Already Reported", "Members of a WebDAV collection were already reported."],
  [226, "IM Used", "The response is an instance of a resource after applying changes."],
  [300, "Multiple Choices", "More than one possible response is available."],
  [301, "Moved Permanently", "The resource moved; update links and bookmarks."],
  [302, "Found", "The resource is temporarily at another URL."],
  [303, "See Other", "Follow the Location header with a GET request."],
  [304, "Not Modified", "The cached copy is still valid."],
  [307, "Temporary Redirect", "Temporary redirect that keeps the request method."],
  [308, "Permanent Redirect", "Permanent redirect that keeps the request method."],
  [400, "Bad Request", "The server cannot process the request because of client input."],
  [401, "Unauthorized", "Authentication is missing or invalid."],
  [402, "Payment Required", "Payment is needed to use the resource."],
  [403, "Forbidden", "The server understood the request and refuses it."],
  [404, "Not Found", "No resource matches the requested URL."],
  [405, "Method Not Allowed", "The method is not supported for this URL."],
  [406, "Not Acceptable", "No response format satisfies the Accept header."],
  [407, "Proxy Authentication Required", "The client must authenticate with the proxy first."],
  [408, "Request Timeout", "The client did not finish sending the request in time."],
  [409, "Conflict", "The request conflicts with the current state of the resource."],
  [410, "Gone", "The resource is no longer available and will not return."],
  [411, "Length Required", "The server requires a Content-Length header."],
  [412, "Precondition Failed", "A condition in the request headers was not met."],
  [413, "Payload Too Large", "The request body is larger than the server accepts."],
  [414, "URI Too Long", "The requested URL is longer than the server accepts."],
  [415, "Unsupported Media Type", "The body format is not supported."],
  [416, "Range Not Satisfiable", "The requested byte range cannot be served."],
  [417, "Expectation Failed", "The Expect header could not be satisfied."],
  [418, "I'm a teapot", "A whimsical code from the April Fools spec."],
  [422, "Unprocessable Content", "The request is well formed but the details are invalid."],
  [425, "Too Early", "The server will not replay a request that may be repeated."],
  [426, "Upgrade Required", "The client should switch to a newer protocol."],
  [428, "Precondition Required", "The server wants a conditional request."],
  [429, "Too Many Requests", "Rate limit exceeded; see Retry-After."],
  [431, "Request Header Fields Too Large", "One or more headers are too large."],
  [451, "Unavailable For Legal Reasons", "The resource is blocked for legal reasons."],
  [500, "Internal Server Error", "An unexpected condition on the server."],
  [501, "Not Implemented", "The server does not support the requested feature."],
  [502, "Bad Gateway", "An upstream server returned an invalid response."],
  [503, "Service Unavailable", "The server is overloaded or temporarily down."],
  [504, "Gateway Timeout", "An upstream server did not respond in time."],
  [505, "HTTP Version Not Supported", "The request used an unsupported HTTP version."],
  [507, "Insufficient Storage", "The server lacks space to store the request."],
  [508, "Loop Detected", "Processing stopped because a loop was detected."],
  [510, "Not Extended", "The server requires further extensions to the request."],
  [511, "Network Authentication Required", "The client must authenticate to get network access."],
];
function httpStatus(src) {
  const q = src.trim().toLowerCase();
  const rows = HTTP_CODES.filter(([code, name, note]) => {
    if (!q) return true;
    return (
      String(code).startsWith(q) ||
      name.toLowerCase().includes(q) ||
      note.toLowerCase().includes(q)
    );
  });
  if (!rows.length) throw Error("no match");
  return rows
    .map(([code, name, note]) => code + " " + name + " — " + note)
    .join("\n");
}
function ipToInt(s) {
  const parts = s.split(".");
  if (
    parts.length !== 4 ||
    parts.some((p) => !/^\d{1,3}$/.test(p) || +p > 255)
  )
    throw Error("IPv4");
  return parts.reduce((acc, p) => acc * 256 + +p, 0) >>> 0;
}
const intToIp = (n) =>
  [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join(".");
function subnetParts(src) {
  const [addr, prefixText, ...rest] = src.trim().split("/");
  if (rest.length || prefixText === undefined || !/^\d{1,2}$/.test(prefixText))
    throw Error("address/prefix");
  const prefix = +prefixText;
  if (prefix > 32) throw Error("0-32");
  const ip = ipToInt(addr.trim());
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const wildcard = (~mask) >>> 0;
  const network = (ip & mask) >>> 0;
  const broadcast = (network | wildcard) >>> 0;
  return { ip, prefix, mask, wildcard, network, broadcast };
}
function subnetText(src) {
  const { ip, prefix, mask, wildcard, network, broadcast } = subnetParts(src);
  const total = prefix === 0 ? 2 ** 32 : 2 ** (32 - prefix);
  const usable = prefix >= 31 ? 0 : total - 2;
  const cls =
    ip < 0x80000000
      ? "A"
      : ip < 0xc0000000
        ? "B"
        : ip < 0xe0000000
          ? "C"
          : ip < 0xf0000000
            ? "D"
            : "E";
  return [
    "CIDR: " + intToIp(ip) + "/" + prefix,
    "Network: " + intToIp(network) + "/" + prefix,
    "Netmask: " + intToIp(mask),
    "Wildcard: " + intToIp(wildcard),
    "Broadcast: " + intToIp(broadcast),
    usable
      ? "Usable hosts: " +
        intToIp(network + 1) +
        " – " +
        intToIp(broadcast - 1) +
        " (" +
        usable +
        ")"
      : "Usable hosts: 0",
    "Class: " + cls,
  ].join("\n");
}
function cidrText(src) {
  const lines = src
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) throw Error("192.168.1.0/24");
  return lines
    .map((line) => {
      const { prefix, network, broadcast } = subnetParts(line);
      const count = prefix === 0 ? 2 ** 32 : 2 ** (32 - prefix);
      return (
        intToIp(network) +
        "/" +
        prefix +
        " → " +
        intToIp(network) +
        " – " +
        intToIp(broadcast) +
        " (" +
        count +
        " addresses)"
      );
    })
    .join("\n");
}
function chmodText(src) {
  let s = src.trim();
  if (/^[r-][w-][xsS-][r-][w-][xsS-][r-][w-][xtT-]$/.test(s)) {
    let special = 0;
    const groups = [0, 1, 2].map((index) => {
      const [read, write, execute] = s.slice(index * 3, index * 3 + 3);
      if (/[sStT]/.test(execute)) special |= 4 >> index;
      return (read === "r" ? 4 : 0) + (write === "w" ? 2 : 0) + (/[xst]/.test(execute) ? 1 : 0);
    });
    s = special + groups.join("");
  }
  if (!/^[0-7]{3,4}$/.test(s)) throw Error("Use 755, 1777 or a nine-character mode like rwxr-xr-x");
  if (s.length === 3) s = "0" + s;
  const names = ["owner", "group", "others"];
  let symbolic = "";
  for (let i = 0; i < 3; i++) {
    const special = (+s[0] >> (2 - i)) & 1;
    const d = +s[i + 1];
    const r = d & 4 ? "r" : "-";
    const w = d & 2 ? "w" : "-";
    let x = d & 1 ? "x" : "-";
    if (special)
      x = x === "x" ? (i === 2 ? "t" : "s") : i === 2 ? "T" : "S";
    symbolic += r + w + x;
  }
  const lines = ["Octal: " + s, "Symbolic: " + symbolic];
  for (let i = 0; i < 3; i++) {
    const d = +s[i + 1];
    const list = ["read", "write", "execute"].filter((_, k) => d & (4 >> k));
    lines.push(names[i] + ": " + d + " (" + (list.join(", ") || "none") + ")");
  }
  const flags = [];
  if (+s[0] & 4) flags.push("setuid");
  if (+s[0] & 2) flags.push("setgid");
  if (+s[0] & 1) flags.push("sticky");
  if (flags.length) lines.push("Special: " + flags.join(", "));
  return lines.join("\n");
}
function goStructs(root) {
  const out = [];
  const used = new Set();
  const nameFor = (hint) => {
    const base = hint || "Item";
    let name = base,
      n = 2;
    while (used.has(name)) name = base + n++;
    used.add(name);
    return name;
  };
  const goType = (v, hint) => {
    if (Array.isArray(v)) return "[]" + (v.length ? goType(v[0], hint) : "any");
    if (v === null) return "any";
    const t = typeof v;
    if (t === "string") return "string";
    if (t === "boolean") return "bool";
    if (t === "number") return Number.isInteger(v) ? "int64" : "float64";
    if (t === "object") return fields(v, hint);
    return "any";
  };
  const fields = (obj, hint) => {
    const name = nameFor(hint);
    const rows = Object.entries(obj).map(([k, v]) => {
      const field =
        k
          .replace(/[^A-Za-z0-9]+/g, " ")
          .trim()
          .split(" ")
          .filter(Boolean)
          .map((w) => w[0].toUpperCase() + w.slice(1))
          .join("") || "Field";
      return "\t" + field + " " + goType(v, field) + " `json:\"" + k + "\"`";
    });
    out.push("type " + name + " struct {\n" + rows.join("\n") + "\n}");
    return name;
  };
  fields(root, "Root");
  return out.reverse().join("\n\n");
}
function shellWords(s) {
  const words = [];
  let cur = "",
    quote = null,
    quoted = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quote) {
      if (c === quote) {
        quote = null;
      } else if (c === "\\" && quote === '"') {
        cur += s[++i];
      } else cur += c;
    } else if (c === "'" || c === '"') {
      quote = c;
      quoted = true;
    } else if (c === "\\" && s[i + 1] === "\n") i++;
    else if (/\s/.test(c)) {
      if (cur || quoted) {
        words.push(cur);
        cur = "";
        quoted = false;
      }
    } else cur += c;
  }
  if (quote) throw Error("unclosed quote");
  if (cur || quoted) words.push(cur);
  return words;
}
function parseCurl(src) {
  const words = shellWords(src.trim());
  if (words[0] !== "curl") throw Error("curl");
  const req = { method: "GET", url: "", headers: {}, body: null };
  for (let i = 1; i < words.length; i++) {
    const w = words[i];
    if (w === "-X" || w === "--request") req.method = words[++i].toUpperCase();
    else if (w === "-H" || w === "--header") {
      const h = words[++i] || "";
      const at = h.indexOf(":");
      if (at < 1) throw Error("header");
      req.headers[h.slice(0, at).trim()] = h.slice(at + 1).trim();
    } else if (
      w === "-d" ||
      w === "--data" ||
      w === "--data-raw" ||
      w === "--data-binary" ||
      w === "--data-ascii"
    ) {
      const v = words[++i] ?? "";
      req.body = req.body ? req.body + "&" + v : v;
      if (req.method === "GET") req.method = "POST";
    } else if (w === "--json") {
      req.body = words[++i] ?? "";
      req.headers["Content-Type"] = "application/json";
      if (req.method === "GET") req.method = "POST";
    } else if (w === "-u" || w === "--user") {
      const pair = words[++i] || "";
      req.headers.Authorization = "Basic " + base64(pair);
    } else if (w === "-A" || w === "--user-agent")
      req.headers["User-Agent"] = words[++i] || "";
    else if (w === "-b" || w === "--cookie") req.headers.Cookie = words[++i] || "";
    else if (w === "-I" || w === "--head") req.method = "HEAD";
    else if (w === "--url") req.url = words[++i] || "";
    else if (
      [
        "-s",
        "-sS",
        "-S",
        "--silent",
        "--location",
        "-L",
        "--fail",
        "-f",
        "--compressed",
        "-k",
        "--insecure",
        "-v",
        "--verbose",
      ].includes(w)
    ) {
      // Accepted and ignored: transport flags with no code counterpart.
    } else if (w.startsWith("-")) throw Error("option " + w);
    else if (!req.url) req.url = w;
    else throw Error("extra " + w);
  }
  if (!req.url) throw Error("url");
  return req;
}
function curlFetch(req) {
  const lines = [
    "const res = await fetch(" + JSON.stringify(req.url) + ", {",
    '  method: "' + req.method + '",',
  ];
  const headers = Object.entries(req.headers);
  if (headers.length) {
    lines.push("  headers: {");
    for (const [k, v] of headers)
      lines.push("    " + JSON.stringify(k) + ": " + JSON.stringify(v) + ",");
    lines.push("  },");
  }
  if (req.body !== null) lines.push("  body: " + JSON.stringify(req.body) + ",");
  lines.push("});", "const data = await res.text();");
  return lines.join("\n");
}
function curlPython(req) {
  const headers = Object.keys(req.headers).length
    ? JSON.stringify(req.headers, null, 2).replace(/\n/g, "\n    ")
    : "{}";
  const lines = [
    "import requests",
    "",
    "res = requests.request(",
    "    " + JSON.stringify(req.method) + ",",
    "    " + JSON.stringify(req.url) + ",",
    "    headers=" + headers + ",",
  ];
  if (req.body !== null) lines.push("    data=" + JSON.stringify(req.body) + ",");
  lines.push(")", "print(res.text)");
  return lines.join("\n");
}
function htmlMinify(src) {
  const keep = [];
  const safe = src.replace(
    /<(pre|textarea)\b[\s\S]*?<\/\1>/gi,
    (m) => "\u0001" + keep.push(m) - 1 + "\u0001",
  );
  const out = safe
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/>\s+</g, "><")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n\s*/g, "")
    .trim();
  return out.replace(/\u0001(\d+)\u0001/g, (_, i) => keep[+i]);
}
function b64FromBytes(u8, url = false) {
  const s = btoa(Array.from(u8, (b) => String.fromCharCode(b)).join(""));
  return url ? s.replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "") : s;
}
function bytesFromB64(str) {
  const bin = atob(str.replace(/\s+/g, "").replaceAll("-", "+").replaceAll("_", "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
const hexOf = (u8) => Array.from(u8, (b) => b.toString(16).padStart(2, "0")).join("");
const randomBytes = (n) => crypto.getRandomValues(new Uint8Array(n));
async function hmacHex(message, key, hash) {
  const k = await crypto.subtle.importKey("raw", bytes(key), { name: "HMAC", hash }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, bytes(message));
  return hexOf(new Uint8Array(sig));
}
function generatePassword(length, symbols) {
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const digits = "23456789";
  const sym = "!@#$%^&*-_=+?";
  const classes = [lower, upper, digits, ...(symbols ? [sym] : [])];
  const alphabet = classes.join("");
  const chars = [];
  const rnd = randomBytes(length + classes.length);
  classes.forEach((set, i) => chars.push(set[rnd[i] % set.length]));
  for (let i = classes.length; i < length; i++)
    chars.push(alphabet[rnd[i] % alphabet.length]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = rnd[i % rnd.length] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}
async function aesCodec(input, password, decrypt) {
  if (!password) throw Error("password");
  const base = await crypto.subtle.importKey("raw", bytes(password), "PBKDF2", false, ["deriveKey"]);
  if (!decrypt) {
    const salt = randomBytes(16), iv = randomBytes(12);
    const key = await crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
      base,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt"],
    );
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, bytes(input)));
    const out = new Uint8Array(16 + 12 + ct.length);
    out.set(salt, 0);
    out.set(iv, 16);
    out.set(ct, 28);
    return b64FromBytes(out);
  }
  const raw = bytesFromB64(input);
  if (raw.length < 29) throw Error("ciphertext");
  const salt = raw.slice(0, 16), iv = raw.slice(16, 28), ct = raw.slice(28);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"],
  );
  return text(new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ct)));
}
async function signJwt(payloadText, secret) {
  const payload = JSON.parse(payloadText);
  if (type(payload) !== "object" || payload === null) throw Error("payload");
  if (!secret) throw Error("secret");
  const header = { alg: "HS256", typ: "JWT" };
  const part = (obj) => b64FromBytes(bytes(JSON.stringify(obj)), true);
  const body = part(header) + "." + part(payload);
  const key = await crypto.subtle.importKey("raw", bytes(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, bytes(body)));
  return body + "." + b64FromBytes(sig, true);
}
function explainIam(src) {
  const doc = JSON.parse(src);
  const statements = Array.isArray(doc) ? doc.flatMap((p) => p.Statement || []) : doc.Statement || [];
  if (!Array.isArray(statements) || !statements.length) throw Error("Statement");
  return statements
    .map((st, i) => {
      const actions = [].concat(st.Action || []).join(", ") || "none";
      const resources = [].concat(st.Resource || []).join(", ") || "none";
      const lines = [
        "Statement " + (i + 1) + ": " + (st.Effect === "Deny" ? "Deny" : "Allow"),
        "  actions: " + actions,
        "  resources: " + resources,
      ];
      if (st.Principal !== undefined)
        lines.push("  principal: " + (typeof st.Principal === "string" ? st.Principal : JSON.stringify(st.Principal)));
      if (st.Condition) lines.push("  condition: " + JSON.stringify(st.Condition));
      const effect = st.Effect === "Deny" ? "blocks" : "grants";
      lines.push("  meaning: this statement " + effect + " the listed actions on the listed resources.");
      return lines.join("\n");
    })
    .join("\n\n");
}
function metaTags(src) {
  const map = {};
  for (const line of src.split(/\r?\n/)) {
    const at = line.indexOf("=");
    if (at < 1) continue;
    map[line.slice(0, at).trim().toLowerCase()] = line.slice(at + 1).trim();
  }
  if (!map.title) throw Error("title");
  const out = ["<title>" + escapeXml(map.title) + "</title>"];
  if (map.description)
    out.push('<meta name="description" content="' + escapeAttr(map.description) + '">');
  if (map.url) out.push('<link rel="canonical" href="' + escapeAttr(map.url) + '">');
  out.push('<meta property="og:type" content="' + escapeAttr(map.type || "website") + '">');
  out.push('<meta property="og:title" content="' + escapeAttr(map.title) + '">');
  if (map.description)
    out.push('<meta property="og:description" content="' + escapeAttr(map.description) + '">');
  if (map.url) out.push('<meta property="og:url" content="' + escapeAttr(map.url) + '">');
  if (map.image) out.push('<meta property="og:image" content="' + escapeAttr(map.image) + '">');
  if (map.site) out.push('<meta property="og:site_name" content="' + escapeAttr(map.site) + '">');
  out.push('<meta name="twitter:card" content="' + (map.image ? "summary_large_image" : "summary") + '">');
  out.push('<meta name="twitter:title" content="' + escapeAttr(map.title) + '">');
  if (map.description)
    out.push('<meta name="twitter:description" content="' + escapeAttr(map.description) + '">');
  if (map.image) out.push('<meta name="twitter:image" content="' + escapeAttr(map.image) + '">');
  return out.join("\n");
}
const escapeAttr = (s) => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
const escapeXml = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const GITIGNORES = {
  node: ["node_modules/", ".npm/", "npm-debug.log*", ".pnpm-store/"],
  python: ["__pycache__/", "*.pyc", ".venv/", "venv/", ".pytest_cache/", ".mypy_cache/"],
  go: ["*.exe", "*.test", "*.out", "vendor/"],
  rust: ["target/", "**/*.rs.bk"],
  java: ["*.class", "build/", ".gradle/", "*.jar"],
  macos: [".DS_Store", "._*", ".Spotlight-V100", ".Trashes"],
  windows: ["Thumbs.db", "Desktop.ini", "$RECYCLE.BIN/"],
  linux: ["*~", ".directory"],
  vscode: [".vscode/", "*.code-workspace"],
  jetbrains: [".idea/", "*.iml"],
};
function gitignore(src) {
  const names = src.split(/[\s,]+/).map((n) => n.trim().toLowerCase()).filter(Boolean);
  if (!names.length) throw Error("node, python, macos");
  const lines = [];
  for (const name of names) {
    const rules = GITIGNORES[name];
    if (!rules) throw Error("unknown template: " + name + " (use " + Object.keys(GITIGNORES).join(", ") + ")");
    lines.push("# " + name, ...rules, "");
  }
  return lines.join("\n").trim() + "\n";
}
function htaccess(src) {
  const blocks = {
    https: "RewriteEngine On\nRewriteCond %{HTTPS} off\nRewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]",
    www: "RewriteEngine On\nRewriteCond %{HTTP_HOST} ^example\\.com$ [NC]\nRewriteRule ^ https://www.example.com%{REQUEST_URI} [L,R=301]",
    spa: "RewriteEngine On\nRewriteCond %{REQUEST_FILENAME} !-f\nRewriteCond %{REQUEST_FILENAME} !-d\nRewriteRule . /index.html [L]",
    cache: "<IfModule mod_expires.c>\n  ExpiresActive On\n  ExpiresByType image/png \"access plus 1 month\"\n  ExpiresByType text/css \"access plus 1 week\"\n</IfModule>",
    gzip: "<IfModule mod_deflate.c>\n  AddOutputFilterByType DEFLATE text/html text/css application/javascript\n</IfModule>",
  };
  const names = src.split(/[\s,]+/).map((n) => n.trim().toLowerCase()).filter(Boolean);
  if (!names.length) throw Error("https, www, spa, cache, gzip");
  return names
    .map((name) => {
      if (!blocks[name]) throw Error("unknown rule: " + name + " (use " + Object.keys(blocks).join(", ") + ")");
      return "# " + name + "\n" + blocks[name];
    })
    .join("\n\n");
}
function estimateTokens(s) {
  const cjk = (s.match(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]/g) || []).length;
  return Math.ceil(cjk + (s.length - cjk) / 4);
}
const LLM_PRICES = [
  ["gpt-4o", 2.5, 10],
  ["gpt-4o-mini", 0.15, 0.6],
  ["o1", 15, 60],
  ["o3-mini", 1.1, 4.4],
  ["claude-3.5-sonnet", 3, 15],
  ["claude-3.5-haiku", 0.8, 4],
  ["gemini-2.0-flash", 0.1, 0.4],
  ["gemini-1.5-pro", 1.25, 5],
];
const LLM_WINDOWS = [
  ["gpt-4o", 128000],
  ["gpt-4o-mini", 128000],
  ["claude-3.5-sonnet", 200000],
  ["gemini-2.0-flash", 1048576],
  ["llama-3.1-8b", 131072],
];
function llmCost(src) {
  const map = {};
  for (const line of src.split(/\r?\n/)) {
    const at = line.indexOf("=");
    if (at < 1) continue;
    map[line.slice(0, at).trim().toLowerCase()] = Number(line.slice(at + 1).trim());
  }
  if (!Number.isFinite(map.input) || !Number.isFinite(map.output)) throw Error("input=1000\noutput=500");
  return LLM_PRICES.map(([name, pin, pout]) => {
    const cost = (map.input / 1e6) * pin + (map.output / 1e6) * pout;
    return name.padEnd(20) + "$" + cost.toFixed(5) + "  (" + map.input + " in, " + map.output + " out)";
  }).join("\n");
}
function contextWindow(src) {
  const tokens = estimateTokens(src);
  return (
    "estimated tokens: " + tokens + "\n" +
    LLM_WINDOWS.map(([name, limit]) => {
      const fits = tokens <= limit;
      return name.padEnd(20) + limit.toLocaleString().padStart(10) + "  " + (fits ? "fits, " + (limit - tokens) + " tokens left" : "does not fit");
    }).join("\n")
  );
}
function jsonlCheck(src) {
  const lines = src.split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) throw Error("one JSON object per line");
  const errors = [];
  const fields = new Set();
  let objects = 0;
  lines.forEach((line, i) => {
    try {
      const value = JSON.parse(line);
      if (type(value) === "object") objects++;
      else errors.push("line " + (i + 1) + ": not an object");
      if (type(value) === "object") Object.keys(value).forEach((k) => fields.add(k));
    } catch (e) {
      errors.push("line " + (i + 1) + ": " + e.message);
    }
  });
  return [
    "lines " + lines.length,
    "invalid " + errors.length,
    "objects " + objects,
    "fields " + [...fields].join(", "),
    ...errors.slice(0, 20),
  ].join("\n");
}
function cleanInvisible(src) {
  const invisible = /[\u00ad\u180e\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]/g;
  const spaces = /[\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]/g;
  const found = [];
  src.replace(invisible, (m) => {
    found.push("U+" + m.codePointAt(0).toString(16).toUpperCase().padStart(4, "0"));
    return m;
  });
  const cleaned = src.replace(invisible, "").replace(spaces, " ");
  const counts = {};
  for (const c of found) counts[c] = (counts[c] || 0) + 1;
  const report = Object.entries(counts).map(([c, n]) => c + " x" + n).join(", ");
  return cleaned + (report ? "\n\nRemoved: " + report : "\n\nNo invisible characters found.");
}
function colorRgb(src) {
  return Color(src.trim()).rgb().array();
}
function oklchOf(rgb) {
  const lin = rgb.slice(0, 3).map((c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * lin[0] + 0.5363325363 * lin[1] + 0.0514459929 * lin[2]);
  const m = Math.cbrt(0.2119034982 * lin[0] + 0.6806995451 * lin[1] + 0.1073969566 * lin[2]);
  const s = Math.cbrt(0.0883024619 * lin[0] + 0.2817188376 * lin[1] + 0.6299787005 * lin[2]);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}
function oklchString(rgb) {
  const [L, C, H] = oklchOf(rgb);
  return "oklch(" + (L * 100).toFixed(1) + "% " + C.toFixed(3) + " " + H.toFixed(1) + ")";
}
function luminance(rgb) {
  const [r, g, b] = rgb.slice(0, 3).map((c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrastText(foreground, background, t) {
  const backdrop = Color(background.trim()).rgb();
  if (backdrop.alpha() !== 1) {
    throw Error(t(
      "Enter an opaque background colour, or composite it over the actual backdrop first.",
      "请输入不透明的背景色，或先将背景色与实际底色合成。",
      "不透明な背景色を入力するか、実際の下地に背景色を合成してください。",
    ));
  }
  const text = Color(foreground.trim()).rgb();
  const opacity = text.alpha();
  const backgroundRgb = backdrop.array();
  const displayedRgb = text.array().slice(0, 3).map(
    (channel, i) => channel * opacity + backgroundRgb[i] * (1 - opacity),
  );
  const la = luminance(displayedRgb), lb = luminance(backgroundRgb);
  const ratio = (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  return [
    "contrast " + ratio.toFixed(2) + ":1",
    (ratio >= 4.5 ? "passes" : "fails") + " WCAG AA normal text (4.5)",
    (ratio >= 3 ? "passes" : "fails") + " WCAG AA large text (3.0)",
    (ratio >= 7 ? "passes" : "fails") + " WCAG AAA normal text (7.0)",
  ].join("\n");
}
function colorFormats(src) {
  const rgb = colorRgb(src);
  const c = Color(src.trim());
  const [h, s, v] = c.hsv().round(2).array();
  return [
    "HEX      " + c.hex(),
    "RGB      " + c.rgb().string(),
    "HSL      " + c.hsl().string(),
    `HSV      hsv(${h}, ${s}%, ${v}%)`,
    "OKLCH    " + oklchString(rgb),
  ].join("\n");
}
function harSummary(src) {
  const har = JSON.parse(src);
  const entries = har?.log?.entries;
  if (!Array.isArray(entries)) throw Error("HAR log.entries");
  const rows = entries.slice(0, 200).map((entry, i) => {
    const req = entry.request || {};
    const res = entry.response || {};
    const size = res.content?.size ?? res.bodySize ?? 0;
    return (
      String(i + 1).padStart(3) +
      "  " +
      String(req.method || "GET").padEnd(6) +
      " " +
      String(res.status ?? "") +
      "  " +
      Math.round(entry.time || 0) +
      " ms  " +
      size +
      " B  " +
      (req.url || "")
    );
  });
  const total = Math.round(entries.reduce((sum, e) => sum + (e.time || 0), 0));
  return (
    "entries " +
    entries.length +
    ", total time " +
    total +
    " ms" +
    (entries.length > 200 ? " (showing first 200)" : "") +
    "\n" +
    rows.join("\n")
  );
}
function cronField(expr, min, max) {
  const values = new Set();
  for (const part of expr.split(",")) {
    const m = part.match(/^(\*|\d+)(?:-(\d+))?(?:\/(\d+))?$/);
    if (!m) throw Error("cron field " + expr);
    let from, to;
    if (m[1] === "*") {
      from = min;
      to = max;
    } else if (m[2] !== undefined) {
      from = +m[1];
      to = +m[2];
    } else {
      from = +m[1];
      to = m[3] ? max : from;
    }
    const step = m[3] ? +m[3] : 1;
    if (from < min || to > max || from > to || step < 1) throw Error("cron range " + expr);
    for (let v = from; v <= to; v += step) values.add(v);
  }
  return values;
}
function cronParse(src) {
  const parts = src.trim().split(/\s+/);
  if (parts.length !== 5) throw Error("five fields: minute hour day month weekday");
  const fields = [
    cronField(parts[0], 0, 59),
    cronField(parts[1], 0, 23),
    cronField(parts[2], 1, 31),
    cronField(parts[3], 1, 12),
    cronField(parts[4], 0, 6),
  ];
  return { fields, text: parts.join(" ") };
}
function cronNext(fields, count) {
  const [mins, hours, doms, mons, dows] = fields;
  const out = [];
  const start = new Date();
  start.setSeconds(0, 0);
  const base = new Date(start.getTime() + 60000);
  const hourList = [...hours].sort((a, b) => a - b);
  const minList = [...mins].sort((a, b) => a - b);
  for (let day = 0; day < 800 && out.length < count; day++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + day);
    if (!mons.has(d.getMonth() + 1)) continue;
    if (!doms.has(d.getDate()) || !dows.has(d.getDay())) continue;
    for (const h of hourList) {
      for (const m of minList) {
        const t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m);
        if (t >= base && out.length < count) out.push(t.toISOString());
      }
    }
  }
  return out;
}
function cronText(src) {
  const { fields, text } = cronParse(src);
  const next = cronNext(fields, 5);
  const [mins, hours, doms, mons, dows] = fields;
  const describe = (set, unit) => [...set].sort((a, b) => a - b).join(", ").slice(0, 60) + " (" + set.size + " values)";
  return [
    "expression " + text,
    "minute " + describe(mins),
    "hour " + describe(hours),
    "day of month " + describe(doms),
    "month " + describe(mons),
    "weekday " + describe(dows),
    "next runs",
    ...next.map((t) => "  " + t),
  ].join("\n");
}
function parseUserAgent(src) {
  const ua = src.trim();
  if (!ua) throw Error("user agent");
  const pick = (re) => (ua.match(re) || [])[1] || "";
  let browser = "Unknown", version = "";
  if (/Edg\//.test(ua)) {
    browser = "Edge"; version = pick(/Edg\/([\d.]+)/);
  } else if (/OPR\//.test(ua)) {
    browser = "Opera"; version = pick(/OPR\/([\d.]+)/);
  } else if (/Firefox\//.test(ua)) {
    browser = "Firefox"; version = pick(/Firefox\/([\d.]+)/);
  } else if (/Chrome\//.test(ua)) {
    browser = "Chrome"; version = pick(/Chrome\/([\d.]+)/);
  } else if (/Version\/([\d.]+).*Safari\//.test(ua)) {
    browser = "Safari"; version = pick(/Version\/([\d.]+)/);
  }
  let os = "Unknown", osVersion = "";
  if (/Windows NT ([\d.]+)/.test(ua)) {
    os = "Windows";
    osVersion = pick(/Windows NT ([\d.]+)/);
  } else if (/iPhone|iPad|iPod/.test(ua)) {
    os = "iOS";
    osVersion = pick(/OS ([\d_]+)/).replaceAll("_", ".");
  } else if (/Mac OS X ([\d_.]+)/.test(ua)) {
    os = "macOS";
    osVersion = pick(/Mac OS X ([\d_.]+)/).replaceAll("_", ".");
  } else if (/Android ([\d.]+)/.test(ua)) {
    os = "Android";
    osVersion = pick(/Android ([\d.]+)/);
  } else if (/Linux/.test(ua)) {
    os = "Linux";
  }
  let device = "Desktop";
  if (/iPad|Tablet/.test(ua)) device = "Tablet";
  else if (/Mobi|iPhone|Android.*Mobile/.test(ua)) device = "Mobile";
  let engine = "Unknown";
  if (/AppleWebKit\//.test(ua)) engine = "WebKit";
  if (browser === "Chrome" || browser === "Edge" || browser === "Opera") engine = "Blink";
  if (browser === "Firefox") engine = "Gecko";
  return [
    "browser  " + browser + (version ? " " + version : ""),
    "os       " + os + (osVersion ? " " + osVersion : ""),
    "device   " + device,
    "engine   " + engine,
  ].join("\n");
}
function cookieText(src) {
  const lines = src.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) throw Error("cookie");
  const out = [];
  for (const line of lines) {
    const parts = line.split(";").map((p) => p.trim()).filter(Boolean);
    const first = parts.shift() || "";
    const at = first.indexOf("=");
    const name = at > 0 ? first.slice(0, at) : first;
    const value = at > 0 ? first.slice(at + 1) : "";
    out.push(name + " = " + value);
    for (const attr of parts) {
      const eq = attr.indexOf("=");
      if (eq < 0) out.push("  " + attr + ": true");
      else out.push("  " + attr.slice(0, eq) + ": " + attr.slice(eq + 1));
    }
  }
  return out.join("\n");
}
function metaPreview(src) {
  const html = String(src);
  const attr = (tag, name) => {
    const re = new RegExp("<" + tag + "[^>]*?(?:name|property)=[\"']" + name + "[\"'][^>]*>", "i");
    const m = html.match(re);
    if (!m) return "";
    const c = m[0].match(/content=["']([^"']*)["']/i);
    return c ? c[1] : "";
  };
  const titleMatch = html.match(/<title>([^<]*)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : attr("meta", "og:title");
  if (!title && !attr("meta", "description")) throw Error("HTML head");
  const description = attr("meta", "description") || attr("meta", "og:description");
  return [
    "title        " + (title || "(empty)"),
    "description  " + (description || "(empty)"),
    "og:title     " + (attr("meta", "og:title") || "(empty)"),
    "og:description " + (attr("meta", "og:description") || "(empty)"),
    "og:image     " + (attr("meta", "og:image") || "(empty)"),
    "twitter:card " + (attr("meta", "twitter:card") || "(empty)"),
    "",
    "search result preview",
    "  " + (title || "(no title)"),
    "  " + description,
    "",
    "social card preview",
    "  " + (attr("meta", "og:title") || title || "(no title)"),
    "  " + (attr("meta", "og:description") || description),
  ].join("\n");
}
async function webrtcGather(servers, signal, timeoutMs) {
  if (typeof RTCPeerConnection !== "function") throw Error("WebRTC is not available in this browser");
  const pc = new RTCPeerConnection({ iceServers: servers.length ? [{ urls: servers }] : [] });
  const candidates = [];
  const done = new Promise((resolve) => {
    const finish = () => resolve(candidates);
    pc.onicecandidate = (e) => {
      if (e.candidate) candidates.push(e.candidate.toJSON());
      else finish();
    };
    setTimeout(finish, timeoutMs);
  });
  const stop = () => pc.close();
  signal?.addEventListener("abort", stop, { once: true });
  pc.createDataChannel("probe");
  await pc.setLocalDescription(await pc.createOffer());
  const list = await done;
  pc.close();
  return list;
}
async function table(id, x, flatten = false) {
  if (flatten) x = (await import("./developer-tools.js")).flattenRecords(x);
  const list = Array.isArray(x) ? x : [x];
  if (!list.length || list.some((item) => type(item) !== "object"))
    throw Error('[{ "key": "value" }]');
  const headers = [...new Set(list.flatMap(Object.keys))];
  const data = list.map((o) =>
    headers.map((h) => {
      const v = Object.hasOwn(o, h) ? o[h] : null;
      return v && typeof v === "object" ? JSON.stringify(v) : String(v ?? "");
    }),
  );
  if (id === "json-to-csv")
    return (await import("papaparse")).default.unparse([headers, ...data], {
      escapeFormulae: true,
    });
  if (id === "json-to-html-table") {
    const { escape } = await import("he");
    const row = (cells, tag) =>
      "<tr>" +
      cells
        .map((v) => "<" + tag + ">" + escape(v) + "</" + tag + ">")
        .join("") +
      "</tr>";
    return (
      "<table>\n<thead>" +
      row(headers, "th") +
      "</thead>\n<tbody>\n" +
      data.map((r) => row(r, "td")).join("\n") +
      "\n</tbody>\n</table>"
    );
  }
  return [headers, headers.map(() => "---"), ...data]
    .map(
      (row) =>
        "| " +
        row
          .map((v) => v.replaceAll("|", "\\|").replace(/\r?\n/g, "<br>"))
          .join(" | ") +
        " |",
    )
    .join("\n");
}
export async function convert(id, s, o = {}, t = (en) => en) {
  const decode = o.mode === "decode",
    n = Number(o.n);
  const json = () => JSON.parse(s);
  switch (id) {
    case "json-formatter":
      if (o.mode === "validate") {
        layoutJSON(s, "", t);
        return t("Valid JSON", "JSON 语法有效", "有効な JSON");
      }
      return layoutJSON(
        s,
        o.mode === "minify"
          ? ""
          : o.n === "tab"
            ? "\t"
            : " ".repeat(Math.min(n || 2, 10)),
        t,
      );
    case "url-encoder-decoder":
      return urlText(s, decode, o.scope);
    case "url-parser": {
      const u = new URL(s);
      return pretty({
        protocol: u.protocol,
        host: u.host,
        origin: u.origin,
        path: u.pathname,
        query: [...u.searchParams],
        hash: u.hash,
      });
    }
    case "url-query-builder": {
      const q = new URLSearchParams();
      for (const line of s.split(/\r?\n/).filter(Boolean)) {
        const at = line.indexOf("=");
        if (at < 1) throw Error("key=value");
        q.append(line.slice(0, at), line.slice(at + 1));
      }
      return q.toString();
    }
    case "jwt-decoder":
    case "jwt-expiry-checker": {
      const parts = s
        .trim()
        .replace(/^Bearer\s+/i, "")
        .split(".");
      if (parts.length === 5)
        throw Error(
          t(
            "Five-part encrypted JWE detected. Reading its claims requires the authorized decryption key.",
            "检测到五段加密 JWE，读取声明需要获得授权的解密密钥。",
            "5部分の暗号化 JWE です。クレームの読み取りには正当な復号鍵が必要です。",
          ),
        );
      if (parts.length !== 3) throw Error("Expected header.payload.signature");
      const [header, payload] = parts
        .slice(0, 2)
        .map((v) => JSON.parse(base64(v, true, true)));
      if (type(payload) !== "object" || type(header) !== "object")
        throw Error("JWT");
      const dates = {};
      const warnings = [];
      for (const k of ["iat", "nbf", "exp"]) {
        if (!Object.hasOwn(payload, k)) continue;
        const value = payload[k];
        const date = new Date(typeof value === "number" ? value * 1000 : NaN);
        if (
          typeof value !== "number" ||
          !Number.isFinite(value) ||
          !Number.isFinite(date.getTime())
        ) {
          warnings.push(
            k +
              t(
                " must be a NumericDate within the supported date range",
                " 必须是可表示日期范围内的 NumericDate 数字",
                " は対応範囲内の NumericDate 数値が必要です",
              ),
          );
          continue;
        }
        dates[k] = date.toISOString();
      }
      if (dates.exp) dates.expired = Date.now() >= payload.exp * 1000;
      else
        dates.exp = Object.hasOwn(payload, "exp")
          ? t("Invalid NumericDate", "无效 NumericDate", "無効な NumericDate")
          : t("Missing", "未设置", "未設定");
      return pretty({
        notice: t("Signature not verified", "未验证签名", "署名未検証"),
        ...(id === "jwt-decoder" ? { header, payload } : {}),
        UTC: dates,
        ...(warnings.length ? { warnings } : {}),
      });
    }
    case "base64-encoder-decoder":
    case "base64url":
      return base64(s, decode, id === "base64url");
    case "timestamp-converter": {
      const value = s.trim();
      if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value))
        throw Error(t("Enter a decimal Unix timestamp", "请输入十进制 Unix 时间戳", "10 進数の Unix 時刻を入力してください"));
      // Assemble whole milliseconds before converting to Number. Multiplying
      // decimal seconds first can drop a millisecond (1.001 * 1000 < 1001).
      const [integer, fraction = ""] = value.split(".");
      const whole = /\d$/.test(integer) ? integer : integer + "0";
      const secondsInput = o.mode === "seconds" ||
        (o.mode === "auto" && Math.abs(Number(whole)) < 1e11);
      const digits = secondsInput ? fraction.slice(0, 3).padEnd(3, "0") : "";
      const date = new Date(Number(whole + digits));
      const ms = date.getTime();
      if (!Number.isFinite(ms))
        throw Error(t("Timestamp is outside the supported date range", "时间戳超出支持的日期范围", "対応する日付の範囲外です"));
      return pretty({
        inputUnit: secondsInput ? "seconds" : "milliseconds",
        UTC: date.toISOString(),
        local: date.toLocaleString(),
        seconds: ms / 1000,
        milliseconds: ms,
      });
    }
    case "regex-tester":
      return new Promise((resolve, reject) => {
        o.signal?.throwIfAborted();
        const w = new Worker("/regex.js", { type: "module" });
        const timer = setTimeout(() => {
          w.terminate();
          reject(Error("Timeout"));
        }, 1500);
        o.signal?.addEventListener(
          "abort",
          () => {
            clearTimeout(timer);
            w.terminate();
            reject(o.signal.reason);
          },
          { once: true },
        );
        w.onmessage = ({ data }) => {
          clearTimeout(timer);
          w.terminate();
          data.error
            ? reject(Error(data.error))
            : resolve(pretty(data.matches));
        };
        w.onerror = () => {
          clearTimeout(timer);
          w.terminate();
          reject(Error("Regex worker could not start"));
        };
        w.postMessage({ pattern: o.extra, flags: o.regexFlags ?? "gu", text: s });
      });
    case "word-counter":
      return pretty({
        words: [
          ...new Intl.Segmenter(undefined, { granularity: "word" }).segment(s),
        ].filter((w) => w.isWordLike).length,
        characters: [...new Intl.Segmenter().segment(s)].length,
        codePoints: [...s].length,
        lines: s ? s.split(/\r\n?|\n/).length : 0,
        utf8: bytes(s).length,
      });
    case "duplicate-line-remover":
      return [...new Set(s.split(/\r?\n/))].join("\n");
    case "json-diff": {
      const { uniqueJSON } = await import("./developer-tools.js");
      return pretty(diff(uniqueJSON(s), uniqueJSON(o.extra)));
    }
    case "json-escape-unescape":
      if (!decode) return JSON.stringify(s);
      if (typeof json() !== "string") throw Error("JSON string");
      return json();
    case "json-validator": {
      const x = json();
      return pretty({
        valid: true,
        type: type(x),
        ...(typeof x === "object" && x !== null
          ? { size: Object.keys(x).length }
          : {}),
      });
    }
    case "json-minifier":
      return layoutJSON(s, "", t);
    case "json-key-sorter":
      return pretty(sorted(json()));
    case "json-to-typescript":
      return "type Root = " + infer(json(), "ts") + ";";
    case "json-to-zod":
      return "const schema = " + infer(json(), "zod") + ";";
    case "json-to-json-schema":
      return pretty({
        $schema: "https://json-schema.org/draft/2020-12/schema",
        ...infer(json(), "schema"),
      });
    case "json-to-yaml":
      return (await import("yaml")).stringify(json());
    case "json-to-csv":
    case "json-to-html-table":
    case "json-to-markdown-table":
      return table(id, json(), o.mode === "flatten");
    case "csv-to-json": {
      const parser = (await import("papaparse")).default;
      if (o.mode === "repeat-csv" || o.mode === "repeat-json") {
        const { repeatRows } = await import("./quantity-rows.js");
        return repeatRows(parser, s, o, t);
      }
      const { data, errors, meta } = parser.parse(
        s,
        { header: true, skipEmptyLines: true },
      );
      const error = errors.find((entry) => entry.type !== "Delimiter");
      if (error) throw Error(error.message);
      const renamed = Object.entries(meta.renamedHeaders ?? {});
      if (renamed.length && o.onWarning) {
        const names = renamed
          .map(([key, header]) => `${JSON.stringify(header)} → ${JSON.stringify(key)}`)
          .join(", ");
        const label = t(
          "Duplicate headers renamed",
          "重复表头已重命名",
          "重複する列名を変更しました",
        );
        o.onWarning(label + " · " + names);
      }
      return pretty(data);
    }
    case "json-to-xml": {
      const { XMLBuilder } = await import("fast-xml-parser");
      const x = json();
      xmlNames(x);
      return new XMLBuilder({ format: true, ignoreAttributes: false }).build({
        root: Array.isArray(x) ? { item: x } : x,
      });
    }
    case "xml-to-json": {
      const { XMLParser, XMLValidator } = await import("fast-xml-parser");
      if (/<!DOCTYPE/i.test(s) || XMLValidator.validate(s) !== true)
        throw Error("XML");
      return pretty(
        new XMLParser({ ignoreAttributes: false, parseTagValue: false }).parse(
          s,
        ),
      );
    }
    case "html-entity-encoder-decoder": {
      const he = await import("he");
      return decode ? he.decode(s) : he.escape(s);
    }
    case "color-converter": {
      const Color = (await import("color")).default,
        c = Color(s.trim());
      return [c.hex(), c.rgb().string(), c.hsl().string()].join("\n");
    }
    case "uuid-generator":
      if (!Number.isInteger(n) || n < 1 || n > 100) throw Error("1–100");
      return Array.from({ length: n }, () => crypto.randomUUID()).join("\n");
    case "sha256-generator":
      return Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", bytes(s))),
        (b) => b.toString(16).padStart(2, "0"),
      ).join("");
    case "css-formatter-minifier": {
      const css = await import("css-tree");
      const ast = css.parse(s, {
        onParseError: (e) => {
          throw e;
        },
      });
      function print(node, depth = 0) {
        const pad = "  ".repeat(depth);
        if (node.type === "Rule" || (node.type === "Atrule" && node.block)) {
          const key =
            node.type === "Rule"
              ? css.generate(node.prelude)
              : "@" +
                node.name +
                (node.prelude ? " " + css.generate(node.prelude) : "");
          return (
            pad +
            key +
            " {\n" +
            node.block.children
              .toArray()
              .map((n) => print(n, depth + 1))
              .join("\n") +
            "\n" +
            pad +
            "}"
          );
        }
        return pad + css.generate(node) + ";";
      }
      return decode
        ? css.generate(ast)
        : ast.children
            .toArray()
            .map((n) => print(n))
            .join("\n");
    }
    case "redirect-checker": {
      const url = new URL(s.trim());
      if (!["https:", "http:"].includes(url.protocol) || url.username || url.password)
        throw Error(t("Use an HTTP(S) URL without credentials", "请输入不含账号密码的 HTTP(S) 网址", "認証情報のない HTTP(S) URL を入力してください"));
      const method = o.mode === "get" ? "GET" : "HEAD";
      const timeout = AbortSignal.timeout(10000);
      const signal = o.signal ? AbortSignal.any([o.signal, timeout]) : timeout;
      let response;
      try {
        response = await fetch(url, { method, credentials: "omit", referrerPolicy: "no-referrer", signal });
      } catch (error) {
        if (o.signal?.aborted) throw error;
        throw Error(timeout.aborted
          ? t("Request timed out after 10 seconds", "请求超过 10 秒", "10 秒でタイムアウトしました")
          : t("The browser could not read the response. Check the address, HTTPS and cross-origin access.", "浏览器无法读取响应，请检查网址、HTTPS 和跨域权限。", "応答を読み取れません。URL、HTTPS、クロスオリジン設定を確認してください。"));
      }
      if (response.body) await response.body.cancel().catch(() => {});
      return pretty({ method, redirected: response.redirected, finalURL: response.url, status: response.status });
    }
    case "binary-translator": {
      const clean = s.replace(/\s+/g, "");
      return /^[01]+$/.test(clean) && clean.length % 8 === 0
        ? bitsToText(clean)
        : textToBits(s);
    }
    case "binary-to-decimal":
      return radixText(radixValue(s, 2), 10);
    case "decimal-to-binary":
      return radixText(radixValue(s, 10), 2);
    case "hex-to-decimal":
      return radixText(radixValue(s, 16), 10);
    case "decimal-to-hex":
      return radixText(radixValue(s, 10), 16);
    case "hex-to-binary":
      return radixText(radixValue(s, 16), 2);
    case "octal-to-decimal":
      return radixText(radixValue(s, 8), 10);
    case "binary-to-text":
      return bitsToText(s);
    case "text-to-binary":
      return textToBits(s);
    case "binary-calculator": {
      const value = binaryValue(s);
      return (
        "binary   " + radixText(value, 2) + "\ndecimal  " + value.toString()
      );
    }
    case "case-converter":
      return s
        .split(/\r?\n/)
        .map((line) => convertCase(line, o.mode))
        .join("\n");
    case "diff-checker":
      return compareLines(s, o.extra || "").join("\n");
    case "lorem-ipsum-generator":
      return loremText(Math.min(20, Math.max(1, Math.trunc(n) || 3)));
    case "sort-text":
      return sortLines(s, o.mode && o.mode !== "auto" ? o.mode : "asc");
    case "px-to-rem":
      return pxConvert(s, o.mode !== "rem", +o.n || 16);
    case "css-gradient-generator":
      return gradientCSS(s);
    case "box-shadow-generator":
      return shadowCSS(s);
    case "ascii-table":
      return asciiTable(s);
    case "http-status-codes":
      return httpStatus(s);
    case "chmod-calculator":
      return chmodText(s);
    case "subnet-calculator":
      return subnetText(s);
    case "cidr-calculator":
      return cidrText(s);
    case "xml-formatter": {
      const { XMLBuilder, XMLParser, XMLValidator } =
        await import("fast-xml-parser");
      const check = XMLValidator.validate(s);
      if (check !== true)
        throw Error(
          check.err.msg + " (line " + check.err.line + ", col " + check.err.col + ")",
        );
      const parsed = new XMLParser({
        ignoreAttributes: false,
        parseTagValue: false,
        preserveOrder: true,
      }).parse(s);
      return new XMLBuilder({
        format: true,
        indentBy: "  ",
        ignoreAttributes: false,
        preserveOrder: true,
        suppressEmptyNode: false,
      }).build(parsed);
    }
    case "sql-formatter": {
      const { format } = await import("sql-formatter");
      const language = ["sql", "mysql", "postgresql", "sqlite", "plsql", "tsql", "bigquery"].includes(o.mode) ? o.mode : "sql";
      return format(s, {
        language,
        keywordCase: "upper",
        tabWidth: 2,
        linesBetweenQueries: 1,
      });
    }
    case "yaml-to-json":
    case "yaml-validator": {
      const { parseDocument } = await import("yaml");
      const document = parseDocument(s, { schema: "core" });
      if (document.errors.length) throw document.errors[0];
      const unresolvedTag = document.warnings.find(
        (warning) => warning.code === "TAG_RESOLVE_FAILED",
      );
      if (unresolvedTag) {
        const message = t(
          "This tool cannot resolve custom YAML tags or load referenced files.",
          "此工具无法解析自定义 YAML 标签或读取引用的文件。",
          "このツールはカスタム YAML タグの解決や参照ファイルの読み込みに対応していません。",
        );
        throw Error(message + "\n" + unresolvedTag.message);
      }
      if (id === "yaml-validator" && o.mode === "format") {
        if (document.warnings.length) throw document.warnings[0];
        return document.toString({ indent: 2 });
      }
      const result = pretty(document.toJS({ maxAliasCount: 50 }));
      return id === "yaml-validator" ? "Valid YAML\n" + result : result;
    }
    case "html-formatter":
    case "javascript-beautifier": {
      const prettier = await import("prettier/standalone");
      const html = id === "html-formatter";
      const plugins = html
        ? [await import("prettier/plugins/html")]
        : [
            await import("prettier/plugins/babel"),
            await import("prettier/plugins/estree"),
          ];
      return prettier.format(s, {
        parser: html ? "html" : "babel",
        plugins,
      });
    }
    case "html-minifier":
      return htmlMinify(s);
    case "javascript-minifier": {
      const { minify } = await import("terser");
      const result = await minify(s, { compress: true, mangle: true });
      if (result.error) throw result.error;
      return result.code;
    }
    case "json-to-go":
    case "yaml-to-go": {
      const value =
        id === "json-to-go"
          ? json()
          : (await import("yaml")).parse(s, { schema: "core", maxAliasCount: 50 });
      if (type(value) !== "object" || value === null)
        throw Error('{ "key": "value" }');
      return goStructs(value);
    }
    case "markdown-html": {
      const { marked } = await import("marked");
      return marked.parse(s);
    }
    case "curl-converter": {
      const request = parseCurl(s);
      return o.mode === "python" ? curlPython(request) : curlFetch(request);
    }
    case "toml-to-json": {
      const { parse } = await import("smol-toml");
      return pretty(parse(s));
    }
    case "compression-comparison": {
      const { gzipSync, zlibSync, strToU8 } = await import("fflate");
      const data = strToU8(s);
      const rows = [["input", data.length]];
      rows.push(["gzip", gzipSync(data, { level: 9 }).length]);
      rows.push(["deflate", zlibSync(data, { level: 9 }).length]);
      const pct = (n) => (Math.round((n / Math.max(1, data.length)) * 1000) / 10) + "%";
      return rows
        .map(([name, size]) => name.padEnd(10) + String(size).padStart(8) + " B  " + pct(size))
        .join("\n");
    }
    case "token-generator":
      return generateTokens({ bytes: o.n ?? 32, format: o.mode ?? "hex", count: o.count ?? 1 });
    case "password-generator": {
      const length = Math.min(64, Math.max(8, Math.trunc(+o.n) || 20));
      return generatePassword(length, o.mode !== "letters");
    }
    case "hmac-generator":
      return hmacHex(s, o.extra || "", ["SHA-1", "SHA-256", "SHA-384", "SHA-512"].includes(o.mode) ? o.mode : "SHA-256");
    case "aes-encryption":
      return aesCodec(s, o.extra || "", o.mode === "decrypt");
    case "jwt-generator":
      return signJwt(s, o.extra || "");
    case "bcrypt-generator": {
      const bcrypt = (await import("bcryptjs")).default;
      const rounds = Math.min(12, Math.max(4, Math.trunc(+o.n) || 10));
      const hash = (o.extra || "").trim();
      if (hash.startsWith("$2")) {
        const ok = await bcrypt.compare(s, hash);
        return ok
          ? "Match: the password verifies against this hash."
          : "No match: the password does not verify against this hash.";
      }
      return bcrypt.hash(s, rounds);
    }
    case "iam-policy-explainer":
      return explainIam(s);
    case "meta-tag-generator":
      return metaTags(s);
    case "gitignore-generator":
      return gitignore(s);
    case "htaccess-generator":
      return htaccess(s);
    case "llm-token-counter": {
      const tokens = estimateTokens(s);
      return [
        "characters " + [...s].length,
        "words " + s.split(/\s+/).filter(Boolean).length,
        "lines " + (s ? s.split(/\r?\n/).length : 0),
        "estimated tokens " + tokens,
      ].join("\n");
    }
    case "llm-cost-calculator":
      return llmCost(s);
    case "context-window-checker":
      return contextWindow(s);
    case "jsonl-validator":
      return jsonlCheck(s);
    case "invisible-character-cleaner":
      return cleanInvisible(s);
    case "hex-to-oklch": {
      const rgb = colorRgb(s);
      const [L, C, H] = oklchOf(rgb);
      return [
        "oklch(" + (L * 100).toFixed(1) + "% " + C.toFixed(3) + " " + H.toFixed(1) + ")",
        "L " + (L * 100).toFixed(2) + "%",
        "C " + C.toFixed(4),
        "H " + H.toFixed(2) + "deg",
      ].join("\n");
    }
    case "color-picker":
      return colorFormats(s);
    case "color-contrast-checker":
      return contrastText(s, o.extra || "", t);
    case "har-file-viewer":
      return harSummary(s);
    case "cron-parser":
      return cronText(s);
    case "user-agent-parser":
      return parseUserAgent(s);
    case "cookie-parser":
      return cookieText(s);
    case "meta-tag-previewer":
      return metaPreview(s);
    case "jsonpath-tester": {
      const expression = (o.extra || "$").trim();
      if (typeof Worker === "undefined")
        return (await import("./json-query.js")).queryJSON(s, expression).text;
      return new Promise((resolve, reject) => {
        const worker = new Worker("/json-query.js", { type: "module" });
        const stop = () => { worker.terminate(); clearTimeout(timer); reject(o.signal.reason); };
        const finish = (error, value) => {
          clearTimeout(timer); worker.terminate();
          o.signal?.removeEventListener("abort", stop);
          error ? reject(Error(error)) : resolve(value);
        };
        const timer = setTimeout(() => finish("JSONPath processing timed out"), 5000);
        o.signal?.addEventListener("abort", stop, { once: true });
        worker.onerror = () => finish("JSONPath worker could not load");
        worker.onmessage = ({ data }) => finish(data.error, data.text);
        worker.postMessage({ source: s, expression });
      });
    }
    case "webrtc-ice-test": {
      const urls = s.split(/\r?\n|,/).map((x) => x.trim()).filter(Boolean);
      if (!urls.length) urls.push("stun:stun.l.google.com:19302");
      for (const u of urls)
        if (!/^(stun|stuns|turn|turns):/.test(u)) throw Error("stun: or turn: URL");
      const list = await webrtcGather(urls, o.signal, 6000);
      if (!list.length)
        return "No ICE candidates gathered. Check the server URL and network.";
      return list
        .map((c) => {
          const parts = (c.candidate || "").split(" ");
          const type = parts[7] || "unknown";
          const proto = parts[2] || "udp";
          const address = parts[4] || "";
          const port = parts[5] || "";
          return (
            type.padEnd(6) +
            " " +
            proto +
            " " +
            address +
            ":" +
            port +
            (c.url ? "  via " + c.url : "")
          );
        })
        .join("\n");
    }
    case "webrtc-leak-test": {
      const list = await webrtcGather(["stun:stun.l.google.com:19302"], o.signal, 6000);
      const rows = [];
      let publicIp = "";
      for (const c of list) {
        const parts = (c.candidate || "").split(" ");
        const type = parts[7] || "unknown";
        const address = parts[4] || "";
        if (type === "srflx" && !publicIp) publicIp = address;
        rows.push(type.padEnd(6) + " " + (parts[2] || "udp") + " " + address + ":" + (parts[5] || ""));
      }
      const hosts = list.filter((c) => (c.candidate || "").includes(" typ host "));
      return [
        "public address " + (publicIp || "not discovered"),
        "local candidates " + hosts.length,
        ...rows,
        "",
        hosts.length
          ? "verdict: local addresses were exposed to the page. Use a VPN or disable WebRTC if that is a concern."
          : "verdict: no local host address was exposed.",
      ].join("\n");
    }
    default:
      throw Error(id);
  }
}
