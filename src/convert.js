import { layoutJSON, urlText } from "./format.js";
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
  if (key === "sentence") {
    const s = words.join(" ").toLowerCase();
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  if (key === "lower") return line.toLowerCase();
  if (key === "upper") return line.toUpperCase();
  return line;
}
function lineDiff(a, b) {
  const A = a.split(/\r?\n/),
    B = b.split(/\r?\n/);
  if (A.length * B.length > 4000000) throw Error("too many lines");
  const n = A.length,
    m = B.length,
    width = m + 1;
  const table = new Uint32Array((n + 1) * width);
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      table[i * width + j] =
        A[i] === B[j]
          ? table[(i + 1) * width + j + 1] + 1
          : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
  const out = [];
  let i = 0,
    j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) {
      out.push("  " + A[i]);
      i++;
      j++;
    } else if (table[(i + 1) * width + j] >= table[i * width + j + 1])
      out.push("- " + A[i++]);
    else out.push("+ " + B[j++]);
  }
  while (i < n) out.push("- " + A[i++]);
  while (j < m) out.push("+ " + B[j++]);
  return out.join("\n");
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
  if (!/^[0-7]{3,4}$/.test(s)) throw Error("000 to 7777");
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
async function table(id, x) {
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
      if (parts.length !== 3) throw Error("header.payload.signature");
      const [header, payload] = parts
        .slice(0, 2)
        .map((v) => JSON.parse(base64(v, true, true)));
      if (type(payload) !== "object" || type(header) !== "object")
        throw Error("JWT");
      const dates = {};
      for (const k of ["iat", "nbf", "exp"])
        if (typeof payload[k] === "number")
          dates[k] = new Date(payload[k] * 1000).toISOString();
      if (dates.exp) dates.expired = Date.now() >= payload.exp * 1000;
      else dates.exp = t("Missing", "未设置", "未設定");
      return pretty({
        notice: t("Signature not verified", "未验证签名", "署名未検証"),
        ...(id === "jwt-decoder" ? { header, payload } : {}),
        UTC: dates,
      });
    }
    case "base64-encoder-decoder":
    case "base64url":
      return base64(s, decode, id === "base64url");
    case "timestamp-converter": {
      if (!s.trim() || !Number.isFinite(+s)) throw Error("Unix");
      const ms =
        +s *
        (o.mode === "seconds" || (o.mode === "auto" && Math.abs(+s) < 1e11)
          ? 1000
          : 1);
      const date = new Date(ms);
      return pretty({
        UTC: date.toISOString(),
        local: date.toLocaleString(),
        seconds: ms / 1000,
        milliseconds: ms,
      });
    }
    case "regex-tester":
      return new Promise((resolve, reject) => {
        const w = new Worker("/regex.js");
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
        w.postMessage({ pattern: o.extra, text: s });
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
    case "json-diff":
      return pretty(diff(json(), JSON.parse(o.extra)));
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
    case "yaml-to-json":
      return pretty(
        (await import("yaml")).parse(s, { schema: "core", maxAliasCount: 50 }),
      );
    case "json-to-csv":
    case "json-to-html-table":
    case "json-to-markdown-table":
      return table(id, json());
    case "csv-to-json": {
      const { data, errors } = (await import("papaparse")).default.parse(s, {
        header: true,
        skipEmptyLines: true,
      });
      if (errors.some((e) => e.type !== "Delimiter"))
        throw Error(errors[0].message);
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
      const u = new URL(s);
      if (!["https:", "http:"].includes(u.protocol)) throw Error("HTTP(S)");
      const response = await fetch(u, {
        method: "HEAD",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: o.signal
          ? AbortSignal.any([o.signal, AbortSignal.timeout(10000)])
          : AbortSignal.timeout(10000),
      });
      return pretty({
        redirected: response.redirected,
        finalURL: response.url,
        status: response.status,
      });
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
      return lineDiff(s, o.extra || "");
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
    case "yaml-validator": {
      const YAML = await import("yaml");
      const doc = YAML.parse(s, { schema: "core", maxAliasCount: 50 });
      return "Valid YAML\n" + pretty(doc);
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
    default:
      throw Error(id);
  }
}
