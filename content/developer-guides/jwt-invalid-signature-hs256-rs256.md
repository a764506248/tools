I reproduce an invalid signature JWT error by changing one input at a time: key bytes, algorithm policy or token bytes. A decoder can still display the header and payload after the signature becomes invalid, so readable claims are useful evidence but not a successful verification result. The first decision is whether the issuer uses a shared-secret MAC such as HS256 or an asymmetric signature such as RS256.

## Establish the HS256 baseline

Run the verifier's public HS256 sample. It uses the UTF-8 bytes of the visible test secret and a fixed validation time. Change one character of that secret while keeping at least 32 bytes. The same token now fails its signature check. Restore the original string and it succeeds again.

```text
HS256 settings
algorithm: HS256
secret: demo-secret-for-local-tests-32-bytes
secretEncoding: utf8 (the default)
```

A Base64URL-encoded secret string is a different input from the bytes obtained by decoding it. The workbench supports `secretEncoding: "base64url"` when that is how the issuer's configuration defines the key. I specify the encoding instead of repeatedly trying arbitrary transformations until one result passes.

## Keep RS256 key material separate

RS256 signs with an RSA private key and verifies with the corresponding public key. The public JWKS belongs in the `jwks` settings object, and `algorithm` is set to `RS256`. The workbench rejects private-key parameters in that public box. A JWKS document is not a substitute for an HS256 secret.

The test suite generates an RSA key pair and signs a token with `kid: "new-key"`. Verification succeeds with that pair's public JWK. A set containing only `old-key` fails key selection before the signature is accepted. An eligible but unrelated RSA public key fails the signature itself. Those are distinct diagnoses even if an application's user-facing message combines them.

## Do not negotiate the algorithm from an untrusted header

The token header declares an algorithm, but the verifier must enforce the algorithms permitted by trusted application configuration. The workbench supports an explicit choice among HS256, RS256, ES256 and EdDSA, and rejects `none`. It never treats an RSA public-key document as a shared secret just because an incoming token asks for HMAC.

This separation is central to HS256 vs RS256 verification. It prevents a troubleshooting change from turning a strict signature check into an acceptance rule chosen by the input. Use the same algorithm allowlist in a reproducible test and in the service's documented configuration.

## Preserve the original signed representation

A compact JWS signs the encoded protected header, a dot, and the encoded payload. Pretty-printing the decoded payload and encoding it again can produce different bytes even when its JSON values appear equivalent. Changing whitespace, object order, a claim or kid while retaining the old signature should cause verification to fail.

When comparing systems, copy the original compact test token rather than reconstructing it from a screenshot. Look for truncated segments, copied quotes and a duplicated Bearer prefix. The workbench rejects malformed Base64URL and duplicate header or payload names before attempting acceptance.

## Continue to claim validation

A correct signature does not finish JWT validation. The workbench also requires the expected issuer, audience and expiration, and checks a present nbf claim at the selected time. Its public fixture allows those checks to fail independently. A production service may additionally need revocation and authorization logic.

I record the exact stage that changed after a fix. If the wrong-secret case fails and the correct-secret case passes, that verifies a specific key-byte hypothesis. If the error is still an audience mismatch, changing the signature key was not the relevant repair. Keeping these cases separate makes the resulting guide and bug report reproducible.

[RFC 7518 signature algorithms](https://www.rfc-editor.org/rfc/rfc7518.html) · [RFC 8725 algorithm verification](https://www.rfc-editor.org/rfc/rfc8725.html#section-3.1) · [JOSE implementation](https://github.com/panva/jose)
