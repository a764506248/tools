I choose between a JSON array and JSON Lines by looking at how records will be produced and consumed. A JSON document has one root value. JSONL and NDJSON commonly represent a sequence as one JSON value per physical line. That boundary matters when appending logs, processing a stream or diagnosing a file that a normal JSON parser rejects after the first record.

## Compare the same records in both forms

```json
[
  {"id":"1","name":"Ada"},
  {"id":"2","name":"Lin"}
]
```

```text
{"id":"1","name":"Ada"}
{"id":"2","name":"Lin"}
```

The first block is one JSON array. The second is two JSON Lines records. Feeding the entire second block to JSON.parse fails because a second root value follows the first one. The individual lines are valid JSON, but the complete file follows a different framing convention.

The JSONL converter accepts the second form and produces an array. In the opposite mode it writes each array element as compact JSON on its own line. It preserves number tokens rather than parsing and reserializing them through ordinary JavaScript numbers.

## Define what a line may contain

An object is common, but JSON Lines permits other JSON values. Literal null, a string, a number or an array can each occupy a complete record line. An interior blank line is not a JSON value. The converter reports its physical line number instead of silently dropping it.

A final newline after the last value is accepted. Windows-style CRLF is supported. A byte-order mark at the beginning is rejected according to the JSON Lines convention. Record these details when comparing tools that appear to disagree about an otherwise similar file.

## Keep string newlines escaped

A string value may contain an escaped newline sequence such as `\n`. That is different from inserting an actual physical newline into the middle of a JSON string. Pretty-printing each record across several physical lines breaks the one-value-per-line framing.

I compact complete values before writing JSONL. I do not split arbitrary incoming network chunks on the assumption that each chunk ends at a record boundary. A stream consumer must retain an unfinished line between chunks and parse it only when the delimiter or the end of the stream arrives.

## Understand NDJSON compatibility

JSONL and NDJSON are often used for similar newline-delimited JSON workflows. Their surrounding specifications and individual implementations may differ on details such as ignoring empty lines. This site's converter follows a strict policy for interior blank lines and documents it in the interface.

If a product's NDJSON importer accepts blank lines, that behavior does not make a blank line a JSON value. Configure or adapt the boundary intentionally. Always check the specific consumer's contract, including whether it expects objects only rather than every possible JSON value.

## Choose the conversion strategy for the file size

The browser workbench accepts up to 5 MB and holds input and output in memory. It is useful for inspecting small samples and preserving large numeric literals. It is not a streamed multi-gigabyte file processor. The companion conversion guide includes a Node.js line-reader pattern for larger inputs.

For a data pipeline, test empty input, a final newline, an interior blank line, invalid JSON on a known line and a number beyond JavaScript's safe integer range. Keep identifiers as strings when designing a new interchange contract. This makes a JSONL vs JSON decision about record boundaries and processing behavior, rather than only about a filename extension.

[JSON Lines format](https://jsonlines.org/) · [NDJSON specification](https://github.com/ndjson/ndjson-spec) · [JSON syntax](https://www.rfc-editor.org/rfc/rfc8259.html)
