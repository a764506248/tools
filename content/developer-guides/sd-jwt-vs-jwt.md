An SD-JWT presentation is more than a JWT with unusual punctuation. It combines an issuer-signed JWT with selected disclosures, and it can include a holder-signed key-binding JWT. I compare these pieces with the public workbench fixture before trying to interpret the disclosed payload. A conventional three-part JWT decoder can inspect the issuer component, but that alone cannot validate the presentation.

## Identify the serialization

A compact signed JWT uses three dot-separated segments. RFC 9901 SD-JWT uses tildes to separate that issuer JWT from disclosures and, when present, a key-binding JWT. A presentation without key binding ends with a tilde. A presentation with key binding has the holder JWT in the final component.

```text
JWT
header.payload.signature

SD-JWT without key binding
issuer-jwt~disclosure-1~disclosure-2~

SD-JWT with key binding
issuer-jwt~disclosure-1~holder-key-binding-jwt
```

These are shape examples, not valid signatures. Five dot-separated parts instead suggest compact JWE, an encrypted-token workflow covered by the existing JWE guide. Counting separators helps select a parser; verification still needs the format's rules.

## Compare hidden and disclosed claims

The public SD-JWT fixture issues name and email as selectively disclosable values. Its presentation reveals name and omits email. Running SD-JWT Verifier produces a verified disclosed payload containing `name: "Ada"` while email is absent. The test suite checks that exact result.

Omitting a disclosure does not mean the issuer omitted the claim from the original credential. The issuer JWT can contain commitments to claims that the holder does not reveal. A verifier should distinguish an undisclosed claim from a disclosed null value, and apply its required-claim policy to the information it actually needs.

I do not manually merge every decoded disclosure into an object and call it verified. The encoded disclosure must match an authorized digest in the issuer-signed structure. That relationship is part of SD-JWT validation.

## See what holder binding adds

The fixture binds the presentation to a public holder key in cnf.jwk, an expected verifier audience and a nonce. Its key-binding JWT also commits to the presented SD-JWT through sd_hash. The workbench requires the expected nonce and key-binding audience when checking a bound presentation.

Changing the expected nonce or audience makes the public test fail. Changing a disclosure without reissuing the credential also fails. A repeated disclosure is rejected. These negative tests matter because successful JSON decoding would otherwise display plausible values even after the input was changed.

## Keep core verification and credential policy explicit

This workbench uses the maintained `@sd-jwt/core` package for RFC 9901 processing and JOSE for signature verification. It accepts pasted trusted issuer keys, supports selected asymmetric algorithms and checks configured issuer and time constraints. Holder binding is checked when required by the supplied policy, and a bound presentation cannot silently skip it.

The tool does not establish a credential issuer's real-world trustworthiness, retrieve revocation status or validate every SD-JWT VC profile. Those are additional layers. A standards-compliant core presentation and an acceptable credential for a particular relying party are separate decisions.

## Choose the right debugging path

Use JWT Decoder to read an ordinary signed token's header and payload. Use SD-JWT Verifier when the input contains RFC 9901 disclosures and you have the expected issuer policy. For encrypted JWE, use the issuer's decryption workflow instead of deleting segments until a JWT parser accepts the input.

For an SD-JWT vs JWT support note, I record serialization, required disclosures, expected holder-binding values and the precise validation scope. That provides enough context to reproduce a failure without asserting that a decoded credential is automatically acceptable in a wallet or identity system.

[RFC 9901](https://www.rfc-editor.org/rfc/rfc9901.html) · [Maintained SD-JWT implementation](https://github.com/openwallet-foundation-labs/identity-common-ts)
