When I investigate a login that succeeds while an API call returns 401, I trace the token's intended recipient before looking for a signature bug. A client can complete authentication and then send the wrong kind of token to an API. Both values may be signed, readable JWTs, so a decoder screenshot alone cannot settle whether the resource server should accept either one.

## Follow the two recipients

An ID token carries information about authentication to the client that requested it. Its audience identifies that client. An access token authorizes access to a resource according to the authorization server's contract. The resource server validates it for its own expected audience and then applies its authorization rules.

```text
Synthetic client identifier: web-client
Synthetic resource identifier: demo-api

ID-token-style example: aud = web-client
API-token-style example: aud = demo-api
API verifier settings: audience = demo-api
```

This sketch explains recipients; it is not a complete OpenID Connect validation recipe. A real ID token may need nonce, authorized-party and other flow-specific checks. A real access token may be opaque rather than JWT-encoded.

## Use the audience mismatch fixture

Run JWT Signature & Claims Verifier with its public sample. The signed payload and settings both name `demo-api`. Then set the expected audience to `web-client`. The signature bytes have not changed, but the check fails because the recipient no longer matches.

That experiment demonstrates the separation between authenticity and intended use. A signed value can come from the expected issuer and still have been issued for another recipient. It also explains why simply decoding the token successfully does not resolve an API rejection.

I read aud and iss in JWT Decoder for inspection, then use the verifier with independently supplied expectations. I do not copy the input token's values into settings and treat the resulting success as proof that an application should accept the token.

## Inspect the acquisition flow

Look at the login SDK's documented response fields and the API request's Authorization header. Record which field the client selected and which resource or scope it requested. Check staging and production settings separately. A similar-looking client ID and API identifier can be swapped accidentally during configuration.

If the issuer returns an opaque access token, follow its resource-server validation or introspection instructions. Splitting an opaque string on dots or trying to reinterpret it as Base64URL is not a reliable way to learn its permissions. The token's external appearance does not define its contract.

## Apply authorization after validation

A valid access token does not automatically authorize every API operation. A service may require particular scopes, tenant membership, account state or resource ownership. Those decisions occur after the signature, issuer, audience and applicable time checks. The local workbench reports its validation scope so that a successful test is not confused with an application permission decision.

An ID token should be handled according to the client's authentication flow. Using it as an API bearer token because it contains a helpful email or role claim can bypass the intended separation between client and resource. Configure the SDK to obtain the appropriate API token instead of renaming fields in a signed payload.

## Capture a reproducible failure

For a support case, keep the API's expected resource identifier, the token acquisition parameters, the relevant redacted claims and the exact server error. Record whether the issuer promises a JWT access token and which library performs validation. Use synthetic values in shared screenshots.

The useful fix is the one that restores the correct issuance and validation contract. After it, verify that the correct audience succeeds and a token for the client still fails at the API boundary. That negative test helps prevent the same confusion from reappearing when the next login flow is added.

[OpenID Connect Core ID token](https://openid.net/specs/openid-connect-core-1_0.html#IDToken) · [RFC 9068 JWT access-token profile](https://www.rfc-editor.org/rfc/rfc9068.html)
