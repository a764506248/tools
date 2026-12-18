A dot can separate JSONPath steps or be part of an actual JSON property name. I keep both forms in one fixture so a result cannot appear correct merely because the data happened to contain only one of them. This is useful for flattened logs, analytics exports and APIs that use punctuation in field names.

## Put a literal key beside a nested object

Paste this object into JSONPath Tester. The literal key profile.name has the value Literal key. A separate nested profile object contains the name Nested key.

```json
{
  "profile.name": "Literal key",
  "profile": {"name": "Nested key"},
  "a/b": {"~key": 3}
}
```

```text
$['profile.name']   → ["Literal key"]
$.profile.name     → ["Nested key"]
$['a/b']['~key']    → [3]
```

I run the first two expressions separately and compare the results. Dot notation traverses properties. Quoted bracket notation addresses the literal name. This is a path-selection distinction, not a request to rename the source field.

## Preserve punctuation in copied paths

When a viewer generates a path for a clicked key, check whether it escapes the key according to its path format. A copied dotted string may look readable while being ambiguous. Fields with spaces, punctuation or quotes deserve a small fixture in the engine where the path will run.

For an array of objects containing the literal key, include the array selection before the bracket step. For example, `$[*]['profile.name']` selects that key from each array member in the tester. If the data is wrapped under an items property, the path must include that wrapper too.

## Distinguish JSONPath from JSON Pointer

The duplicate-key checker and flattened CSV headers use JSON Pointer paths. JSON Pointer separates path segments with slashes, escapes a literal slash as `~1`, and escapes a literal tilde as `~0`. It does not interpret a dot as a nested-object separator.

```text
JSONPath for a literal dotted key: $['profile.name']
JSON Pointer for that same key:   /profile.name
JSON Pointer for a/b then ~key:   /a~1b/~0key
```

I keep the path format in the column heading or report. Feeding a JSON Pointer into a JSONPath field will not make it a valid expression. The notation must match the receiving tool's contract.

## Avoid collisions while flattening data

A dotted flattening scheme can collide when one object has a literal a.b property and another has a nested a then b path. The CSV flattener on this site uses JSON Pointer headers so those names remain distinguishable. Arrays stay together as JSON cells, and the tool does not multiply rows for nested array elements.

If a downstream system requires dotted headers, define how it escapes literal dots before conversion. Renaming conflicting columns by hand can disconnect a CSV report from the original API field. Keep the mapping if the export is part of a repeatable pipeline.

## Test the application engine

The online tester uses jsonpath-js for RFC 9535 queries. Another product may implement a different JSONPath dialect or return a scalar where this tool returns an array. Preserve the original input, the exact query and the engine version when moving the expression into application code.

For a JSONPath property name with dot issue, I expect the literal and nested cases above to remain different. That single negative comparison is more useful than trying increasingly long expressions against an entire production response. Once it succeeds, add the application's real wrappers and arrays one level at a time.

[JSONPath name selectors](https://www.rfc-editor.org/rfc/rfc9535.html) · [JSON Pointer escaping](https://www.rfc-editor.org/rfc/rfc6901.html)
