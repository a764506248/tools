For a large JSONL log, I want to inspect a few records while keeping their original line numbers and number text intact. Converting the entire file into an indented JSON array adds work and creates another full-size representation. The JSONL viewer instead indexes the file's record boundaries and reads selected records on demand.

The current tool accepts a file up to 100 MiB, with at most 500,000 physical lines and 1 MiB per line. It displays 100 matching rows per page. These bounds describe the implemented and tested viewer, so I check them against a real input before opening it.

## Open a local file and inspect the summary

Use Open JSONL file and select a `.jsonl`, `.ndjson`, `.log` or text file. The browser passes that local file to a worker. The summary shows the file's byte size, physical line count, valid and invalid records, and the number matching the current filters.

The file's contents remain local to this component. The file picker grants access to the selected file. Loading it does not require uploading the log or providing a remote endpoint. Pasted input has a separate 5 MiB bound because the complete pasted string already exists in the page.

## Understand the indexing work

The worker reads the file in 256 KiB chunks and identifies newline byte boundaries. It validates one physical line at a time, then retains matching records' byte ranges and diagnostic metadata. The first page contains short previews. Selecting a line reads its full original text from that range.

The index grows with the number of matching records. Pagination bounds the displayed rows, while the physical-line limit bounds the total indexing workload. A compressed `.gz` file must be decompressed before this viewer can inspect its JSON Lines records.

## Reproduce pagination with a small fixture

The following example calls the same scanner and paging functions in a binorytools checkout. It creates 205 records and checks the final five-record page. The first record on that page retains physical line number 201.

```js
import assert from 'node:assert/strict';
import { scanJsonl, jsonlPage } from './src/jsonl-viewer.js';
const lines = Array.from({ length: 205 }, (_, i) =>
  JSON.stringify({ id: String(i), level: 'INFO' }));
const file = new Blob([lines.join('\n') + '\n']);
const index = await scanJsonl(file);
const page = await jsonlPage(file, index.rows, 2);
assert.equal(index.stats.lines, 205);
assert.equal(page.totalPages, 3);
assert.equal(page.rows.length, 5);
assert.equal(page.rows[0].line, 201);
console.log('Paged JSONL fixture passed');
```

The regression suite also scans a 100 MiB synthetic file-shaped Blob. The browser file workflow is checked separately with a generated local fixture. These tests establish supported file-reading behavior rather than promising a particular scan time on every device.

## Preserve the selected original record

A large numeric identifier such as `9007199254740993` can change when converted through a JavaScript Number. The viewer keeps the original record text for display, copying and export. It uses parsed structure only for validation and extracting string log levels.

The selected-line download is a text file. Invalid records can also be selected, which makes a text extension appropriate for diagnostic exports. The viewer never silently rewrites a malformed record into a repaired one.

## Cancel, filter and reopen deliberately

Cancel terminates the worker and discards the current partial result. Clear additionally releases the selected file reference in the component and empties pasted input. Editing a filter removes stale rows until Inspect / apply filters runs the new scan.

The viewer reads a selected file snapshot. To inspect an updated log, open the updated file again. A live filesystem tail requires a different permission and monitoring workflow.

For focused searches, use the [log-level filter guide](/guides/ndjson-log-level-filter/). The [invalid-line guide](/guides/jsonl-invalid-lines-utf8/) explains encoding, blank rows and recoverable per-line diagnostics. JSON Lines format details are maintained at [jsonlines.org](https://jsonlines.org/).
