# MCP configuration and JSONL log coverage

The existing site gains two task-specific tools. These groups originated in the keyword research and project discovery report. They remain content and utility experiments with unverified absolute search volume, keyword-difficulty values and paid demand.

| Original or derived query | Tool | Supporting guides |
|---|---|---|
| mcp config validator, mcp json validator, mcp.json validator | /tools/mcp-config-validator/ | /guides/mcp-config-validator-client-formats/, /guides/mcp-json-args-env-types/, /guides/mcp-json-windows-path-escapes/ |
| jsonl viewer, jsonl viewer large files, large ndjson file viewer | /tools/jsonl-viewer/ | /guides/jsonl-viewer-large-files/, /guides/jsonl-invalid-lines-utf8/ |
| ndjson log viewer, jsonl log level filter, search jsonl logs | /tools/jsonl-viewer/ | /guides/ndjson-log-level-filter/, /guides/jsonl-viewer-large-files/ |

Synonymous queries share canonical pages. The six guides cover independent configuration, parsing and file-reading tasks. Original-word discovery and subsequent editorial derivatives are kept distinct from measured search demand.

## Implemented functionality

MCP checks use explicit Claude Code, Cursor and VS Code editor profiles, diagnose JSON syntax and duplicate members, and check root keys, transports, command arguments, environment values, paths and headers. Reports identify line, column and JSON Pointer without echoing supplied values. VS Code editor supports JSONC and its documented numeric/null env values. The tool performs basic structural checks and leaves command execution, variable resolution and endpoint authentication to the actual client.

The JSONL viewer reads local files in 256 KiB chunks and indexes matching byte ranges. It supports text search, level/severity/log.level filters, invalid-only views, 100-row pages and selected raw-line copying/download. Limits are 100 MiB per file, 1 MiB per physical line, 500,000 physical lines and 5 MiB for pasted input. Original number text is retained. Invalid UTF-8 gets a diagnostic placeholder. Resource-limit failures discard partial results. The selected file is a snapshot, and updated logs require reopening.

## Reproducible checks

The regression suite executes the six guide examples, a 100 MiB synthetic Blob scan, pagination, Unicode chunk boundaries, BOM/blank-line behavior, malformed UTF-8, numeric-text preservation and profile-specific configuration checks. Runtime integration with an installed MCP client remains a separate task. The browser file-picker workflow is verified with a synthetic 100 MiB local fixture.

## Primary references

- [Claude Code configuration](https://code.claude.com/docs/en/mcp)
- [Cursor-compatible configuration](https://cursor.com/docs/context/mcp)
- [VS Code editor and portable configuration reference](https://code.visualstudio.com/docs/agents/reference/mcp-configuration)
- [JSON Lines requirements](https://jsonlines.org/)
