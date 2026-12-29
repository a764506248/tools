import { m3uPlaylist } from "./m3u.js";
import { parseTree } from "jsonc-parser";
import { layoutJSON } from "./format.js";

const encoder = new TextEncoder();
const pretty = (value) => JSON.stringify(value, null, 2);
const pointer = (value) =>
  String(value).replaceAll("~", "~0").replaceAll("/", "~1");
const object = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);
export function jsonTree(source) {
  const errors = [];
  const tree = parseTree(source, errors, {
    disallowComments: true,
    allowTrailingComma: false,
  });
  if (!tree || errors.length)
    throw Error("Invalid JSON at offset " + (errors[0]?.offset ?? 0));
  return tree;
}
export function duplicateKeys(source) {
  const tree = jsonTree(source);
  const duplicates = [];
  const stack = [{ node: tree, path: "" }];
  while (stack.length) {
    const { node, path } = stack.pop();
    if (node.type === "object") {
      const seen = new Map();
      for (const prop of node.children || []) {
        const [key, value] = prop.children;
        const childPath = path + "/" + pointer(key.value);
        if (seen.has(key.value))
          duplicates.push({
            path: childPath,
            key: key.value,
            firstOffset: seen.get(key.value),
            duplicateOffset: key.offset,
          });
        else seen.set(key.value, key.offset);
        stack.push({ node: value, path: childPath });
      }
    } else if (node.type === "array") {
      node.children.forEach((node, i) =>
        stack.push({ node, path: path + "/" + i }),
      );
    }
  }
  return duplicates;
}
export function uniqueJSON(source) {
  const stack = [jsonTree(source)];
  while (stack.length) {
    const node = stack.pop();
    const token = source.slice(node.offset, node.offset + node.length);
    if (
      node.type === "number" &&
      (!Number.isFinite(Number(token)) ||
        (Number.isInteger(Number(token)) &&
          !Number.isSafeInteger(Number(token))))
    )
      throw Error(
        "Integer exceeds JavaScript safe precision; use a string ID or the lossless JSON formatter",
      );
    if (node.children) stack.push(...node.children);
  }
  const duplicates = duplicateKeys(source);
  if (duplicates.length)
    throw Error(
      "Duplicate JSON keys at " + duplicates.map((x) => x.path).join(", "),
    );
  return JSON.parse(source);
}
export function flattenRecords(input) {
  const records = Array.isArray(input) ? input : [input];
  if (records.some((record) => !object(record)))
    throw Error("Expected an object or an array of objects");
  return records.map((record) => {
    const pairs = [];
    const walk = (value, path) => {
      if (object(value) && Object.keys(value).length) {
        for (const [key, child] of Object.entries(value))
          walk(child, path + "/" + pointer(key));
      } else pairs.push([path, value]);
    };
    for (const [key, value] of Object.entries(record))
      walk(value, "/" + pointer(key));
    return Object.fromEntries(pairs);
  });
}
function readConfig(source) {
  const config = uniqueJSON(source || "{}");
  if (!object(config)) throw Error("Settings must be a JSON object");
  return config;
}
function combinationJSON(source) {
  const root = jsonTree(source);
  if (root.type !== "object" || !root.children?.length)
    throw Error(
      "Enter an object with at least one option, each containing a non-empty array",
    );
  const names = new Set();
  let count = 1;
  const fields = root.children.map((property) => {
    const [key, choices] = property.children;
    if (names.has(key.value))
      throw Error("Duplicate option name: " + key.value);
    names.add(key.value);
    if (choices.type !== "array" || !choices.children?.length)
      throw Error(
        "Option " +
          JSON.stringify(key.value) +
          " must contain a non-empty array",
      );
    count *= choices.children.length;
    if (count > 50000)
      throw Error(
        "More than 50,000 combinations. Reduce the number of options or values.",
      );
    return {
      prefix: "    " + JSON.stringify(key.value) + ": ",
      values: choices.children.map((node) =>
        layoutJSON(source.slice(node.offset, node.offset + node.length), ""),
      ),
    };
  });
  // Include UTF-8 values, property names, indentation and separators before
  // expanding the product. Each value appears count / choices.length times.
  let outputBytes = 4 + 2 * (count - 1) + count * (8 + 2 * (fields.length - 1));
  for (const field of fields) {
    outputBytes += count * encoder.encode(field.prefix).length;
    outputBytes +=
      (count / field.values.length) *
      field.values.reduce(
        (sum, value) => sum + encoder.encode(value).length,
        0,
      );
  }
  if (outputBytes > 10 * 1024 * 1024)
    throw Error(
      "Output exceeds 10 MiB. Reduce the number or size of option values.",
    );
  const indices = fields.map(() => 0);
  const records = [];
  for (let record = 0; record < count; record++) {
    records.push(
      "  {\n" +
        fields
          .map((field, i) => field.prefix + field.values[indices[i]])
          .join(",\n") +
        "\n  }",
    );
    for (let i = fields.length - 1; i >= 0; i--) {
      indices[i]++;
      if (indices[i] < fields[i].values.length) break;
      indices[i] = 0;
    }
  }
  return "[\n" + records.join(",\n") + "\n]";
}
function jwtClock(config) {
  const now = config.now ?? Math.floor(Date.now() / 1000);
  const tolerance = config.clockTolerance ?? 0;
  if (
    !Number.isSafeInteger(now) ||
    !Number.isFinite(tolerance) ||
    tolerance < 0 ||
    tolerance > 3600
  )
    throw Error(
      "now must be integer Unix seconds; clockTolerance must be 0–3600 seconds",
    );
  return { now, tolerance };
}
async function verificationKey(config) {
  const jose = await import("jose");
  if (!["HS256", "RS256", "ES256", "EdDSA"].includes(config.algorithm))
    throw Error("Choose HS256, RS256, ES256 or EdDSA in trusted settings");
  if (config.algorithm === "HS256") {
    if (typeof config.secret !== "string" || !config.secret)
      throw Error("HS256 requires a test secret");
    const key =
      config.secretEncoding === "base64url"
        ? jose.base64url.decode(config.secret)
        : encoder.encode(config.secret);
    if (key.length < 32)
      throw Error("Use a secret of at least 32 bytes for HS256");
    return key;
  }
  if (
    !object(config.jwks) ||
    !Array.isArray(config.jwks.keys) ||
    !config.jwks.keys.length
  )
    throw Error("Paste a trusted public JWKS in settings.jwks");
  for (const key of config.jwks.keys) {
    if (!object(key) || key.kty === "oct" || "d" in key || "k" in key)
      throw Error("Only public asymmetric JWKs are accepted in JWKS");
  }
  return jose.createLocalJWKSet(config.jwks);
}
function assertJwtJSON(token) {
  const parts = token.split(".");
  if (parts.length !== 3) throw Error("Expected three JWT segments");
  for (const part of parts.slice(0, 2)) {
    if (!/^[A-Za-z0-9_-]+$/.test(part) || part.length % 4 === 1)
      throw Error("Invalid JWT Base64URL");
    const raw = atob(part.replaceAll("-", "+").replaceAll("_", "/"));
    const decoded = new TextDecoder("utf-8", { fatal: true }).decode(
      Uint8Array.from(raw, (ch) => ch.charCodeAt(0)),
    );
    if (!object(uniqueJSON(decoded)))
      throw Error("JWT header and payload must be objects");
  }
}
export async function verifyJwt(source, config) {
  const token = source.trim().replace(/^Bearer\s+/i, "");
  assertJwtJSON(token);
  const jose = await import("jose");
  const key = await verificationKey(config);
  if (
    typeof config.issuer !== "string" ||
    !config.issuer ||
    typeof config.audience !== "string" ||
    !config.audience
  )
    throw Error("Set the expected issuer and audience in trusted settings");
  const { now, tolerance } = jwtClock(config);
  const result = await jose.jwtVerify(token, key, {
    algorithms: [config.algorithm],
    issuer: config.issuer,
    audience: config.audience,
    currentDate: new Date(now * 1000),
    clockTolerance: tolerance,
    requiredClaims: ["iss", "aud", "exp"],
  });
  return {
    verified: true,
    scope:
      "Signature, issuer, audience, expiration and present nbf under supplied settings. Revocation and application authorization are not checked.",
    clockUTC: new Date(now * 1000).toISOString(),
    clockToleranceSeconds: tolerance,
    header: result.protectedHeader,
    payload: result.payload,
  };
}
export async function verifySdJwt(source, config) {
  const compact = source.trim();
  if (!compact.includes("~"))
    throw Error("SD-JWT requires tilde-separated serialization");
  assertJwtJSON(compact.split("~")[0]);
  if (config.algorithm === "HS256")
    throw Error("Use an asymmetric issuer algorithm for this SD-JWT verifier");
  const { SdJwtInstance } = await import("@sd-jwt/core");
  const jose = await import("jose");
  const key = await verificationKey(config);
  const { now, tolerance } = jwtClock(config);
  if (!config.issuer) throw Error("Set a trusted expected issuer");
  const hasKb = compact.split("~").at(-1) !== "";
  const requireKb = config.requireKeyBinding !== false || hasKb;
  if (requireKb && (!config.nonce || !config.keyBindingAudience))
    throw Error(
      "Key binding requires the expected nonce and keyBindingAudience",
    );
  const kbAlgorithm = config.keyBindingAlgorithm || "ES256";
  if (!["RS256", "ES256", "EdDSA"].includes(kbAlgorithm))
    throw Error("Unsupported holder algorithm");
  const instance = new SdJwtInstance({
    allowedDisclosureHashAlgorithms: ["sha-256", "sha-384", "sha-512"],
    hasher: async (data, alg) => {
      const name = {
        "sha-256": "SHA-256",
        "sha-384": "SHA-384",
        "sha-512": "SHA-512",
      }[alg];
      if (!name) throw Error("Unsupported disclosure hash algorithm");
      return new Uint8Array(
        await crypto.subtle.digest(
          name,
          typeof data === "string" ? encoder.encode(data) : data,
        ),
      );
    },
    verifier: async (data, sig) => {
      await jose.compactVerify(data + "." + sig, key, {
        algorithms: [config.algorithm],
      });
      return true;
    },
    kbVerifier: async (data, sig, payload) => {
      const jwk = payload.cnf?.jwk;
      if (!object(jwk) || "d" in jwk || jwk.kty === "oct")
        throw Error("Missing public holder key in cnf.jwk");
      const holder = await jose.importJWK(jwk, kbAlgorithm);
      await jose.compactVerify(data + "." + sig, holder, {
        algorithms: [kbAlgorithm],
      });
      return true;
    },
  });
  const result = await instance.verify(compact, {
    currentDate: now,
    skewSeconds: tolerance,
    expectedIssuer: config.issuer,
    requiredClaimKeys: ["iss", "exp"],
    allowedIssuerAlgorithms: [config.algorithm],
    allowedKeyBindingAlgorithms: [kbAlgorithm],
    ...(requireKb
      ? {
          keyBindingNonce: config.nonce,
          expectedKeyBindingAudience: config.keyBindingAudience,
          keyBindingMaxAgeSeconds: 300,
        }
      : {}),
  });
  return {
    verified: true,
    scope:
      "RFC 9901 issuer signature, disclosed digests and configured claims. Credential status, trust chains and SD-JWT VC profiles are not checked.",
    keyBinding: requireKb
      ? "verified (nonce, audience, signature, age and sd_hash)"
      : "not required by supplied policy",
    clockUTC: new Date(now * 1000).toISOString(),
    ...result,
  };
}
async function compileSchema(schema) {
  const draft =
    schema?.$schema || "https://json-schema.org/draft/2020-12/schema";
  const Ajv = /draft-07/.test(draft)
    ? (await import("ajv")).default
    : (await import("ajv/dist/2020.js")).default;
  const ajv = new Ajv({
    allErrors: true,
    strict: true,
    ownProperties: true,
    validateFormats: false,
    coerceTypes: false,
    useDefaults: false,
    removeAdditional: false,
  });
  const validate = ajv.compile(schema);
  return { validate, draft };
}

async function inspectClaudeOutput(source, options) {
  const schemaSource = (options.extra || "").trim();
  const report = {
    usable: false,
    status: "unchecked",
    stopReason: null,
    jsonValid: null,
    schemaValid: null,
    schemaChecked: false,
    errors: [],
    nextSteps: [],
    scope:
      "Local checks of a pasted Messages API response or JSON value. Source facts and business rules require review. Schema formats are annotations. Remote references are not fetched.",
  };
  let text = source;
  if ((options.mode || "message") === "message") {
    const message = uniqueJSON(source);
    if (
      !object(message) ||
      message.type !== "message" ||
      message.role !== "assistant" ||
      !Array.isArray(message.content)
    )
      throw Error(
        "Paste a complete assistant Messages API response with type, role, content and stop_reason. For extracted JSON use JSON value mode.",
      );
    report.stopReason =
      typeof message.stop_reason === "string" ? message.stop_reason : null;
    if (report.stopReason !== "end_turn") {
      const advice = {
        schema_enforcement_failed:
          "Discard this response. Review any server-tool side effects before a bounded retry. Check required values and schema compatibility if it repeats.",
        max_tokens:
          "The response reached an output limit. Review the token budget and source data before a bounded retry.",
        refusal:
          "Review the refusal and your request. Route it for review instead of automatically retrying the same request.",
        tool_use:
          "This turn requests tool handling. Validate each tool input against that tool's schema in your application. Check the final JSON response after the tool loop finishes.",
        pause_turn:
          "Resume the paused server-tool turn according to the API protocol before checking final JSON.",
        stop_sequence:
          "A stop sequence ended the response. Check whether the sequence cut off the JSON.",
      };
      report.status = report.stopReason || "missing-stop-reason";
      report.nextSteps.push(
        advice[report.stopReason] ||
          "Inspect the complete response and handle this stop reason explicitly before consuming its content.",
      );
      return report;
    }
    const textBlocks = message.content.filter(
      (block) => object(block) && block.type === "text",
    );
    const last = textBlocks.at(-1);
    if (!last || typeof last.text !== "string" || !last.text.trim()) {
      report.status = "missing-text";
      report.nextSteps.push(
        "No final text is available. Inspect the full response and request settings.",
      );
      return report;
    }
    text = last.text;
  } else if (options.mode !== "json") {
    throw Error("Choose Messages API response or JSON value mode");
  }
  let data;
  try {
    data = uniqueJSON(text);
    report.jsonValid = true;
  } catch (error) {
    report.status = "invalid-json";
    report.jsonValid = false;
    report.errors.push({ message: error.message });
    report.nextSteps.push(
      "Inspect the original output for truncation, duplicate keys, unsafe numbers or Markdown fences. Obtain complete source values before accepting a repair.",
    );
    return report;
  }
  const compiled = schemaSource
    ? await compileSchema(uniqueJSON(schemaSource))
    : null;
  if (!compiled) {
    report.status = "schema-needed";
    report.nextSteps.push(
      "JSON parses successfully. Supply your application's JSON Schema to check required fields and types.",
    );
    return report;
  }
  report.schemaChecked = true;
  report.schemaValid = compiled.validate(data);
  report.errors = compiled.validate.errors || [];
  report.usable = report.schemaValid;
  report.status = report.schemaValid ? "checks-passed" : "schema-mismatch";
  report.nextSteps.push(
    report.usable
      ? "Check extracted values against the source and your business rules before use."
      : "Review the error paths and compare the source, prompt and schema. Preserve the original values while correcting the mismatch.",
  );
  if (report.usable) report.data = data;
  return report;
}

export async function performDeveloperTool(id, source, options = {}) {
  if (
    encoder.encode(source).length > 5 * 1024 * 1024 ||
    encoder.encode(options.extra || "").length > 1024 * 1024
  )
    throw Error("Limit: 5 MB input and 1 MB settings");
  if (id === "m3u-playlist-generator") return m3uPlaylist(source);
  if (id === "json-combination-generator") return combinationJSON(source);
  if (id === "mcp-config-validator")
    return JSON.stringify(
      (await import("./mcp-config.js")).lintMcpConfig(
        source,
        options.mode || "claude",
      ),
      null,
      2,
    );
  if (id === "jwt-verifier")
    return pretty(await verifyJwt(source, readConfig(options.extra)));
  if (id === "sd-jwt-verifier")
    return pretty(await verifySdJwt(source, readConfig(options.extra)));
  if (id === "json-repair") {
    const { jsonrepair } = await import("jsonrepair");
    const repaired = jsonrepair(source);
    jsonTree(repaired);
    return repaired;
  }
  if (id === "claude-json-output-checker")
    return pretty(await inspectClaudeOutput(source, options));
  if (id === "json-schema-validator") {
    const data = uniqueJSON(source);
    const schema = uniqueJSON(options.extra || "{}");
    const { validate, draft } = await compileSchema(schema);
    return pretty({
      valid: validate(data),
      draft,
      scope:
        "Schema structure validation. Formats are annotations; external references are not fetched. Business correctness needs separate checks.",
      errors: validate.errors || [],
      data,
    });
  }
  if (id === "json-duplicate-key-checker") {
    const duplicates = duplicateKeys(source);
    return pretty({
      validSyntax: true,
      duplicates,
      policy:
        "Duplicate names are compared after decoding escapes. Offsets are zero-based UTF-16 positions. Raw input is preserved.",
    });
  }
  if (id === "jsonl-converter") {
    if (options.mode === "array-to-jsonl") {
      const root = jsonTree(source);
      if (root.type !== "array") throw Error("Expected a JSON array");
      return (
        root.children
          .map((node) =>
            layoutJSON(
              source.slice(node.offset, node.offset + node.length),
              "",
            ),
          )
          .join("\n") + (root.children.length ? "\n" : "")
      );
    }
    if (source.charCodeAt(0) === 0xfeff)
      throw Error("JSON Lines must not start with a BOM");
    const lines = source.split(/\r?\n/);
    if (lines.at(-1) === "") lines.pop();
    if (!lines.length) throw Error("Expected at least one JSON value");
    const values = lines.map((line, i) => {
      try {
        jsonTree(line);
        return layoutJSON(line, "");
      } catch {
        throw Error("Invalid JSON Lines value on line " + (i + 1));
      }
    });
    return "[\n" + values.map((line) => "  " + line).join(",\n") + "\n]";
  }
  if (id === "http-json-response-inspector") {
    const split = source.search(/\r?\n\r?\n/);
    if (split < 0 || !/^HTTP\/\d(?:\.\d)?\s+\d{3}/i.test(source))
      throw Error("Paste a status line, headers, blank line and response body");
    const headersText = source.slice(0, split);
    const body = source.slice(split).replace(/^\r?\n\r?\n/, "");
    const status = Number(headersText.match(/^HTTP\/\S+\s+(\d{3})/i)[1]);
    const headers = headersText.split(/\r?\n/).slice(1).map((line) => {
      const separator = line.indexOf(":");
      if (separator < 1) throw Error("Malformed HTTP header");
      return {
        name: line.slice(0, separator).trim(),
        value: line.slice(separator + 1).trim(),
      };
    });
    const warnings = [];
    function singleHeader(name) {
      const lowerName = name.toLowerCase();
      const values = headers
        .filter((header) => header.name.toLowerCase() === lowerName)
        .map((header) => header.value);
      const [first, ...rest] = values;
      if (rest.some((value) => value !== first)) {
        warnings.push(
          "Conflicting " + name + " values. Review the original header lines.",
        );
        return null;
      }
      return first || null;
    }
    let validJson = false,
      parseError = null;
    try {
      jsonTree(body);
      validJson = true;
    } catch (error) {
      parseError = error.message;
    }
    const diagnosis =
      status === 204 || status === 304
        ? "This status normally has no JSON body. Skip response.json()."
        : status >= 300 && status < 400
          ? "Redirect response. Inspect Location and the final response in the browser Network panel."
          : /^\s*</.test(body)
            ? "The body starts with HTML/XML. Check the API URL, login redirect, proxy and server error page."
            : !body.trim()
              ? "Empty body. Inspect the endpoint contract and HTTP status before parsing."
              : validJson
                ? "JSON syntax is valid. Check the API schema and application semantics next."
                : "Body is not valid JSON. Inspect the reported offset and original response.";
    return pretty({
      status,
      contentType: singleHeader("Content-Type"),
      location: singleHeader("Location"),
      headers,
      warnings,
      validJson,
      parseError,
      diagnosis,
      bodyPreview: body.slice(0, 300),
      scope:
        "Pasted response only. No URL is contacted. A single response cannot reveal a hidden redirect chain.",
    });
  }
  if (id === "json-prompt-generator") {
    const schema = uniqueJSON(options.extra || '{"type":"object"}');
    if (!(object(schema) || typeof schema === "boolean"))
      throw Error("Expected a JSON Schema");
    await compileSchema(schema);
    return (
      "Task\n" +
      source.trim() +
      "\n\nReturn one JSON value that satisfies the following JSON Schema. Return no Markdown fence or surrounding prose. Preserve identifiers as strings. Do not invent unknown facts; follow the schema's permitted handling of missing data.\n\nSchema\n" +
      pretty(schema) +
      "\n\nBefore returning, check required properties, value types and additional properties. The consuming application will parse the response and validate it independently. Prompt instructions alone do not guarantee validity."
    );
  }
  if (id === "json-fixture-generator") {
    const config = readConfig(source);
    const count = config.records ?? 100;
    if (!Number.isSafeInteger(count) || count < 1 || count > 50000)
      throw Error("records must be an integer from 1 to 50000");
    const start = BigInt(config.startId ?? "9007199254740993");
    return pretty(
      Array.from({ length: count }, (_, i) => ({
        id: String(start + BigInt(i)),
        index: i,
        active: i % 2 === 0,
        profile: { name: "Fixture " + i, region: ["US", "JP", "CN"][i % 3] },
      })),
    );
  }
  if (id === "jsonb-query-builder") {
    const fields = uniqueJSON(source);
    if (!object(fields)) throw Error("Custom fields must be a JSON object");
    return pretty({
      createTable:
        "CREATE TABLE records (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, custom_fields jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(custom_fields) = 'object'));",
      insert: {
        sql: "INSERT INTO records (custom_fields) VALUES ($1::jsonb) RETURNING id, custom_fields",
        params: [JSON.stringify(fields)],
      },
      read: {
        sql: "SELECT id, custom_fields FROM records WHERE id = $1",
        params: ["1"],
      },
      patch: {
        sql: "UPDATE records SET custom_fields = custom_fields || $1::jsonb WHERE id = $2 RETURNING id, custom_fields",
        params: [JSON.stringify(fields), "1"],
      },
      remove: {
        sql: "DELETE FROM records WHERE id = $1 RETURNING id",
        params: ["1"],
      },
      policy:
        "Templates for PostgreSQL prepared statements. Patch merges top-level keys only. Validate allowed fields in the server. No database is contacted.",
    });
  }
  throw Error("Unknown developer tool");
}
