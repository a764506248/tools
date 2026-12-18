A nested object has no single inevitable CSV representation. I choose the export policy before opening the file in a spreadsheet: preserve nested values as JSON text inside a cell, or flatten object paths into columns. Arrays raise another decision because expanding them into rows can change record counts and create combinations that were not present in the input.

## Compare the two supported modes

Open JSON to CSV with this small record array. The default mode keeps the nested profile and tags values as JSON cell text. Select the flatten mode to produce JSON Pointer headers for nested object properties.

```json
[
  {
    "id": "007",
    "profile": {"name": "Ada", "region": "US"},
    "tags": ["api", "test"],
    "profile/name": "literal slash key"
  }
]
```

In flatten mode, the profile name column is `/profile/name`. The literal slash key becomes `/profile~1name`, so the two fields remain distinct. The ID stays a string with its leading zeros. The tags array remains one JSON cell; the converter does not explode it into several rows.

## Make the header convention explicit

The flattener uses JSON Pointer escaping: slash becomes `~1` and tilde becomes `~0` inside a path segment. A dotted-key convention would need its own escaping rule to distinguish a literal a.b name from nested a then b properties.

I keep the path convention with the export instructions, particularly when another system will map the columns back to JSON. A human-readable heading that loses the original path can make repeated imports unreliable. Renaming a column for presentation is fine when the transformation and reverse mapping are preserved separately.

## Decide what arrays and empty objects mean

The current tool flattens nonempty objects and preserves arrays and empty objects as JSON cell values. This avoids guessing whether two arrays should be zipped, exploded independently or multiplied into a Cartesian product. Those are application-specific transformations that can drastically change the meaning of a dataset.

For an order containing several items, define whether one CSV row represents an order or an item. If you choose item rows, explicitly repeat selected order fields and define what happens when items is empty. Perform that transformation before CSV export instead of assuming that every generic flattener uses the same policy.

## Check cell quoting and spreadsheet interpretation

The exporter uses Papa Parse to quote commas, embedded quotes and line breaks correctly. A JSON array cell includes quotes as part of its content, so the CSV representation must escape them. Do not split a CSV line on commas to inspect it; use a CSV parser.

Formula-like string values are escaped by the exporter's spreadsheet-protection option. For example, a string beginning with `=` is prefixed as text. Test this policy with the receiving spreadsheet because import options can still change how cells are interpreted. Treat identifiers with leading zeros as text during import.

## Verify a repeatable export

My regression fixture contains a nested a/b path, a literal a/b key, an array and a formula-like string. The test checks distinct escaped headers, correctly quoted array content and the formula-escaping behavior. I also compare row count and a representative string ID before accepting an export.

The ordinary converter parses input as JavaScript values. Use string IDs for identifiers outside the safe integer range; formatting raw JSON without rounding is a separate capability. Missing and null values may become empty CSV cells, so do not promise a lossless JSON round trip through a spreadsheet.

A useful JSON to CSV nested objects guide therefore names the row policy, header escaping, array handling and import behavior. With those decisions documented, the output can be reproduced and reviewed rather than manually repaired after every download.

[JSON Pointer](https://www.rfc-editor.org/rfc/rfc6901.html) · [Papa Parse unparse options](https://www.papaparse.com/docs#unparse)
