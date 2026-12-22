// English-only articles. Existing translated short guides keep their original URLs.
const rfc = "https://www.rfc-editor.org/rfc/rfc7519.html";
const security = "https://www.rfc-editor.org/rfc/rfc8725.html";
const pyjwt =
  "https://pyjwt.readthedocs.io/en/stable/usage.html#reading-the-claimset-without-validation";
const section = (heading, paragraphs, code) => ({ heading, paragraphs, code });
export const jwtGuides = [
  {
    slug: "can-a-jwt-be-decoded",
    updated: "2026-12-22",
    existing: true,
    title: "Decode a JWT Without a Secret or Public Key",
    description:
      "Read a signed JWT header and payload without a secret. Try a local example and learn what decoding can tell you about an unfamiliar token.",
    terms: [
      "can the jwt token decoded",
      "can a jwt token be decoded",
      "decode jwt without secret",
      "jwt decoder without secret key",
      "can jwt be decoded without public key",
    ],
    companion: "base64url",
    related: ["jwt-decode-vs-verify", "jwt-header-payload-claims"],
    lead: "You have a token from a test login and need to inspect the account identifier. The issuer has not given you a signing secret. For a conventional three-part signed JWT, a local JWT decoder can still read the header and payload. Start with the synthetic token below. Its final segment is a placeholder, so it will never establish a valid session.",
    sections: [
      section("Can a JWT token be decoded in a browser?", [
        "A conventional signed JWT exposes its header and payload as Base64URL-encoded JSON. Load the public fixture in this decoder and compare sub with the displayed JSON. The signature remains a separate segment. Inspecting those fields requires no signing secret. The tool reports its verification status beside the result. Invalid or out-of-range date claims appear as warnings while the header and payload remain available for inspection.",
        "An encrypted compact JWE has five segments and needs an authorized decryption workflow. If a token cannot be read, first check its segment count and whether copying introduced spaces or removed characters. Use a synthetic fixture when sharing an example in a support thread.",
      ]),
      section(
        "Read the sample without supplying a key",
        [
          "Open the example in JWT Decoder. In the payload, find `sub` with the value `demo-42` and `name` with the value `Zoë 上海`. Both were present in the input before you opened the tool. Change either field in a separately encoded test token and the decoder will display the changed text too.",
          "That experiment explains the limitation of reading claims. A value such as `role` or `sub` in the output is a statement made by the token, and the tool has not established who made it. The output explicitly says `Signature not verified`.",
        ],
        "header → algorithm declaration\npayload.sub → demo-42\npayload.name → Zoë 上海\nsignature → demo placeholder",
      ),
      section("Choose the next step for your task", [
        "For a support ticket about a missing name or an unexpected account ID, compare a synthetic reproduction against the issuer’s documented claim names. If the problem is an expired login, follow the expiration guide and compare UTC timestamps. If your application is about to accept a request, use a JWT verification library in that application.",
        "A five-part compact token follows the encrypted JWE format and needs a different workflow. Counting segments is useful for choosing a tool, but the count alone does not prove that a token is well formed.",
      ]),
      section("Keep the example separate from a live credential", [
        "Use the built-in sample when sharing screenshots. This decoder handles pasted tokens in the browser, and the sample button only loads the public fixture. A screenshot or copied output can still reveal the contents you displayed. Replace a real subject, email address or tenant ID with test data when reproducing an issue.",
      ]),
      section("Compare inspection with a signed verification fixture", [
        "I keep two different public fixtures for this comparison. The decoder example uses a demonstration signature, which is enough to inspect its Base64URL header and UTF-8 payload. The verifier has a separately signed synthetic token and an explicit key, issuer, audience and clock policy. A successful inspection of the first fixture is expected even though it cannot prove a signature.",
        "When I reproduce the boundary, I first read the original claims, then change the verifier’s expected audience while retaining its signed token. The verification fails without changing the displayed claim values. This gives the phrase `decode jwt without secret` a precise scope: reading a representation requires no signing secret, while accepting a request requires the application’s trusted verification policy.",
        "For a shared report I retain the original compact test token, the tool operation, expected claims and the exact observed result. I do not reconstruct signed input by pretty-printing the payload. JSON formatting can change the encoded bytes, so a re-encoded payload with the old signature is a different test case.",
      ]),
    ],
    sources: [
      ["RFC 7519 · JWT representation", rfc + "#section-3"],
      [
        "JWT validation guidance",
        "https://auth0.com/docs/secure/tokens/json-web-tokens/validate-json-web-tokens",
      ],
    ],
  },
  {
    slug: "read-jwt-expiration",
    updated: "2026-12-18",
    existing: true,
    title: "Check JWT Expiration and Convert exp to a UTC Date",
    description:
      "Convert JWT exp to a UTC date, compare seconds with milliseconds and inspect iat and nbf using a reproducible expired-token example.",
    terms: [
      "jwt exp to date",
      "jwt decoder expiration time",
      "check jwt expiration date",
      "jwt iat nbf exp explained",
    ],
    companion: "jwt-expiry-checker",
    related: ["jwt-header-payload-claims", "jwt-decode-vs-verify"],
    lead: "An API returns 401 and the payload contains an exp value with ten digits. Before changing the client, turn that number into a UTC date. The sample uses fixed timestamps so its result is reproducible. It was issued on 14 November 2023 and expires an hour later. Its expiration status should therefore be true when opened today.",
    sections: [
      section(
        "Convert seconds only once",
        [
          "Find `exp` in the decoded payload and compare it with `UTC.exp`. The example contains `1700003600`, which corresponds to `2023-11-14T23:13:20.000Z`. JavaScript Date expects milliseconds. Multiplying the token value by 1000 gives the matching Date input.",
          "Try constructing a Date with the original number. You get a date near January 1970, which is a useful clue that seconds were mistaken for milliseconds. Conversely, multiplying a millisecond timestamp again produces a date far outside the intended range. Keep the original claim visible while investigating.",
        ],
        "exp = 1700003600\nnew Date(1700003600 * 1000).toISOString()\n// 2023-11-14T23:13:20.000Z\niat = 1700000000\nexp - iat = 3600 seconds",
      ),
      section("Compare issue, start and expiration times", [
        "The sample has matching `iat` and `nbf` values. The first names its issue time, and the second sets an earliest acceptance time. An application can encounter a token that is still before its start time even when its expiration is later. Inspect all available dates when checking a test environment with inconsistent clocks.",
        "This tool compares exp with your device clock. Missing exp is displayed as missing. It does not infer a deadline from iat or decide whether an issuer is required to supply exp. Non-numeric claims should be corrected at the issuer rather than guessed from formatted date strings.",
      ]),
      section("A remaining lifetime does not settle a 401", [
        "If the dates look right, compare the intended issuer and audience with your application configuration. A server can also reject a revoked session or a bad signature. Record the UTC comparison in the bug report, then inspect the server’s validation result. Do not change expiration checks merely to make a failing test token pass.",
      ]),
      section("Replay a boundary instead of trusting a countdown", [
        "I write down the exp value and the clock used by the verifier before deciding whether the token should be accepted. A browser countdown describes that browser’s calculation. A service can have another clock or an explicit tolerance, so I compare the server’s UTC timestamp at the failing request as well.",
        "With a fixed signed test token, I move only the verifier’s now setting across exp and then across nbf. The first change tests expiration and the second tests the earliest acceptance time. A small explicitly configured tolerance changes the boundary; it does not refresh the token or correct an audience mismatch. This is why I keep time, key and recipient tests independent.",
        "For a useful regression record I preserve a just-before and a just-after case, the selected tolerance and the exact error. I also test an absent or incorrectly typed claim according to the issuer contract. Iat is not a universal replacement for an expiration rule, and a date that looks plausible in local time should still be compared in UTC.",
      ]),
    ],
    sources: [
      ["RFC 7519 · Registered claim names", rfc + "#section-4.1"],
      [
        "JavaScript Date",
        "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date",
      ],
    ],
  },
  {
    slug: "decode-jwt-javascript",
    title: "Decode a JWT in JavaScript with UTF-8 Support",
    description:
      "Build a JavaScript JWT decoder that reads UTF-8 claims. Handle Base64URL, Bearer prefixes and malformed input with a browser-side example.",
    terms: [
      "jwtdecoder javascript",
      "decode jwt javascript without library",
      "jwt decoder unicode",
      "decode jwt payload javascript",
    ],
    companion: "base64url",
    related: ["jwt-decoder-invalid-token", "decode-jwt-python"],
    lead: "A JWT decoder works for an ASCII name but displays broken characters for a customer in Shanghai. The problem can be in the text conversion between Base64 decoding and JSON parsing. Use the same synthetic token in this page and the browser tool. Its name contains both an accented letter and Chinese characters, which makes an encoding mistake visible.",
    sections: [
      section(
        "Convert Base64URL into bytes, then UTF-8 text",
        [
          "The function below selects the payload of a three-part token. It accepts an optional Bearer prefix and rejects characters outside the unpadded Base64URL alphabet before decoding. The final segment is deliberately ignored here because this function only reads the payload.",
          "Run the function with the sample token. Its name should be exactly `Zoë 上海`. Calling JSON.parse directly on the binary string returned by atob can produce the wrong characters even when the result remains valid JSON. TextDecoder handles the byte-to-text boundary explicitly.",
        ],
        `function decodeJwtPayload(value) {
  const parts = value.trim().replace(/^Bearer\\s+/i, '').split('.');
  if (parts.length !== 3) throw new Error('Expected three JWT parts');
  const encoded = parts[1];
  if (!/^[A-Za-z0-9_-]+$/.test(encoded) || encoded.length % 4 === 1)
    throw new Error('Invalid Base64URL payload');
  const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/')
    .padEnd(Math.ceil(encoded.length / 4) * 4, '=');
  const bytes = Uint8Array.from(atob(base64), ch => ch.charCodeAt(0));
  const result = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes));
  if (!result || Array.isArray(result) || typeof result !== 'object')
    throw new Error('Expected a JSON object');
  return result;
}`,
      ),
      section("Test failure cases before reusing the snippet", [
        "Try a missing segment, an embedded space and a payload containing only a JSON string. Each should fail instead of yielding a plausible claims object. A payload can pass Base64 decoding and still fail UTF-8 or JSON parsing, so keep the original exception while debugging.",
        "JSON.parse uses JavaScript numbers. Represent large identifiers as strings if the issuer controls their format, and compare large numeric literals with the original source when precision matters.",
      ]),
      section("Keep payload inspection out of authorization decisions", [
        "This function does not check the signature, expiration, issuer or audience. Use it to reproduce a display problem with test data. For request acceptance, use your application’s JWT library and trusted verification configuration. The token’s algorithm field must not supply that configuration.",
      ]),
    ],
    sources: [
      [
        "MDN · atob",
        "https://developer.mozilla.org/en-US/docs/Web/API/Window/atob",
      ],
      [
        "MDN · TextDecoder",
        "https://developer.mozilla.org/en-US/docs/Web/API/TextDecoder",
      ],
      ["JWT best practices", security + "#section-3.1"],
    ],
  },
  {
    slug: "decode-jwt-python",
    updated: "2026-12-18",
    title: "Decode a JWT in Python Without Verifying the Signature",
    description:
      "Inspect a test JWT with PyJWT, compare the payload with an online decoder and understand the limits of disabling signature verification.",
    terms: [
      "jwtdecoder python",
      "decode jwt python without verification",
      "pyjwt decode without secret",
      "python jwt get unverified header",
    ],
    companion: "jwt-expiry-checker",
    related: ["decode-jwt-javascript", "jwt-decode-vs-verify"],
    lead: "A Python service and a browser tool seem to disagree about the claims in a test token. Inspect the same input in both environments before debugging your key configuration. PyJWT provides an explicit way to read claims without verifying a signature. Use that option in an isolated inspection script, with the public sample rather than a live access token.",
    sections: [
      section(
        "Read a token from standard input",
        [
          "Install the PyJWT package in your project environment and save the code below as inspect_jwt.py. Run it, paste the sample when prompted, and inspect the printed header and payload. Import jwt refers to the PyJWT package used in this example.",
          "The script prints the same demo subject and Unicode name as the online decoder. If the results differ, compare the exact input, including accidental quotes or missing segments. The dummy signature is intentional and cannot pass a real signature check.",
        ],
        `# Dependency: PyJWT
import json
import jwt

token = input('Paste a test JWT: ').strip()
if token.lower().startswith('bearer '):
    token = token[7:].strip()
header = jwt.get_unverified_header(token)
payload = jwt.decode(token, options={'verify_signature': False})
print(json.dumps({'header': header, 'payload': payload},
                 ensure_ascii=False, indent=2))`,
      ),
      section("Understand the inspection option", [
        "With verify_signature disabled, this decode call reads the claimset without establishing authenticity. It also does not provide the normal expiration validation that a verified decode would perform by default. The expired sample is useful here because it lets you inspect data that a correctly configured verified decode may reject.",
        "If you want to compare exp manually, use a UTC conversion and record your machine’s clock. Do not turn a successful inspection into a statement that the token is accepted by the service.",
      ]),
      section("Return to a verified decode in application code", [
        "Use PyJWT’s verified decode with a trusted key and configured algorithms when implementing authentication. Configure the intended audience and issuer for that application as well. Keep this inspection script outside the request-handling path so its options cannot silently become the service’s validation policy.",
        "For an issue report, copy only a synthetic example and its observed output. A token entered through a terminal can remain visible in terminal history or screen recordings even when it was not included in the shell command.",
      ]),
      section("Keep an unverified Python inspection reproducible", [
        "I compare the Python output with the same public fixture used in the browser, including its Unicode name and fixed timestamps. I record which package provides the jwt import and its version. A similarly named package or a different options object can make two short examples appear equivalent while they perform different checks.",
        "The `pyjwt decode without secret` workflow deliberately opts out of establishing a signature. Keep that option in an inspection script instead of copying it into the request-acceptance path. To investigate an actual rejection, obtain the verifier’s error code and supply its expected issuer, audience, algorithm and trusted key in a separate verified test.",
        "The browser’s new verification workbench can reproduce wrong-audience, wrong-issuer and temporal failures with a signed synthetic sample. Its displayed fixed clock is part of the reproduction. The Python integration still needs to run its own library and environment tests; a matching decoded dictionary does not establish that both systems validated the same policy.",
      ]),
    ],
    sources: [
      ["PyJWT · Reading without validation", pyjwt],
      [
        "PyJWT · API reference",
        "https://pyjwt.readthedocs.io/en/stable/api.html",
      ],
    ],
  },
  {
    slug: "jwt-decoder-invalid-token",
    title: "JWT Decoder Errors – Invalid Token, Base64URL and JSON",
    description:
      "Troubleshoot JWT decoder errors by checking token segments, Bearer prefixes, Base64URL characters and whether the payload is a JSON object.",
    terms: [
      "jwt decoder invalid token",
      "jwt decoder invalid base64",
      "jwt malformed token decode",
      "jwt decoder unexpected token",
    ],
    companion: "base64url",
    related: ["decode-jwt-javascript", "jwt-jwe-five-parts"],
    lead: "A pasted value produces header.payload.signature or Base64URL instead of readable claims. Work through the input in stages. Each stage answers a different question, so changing signing keys before identifying the parsing failure adds noise. Start with the working sample and introduce one change at a time to reproduce the failure you see.",
    sections: [
      section(
        "Check the wrapper and number of segments",
        [
          "The tool accepts a leading Bearer prefix. It does not accept an entire Authorization header line, JSON quotes around a token, or a copied log message. Select just the token or Bearer followed by the token. An opaque session identifier may be a perfectly useful credential for another service while remaining unreadable by a JWT decoder.",
          "A conventional compact signed token has three segments. A five-segment candidate belongs in the JWE investigation. A value with two segments may be truncated, and repeatedly adding dots or guessing missing characters will not recover its original content.",
        ],
        "Accepted wrapper\nBearer <header>.<payload>.<signature>\n\nRemove the field label before pasting\nAuthorization: Bearer <token>",
      ),
      section("Inspect encoding and JSON separately", [
        "Open Base64URL Converter, select Decode, and paste only the payload segment. If that fails, check for whitespace, line wrapping or an unsupported character. A URL query string may contain a percent-encoded token. Compare it with the original producer value before decoding transport escapes.",
        "If the conversion returns text, examine whether the text is a JSON object. A readable word, quoted string or array does not meet this decoder’s payload requirements. Test a minimal object first and then reproduce the larger response.",
      ]),
      section("Find the first stage that fails", [
        "Keep a small checklist in the bug report with segment count, Base64URL decoding and JSON-object parsing. Replace the contents with a synthetic reproduction. Include the failing stage and the exact tool message so another developer can reproduce the same boundary.",
        "Successful parsing still leaves signature verification to the receiving application. An invalid-signature error from that application is a separate result from malformed input. Use the decode-versus-verify guide when the payload reads correctly but the API rejects the request.",
      ]),
    ],
    sources: [
      [
        "Node.js · Base64URL encoding",
        "https://nodejs.org/api/buffer.html#buffers-and-character-encodings",
      ],
      [
        "RFC 6750 · Authorization request header",
        "https://www.rfc-editor.org/rfc/rfc6750.html#section-2.1",
      ],
      [
        "MDN · JSON.parse",
        "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse",
      ],
    ],
  },
  {
    slug: "jwt-decode-vs-verify",
    updated: "2026-12-18",
    title: "JWT Decode vs Verify – Why a Readable Token Can Fail",
    description:
      "Learn why a JWT decoder can read a token that fails signature verification. Follow a test case from payload inspection to application checks.",
    terms: [
      "jwt decode vs verify",
      "jwt decoder signature not verified",
      "jwt decoder invalid signature",
      "jwt decoded but unauthorized",
    ],
    companion: "jwt-expiry-checker",
    related: [
      "can-a-jwt-be-decoded",
      "read-jwt-expiration",
      "jwt-header-payload-claims",
    ],
    lead: "The JWT decoder shows a subject and an administrator-looking role, yet your API returns 401. A readable payload is only one stage in investigating that response. This tool deliberately reports Signature not verified. To see why that matters, use the public sample, which decodes successfully even though its demo signature is only a placeholder.",
    sections: [
      section(
        "Reproduce a token that reads but cannot authenticate",
        [
          "Open the sample and note the algorithm label and subject. The tool can display them because it reads the first two segments. It has not used an issuer key to prove the connection between those contents and a trusted signer. Editing a decoded role changes a local inspection result without issuing a new credential.",
          "In your development service, use your configured JWT verification library on the same dummy fixture. Expect rejection. That is the useful result of this experiment, because it shows why the output of a local decoder must not decide access.",
        ],
        "Local inspection\nheader and payload readable\nnotice = Signature not verified\n\nApplication decision\ntrusted signature verification required\nissuer, audience and time policy also apply",
      ),
      section("Check the verifier configuration at its source", [
        "Record the algorithm your application is configured to accept and where it obtains its trusted verification key. Compare those with the issuer’s documentation. The token header can help investigate a mismatch, but it must not be allowed to choose an arbitrary accepted algorithm or key source.",
        "After a signature succeeds, an application still needs to apply its claim-validation rules. An audience mismatch, incorrect issuer or expired token can each produce a rejection. Inspect the verifier’s specific error before replacing keys or relaxing checks.",
      ]),
      section("Write a useful failure report", [
        "Describe which stage rejected the request and which environment produced it. Include a synthetic reproduction, the expected issuer and audience, the relevant UTC comparison and the library error name. A screenshot showing readable JSON alone cannot identify why an API rejected a token.",
        "binorytools currently decodes the header and payload and compares numeric timestamps. It does not verify HS256 or RS256 signatures. Use your application’s verification workflow to establish whether the token can be accepted.",
      ]),
      section(
        "Exercise a verification failure without changing decoded claims",
        [
          "I use the signature-and-claims verifier’s public sample to make this distinction observable. It contains a real synthetic HS256 signature and trusted settings for a test issuer and audience. Running the unchanged sample succeeds. Changing only the expected audience fails, while the original header and payload remain readable in the decoder.",
          "I then restore the audience and change the test secret. This tests signature failure independently. For an RSA-signed fixture I distinguish a missing kid in the supplied JWKS from an eligible but unrelated public key. The first prevents selection; the second allows a cryptographic attempt that should fail. A generic application message may conceal that difference, so record the library error as well.",
          "The workbench reports the scope of its successful result and the UTC validation clock. Application authorization, token revocation and account state remain service-specific checks. In a report I name the operation actually performed—inspection, signature validation or claim-policy validation—so a screenshot of readable JSON cannot substitute for an acceptance test.",
        ],
      ),
    ],
    sources: [
      [
        "RFC 8725 · Algorithm and cryptographic validation",
        security + "#section-3",
      ],
      [
        "Auth0 · Validate JWTs",
        "https://auth0.com/docs/secure/tokens/json-web-tokens/validate-json-web-tokens",
      ],
      [
        "jose · JWT verification",
        "https://github.com/panva/jose#json-web-tokens-jwt",
      ],
    ],
  },
  {
    slug: "jwt-header-payload-claims",
    title: "Read JWT Header and Payload Claims in a Decoder",
    description:
      "Inspect alg, kid, sub, iss, aud and scope in a JWT decoder. Use a worked payload to track an audience mismatch without assuming the claims are trusted.",
    terms: [
      "jwt decoder header payload",
      "jwt claims explained",
      "jwt aud iss sub meaning",
      "jwt kid header explained",
      "jwt decoder scope claim",
    ],
    companion: "json-viewer",
    related: ["jwt-decode-vs-verify", "read-jwt-expiration"],
    lead: "A test login succeeds in one service and fails in another. Before changing the subject identifier, inspect which service the token names as its audience. A JWT decoder separates header declarations from payload claims so you can compare the supplied values with your environment. The following small response is an inspection exercise, not a credential for either service.",
    sections: [
      section(
        "Separate header declarations from application data",
        [
          "The header commonly includes an algorithm label. A kid value, when present, identifies a candidate key to the receiver. It does not carry a trust decision of its own. The receiver decides which issuer and key sources it trusts.",
          "In the payload, sub identifies the subject, iss names the issuer and aud identifies the intended recipient or recipients. Application-specific fields can appear alongside these registered names. The worked JSON below includes an inventory audience and a read scope. Those names are intentional so you can compare a token produced for one application with another application’s expected values.",
        ],
        '{\n  "iss": "https://issuer.example.test/",\n  "sub": "demo-42",\n  "aud": "inventory-api",\n  "scope": "inventory:read",\n  "tenant": "sandbox"\n}',
      ),
      section("Trace an audience mismatch", [
        "Suppose your test request goes to reports-api. The aud value in this example still names inventory-api. A successful decode makes that discrepancy visible, but changing the JSON in the viewer will not make the token acceptable to the report service.",
        "Compare the token request and receiving API configuration. Ask the issuer for the token intended for that API. Depending on the issuer, audience values and scope formats can differ, so use its documented contract instead of inferring access from a familiar-looking string.",
      ]),
      section("Use the viewer for a larger claimset", [
        "Copy a synthetic decoded payload into JSON Viewer to expand nested objects, search field names and copy paths. A permissions array, for example, is easier to inspect one element at a time. Keep any top-level scope string distinct from a custom nested roles list.",
        "A missing custom claim is a useful debugging observation, while a present claim still needs the service’s verification and authorization rules. Note whether a field is absent, empty or the wrong JSON type when preparing an issue. Those three cases can send a client down different code paths.",
      ]),
    ],
    sources: [
      [
        "Auth0 · JWT claims",
        "https://auth0.com/docs/secure/tokens/json-web-tokens/json-web-token-claims",
      ],
      [
        "jose · Protected header decoding",
        "https://github.com/panva/jose/blob/main/docs/util/decode_protected_header/functions/decodeProtectedHeader.md",
      ],
    ],
  },
  {
    slug: "jwt-jwe-five-parts",
    title: "Why a JWT Has Five Parts – Recognizing Compact JWE",
    description:
      "Recognize a five-part compact JWE, inspect its protected header and learn why a three-part JWT decoder cannot display an encrypted payload.",
    terms: [
      "jwt five parts",
      "jwt decoder jwe",
      "jwt token has 5 parts",
      "cannot decode encrypted jwt",
    ],
    companion: "base64url",
    related: ["jwt-decoder-invalid-token", "can-a-jwt-be-decoded"],
    lead: "Your issuer returns a token with four dots, and the JWT decoder asks for header.payload.signature. First count the segments without changing the token. A five-part compact value may be a JWE, which stores encrypted content. The built-in three-part sample confirms that the decoder is working, while the five-part value needs an encryption-aware workflow.",
    sections: [
      section(
        "Count parts without discarding empty segments",
        [
          "Use split on the dot character and keep empty entries. In some valid compact JWE configurations the encrypted-key segment is empty. Filtering out empty strings changes the segment count and can make a five-part value appear to have four parts.",
          "The structure shown below is a diagram rather than a working encrypted token. The header contains algorithm metadata, but the content is encrypted. Removing the second or fourth segment to force the value into a three-part tool cannot recover the payload.",
        ],
        'protected-header.encrypted-key.iv.ciphertext.authentication-tag\n\n// Preserve empty entries while counting\nconst parts = token.trim().split(".");\nconsole.log(parts.length);',
      ),
      section("Inspect metadata before choosing a library", [
        "A Base64URL converter can help you read the protected header of a conventional compact JWE. Look for alg and enc, then compare them with the issuer’s encryption documentation. This gives you a direction for the investigation without claiming that the metadata has been authenticated.",
        "To obtain the payload, the intended recipient needs the appropriate decryption key and a JWE-capable implementation. An issuer may encrypt signed content, so successfully decrypting a message can also reveal another token that needs its own validation.",
      ]),
      section("Document what the current tool supports", [
        "binorytools JWT Decoder handles three-part tokens with JSON header and payload objects. It does not decrypt JWE. If your workflow requires JWE, use the recipient application’s supported library, such as the compact decryption utilities documented by jose, with trusted key configuration.",
        "For a support report, record the segment count and expected format from the issuer’s integration instructions. A count is only a diagnostic clue. Confirming that the message is a valid JWE requires processing it according to the format and cryptographic checks.",
      ]),
    ],
    sources: [
      [
        "RFC 7516 · Compact serialization",
        "https://www.rfc-editor.org/rfc/rfc7516.html#section-3.1",
      ],
      [
        "jose · Encryption and decryption",
        "https://github.com/panva/jose#json-web-encryption-jwe",
      ],
    ],
  },
];

export const jwtGuideSlugs = new Set(jwtGuides.map((g) => g.slug));
