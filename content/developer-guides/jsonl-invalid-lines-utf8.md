When one JSONL record fails to parse, I want the diagnostic to identify that physical line while retaining its valid neighbors. The viewer validates each line independently and offers an invalid-only filter. I can inspect the original text and decide whether the producing system, encoding or record framing needs correction.

JSON Lines requires UTF-8 and one valid JSON value per line. A value can be an object, array, string, number, boolean or null. An empty physical line has no JSON value. A final newline terminates the preceding record and does not create an additional empty record in this viewer.

## Reproduce a malformed middle record

This example uses a valid object, a malformed object and a valid scalar. The scanner reports three physical lines, keeps both valid values, and identifies the second line through the invalid-only filter.

```js
import assert from 'node:assert/strict';
import { scanJsonl, readJsonlRow } from './src/jsonl-viewer.js';
const file = new Blob(['{"ok":1}\n{"broken":}\nnull\n']);
const all = await scanJsonl(file);
assert.equal(all.stats.lines, 3);
assert.equal(all.stats.valid, 2);
assert.equal(all.stats.invalid, 1);
const invalid = await scanJsonl(file, { errorsOnly: true });
assert.equal(invalid.rows[0].line, 2);
assert.equal(await readJsonlRow(file, invalid.rows[0]), '{"broken":}');
console.log('Per-line error isolation passed');
```

The result is diagnostic. Selecting or downloading the malformed line preserves its original text. To repair a record, I first determine what data the producer intended, then validate the reviewed replacement with the application's schema.

## Distinguish blank lines from line endings

Both LF and CRLF record endings are supported. The scanner strips the CR belonging to a CRLF terminator when reading the displayed record. A blank line between two records is counted and reported as invalid.

An actual newline inside a quoted string splits the physical input into separate records and normally causes parse failures. An escaped JSON `\n` remains part of one record. I inspect the original producer output to establish which form was written before applying a replacement.

## Check UTF-8 and byte order marks

The viewer decodes each complete physical line with strict UTF-8 handling. Invalid byte sequences produce an encoding diagnostic. Other complete lines can still be inspected. An undecodable line displays a diagnostic placeholder, so use the original file when examining its raw bytes. A UTF-8 byte order mark at the beginning of the file is explicitly reported because JSON Lines excludes it.

The byte index uses newline boundaries in the input, so multibyte characters spanning an internal read-chunk boundary remain part of the same record. The regression tests include a long Unicode string crossing a 256 KiB chunk boundary and verify that its neighboring record remains readable.

## Respect resource-limit failures

A malformed record is a per-line issue, while an oversized file, oversized physical line or excessive line count exceeds the viewer's stated processing bounds. A resource-limit failure discards the partial result and displays an error. The resulting empty view should be read together with that message.

For inputs within the supported bounds, the summary distinguishes total lines, valid values, invalid values and filter matches. I return to all levels when investigating encoding or parsing failures, because an invalid record may have no validated level to match.

## Preserve a useful reproduction

A selected raw line may contain operational or personal data. I replace those values with clearly synthetic equivalents before sharing a reproduction, then confirm that the sanitized version still triggers the same diagnostic. The tool keeps input local, while a copied or downloaded record becomes a separate user-managed copy.

The [JSON Lines specification](https://jsonlines.org/) documents the framing and encoding requirements. The [large-file guide](/guides/jsonl-viewer-large-files/) lists the supported limits, and the [log-filter guide](/guides/ndjson-log-level-filter/) explains how diagnostics interact with the selected view.
