A Windows command path passes through at least two interpretations in an MCP configuration. JSON first decodes the string, then the client uses the decoded command to launch a process. I inspect that decoded string before investigating a startup error, because a path that looks familiar in an editor may contain an unintended tab or newline.

The MCP config validator checks JSON syntax and flags control characters in a command. It also checks the selected client's command and argument structure. The complete startup path still needs a test in the actual client environment.

## Preserve literal backslashes

A literal backslash inside a JSON string is written as a doubled backslash. The fixture below preserves `C:\tools\server.exe` as a command string. JavaScript's raw template literal keeps the example JSON visible without adding a second layer of JavaScript escapes.

```js
import assert from 'node:assert/strict';
import { lintMcpConfig } from './src/mcp-config.js';
const source = String.raw`{"mcpServers":{"demo":{"command":"C:\\tools\\server.exe","args":[]}}}`;
const decoded = JSON.parse(source).mcpServers.demo.command;
assert.equal(decoded, 'C:\\tools\\server.exe');
assert.equal(lintMcpConfig(source, 'claude').valid, true);
const withTab = JSON.stringify({ mcpServers: { demo: {
  command: 'C:\\tools\tserver.exe', args: []
} } });
assert.ok(lintMcpConfig(withTab, 'claude').issues.some(
  issue => issue.code === 'path-escape'));
console.log('Windows path fixtures passed');
```

These paths are public test strings. The example does not inspect a local drive or start an executable. It tests the decoded text and the resulting diagnostic.

## Separate an executable from its arguments

A command field identifies the executable. Its arguments belong in the `args` array, where every item is a separate string. I avoid placing a whole shell command line into the command field, because the client may launch the executable directly rather than passing the text through a shell.

An installation directory containing spaces needs the behavior documented by the specific client and runtime. Quoting a path for a terminal and encoding a string for JSON solve different parsing stages. I use the client's generated configuration as a reference when both are involved.

## Investigate an ENOENT result in context

An `ENOENT` startup message can mean that the configured executable or referenced file could not be found. A GUI client's environment can differ from the terminal where a command was tested. I check the executable's installed location, the client's inherited PATH and any working-directory setting.

For an npm-based server, some Windows setups use a command wrapper to resolve a package runner. That behavior depends on the client's process launcher and installed Node environment. The validator keeps this as a runtime investigation instead of automatically adding a shell wrapper to every `npx` configuration.

## Check executable trust before running

The local report reads the configuration text only. A subsequent client startup executes the chosen program with the permissions available to that client. I review the publisher, package source and command arguments before requesting that startup.

Variable expressions are another boundary. A valid-looking `${workspaceFolder}` or environment reference must be supported and resolved by the selected client. The tool can inspect the string shape, while the client's startup output establishes the actual resolved path.

## Retest a minimal example

After repairing escaping, I validate the smallest useful configuration and test it through the client's MCP management screen. I record whether the client finds the executable, whether the process remains running, and whether the server's protocol initialization succeeds. Those results distinguish path handling from later application failures.

The [client-format guide](/guides/mcp-config-validator-client-formats/) helps identify the wrapper and transport settings to keep during this reduction. The [field-type guide](/guides/mcp-json-args-env-types/) checks arrays and environment values before startup.

Consult the [Claude Code MCP documentation](https://code.claude.com/docs/en/mcp) or [VS Code editor reference](https://code.visualstudio.com/docs/agents/reference/mcp-configuration) for the configuration surface used by your installed client.
