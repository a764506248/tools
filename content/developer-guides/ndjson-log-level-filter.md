A long NDJSON log becomes easier to inspect when a filter retains the original physical line number. I use the JSONL viewer to narrow the records by raw text and log level, then select a matching row to read its complete source. This preserves a useful reference back to the original file during debugging.

The viewer's text search is a case-insensitive literal search over each raw line. Its level selector checks string values in `level`, `severity` or a nested `log.level`. These are explicit conventions supported by the tool. String `level` takes precedence over `severity`, followed by `log.level`. Duplicate members in a selected level field leave that record unclassified. Other log schemas can still be searched as raw text.

## Compare the supported level shapes

The sample below contains three common field layouts. The scanner normalizes `WARNING` to `WARN` and `ERR` to `ERROR`. The fixtures remain unchanged in the selected raw record, allowing the reader to see the producer's original vocabulary.

```js
import assert from 'node:assert/strict';
import { scanJsonl, readJsonlRow } from './src/jsonl-viewer.js';
const lines = [
  '{"level":"INFO","message":"started"}',
  '{"severity":"WARNING","message":"retry"}',
  '{"log":{"level":"ERROR"},"message":"retry failed"}',
];
const file = new Blob([lines.join('\n')]);
const errors = await scanJsonl(file, { level: 'ERROR', query: 'RETRY' });
assert.equal(errors.stats.matches, 1);
assert.equal(errors.rows[0].line, 3);
assert.equal(await readJsonlRow(file, errors.rows[0]), lines[2]);
const warnings = await scanJsonl(file, { level: 'WARN' });
assert.equal(warnings.rows[0].line, 2);
console.log('Log filters and original lines passed');
```

Run the example in a binorytools checkout to exercise the public scanner. The browser's Use sample action loads a similar set, including an intentionally malformed record for the invalid-line view.

## Combine text and level filters

A record must satisfy every selected filter. Searching for `retry` while selecting ERROR includes error records containing that literal text. Selecting Invalid lines only alongside ERROR can produce no matches, because a malformed record may not provide a validated log-level field.

I start with all levels when looking for parsing errors. After selecting an ordinary log level, I read the summary's invalid count separately from its match count. The invalid count describes the scanned input, while the matched rows describe the chosen view.

Text search includes keys, values and JSON punctuation. It does not run a regular expression or evaluate a JSONPath expression. For a structural JSONPath investigation, I isolate a small valid record and use the [JSONPath tester](/tools/jsonpath-tester/) with the engine's supported syntax.

## Keep the physical source position

A record on source line 850 remains labelled 850 even when it becomes the first row after filtering. Pages contain up to 100 matching records. The page number therefore refers to the filtered collection, while the line-number button identifies the original input location.

This distinction is important when communicating a minimal reproduction. I can provide the physical line number and a sanitized synthetic record without asking another developer to recreate my current filter state. The raw record remains the reference for exact numeric text and escaped strings.

## Rerun filters against the current file snapshot

Changing text, level or the invalid-only setting clears the displayed rows. Press Inspect / apply filters to rescan the selected file. The worker then creates a new match index and returns the first page. Clear cancels an in-progress scan and removes the displayed result.

The tool does not monitor later writes to the underlying filesystem path. I reopen a saved log when I need a newer snapshot. This makes each summary and page correspond to the file data actually inspected.

The [large-file guide](/guides/jsonl-viewer-large-files/) explains resource limits, and the [invalid-record guide](/guides/jsonl-invalid-lines-utf8/) shows how malformed neighbors remain visible for inspection.
