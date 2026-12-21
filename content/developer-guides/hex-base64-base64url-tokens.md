When a token passes through several configuration files, the encoding becomes part of the integration contract. I start with a known byte fixture and encode it three ways. That removes random generation from the comparison and makes differences in alphabet, padding and decoding directly observable.

Hex, Base64 and Base64URL are representations of bytes. Each can carry the output of a random-byte generator. A receiving application must use the representation it expects, particularly when the string will become a signing key or travel in a URL. I record that convention alongside the configuration setting.

## Encode a fixture with visible differences

These three deliberately public bytes are useful because their standard Base64 representation contains both `+` and `/`. They are a test fixture and have no role as a usable secret. Execute the example with Node.js to check the exact strings.

```js
import assert from 'node:assert/strict';
const raw = Buffer.from([251, 255, 239]);
assert.equal(raw.toString('hex'), 'fbffef');
assert.equal(raw.toString('base64'), '+//v');
assert.equal(raw.toString('base64url'), '-__v');
assert.deepEqual(Buffer.from('-__v', 'base64url'), raw);
const oneByte = Buffer.from([255]);
assert.equal(oneByte.toString('base64'), '/w==');
assert.equal(oneByte.toString('base64url'), '_w');
console.log('Alphabet and padding fixtures passed');
```

Hex uses digits and the letters `a` through `f` in this tool. Base64 uses letters, digits, `+` and `/`, with `=` as padding when needed. Base64URL substitutes `-` and `_` for those two punctuation characters. The workbench's Base64URL output omits padding.

## Choose a format for the next system

For a URL parameter, Base64URL avoids the special handling that an unescaped plus sign can require in form-style parsing. I still construct the URL with `URL` and `URLSearchParams`, because the rest of the address may contain other values requiring escaping.

For a setting documented as “Base64-encoded secret,” I preserve the standard alphabet and any required padding. For a setting documented as hex, I check whether uppercase is accepted and whether the application expects a textual value or decoded bytes. File extensions and environment-variable names provide clues, but the consuming library's configuration is the deciding evidence.

Switching the encoding selector in the workbench clears the previous result. Pressing Generate creates another byte sequence in the selected format. To compare the same bytes, use the public fixture above. Two independently generated strings cannot demonstrate a conversion round trip.

## Preserve the key interpretation

Suppose a test secret is the hex text `fbffef`. Its UTF-8 representation contains six bytes, while decoding it as hex produces the three original bytes. A signing library receiving the text and another receiving the decoded bytes will use different keys. The same issue applies to a Base64-encoded environment variable.

I document the complete path from generation to storage to import. One example is “generate 32 bytes, encode as Base64, store that text, decode once when importing the key.” Another is “generate a URL-safe string and use that exact string as the application's opaque token.” The operations should match the application's published contract.

## Check length and transport together

For 32 bytes, expect 64 hex characters, 44 padded Base64 characters, or 43 unpadded Base64URL characters. A receiver imposing a shorter field may truncate the value before the cryptographic library sees it. I verify the stored length and read it back in a synthetic integration test.

Whitespace also matters. A newline ending a downloaded file should be removed by the file reader when it reads individual lines. Whitespace inside a token should trigger validation according to the application's format. Avoid applying a general string-cleanup operation whose behavior differs between the sending and receiving services.

The encoding rules come from [RFC 4648](https://www.rfc-editor.org/rfc/rfc4648.html). The [byte-count guide](/guides/random-token-bytes-vs-characters/) provides the length table, and the [webhook example](/guides/webhook-signing-secret-example/) checks a text-versus-decoded-key mismatch with a functional signing round trip.
