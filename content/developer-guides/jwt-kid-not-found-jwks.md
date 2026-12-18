A readable JWT can fail before a verifier attempts its signature. When I reproduce a `jwt kid not found` error, I first ask which public key the verifier selected. Changing the secret or extending expiration at this stage can hide the real fault. The useful evidence is the original protected header, the trusted issuer configuration and the exact key set available to the failing process.

## Reproduce key selection before changing production settings

Open JWT Signature & Claims Verifier and run its public sample. The default sample uses HS256 to demonstrate a complete successful verification. For the JWKS case, use a token signed with RS256 and paste its matching public JWKS into settings. Set `algorithm` to `RS256` and supply the issuer and audience your test token was created for. Public keys are sufficient for verification.

I exercise the missing-key case in the automated test by generating an RSA pair, signing a token with `kid: "new-key"`, and verifying against the public JWK. That succeeds. I then change only the JWK identifier to `old-key`. Verification fails with a key-selection error. Restoring the original identifier succeeds again. The token and its signature bytes stay identical throughout the experiment.

```json
{
  "algorithm": "RS256",
  "issuer": "https://issuer.example.test",
  "audience": "demo-api",
  "jwks": {"keys": [{"kty": "RSA", "kid": "new-key", "n": "PASTE_REAL_PUBLIC_MODULUS", "e": "AQAB"}]}
}
```

This is a configuration outline. The modulus placeholder is deliberately incomplete; use the public key belonging to your signed test token. It is not a working key set by itself.

## Read the error at the correct stage

Libraries use different messages, including `no matching key found in jwks` and `Unable to find a signing key that matches`. Both can describe a failure to resolve an eligible public key. They do not establish that the signature has been mathematically checked and rejected.

| Observation | What I investigate next |
|---|---|
| No JWK has the token's kid | Wrong endpoint, wrong tenant, or an older cached set |
| The identifier matches but verification fails | Different key material, algorithm policy, or changed token bytes |
| Several eligible keys share the identifier | Ambiguous publisher data and the verifier's selection rules |
| Signature passes but audience fails | Which resource the token was issued for |

The workbench rejects private JWK material in the JWKS box. It also rejects an ambiguous matching key set instead of choosing a key at random. The associated test covers both conditions.

## Check the trusted endpoint and the actual cache

Read `iss` as a diagnostic clue, then compare it with the issuer configured in the application. Obtain the JWKS address from that issuer's documented configuration. A URL inside an unverified token does not establish a trusted endpoint. This workbench uses pasted keys and never follows token-supplied `jku` or `x5u` addresses.

Capture the key identifiers from the failing instance's cache and from a freshly retrieved trusted endpoint. If the new key exists remotely but not in the cache, continue with the cache-rotation guide. If both sets lack it, investigate the issuer environment and token origin. Avoid renaming the token's kid: that header is part of the signed input, so editing it creates a different signature problem.

## Define a successful result

A successful workbench result covers the supplied key, expected issuer, expected audience, expiration and any present not-before claim at the displayed validation time. Revocation, tenant permissions and application authorization still require their own checks. Keep the public fixture separate from live credentials when sharing a report.

For a useful incident record I keep the library version, exact error code, token acquisition time, cache retrieval time and the trusted endpoint. I omit the full live token from shared logs. That evidence lets another developer distinguish a selection failure from a signature failure and reproduce the change that resolved it.

[JOSE local JWKS verification](https://github.com/panva/jose) · [RFC 7517 key identifiers](https://www.rfc-editor.org/rfc/rfc7517.html#section-4.5) · [Auth0's signing-key guidance](https://auth0.com/docs/secure/tokens/json-web-tokens/json-web-key-sets)
