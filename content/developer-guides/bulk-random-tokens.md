A batch of tokens is useful when I need disposable identifiers for a local integration test or a small set of configuration examples. I generate one value per line, then check the record count and the format of every record. This keeps mistakes such as an extra blank row or a copied heading out of the next import step.

The workbench accepts a quantity from 1 to 100 and a byte count from 8 to 1024 for each value. Its batch output is a plain text list. The accompanying metadata identifies the number of tokens, the random bytes per token and the characters in each encoded value.

## Generate a small batch in the browser

Choose Base64URL, leave the byte count at 32, and set the quantity to 10. Press Generate tokens. The result should contain ten lines of 43 characters each. Copy all sends that list to the clipboard. Download creates `tokens.txt`, with one token per line and a final newline.

I keep the quantity modest while checking an importer. A three-record fixture is easier to inspect than a long file, and a failing row is easier to locate. After the importer handles that shape, increase the count within the workbench's supported range.

## Verify a newline-delimited file

The following Node.js example models the generated text layout. It creates ten independent values, serializes them into lines, and verifies a read-back of the file content in memory. It does not write credentials to a repository.

```js
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
const tokens = Array.from({ length: 10 }, () =>
  randomBytes(32).toString('base64url'));
const fileText = tokens.join('\n') + '\n';
const parsed = fileText.trimEnd().split('\n');
assert.equal(parsed.length, 10);
for (const token of parsed) {
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(Buffer.from(token, 'base64url').length, 32);
}
assert.deepEqual(parsed, tokens);
console.log('Ten token lines passed');
```

The exact values vary on every run. The expected result is the collection's shape and byte-size consistency. A single successful batch does not establish a global uniqueness guarantee. An application that requires unique stored identifiers should enforce that constraint in its authoritative datastore and handle a conflicting insert.

## Import with a clear record boundary

For text imports, I read one line at a time and remove the line terminator. A final newline is normal in this export. An interior blank line should be handled explicitly by the importer, according to whether missing records are allowed. Spaces inside an encoded token should be validated against the selected format.

If another application expects CSV or JSON, convert the list into that application's documented schema. The generator exports a text list and does not attach account IDs, scopes or expiration dates. Provisioning requires those records to be created by the receiving system with appropriate authorization.

## Keep a batch associated with its settings

Editing a generation control clears the current result. I generate again after changing size, format or count, then inspect the metadata before copying. This avoids exporting a previous batch while the controls display new settings. Invalid or fractional values leave the browser's validation feedback visible and produce no replacement batch.

Regenerate creates a new collection. A local test may intentionally reuse a saved fixture, while a credential-provisioning workflow typically needs a controlled create-and-store operation. I decide which behavior the test requires before replacing a file another process is reading.

## Handle the exported copy

A downloaded file survives clearing the workbench. It can also be synchronized by the computer's backup or cloud-folder software. I use disposable values when testing export, and store operational output only in the destination approved for that workflow.

The [copy and download guide](/guides/token-generator-copy-download-privacy/) follows these copies in more detail. For an application that will issue credentials to users, the [API-key record guide](/guides/api-key-generator-own-application/) explains ownership and revocation alongside token creation.
