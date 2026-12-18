An `invalid audience jwt` error can occur even when the token has an intact signature and plenty of time before expiration. The audience answers a different question: which recipient is this token meant for? I isolate that check with a signed public fixture and change the expected audience in settings, leaving the token, key, issuer and clock untouched.

## Make a valid signature fail on aud

Run the JWT verifier's sample. Its payload contains `aud: "demo-api"`, and the settings expect the same value. The verification result includes the validated payload. Now change only the expected audience to `other-api` and run again. The verifier rejects the token at the audience check.

```json
{
  "issuer": "https://issuer.example.test",
  "audience": "other-api",
  "algorithm": "HS256",
  "secret": "demo-secret-for-local-tests-32-bytes",
  "now": 1700000100
}
```

The secret and timestamp are public fixture settings. They are suitable for this demonstration only. The fixed clock makes the experiment repeatable; remove the `now` setting when you want the tool to compare a test token with the current device time.

## Compare identifiers instead of display names

An application dashboard may display a friendly API name while the token contains a URI or another configured resource identifier. Compare the exact expected value with the token's aud claim and the authorization request that obtained it. A production API identifier and a staging identifier may differ by a hostname, path or suffix that is easy to overlook in a screenshot.

I preserve case and punctuation during this comparison. I do not trim trailing slashes from identifiers until the issuer's documentation says that normalization is appropriate. The purpose is to match the issuer's contract, not to make two strings look similar.

A JWT audience can also be an array. A token intended for several recipients may contain the expected audience among multiple values. Use a maintained verifier that implements the relevant matching rules instead of comparing an array object directly with a string.

## Check whether the application selected the wrong token

After a login, a client may hold an ID token for the client application and an access token for a resource server. Sending whichever token is easiest to find in storage can produce an audience mismatch. Decode synthetic copies to inspect their issuer, audience and declared type, then trace where the client obtained each one.

An access token's format depends on the issuer. It may be opaque, in which case a JWT decoder cannot inspect it. An API must follow the issuer's validation or introspection contract rather than assuming every access token is a JWT. The companion access-token-versus-ID-token guide follows that distinction in more detail.

## Fix the request or trusted configuration

When the client requested a token for the wrong resource, correct the token acquisition parameters and obtain a new token. When the server is configured with the wrong expected audience, update that trusted configuration through the normal deployment process. Editing aud inside an existing signed token changes the signed payload and invalidates its signature.

The workbench requires an explicit issuer and audience for JWT verification. It does not automatically accept whatever values the token supplies. That makes the public fixture useful for demonstrating the mismatch without weakening the acceptance check.

## Confirm the whole result

Re-run the original audience, then test the wrong issuer and a wrong secret separately. The automated suite rejects each mismatch independently. A green result for the correct fixture means the specified signature and claims checks passed under the displayed settings. Permissions, revocation and endpoint-specific authorization still belong in the application.

For a useful bug report I include the expected resource identifier, the relevant aud value and the issuer environment, using test values where possible. I also record which token acquisition flow produced the input. These details often resolve a JWT audience invalid error more directly than changing token lifetime.

[RFC 7519 audience claim](https://www.rfc-editor.org/rfc/rfc7519.html#section-4.1.3) · [Auth0 token validation](https://auth0.com/docs/secure/tokens/json-web-tokens/validate-json-web-tokens)
