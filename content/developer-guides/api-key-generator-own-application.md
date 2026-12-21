When building an application's API-key feature, I treat a generated string as the secret portion of a credential record. The service must associate it with an owner, allowed operations and an active status before requests can use it. This distinction matters when a generic online generator appears in a search for “API key generator.”

A locally generated value can serve an application's own test workflow. Keys for an external provider must be issued through that provider's account or developer console. Here I build a synthetic record for an example service and test its storage and revocation behavior.

## Define the key's parts

For the example, a fixed `demo_test_` prefix identifies the environment and format. The remaining part is a Base64URL encoding of 32 fresh random bytes. The prefix is a label, so I count it when checking storage length but keep it separate from the random-byte count.

I store a digest of the complete presented key. The record also includes a synthetic owner, an allowed scope and an active flag. A real system may use a public lookup identifier in addition to a secret, which requires its own documented parsing and storage design.

## Exercise lookup and revocation

```js
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
const key = 'demo_test_' + randomBytes(32).toString('base64url');
const digest = value => createHash('sha256').update(value).digest('hex');
const records = new Map();
records.set(digest(key), {
  owner: 'account_test_01', scopes: ['reports:read'], active: true,
});
function authorize(presented, scope) {
  const record = records.get(digest(presented));
  return Boolean(record?.active && record.scopes.includes(scope));
}
assert.equal(key.length, 53);
assert.equal(authorize(key, 'reports:read'), true);
assert.equal(authorize(key, 'reports:write'), false);
records.get(digest(key)).active = false;
assert.equal(authorize(key, 'reports:read'), false);
console.log('API-key scope and revocation checks passed');
```

The Map is an isolated teaching fixture. A deployed service needs durable records shared by all application instances. Database access, credential parsing, request limits and operational auditing belong to the receiving application's authentication layer.

## Build a controlled issuance endpoint

I create API keys only after the account's authenticated session passes the required authorization checks. The issuance endpoint chooses the owner and allowed scopes from trusted account policy, then stores the credential record before showing the secret. A client-submitted owner ID should not determine which account receives access.

The creation response should make the one-time display behavior clear. Later management screens can show a key identifier, creation time and usage information without returning the original secret. Application logs should record the key's public identifier when possible, keeping the secret out of request traces.

## Plan the replacement workflow

A key-management screen needs an explicit revocation action. I test revocation through a request hitting a different application instance to confirm that shared state or cache invalidation has propagated. A local UI change alone cannot verify the behavior of every serving process.

For a planned replacement, the owner can create a new key, update the client, test an authorized request and revoke the previous key according to the service's policy. If a secret has been exposed, the appropriate response may require immediate revocation and investigation of recorded usage.

## Use the browser generator for fixtures

The workbench gives me disposable byte-encoding examples and small newline-delimited batches. It does not create owner records in this example service. I use its output to exercise configuration validation, file imports and client-side display behavior, while the server's issuance endpoint handles operational credentials.

The generator also leaves prefixes to the receiving application. Adding a meaningful environment prefix is a format decision, and it changes the complete text length. The [length guide](/guides/random-token-bytes-vs-characters/) helps calculate the storage field, and the [batch guide](/guides/bulk-random-tokens/) checks the file layout used for import tests.

For reset credentials with expiration and single-use requirements, continue with the [reset-token lifecycle](/guides/password-reset-token-storage/).
