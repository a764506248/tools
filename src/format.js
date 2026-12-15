import { visit, printParseErrorCode } from "jsonc-parser";

// Validate strictly, then keep the original lexemes (including 64-bit IDs,
// lexical escapes, object member order and duplicate names).
export function layoutJSON(
  source,
  indent,
  t = (en) => en,
  describeError = printParseErrorCode,
) {
  try {
    JSON.parse(source);
  } catch (err) {
    let problem;
    visit(
      source,
      {
        onError(code, offset, length, line, col) {
          problem ??= { code, offset, length, line, col };
        },
      },
      { disallowComments: true, allowTrailingComma: false },
    );
    if (!problem) throw err;
    const { code, offset, line, col } = problem;
    const e = new SyntaxError(
      t("Line", "行", "行") +
        " " +
        (line + 1) +
        ", " +
        t("column", "列", "列") +
        " " +
        (col + 1) +
        " · " +
        describeError(code),
    );
    e.offset = offset;
    throw e;
  }
  const out = [];
  let depth = 0,
    previous = "",
    size = 0;
  function newline() {
    if (indent) out.push("\n" + indent.repeat(depth));
  }
  for (const [token] of source.matchAll(
    /"(?:[^"\\]|\\.)*"|[{}\[\],:]|[^\s"{}\[\],:]+/g,
  )) {
    const closing = token === "]" || token === "}",
      afterOpen = previous === "[" || previous === "{";
    if (closing) depth--;
    if (indent && (closing ? !afterOpen : afterOpen || previous === ",")) {
      size += depth * indent.length + 1;
      if (size > 16000000)
        throw Error(
          t(
            "Output too large. Reduce indentation.",
            "输出过大，请减少缩进。",
            "出力が大きすぎます。インデントを減らしてください。",
          ),
        );
      newline();
    }
    out.push(token === ":" && indent ? ": " : token);
    if (token === "[" || token === "{") depth++;
    previous = token;
  }
  return out.join("");
}
export function urlText(value, decode, scope = "component") {
  if (scope === "uri") return decode ? decodeURI(value) : encodeURI(value);
  if (decode)
    return decodeURIComponent(
      scope === "form" ? value.replaceAll("+", " ") : value,
    );
  if (scope === "form")
    return new URLSearchParams([["q", value]]).toString().slice(2);
  const encoded = encodeURIComponent(value);
  return scope === "strict"
    ? encoded.replace(
        /[!'()*]/g,
        (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase(),
      )
    : encoded;
}
