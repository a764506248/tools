When an MCP server disappears from a client, I first check which application will read the configuration file. Several clients use similar JSON, but their root keys and transport defaults differ. A syntactically valid document can still describe the wrong client format.

The local MCP config validator has separate profiles for Claude Code, Cursor and VS Code editor-managed configuration. I select that profile before interpreting the result. Its diagnostics identify the JSON path, physical line and column of a problem. The report omits supplied field values, which helps keep a configuration secret out of a copied diagnostic.

## Compare the root objects

Claude Code's project file uses `mcpServers`. Cursor-compatible configuration also uses `mcpServers`, while the VS Code editor format uses `servers`. VS Code additionally supports a portable Copilot format with `mcpServers`. The workbench's VS Code profile specifically targets the editor-managed `servers` format.

I use a small local-command fixture to reproduce a root-key mismatch. In a checkout of the binorytools repository, the following example calls the same validation module used by the browser worker.

```js
import assert from 'node:assert/strict';
import { lintMcpConfig } from './src/mcp-config.js';
const input = JSON.stringify({
  mcpServers: { demo: { command: 'node', args: ['server.mjs'] } }
});
assert.equal(lintMcpConfig(input, 'claude').valid, true);
const report = lintMcpConfig(input, 'vscode');
assert.equal(report.valid, false);
assert.ok(report.issues.some(issue => issue.code === 'root-key'));
console.log('Client root checks passed');
```

The first result means the fixture passes the implemented structural checks. Starting Node and locating `server.mjs` remain separate checks in the selected client.

## Declare the intended transport

For Claude Code, a remote entry needs an explicit transport such as `http`, `sse` or `ws`. Its absent type defaults to stdio, so a URL-only entry fails that profile. Cursor accepts a remote URL without the explicit type in the basic shape supported here. VS Code editor entries require an explicit type, with `http` describing their HTTP connection.

To make a remote example easy to review, I use the reserved host `example.test` and provide a complete absolute URL. The validator inspects the text locally. It does not connect to that host or run a configured executable.

## Keep client-specific syntax visible

The VS Code editor profile accepts JSONC comments and trailing commas. The Claude Code and Cursor profiles in this tool use strict JSON. That strict setting is an intentionally narrow check for portable fixtures. If an extension or client version accepts additional syntax, use the client's own configuration parser to establish that compatibility.

A useful diagnostic should identify which rule was checked. I inspect the selected profile, the reported path and the code before changing a configuration. Copying one client's wrapper into another client can require field-level changes as well as a root-key adjustment.

## Continue with an actual client check

After the local report passes, I open the intended client's MCP status and startup output. That confirms the command location, working directory, environment expansion and authentication flow in the actual application session. A browser-only structural checker cannot establish those runtime conditions.

The guide's examples use synthetic paths and endpoints. I preserve the real application's original configuration while building a minimal reproduction, then apply the verified change through its normal configuration interface. The [field-type guide](/guides/mcp-json-args-env-types/) explains the next layer of checks.

Current format references are the [Claude Code MCP documentation](https://code.claude.com/docs/en/mcp), [Cursor-compatible configuration documentation](https://cursor.com/docs/context/mcp) and [VS Code MCP configuration reference](https://code.visualstudio.com/docs/agents/reference/mcp-configuration). Rules were checked on December 21, 2026.
