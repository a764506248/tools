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
    default:
      throw Error(id);
  }
}
