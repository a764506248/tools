For a password-reset flow, I model the token as a temporary authorization record. Generating a random string is one step in that record's lifecycle. I also need an account association, an expiration time and an atomic operation that consumes the record once.

The browser workbench can illustrate the token's format with a disposable value. The service handling actual resets should create and manage its own records. This walkthrough uses an in-memory SQLite database and synthetic data so the storage and consumption behavior can be reproduced without changing a user account.

## Store a digest of the presented token

I generate a 32-byte Base64URL token and store its SHA-256 digest with an example user ID. The original token is the value that a client would present later. The digest supports lookup without retaining that original value in this example table.

The record also contains an expiration in Unix seconds. I use a fixed clock in the test to make the valid and expired cases repeatable. A deployed service should use its authoritative clock and a documented validity interval.

## Consume the record in one database operation

The `DELETE ... RETURNING` statement below checks expiration and removes the matching record atomically. With a shared database, that operation allows one request to receive the returned row. A second request finds no remaining record.

```js
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(':memory:');
db.exec('CREATE TABLE resets (digest TEXT PRIMARY KEY, user_id TEXT, expires INTEGER)');
const hash = token => createHash('sha256').update(token).digest('hex');
const token = randomBytes(32).toString('base64url');
const now = 2_000_000_000;
db.prepare('INSERT INTO resets VALUES (?, ?, ?)')
  .run(hash(token), 'user_test_01', now + 900);
const consume = db.prepare(
  'DELETE FROM resets WHERE digest = ? AND expires > ? RETURNING user_id');
assert.equal(consume.get(hash(token), now).user_id, 'user_test_01');
assert.equal(consume.get(hash(token), now), undefined);
const expired = randomBytes(32).toString('base64url');
db.prepare('INSERT INTO resets VALUES (?, ?, ?)')
  .run(hash(expired), 'user_test_02', now - 1);
assert.equal(consume.get(hash(expired), now), undefined);
db.close();
console.log('Single-use and expiration checks passed');
```

This test demonstrates database consumption. It does not perform a password change. In an application, the authorized password update and token consumption should commit within the same transaction, so an unsuccessful update can roll back the consumption as well.

## Complete the application transaction

I validate the proposed password and other request fields before attempting the transactional update. Inside the transaction, I consume an eligible record, update the associated account through the application's password-storage routine, and commit both effects together. Any failure should follow the database library's rollback path.

Multiple application workers must use the same authoritative datastore for this guarantee. Separate in-memory tables cannot coordinate requests arriving at different processes. Integration tests should include two attempts against the same shared test record and a forced account-update failure.

## Control delivery and error responses

The reset link should be built from a trusted application origin. I avoid deriving its host from arbitrary request headers. An application also needs an email-delivery policy, request throttling and a consistent response that avoids disclosing account existence through the reset-request form.

URLs containing operational tokens require deliberate logging and referrer handling. After a successful reset, the application can redirect to a clean URL without the presented value. Session invalidation and user notifications should follow the application's account-security policy.

## Compare the generator with the complete workflow

The workbench creates random text in a selected representation. The receiving reset service supplies the account association, storage, expiration and transactional single-use behavior. I test these responsibilities independently, then run an end-to-end synthetic reset in a controlled environment.

The [Node.js guide](/guides/nodejs-random-token/) checks token generation and decoding. The [API-key guide](/guides/api-key-generator-own-application/) shows how a longer-lived credential record differs through ownership, scope and explicit revocation.
