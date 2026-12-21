An MCP configuration can contain valid JSON while assigning the wrong type to an operational field. I reproduce that situation with a tiny fixture containing one server, then compare the report before and after changing the field. This avoids changing several unrelated settings when the failure has a precise cause.

The local validator reports basic configuration issues without returning the supplied values. Its issue paths show which server field needs attention. I can copy that report during debugging while keeping the original configuration in my own editor.

## Give args an array of strings

A command's argument list is an array. A single string containing several words has a different shape. Each array element represents an argument supplied to the executable. The following fixture deliberately gives `args` a string and then corrects it.

```js
import assert from 'node:assert/strict';
import { lintMcpConfig } from './src/mcp-config.js';
const config = { mcpServers: { demo: {
  command: 'node', args: 'server.mjs', env: { PORT: 3000 }
} } };
const broken = lintMcpConfig(JSON.stringify(config), 'claude');
assert.equal(broken.valid, false);
assert.ok(broken.issues.some(issue => issue.code === 'args'));
assert.ok(broken.issues.some(issue => issue.code === 'env-value'));
config.mcpServers.demo.args = ['server.mjs'];
config.mcpServers.demo.env.PORT = '3000';
assert.equal(lintMcpConfig(JSON.stringify(config), 'claude').valid, true);
console.log('Argument and environment checks passed');
```

Run the example in a binorytools checkout to use the public validation module. The exact field paths also appear in the browser report, with the line and column from the pasted text.

## Apply the selected environment-value rules

For the Claude Code and Cursor profiles, the basic validator expects string environment values. A port written as `"3000"` meets that check. A JSON number or boolean fails it, which is useful when copying a sample from another configuration system.

The VS Code editor reference explicitly permits string, number and null values in its environment object. The corresponding workbench profile accepts those types. I preserve that distinction instead of applying a universal “every env value must be a string” rule to all clients.

A value containing a variable expression still needs resolution in the receiving application. This checker does not read the computer's environment, locate an env file or expand placeholders. A passing type check establishes the shape of the value supplied to that later step.

## Read warnings independently from errors

A literal value under a sensitive-looking environment name produces a warning. A literal authorization header can also produce one. The warning asks for review before sharing the file, while the report keeps the actual value out of its diagnostic messages.

Warnings do not change a structurally valid report into an error result. I review both issue severity and code. A configuration may have no field-type errors and still require secret-management work before it is suitable for a shared repository.

## Keep syntax and structure separate

A missing comma or an unsupported escape prevents the JSON syntax stage from finishing. In that situation, field-type diagnostics would rely on an incomplete document, so I correct the syntax first and run the validator again. Duplicate object members are also reported because they make a configuration's intended value ambiguous.

For a large report, the tool caps the displayed issue list at 200 entries while preserving the overall error status. It reports that truncation explicitly. I reduce a noisy configuration to one server when I need a focused reproduction.

## Verify startup after the local check

Once field types pass, I start the configured server through the actual client's normal controls and inspect its status output. Missing runtimes, unavailable files and permission failures need evidence from that environment. The local checker never launches the configured command.

The [Windows-path guide](/guides/mcp-json-windows-path-escapes/) addresses escaping and startup checks. Profile details come from the [VS Code editor reference](https://code.visualstudio.com/docs/agents/reference/mcp-configuration) and [Claude Code configuration documentation](https://code.claude.com/docs/en/mcp).
