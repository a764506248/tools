// Public synthetic fixtures. No private keys or live credentials.
export const developerFixtures = {
  jwt: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJkZW1vLTQyIiwiaXNzIjoiaHR0cHM6Ly9pc3N1ZXIuZXhhbXBsZS50ZXN0IiwiYXVkIjoiZGVtby1hcGkiLCJpYXQiOjE3MDAwMDAwMDAsIm5iZiI6MTcwMDAwMDAwMCwiZXhwIjoyMDAwMDAwMDAwfQ.z58-1-5Pf-cEVteCTk6xahX_4PbAHOPpOTH_wupchqE",
  policy: {
    algorithm: "HS256",
    secret: "demo-secret-for-local-tests-32-bytes",
    issuer: "https://issuer.example.test",
    audience: "demo-api",
    now: 1700000100,
    clockTolerance: 0,
  },
  rsaJwt:
    "eyJhbGciOiJSUzI1NiIsImtpZCI6ImRlbW8tcnNhLTEiLCJ0eXAiOiJKV1QifQ.eyJzdWIiOiJkZW1vLTQyIiwiaXNzIjoiaHR0cHM6Ly9pc3N1ZXIuZXhhbXBsZS50ZXN0IiwiYXVkIjoiZGVtby1hcGkiLCJpYXQiOjE3MDAwMDAwMDAsIm5iZiI6MTcwMDAwMDAwMCwiZXhwIjoyMDAwMDAwMDAwfQ.AhGnISmSFt5I9cmimhyHpg2cZm8flujXn4lLJApoAvsfhi_lj3-7r9j_FgoUjY2yVkKOa5PSR16Sdo9rOuzwqj4dp4USnWPp55wY-xusQCEWp9ucsCwr6iGCvpED-d8LkxDmBOz1_zzsjvii1VlR3qTmB_MoKAe2tc9IU-gVK1fKXwKv9Iz-PGmAtP3WGEkF-FadCDNJgj8a1-cM_C0pkBPw6p9IM0V77Crin-juxqwdMkMkK_iosgtzw0xwwEeuKevPYLrgQHtZbxaZUorQRLjPjldhFAYwqOTLU-ZdYrHoL2y0l9kw2ety24XuXvw6C5aA1cPlvQlRihkJwATaoQ",
  rsaPolicy: {
    algorithm: "RS256",
    jwks: {
      keys: [
        {
          kty: "RSA",
          n: "5ET1niOdcY0d5cYI-UZQo6g_5P0ZaNbN53y5u_ofWjis9avHuQlmax9HpDxNKVWd3V1L-KL1dTQGe3ETkUBzdq5SkIIDjku7_IoqVlqCp83In2j0BNUwSOQMJp2SEYzvGE5rtkRpNVCDdT5lYrtp2Bdjau93hbeYNgzRV6Pabw862kROMP7yKon8mQ_oW7SvgNLCC75WtDP9xbKY30cZR4aCZ8-zgTR6Q8uT71Rwa_Qx0h3V-mbXDY_5OsgJEWACBLFRzNx-1W_jqgrgchyCUrK2Dnszw-muThq3bl5KxJEOog3E20Mg25L4IqAqjV5zXPT69_F7IudilJ5tAJHYvQ",
          e: "AQAB",
          kid: "demo-rsa-1",
          alg: "RS256",
          use: "sig",
        },
      ],
    },
    issuer: "https://issuer.example.test",
    audience: "demo-api",
    now: 1700000100,
    clockTolerance: 0,
  },
  rsaOldPolicy: {
    algorithm: "RS256",
    jwks: {
      keys: [
        {
          kty: "RSA",
          n: "jskAzGQnsgIkDpgJTXpjmXCv1dfL4SlHWmggT1vxQnw1grigTyNAgY0EiM0KknuoewReN6PHQJxIFVr_LdmXKBPINdshIjmhPuRMGhXjoJ7DQs7xZqHfWLYovVTEcMaaUUNbn1MFWLiG0XTz2KuFWYoXT0TjXlxIC6udeQFCkEZ_2bGKUfMGT1ra_u_m4vtmAHdxSs-I1qdrsovbugZ_xn7pZ1jxMD7k_jv4HBCDqr53a8okmYwnJJI38slXBhqIZgioI_Ze_OmZD54cd9mPXfRCYZYKuLqhRcaMWQUEHQj3dGvq58BiqmAoFGwHTeHbF8M-JjYj8sFNgmqiMgnB9Q",
          e: "AQAB",
          kid: "old-key",
          alg: "RS256",
          use: "sig",
        },
      ],
    },
    issuer: "https://issuer.example.test",
    audience: "demo-api",
    now: 1700000100,
    clockTolerance: 0,
  },
  sdIssued:
    "eyJraWQiOiJkZW1vLXJzYS0xIiwiYWxnIjoiUlMyNTYifQ.eyJpc3MiOiJodHRwczovL2lzc3Vlci5leGFtcGxlLnRlc3QiLCJpYXQiOjE3MDAwMDAwMDAsImV4cCI6MjAwMDAwMDAwMCwiY25mIjp7Imp3ayI6eyJrdHkiOiJFQyIsIngiOiJRRjA1cUlIaHlKVHE3bHcybTNVRGJMVVBWMHhEa0Vsc0FQNWtWV0swYVZ3IiwieSI6IjhHaU81bkNHdTRnZ1gzTnBQcHVMc1BzZUw0dXdFeGJNS0lfNzZrWFdWZWMiLCJjcnYiOiJQLTI1NiJ9fSwiX3NkIjpbImdkaFZKSmc1TndlU0lWWThObTRVNjJ0T1dTSV9wSTBibkVyb2RDcy1CR1EiLCJ4TVNhNHRJeDU5TE4wM3oxM1dweTlkX01QZzY2aFFMYjV6cThhd1BkYjlnIl0sIl9zZF9hbGciOiJzaGEtMjU2In0.TpkXSXX5Eek1BPZeutnxK2RHuoXwplVhIkGORHQrBPun2mIjPSv84I2HluyAqiDI5VpJodbp-bHLqG3zOc6Ol2Km7I6lsV0NsbEuWwdby3CGrylwgBMljEZsEddtpc0nCZACRDGyMCgHiyyVAheczw-WM55bVX5LbzqLwh1OjwaR3YJOJhOmWW6R9mvyrMW4tRiQhI7LDnaJigcsjIV2oiOn_VYtBeaBHCYHBFxu_jqsyEyUDNvA-HmuTdRShvmn4sH6u53A0ts90qcAUvyz9OcK5DGelgkyBdI-YQcn_bpjjhWUkJ3NMbUwRwSTaDHmxcdYZU4ybdOm6Xn3Lq0DMg~WyJnOXVrbFpzTTB1dndoRzJES0xvVVV3IiwibmFtZSIsIkFkYSJd~WyJaOGl2TlY1N2VIQ21uX1JWWmQwTWxRIiwiZW1haWwiLCJhZGFAZXhhbXBsZS50ZXN0Il0~",
  sdPresentation:
    "eyJraWQiOiJkZW1vLXJzYS0xIiwiYWxnIjoiUlMyNTYifQ.eyJpc3MiOiJodHRwczovL2lzc3Vlci5leGFtcGxlLnRlc3QiLCJpYXQiOjE3MDAwMDAwMDAsImV4cCI6MjAwMDAwMDAwMCwiY25mIjp7Imp3ayI6eyJrdHkiOiJFQyIsIngiOiJRRjA1cUlIaHlKVHE3bHcybTNVRGJMVVBWMHhEa0Vsc0FQNWtWV0swYVZ3IiwieSI6IjhHaU81bkNHdTRnZ1gzTnBQcHVMc1BzZUw0dXdFeGJNS0lfNzZrWFdWZWMiLCJjcnYiOiJQLTI1NiJ9fSwiX3NkIjpbImdkaFZKSmc1TndlU0lWWThObTRVNjJ0T1dTSV9wSTBibkVyb2RDcy1CR1EiLCJ4TVNhNHRJeDU5TE4wM3oxM1dweTlkX01QZzY2aFFMYjV6cThhd1BkYjlnIl0sIl9zZF9hbGciOiJzaGEtMjU2In0.TpkXSXX5Eek1BPZeutnxK2RHuoXwplVhIkGORHQrBPun2mIjPSv84I2HluyAqiDI5VpJodbp-bHLqG3zOc6Ol2Km7I6lsV0NsbEuWwdby3CGrylwgBMljEZsEddtpc0nCZACRDGyMCgHiyyVAheczw-WM55bVX5LbzqLwh1OjwaR3YJOJhOmWW6R9mvyrMW4tRiQhI7LDnaJigcsjIV2oiOn_VYtBeaBHCYHBFxu_jqsyEyUDNvA-HmuTdRShvmn4sH6u53A0ts90qcAUvyz9OcK5DGelgkyBdI-YQcn_bpjjhWUkJ3NMbUwRwSTaDHmxcdYZU4ybdOm6Xn3Lq0DMg~WyJnOXVrbFpzTTB1dndoRzJES0xvVVV3IiwibmFtZSIsIkFkYSJd~eyJ0eXAiOiJrYitqd3QiLCJhbGciOiJFUzI1NiJ9.eyJpYXQiOjE3MDAwMDAwMDAsImF1ZCI6Imh0dHBzOi8vdmVyaWZpZXIuZXhhbXBsZS50ZXN0Iiwibm9uY2UiOiJkZW1vLW5vbmNlIiwic2RfaGFzaCI6IjF1MFRXcGNCZU92bWctUEktaER5VGRHYVhiZFBqZFpRakw3UHZEaWVuNG8ifQ.kVO4t0jyda2UtirzFXH1vQQOR0o39iU9Bx6SpWBzWOeHrKzlhjMgY9Q_uRmNhShsQuRCgTYcoYR-kiXypXcYVg",
  sdPolicy: {
    algorithm: "RS256",
    jwks: {
      keys: [
        {
          kty: "RSA",
          n: "5ET1niOdcY0d5cYI-UZQo6g_5P0ZaNbN53y5u_ofWjis9avHuQlmax9HpDxNKVWd3V1L-KL1dTQGe3ETkUBzdq5SkIIDjku7_IoqVlqCp83In2j0BNUwSOQMJp2SEYzvGE5rtkRpNVCDdT5lYrtp2Bdjau93hbeYNgzRV6Pabw862kROMP7yKon8mQ_oW7SvgNLCC75WtDP9xbKY30cZR4aCZ8-zgTR6Q8uT71Rwa_Qx0h3V-mbXDY_5OsgJEWACBLFRzNx-1W_jqgrgchyCUrK2Dnszw-muThq3bl5KxJEOog3E20Mg25L4IqAqjV5zXPT69_F7IudilJ5tAJHYvQ",
          e: "AQAB",
          kid: "demo-rsa-1",
          alg: "RS256",
          use: "sig",
        },
      ],
    },
    issuer: "https://issuer.example.test",
    now: 1700000100,
    requireKeyBinding: true,
    keyBindingAlgorithm: "ES256",
    nonce: "demo-nonce",
    keyBindingAudience: "https://verifier.example.test",
  },
};
