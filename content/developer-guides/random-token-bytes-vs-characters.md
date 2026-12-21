A token field asking for “32” leaves an important question unanswered. It might mean 32 random bytes, 32 printable characters, or a maximum database width. I resolve that unit before generating a value. A perfectly valid token can fail an integration when the application counts text while the generator counts its underlying bytes.

The workbench uses **random bytes per token**. Its default is 32 bytes. With hex selected, that produces 64 characters. Base64URL produces 43 unpadded characters, and standard Base64 produces 44 characters including padding. Those outputs describe equal-sized byte sequences, although separate Generate clicks produce independent values.

## Calculate the encoded length

Hex gives every byte two digits, including leading zeroes. Its text length is exactly twice the byte count. Standard padded Base64 uses four characters for each group of up to three bytes. Unpadded Base64URL removes the final padding characters, so its length is the ceiling of four times the byte count divided by three.

| Random bytes | Hex characters | Base64 characters | Unpadded Base64URL characters |
|---|---|---|---|
| 16 | 32 | 24 | 22 |
| 24 | 48 | 32 | 32 |
| 32 | 64 | 44 | 43 |
| 64 | 128 | 88 | 86 |

I use this table to check an integration contract, then verify the actual output length. The one-token character count excludes the newline separating records in a batch. A downloaded text file also includes a final newline, which belongs to the file layout.

## Reproduce the length checks

The following Node.js example checks all four rows using fresh random values. It prints only the result of the assertions. The checks establish the encoding lengths and successful round trips for the sample values.

```js
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
for (const size of [16, 24, 32, 64]) {
  const bytes = randomBytes(size);
  const hex = bytes.toString('hex');
  const base64 = bytes.toString('base64');
  const url = bytes.toString('base64url');
  assert.equal(hex.length, size * 2);
  assert.equal(base64.length, Math.ceil(size / 3) * 4);
  assert.equal(url.length, Math.ceil(size * 4 / 3));
  assert.deepEqual(Buffer.from(url, 'base64url'), bytes);
}
console.log('Four byte sizes passed');
```

For a 32-byte value, a database text column holding the complete hex representation needs room for 64 characters. If the application adds a fixed prefix, include that prefix in the storage calculation. The prefix does not change how many random bytes were generated.

## Match an exact character requirement

When a receiver explicitly requires 32 hexadecimal characters, I select 16 random bytes. When it requires 32 random bytes represented as hex, I select 32 and expect 64 characters. These settings solve different contracts. Changing the label in a configuration file cannot change the receiver's interpretation.

Base64URL introduces another boundary. Every possible text length is not the canonical unpadded encoding of a whole number of bytes. For example, one byte encodes to two characters. If a service requires an exact arbitrary character count, consult its documented alphabet and generation procedure. Cutting a byte encoding to fit a form changes what the receiver can decode.

## Validate the receiving side

I check the allowed alphabet, padding convention, minimum and maximum lengths, and whether the receiver decodes text into bytes. A successful paste only proves that the field accepted text. A staging authentication or signing round trip verifies that both sides interpret the value consistently.

The generator accepts whole byte counts from 8 to 1024. That input range is a utility limit. The receiving protocol and application policy determine the appropriate setting. A 32-byte example in this guide illustrates representation and interoperability rather than certifying every possible use of that size.

[Compare the three encodings](/guides/hex-base64-base64url-tokens/) and use the workbench's visible character count to confirm your selected format.
