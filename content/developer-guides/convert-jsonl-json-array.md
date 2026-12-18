To convert JSONL to a JSON array, I validate each complete record and preserve its original number tokens. A quick map through JSON.parse followed by JSON.stringify can silently change a large integer identifier. The browser converter avoids that round trip, while still rejecting invalid records with their physical line numbers.

## Run a precision-sensitive conversion

Use the JSONL converter's sample. Its first ID is larger than JavaScript's maximum safe integer. Convert it to an array, then choose JSON array to JSONL and convert back.

```text
{"id":9007199254740993,"n":1.200e-8}
null
```

The first integer should still end in 993, and the exponent token should remain `1.200e-8`. The automated suite checks those literal strings in the result. Null remains a separate record. A final line terminator is accepted, and the JSONL output includes one for nonempty arrays.

For a new API contract I prefer string IDs when identifiers may exceed a consumer's numeric range. Preserving a numeric token during text conversion does not guarantee that every downstream parser will preserve its value in memory.

## Diagnose the actual failing line

Insert a blank line between the two records. This workbench rejects it and reports line 2. Insert a trailing comma inside a record and it fails the record's JSON syntax instead. These are data-framing and syntax problems, not reasons to discard the offending line silently.

When converting an array back to JSONL, every array element is serialized compactly as a complete line. The input must be a root array. A root object is not automatically treated as a list of its property values, because that would change the contract without a clear user choice.

## Stream larger files with a bounded reader

The browser limit is 5 MB. For larger JSONL input, use a line reader and write output incrementally. This Node.js example validates one line at a time and writes the original line text. It therefore retains numeric lexemes in the emitted array.

```js
import fs from 'node:fs';
import readline from 'node:readline';
import { once } from 'node:events';

const lines = readline.createInterface({
  input: fs.createReadStream('input.jsonl'), crlfDelay: Infinity
});
const out = fs.createWriteStream('output.json');
async function write(text) {
  if (!out.write(text)) await once(out, 'drain');
}
let count = 0;
try {
  await write('[\n');
  for await (const line of lines) {
    count++;
    if (!line.trim()) throw new Error(`Blank record at line ${count}`);
    JSON.parse(line); // syntax check only; serialize the original text below
    await write((count === 1 ? '' : ',\n') + line);
  }
  await write('\n]\n');
  out.end();
  await once(out, 'finish');
} catch (error) {
  out.destroy();
  lines.close();
  throw error;
}
```

This recipe bounds record buffering rather than total-file buffering, but one extremely long record can still be large. Add a maximum record size appropriate to the application. Write to a temporary output and rename only after success if the result will replace an existing dataset; an interrupted or failed conversion can leave incomplete output.

## Verify the output contract

Check record count, first and last values, empty input policy and representative IDs. Parsing an entire giant output array just to validate it can defeat the memory savings, so use a streaming validator or test smaller representative fixtures alongside the pipeline.

I also distinguish syntax validation from duplicate-name policy. The converter preserves duplicate names in the raw record, while the duplicate-key checker can report them separately. If the receiving application forbids duplicates, apply that policy before accepting the converted dataset.

A conversion is successful when the consumer receives the expected sequence with the intended values and framing. A file that merely ends in .json is not enough. Keep the source, processing policy and validation summary with the export so another developer can reproduce the same result.

[Node.js readline](https://nodejs.org/api/readline.html) · [Node.js stream backpressure](https://nodejs.org/api/stream.html) · [JSON Lines](https://jsonlines.org/)
