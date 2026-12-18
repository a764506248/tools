import { SignJWT, CompactSign, generateKeyPair, exportJWK } from "jose";
import { SdJwtInstance } from "@sd-jwt/core";
import fs from "node:fs";
const secret = "demo-secret-for-local-tests-32-bytes";
const policy = {
  algorithm: "HS256",
  secret,
  issuer: "https://issuer.example.test",
  audience: "demo-api",
  now: 1700000100,
  clockTolerance: 0,
};
const jwt = await new SignJWT({
  sub: "demo-42",
  iss: policy.issuer,
  aud: policy.audience,
  iat: 1700000000,
  nbf: 1700000000,
  exp: 2000000000,
})
  .setProtectedHeader({ alg: "HS256", typ: "JWT" })
  .sign(new TextEncoder().encode(secret));
const issuer = await generateKeyPair("RS256");
const holder = await generateKeyPair("ES256");
const oldIssuer = await generateKeyPair("RS256");
const issuerKey = {
  ...(await exportJWK(issuer.publicKey)),
  kid: "demo-rsa-1",
  alg: "RS256",
  use: "sig",
};
const holderKey = await exportJWK(holder.publicKey);
const rsaJwt = await new SignJWT({
  sub: "demo-42",
  iss: policy.issuer,
  aud: policy.audience,
  iat: 1700000000,
  nbf: 1700000000,
  exp: 2000000000,
})
  .setProtectedHeader({ alg: "RS256", kid: "demo-rsa-1", typ: "JWT" })
  .sign(issuer.privateKey);
const rsaPolicy = {
  algorithm: "RS256",
  jwks: { keys: [issuerKey] },
  issuer: policy.issuer,
  audience: policy.audience,
  now: 1700000100,
  clockTolerance: 0,
};
const rsaOldPolicy = {
  ...rsaPolicy,
  jwks: {
    keys: [
      {
        ...(await exportJWK(oldIssuer.publicKey)),
        kid: "old-key",
        alg: "RS256",
        use: "sig",
      },
    ],
  },
};

const hasher = async (data, alg) =>
  new Uint8Array(
    await crypto.subtle.digest(
      alg.toUpperCase(),
      typeof data === "string" ? new TextEncoder().encode(data) : data,
    ),
  );
const rawSign = async (data, key) => {
  const [header, payload] = data.split(".");
  const token = await new CompactSign(Buffer.from(payload, "base64url"))
    .setProtectedHeader(JSON.parse(Buffer.from(header, "base64url")))
    .sign(key);
  return token.split(".")[2];
};
const sd = new SdJwtInstance({
  hasher,
  hashAlg: "sha-256",
  signAlg: "RS256",
  kbSignAlg: "ES256",
  saltGenerator: async () =>
    Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString(
      "base64url",
    ),
  signer: (data) => rawSign(data, issuer.privateKey),
  kbSigner: (data) => rawSign(data, holder.privateKey),
});
const issued = await sd.issue(
  {
    iss: policy.issuer,
    iat: 1700000000,
    exp: 2000000000,
    name: "Ada",
    email: "ada@example.test",
    cnf: { jwk: holderKey },
  },
  { _sd: ["name", "email"] },
  { header: { kid: "demo-rsa-1" } },
);
const presentation = await sd.present(
  issued,
  { name: true },
  {
    kb: {
      payload: {
        iat: 1700000000,
        aud: "https://verifier.example.test",
        nonce: "demo-nonce",
      },
    },
  },
);
const sdPolicy = {
  algorithm: "RS256",
  jwks: { keys: [issuerKey] },
  issuer: policy.issuer,
  now: 1700000100,
  requireKeyBinding: true,
  keyBindingAlgorithm: "ES256",
  nonce: "demo-nonce",
  keyBindingAudience: "https://verifier.example.test",
};
fs.writeFileSync(
  "src/developer-fixtures.js",
  "// Public synthetic fixtures. No private keys or live credentials.\nexport const developerFixtures = " +
    JSON.stringify(
      {
        jwt,
        policy,
        rsaJwt,
        rsaPolicy,
        rsaOldPolicy,
        sdIssued: issued,
        sdPresentation: presentation,
        sdPolicy,
      },
      null,
      2,
    ) +
    ";\n",
);
