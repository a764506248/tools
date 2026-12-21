import {
  parseTree,
  getNodeValue,
  findNodeAtLocation,
  printParseErrorCode,
} from "jsonc-parser";
const object = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const pointer = (path) =>
  "/" +
  path
    .map((x) => String(x).replaceAll("~", "~0").replaceAll("/", "~1"))
    .join("/");
export function lintMcpConfig(source, profile = "claude") {
  if (!["claude", "cursor", "vscode"].includes(profile))
    throw Error("Choose Claude Code, Cursor or VS Code editor");
  const issues = [],
    syntax = [];
  let issueCount = 0,
    errorCount = 0;
  const tree = parseTree(source, syntax, {
    disallowComments: profile !== "vscode",
    allowTrailingComma: profile === "vscode",
  });
  function issue(path, code, message, severity = "error", offset) {
    issueCount++;
    if (severity === "error") errorCount++;
    if (issues.length >= 200) return;
    const node = tree && findNodeAtLocation(tree, path);
    const position = offset ?? node?.offset ?? 0;
    const before = source.slice(0, position).split("\n");
    issues.push({
      severity,
      code,
      path: pointer(path),
      line: before.length,
      column: before.at(-1).length + 1,
      message,
    });
  }
  for (const error of syntax.slice(0, 20))
    issue(
      [],
      printParseErrorCode(error.error),
      "Invalid JSON syntax",
      "error",
      error.offset,
    );
  const root = profile === "vscode" ? "servers" : "mcpServers";
  if (syntax.length || !tree)
    return {
      profile,
      valid: false,
      serverCount: 0,
      issues,
      scope:
        "Local configuration checks. Input values are omitted from diagnostics.",
    };
  const stack = [tree];
  while (stack.length) {
    const node = stack.pop();
    if (node.type === "object") {
      const names = new Set();
      for (const prop of node.children || []) {
        const name = prop.children[0].value;
        if (names.has(name))
          issue(
            [],
            "duplicate-key",
            "Duplicate object member",
            "error",
            prop.offset,
          );
        names.add(name);
      }
    }
    if (node.children) stack.push(...node.children);
  }
  const config = getNodeValue(tree);
  if (!object(config))
    issue([], "root-object", "Configuration must be an object");
  else if (!object(config[root]))
    issue(
      [root],
      "root-key",
      "This profile requires a top-level " + root + " object",
    );
  if (
    profile === "vscode" &&
    config?.inputs !== undefined &&
    !Array.isArray(config.inputs)
  )
    issue(["inputs"], "inputs", "inputs must be an array");
  const servers = object(config?.[root]) ? Object.entries(config[root]) : [];
  if (!servers.length)
    issue([root], "empty-servers", "No servers configured", "warning");
  if (servers.length > 1000) throw Error("Limit is 1000 server entries");
  for (const [name, server] of servers) {
    const path = [root, name];
    if (
      !name.trim() ||
      (profile === "claude" && !/^[a-zA-Z0-9_-]+$/.test(name))
    )
      issue(
        path,
        "server-name",
        "Use a nonempty server name; Claude Code requires letters, digits, hyphens or underscores",
      );
    if (!object(server)) {
      issue(path, "server-object", "Server entry must be an object");
      continue;
    }
    const kind =
      server.type ??
      (profile === "cursor" && server.url !== undefined ? "http" : "stdio");
    const supported =
      profile === "claude"
        ? ["stdio", "http", "sse", "ws"]
        : profile === "cursor"
          ? ["stdio", "http", "sse"]
          : ["stdio", "http"];
    if (!supported.includes(kind))
      issue(
        [...path, "type"],
        "transport",
        "Unsupported transport in this profile",
      );
    if (profile === "vscode" && server.type === undefined)
      issue(
        [...path, "type"],
        "required-type",
        "VS Code editor format requires an explicit type",
      );
    if (kind === "stdio") {
      if (typeof server.command !== "string" || !server.command.trim())
        issue(
          [...path, "command"],
          "command",
          "stdio requires a nonempty command string",
        );
      if (server.url !== undefined)
        issue(
          [...path, "url"],
          "mixed-transport",
          "A stdio entry cannot also select a remote URL",
        );
      if (
        typeof server.command === "string" &&
        /\\[\n\t\r]|[\n\t\r]/.test(server.command)
      )
        issue(
          [...path, "command"],
          "path-escape",
          "Command contains control characters; check JSON path escapes",
        );
    } else if (supported.includes(kind)) {
      if (server.command !== undefined || server.args !== undefined)
        issue(
          path,
          "mixed-transport",
          "A remote entry cannot also launch a command",
        );
      if (typeof server.url !== "string" || !server.url.trim())
        issue(
          [...path, "url"],
          "url",
          "Remote transport requires a URL string",
        );
      else if (/\$\{[^}]+\}/.test(server.url))
        issue(
          [...path, "url"],
          "unresolved-url",
          "URL variables require resolution in the selected client",
          "warning",
        );
      else {
        try {
          const url = new URL(server.url);
          const protocols =
            kind === "ws"
              ? ["ws:", "wss:"]
              : profile === "vscode"
                ? ["http:", "https:", "unix:", "pipe:"]
                : ["http:", "https:"];
          if (!protocols.includes(url.protocol))
            issue(
              [...path, "url"],
              "url-scheme",
              "URL scheme does not match this transport",
            );
          if (["http:", "ws:"].includes(url.protocol))
            issue(
              [...path, "url"],
              "plaintext-url",
              "This URL uses an unencrypted transport",
              "warning",
            );
          if (url.username || url.password)
            issue(
              [...path, "url"],
              "url-credentials",
              "URL contains embedded credentials",
              "warning",
            );
        } catch {
          issue([...path, "url"], "url", "Invalid absolute URL");
        }
      }
    }
    for (const field of ["cwd", "envFile"])
      if (server[field] !== undefined && typeof server[field] !== "string")
        issue([...path, field], "path-type", field + " must be a string");
    if (
      server.args !== undefined &&
      (!Array.isArray(server.args) ||
        server.args.some((value) => typeof value !== "string"))
    )
      issue([...path, "args"], "args", "args must be an array of strings");
    if (server.env !== undefined) {
      if (!object(server.env))
        issue([...path, "env"], "env", "env must be an object");
      else
        for (const [key, value] of Object.entries(server.env)) {
          if (!(
            typeof value === "string" ||
            (profile === "vscode" &&
              (value === null || typeof value === "number"))
          ))
            issue(
              [...path, "env", key],
              "env-value",
              profile === "vscode"
                ? "Use a string, number or null env value"
                : "Use a string env value",
            );
          if (
            /TOKEN|SECRET|PASSWORD|(?:^|_)KEY$/i.test(key) &&
            typeof value === "string" &&
            value &&
            !/\$\{[^}]+\}/.test(value)
          )
            issue(
              [...path, "env", key],
              "literal-secret",
              "Sensitive-looking variable has a literal value; review before sharing",
              "warning",
            );
        }
    }
    if (
      server.headers !== undefined &&
      (!object(server.headers) ||
        Object.values(server.headers).some(
          (value) => typeof value !== "string",
        ))
    )
      issue(
        [...path, "headers"],
        "headers",
        "headers must be an object of strings",
      );
    if (object(server.headers))
      for (const [key, value] of Object.entries(server.headers))
        if (
          /authorization|token|secret|key/i.test(key) &&
          typeof value === "string" &&
          value &&
          !/\$\{[^}]+\}/.test(value)
        )
          issue(
            [...path, "headers", key],
            "literal-header",
            "Sensitive-looking header has a literal value; review before sharing",
            "warning",
          );
  }
  return {
    profile,
    valid: errorCount === 0,
    issueCount,
    truncated: issueCount > issues.length,
    serverCount: servers.length,
    issues,
    scope:
      "Basic local checks only. Commands, environment expansion, authentication and server connections require client-side testing. Diagnostics omit input values. Rules checked 2026-12-21.",
  };
}
