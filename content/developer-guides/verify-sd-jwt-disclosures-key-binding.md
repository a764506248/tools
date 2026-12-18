I test an SD-JWT verifier with changed disclosures and wrong holder-binding values, not only with a presentation that succeeds. A decoder can print a modified disclosure as valid JSON even when the issuer never committed to that value. The public fixture makes the verification stages visible without requiring a live credential or a wallet account.

## Run the bound presentation sample

Open SD-JWT Verifier and select the sample. The input contains an RSA-signed issuer JWT, one selected disclosure and an ES256 holder key-binding JWT. Settings contain the trusted issuer public JWKS, expected issuer, fixed Unix validation time, expected nonce and verifier audience.

```json
{
  "algorithm": "RS256",
  "issuer": "https://issuer.example.test",
  "now": 1700000100,
  "requireKeyBinding": true,
  "keyBindingAlgorithm": "ES256",
  "nonce": "demo-nonce",
  "keyBindingAudience": "https://verifier.example.test"
}
```

Keep the sample's `jwks` object as well; the abbreviated settings above show only the policy fields. A successful result reveals Ada's name. Email is not in the presented payload. The output describes the scope and states that holder binding was verified.

## Change a disclosure and expect rejection

A disclosure is an encoded JSON array containing a salt and a claim name/value or array value. I decode the fixture's selected disclosure in the test suite, change its value to Mallory, re-encode that array and leave the issuer token untouched. Verification rejects the presentation.

The hash covers the encoded disclosure representation specified by RFC 9901. Reformatting or reconstructing it is not a safe way to preserve the original commitment. The verifier must reject an unmatched supplied disclosure rather than simply dropping it and reporting success. The regression suite also supplies a duplicate disclosure and expects rejection.

## Validate the holder's proof

The sample's issuer payload contains the holder public key under cnf.jwk. The workbench verifies the key-binding JWT with that key, enforces the configured holder algorithm and checks the expected nonce and audience. It also checks sd_hash against the presented issuer token and disclosures, and limits key-binding age to 300 seconds under the displayed clock and tolerance.

Change the expected nonce to a different value and run again. The result fails. Restore it and change the expected audience; that fails independently. Moving the fixed clock more than 300 seconds after the proof's iat also fails. These are separate hypotheses, so I change one setting per run and preserve the exact error.

## Distinguish an unbound SD-JWT

The workbench defaults to requiring holder binding. A deliberately unbound issuer credential can be checked only when settings explicitly contain `requireKeyBinding: false`. The result then states that key binding was not required by the supplied policy. A presentation that already contains a holder JWT still requires nonce and audience checks; it cannot use that setting to conceal an unchecked proof.

A relying party must decide whether an unbound credential is acceptable before inspecting a particular input. The browser tool's switch is for making that test policy explicit. It is not a recommendation to disable holder binding in a system that requires replay resistance.

## Interpret the successful result narrowly

The implementation verifies the RFC 9901 core structure, issuer signature, supplied disclosure digests and configured claims. It does not retrieve credential status, establish issuer trust chains or enforce every SD-JWT VC deployment profile. Use the relevant issuer and relying-party rules for those checks.

I keep the package version and public fixture with the regression tests. When updating the SD-JWT library, I rerun successful presentation, changed disclosure, duplicate disclosure, absent holder proof, wrong nonce, wrong audience and excessive proof-age cases. That gives a reproducible SD-JWT verifier workflow and makes the boundary of a green result clear.

[RFC 9901 verification and key binding](https://www.rfc-editor.org/rfc/rfc9901.html) · [Identity Common TypeScript](https://github.com/openwallet-foundation-labs/identity-common-ts)
