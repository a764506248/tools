A webhook signing integration needs the sender and receiver to use the same key representation and the same message bytes. I check both with a local fixture before configuring a test endpoint. This helps distinguish a key-format mismatch from an HTTP-body transformation or an incorrect header parser.

The workbench can generate a fresh hex or Base64URL value for an application's own test configuration. A third-party webhook service may issue its own signing secret. In that case, the service's documented credential and verification procedure determine the integration settings.

## Define how the secret becomes a key

For this walkthrough, I generate 32 random bytes and store their hexadecimal representation in a variable. Both sides decode that hex string back to bytes before calling Node's HMAC implementation. I write the convention down because using the hex text directly would provide different bytes to the library.

The public body fixture is an ordinary JSON string. Its whitespace and property order stay fixed throughout this test. Verification operates on that original body string, allowing the assertion to check an exact signing round trip.

## Run a local signing round trip

```js
import assert from 'node:assert/strict';
import { randomBytes, createHmac, timingSafeEqual } from 'node:crypto';
const secretHex = randomBytes(32).toString('hex');
const body = '{"event":"demo.created","id":"evt_test_01"}';
const senderKey = Buffer.from(secretHex, 'hex');
const signature = createHmac('sha256', senderKey).update(body).digest();
const receiverKey = Buffer.from(secretHex, 'hex');
const expected = createHmac('sha256', receiverKey).update(body).digest();
assert.equal(signature.length, expected.length);
assert.ok(timingSafeEqual(signature, expected));
const textKeyResult = createHmac('sha256', secretHex).update(body).digest();
assert.equal(textKeyResult.equals(signature), false);
console.log('Webhook key representation checks passed');
```

The final assertion checks a configuration mistake using generated test material. The sender and receiver agree when both decode the stored secret. The deliberately different text-key configuration produces a different result. Every generated value is used only inside this local example.

## Preserve the HTTP message bytes

A real webhook framework often parses JSON before handing it to an application handler. Re-serializing that object can change spaces, escaping or key ordering. I retain the raw request body for the provider's documented verification procedure, and parse the payload for business logic after verification succeeds.

Signature headers also require careful parsing. A provider may include a version, a timestamp or several signatures during rotation. Those fields belong to that provider's protocol. The simple Buffer comparison above only demonstrates shared key interpretation and an exact-body HMAC operation.

## Test delivery policy separately

An operational receiver needs a policy for request age, duplicate event IDs and retries. For a test endpoint, I deliver the same synthetic event twice and confirm that the business operation is applied according to the application's idempotency rule. A valid signature does not determine whether a repeated business action should be performed again.

I also exercise a changed body, an invalid header and a configuration using the wrong environment's secret. These are functional integration checks. They establish that the receiver rejects inputs outside its expected contract while accepting the known test delivery.

## Deploy a coordinated configuration change

When an application owns both ends, changing a signing secret requires a plan for requests already in transit. I check whether the receiver supports an overlap period and how the sender identifies the active configuration. For a provider-managed endpoint, I follow its published rotation controls and test-delivery tools.

The generator's Clear button removes the displayed value. Copies already placed in an environment file or a clipboard remain separate records. That is why I use disposable configuration during this walkthrough and generate operational material in the system responsible for managing it.

[Node.js HMAC documentation](https://nodejs.org/api/crypto.html#cryptocreatehmacalgorithm-key-options) describes the API used here. The [encoding comparison](/guides/hex-base64-base64url-tokens/) provides a fixed byte fixture for checking the import convention without sharing a live secret.
