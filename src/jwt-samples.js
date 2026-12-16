const b64 = (value) =>
  btoa(
    Array.from(new TextEncoder().encode(JSON.stringify(value)), (b) =>
      String.fromCharCode(b),
    ).join(""),
  )
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
// Synthetic unsigned token with a dummy signature.
export const jwtSample =
  b64({ alg: "HS256", typ: "JWT" }) +
  "." +
  b64({
    sub: "demo-42",
    name: "Zoë 上海",
    iat: 1700000000,
    nbf: 1700000000,
    exp: 1700003600,
  }) +
  ".demo";

export const jwtExampleSlugs = new Set([
  "can-a-jwt-be-decoded",
  "read-jwt-expiration",
  "decode-jwt-javascript",
  "decode-jwt-python",
  "jwt-decoder-invalid-token",
  "jwt-decode-vs-verify",
  "jwt-header-payload-claims",
  "jwt-jwe-five-parts",
]);
