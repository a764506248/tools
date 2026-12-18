JWKS caching improves availability and avoids requesting public keys for every API call. It also means that two application instances can temporarily know about different signing keys. I reproduce that disagreement with two explicit snapshots before deciding whether a cache refresh would help. A process restart that happens to fix an error is a clue, but it does not identify which key or endpoint changed.

## Model the rotation with two key sets

My test issuer signs a token with the identifier `new-key`. Snapshot A contains only `old-key`; snapshot B contains the new public key as well. The token is verified twice against the same issuer, audience and clock. Snapshot A fails key selection. Snapshot B lets the verifier proceed to the signature and claim checks.

```text
12:00  application caches keys: old-key
12:05  issuer publishes: old-key, new-key
12:06  issuer signs a test token using new-key
12:07  instance A still has the 12:00 snapshot → no matching key
12:07  instance B has the 12:05 snapshot → key can be selected
```

Those times form a synthetic timeline, not an issuer's promised rotation schedule. In a real investigation I record the response's caching headers and the application's actual retrieval timestamp. The browser workbench deliberately has no remote JWKS cache: I paste each snapshot so that the difference is visible and repeatable.

## Separate propagation from removal

Two different events can produce an unknown kid. A new signing key may not have reached an application's cache. An older key may also have been removed while tokens signed with it remain in circulation. A refresh can address the first case if the trusted endpoint now publishes the needed key. It cannot recover a key that the issuer no longer provides.

Compare the token's issue and expiration times, the publisher's key-change information and the keys returned by the documented endpoint. Do not assume that every key marked "old" should be removed immediately. The issuer's overlap policy must account for tokens it still intends to accept.

## Keep refreshes bounded

A useful refresh policy has an ordinary cache lifetime, a controlled response to an unfamiliar identifier and a limit on repeated failures. An attacker can submit tokens containing arbitrary kids. Fetching the JWKS for every unknown value turns that input into outbound traffic and can exhaust a provider's rate limit.

I would record the following before changing the production resolver:

- The cache lifetime and any minimum interval between refreshes.
- Whether simultaneous refreshes are combined into one request.
- The behavior when the trusted endpoint is temporarily unavailable.
- The evidence retained for a failed resolution, without logging full tokens.

The workbench does not implement a production network resolver. It verifies against the pasted public set. Use a maintained JWT library's remote resolver and your issuer's guidance for caching, rate limits and failure handling in the service itself.

## Test the resolver's boundary conditions

A successful new-key lookup is only one test. Also verify an unknown identifier, an incorrect issuer environment, a changed signature, and duplicate eligible identifiers. In the automated suite, duplicate matching JWKs fail rather than silently selecting one. A public set with the right kid but unrelated RSA material must still fail cryptographic verification.

I do not change the algorithm allowlist to make a rotation test pass. The expected algorithm belongs to trusted configuration. Key rotation changes which approved public key is selected; it should not let an incoming header select a different verification model.

## Record what actually improved

If replacing snapshot A with B fixes the test, report that the new key became available to the verifier. Confirm which application cache policy produced A before attributing the production fault to caching. If the failure continues with B, follow the invalid-signature or issuer guide instead. This makes the fix explainable and helps prevent an unnecessary global cache flush during the next rotation.

[Auth0 JWKS documentation](https://auth0.com/docs/secure/tokens/json-web-tokens/json-web-key-sets) · [JOSE verification and key resolution](https://github.com/panva/jose) · [RFC 8725 algorithm verification](https://www.rfc-editor.org/rfc/rfc8725.html#section-3.1)
