# JSON workspace review

Reviewed on 2026-12-16 against [json.cn](https://www.json.cn/) and its [JSONPath tool](https://www.json.cn/jsonpath/). The comparison used public synthetic input. The reference lists JSONPath, JSON5, sorting, visual editing, merging, model generation, and spreadsheet conversion. The homepage editor exposes compression, XML conversion, line numbers, copy, save, collapse, escape handling, and full screen. This was a focused workflow review, not an exhaustive test of its converters.

| Gap in binorytools | Delivered in this change |
| --- | --- |
| Home and navigation promote unrelated tools | JSON and JWT shortcuts, focused metadata and menu. Existing unrelated tools remain in a collapsed legacy section of the directory |
| Editor uses a narrow content width and short panes | Wider workspace, taller panes, adjustable split and a compact header |
| No source line gutter or error navigation | Line numbers in unwrapped mode and a Go to error action |
| Repeated page changes for common transformations | Sort keys, escape, unescape and undo in the same workspace |
| Tree editing only changes existing values | Add object fields and array items, confirm deletion, copy a selected value, undo structural edits |
| No JSONPath execution | Query mode with fields, recursive descent, wildcard, slices and filters, including empty-result and syntax-error states |
| No readable Unicode option | Optional string escape normalization in the formatted output. Numeric tokens remain unchanged |

The query engine uses RFC 9535 syntax from [jsonpath-js](https://github.com/ashphy/jsonpath-js). It runs in a browser worker with a three-second timeout and a 1 MiB input limit. Up to 10,000 results can be returned. Selected values are recovered from source spans, preserving large number literals in the output. Filter comparisons still use JavaScript numbers. Use string identifiers when comparing integers outside the safe range. Duplicate object keys are preserved in editing and sorting. JSONPath evaluation follows JSON.parse and therefore selects the last occurrence of a duplicate key.

Input and edit history remain in page memory. No automatic persistence or upload is added. The existing HTTPS URL importer makes a request only after the user confirms it. Existing tool URLs and the English JWT articles remain reachable.

## Remaining JSON work

- JSON5 conversion and broader repair previews.
- Validation against an explicit JSON Schema.
- Merge conflict previews with a defined array policy.
- Dragging and reordering nodes.
- Excel import and export.
- Additional language models and SQL conversions.
- Relationship diagrams.

These are tracked in [TODO.md](../TODO.md) and the public roadmap. They are not advertised as delivered functionality.

## Verification

Regression tests cover source-preserving structural edits and sorting, duplicate keys, unsafe-size integers, JSONPath filters and slices, Unicode rendering, error location, empty queries and invalid expressions. Browser checks cover copy and download, editing and undo, mobile widths, keyboard split resizing, fullscreen and three interface languages.
