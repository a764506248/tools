When a Node.js service is responsible for accepting a token, I usually generate the value in that service's process. That keeps the byte-count and storage conventions close to the code that consumes them. The browser workbench remains useful for checking expected formats and building disposable development fixtures.

Node's `randomBytes` returns a Buffer, which can be represented as hex, standard Base64 or Base64URL. I choose an explicit size and verify the returned text by decoding it. The example below uses 32 random bytes and relies on the runtime's established crypto implementation.

## Generate a synchronous token

Run this example as an ECMAScript module. It checks that the generated value has 43 Base64URL characters and decodes to 32 bytes. A second value is represented as hex, which takes 64 characters for the same byte count.

```js
import { randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';
const token = randomBytes(32).toString('base64url');
assert.match(token, /^[A-Za-z0-9_-]{43}$/);
assert.equal(Buffer.from(token, 'base64url').length, 32);
const hex = randomBytes(32).toString('hex');
assert.equal(hex.length, 64);
console.log('Node token formats passed');
```

The two generated values are independent. Comparing their text will not establish an encoding equivalence. For a round-trip comparison of the same bytes, encode one Buffer in both formats and decode both back to that Buffer.

## Handle asynchronous generation explicitly

The asynchronous form reports errors through its callback. I wrap that form in a Promise when the surrounding application already uses async functions. The code below rejects on error and resolves only after a Buffer has been returned.

```js
import { randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';
function createToken(size) {
  if (!Number.isInteger(size) || size < 16 || size > 1024) {
    return Promise.reject(new Error('Invalid application token size'));
  }
  return new Promise((resolve, reject) => {
    randomBytes(size, (error, bytes) => {
      if (error) reject(error);
      else resolve(bytes.toString('base64url'));
    });
  });
}
const token = await createToken(32);
assert.equal(Buffer.from(token, 'base64url').length, 32);
await assert.rejects(createToken(2.5));
console.log('Asynchronous generation passed');
```

The 16-byte lower bound in this wrapper is an explicit example application policy. The workbench supports a wider input range. Review the receiving protocol before adopting a size policy in a real service.

## Store the intended representation

I record whether the database stores the exact token string, decoded bytes, or a digest used for lookup. Those choices affect how another process should read the record. A Base64URL string stored in an environment variable should reach the intended consumer without added quotes or embedded line breaks.

For a signing key, the library may expect raw bytes after decoding. For an opaque bearer token, an application may treat the complete generated text as its identifier. Changing this interpretation in only one component can break a deployment even when both components generate valid-looking strings.

## Keep operational output controlled

A unit test can check the alphabet and length without printing a credential. I keep the examples' output to fixed success messages. Request logs, debug traces and exception reports should follow the same approach when the value belongs to a real user operation.

The API-key and reset-token guides add application records, ownership and lifecycle behavior. Generation itself does not create a provider-issued key or register a credential with another service. A test value becomes useful to your service only when the appropriate receiving record exists.

Node's documentation describes both `randomBytes` forms and their error behavior. Use the API supported by your deployed Node version and keep that version consistent with the environment used for testing. [Node.js crypto reference](https://nodejs.org/api/crypto.html#cryptorandombytessize-callback)

[Continue to API-key records](/guides/api-key-generator-own-application/) or compare the same workflow in [Python](/guides/python-random-token/).
