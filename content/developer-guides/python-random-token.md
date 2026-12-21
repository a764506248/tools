For a Python application, I use the `secrets` module and pass an explicit byte count. The functions return different representations, so I choose the one matching the application's storage and transport conventions. This is especially important when a configuration field says “length” without identifying its unit.

`token_hex(32)` returns 64 hexadecimal characters. `token_urlsafe(32)` returns an unpadded URL-safe representation of 32 random bytes, normally 43 characters for that size. I check the decoded byte count in the test instead of treating the number of visible characters as the original byte count.

## Check both Python token formats

This example uses only Python's standard library. It checks the alphabet, visible length and decoded byte length, while leaving the generated values out of console output.

```python
import base64
import re
import secrets

hex_token = secrets.token_hex(32)
url_token = secrets.token_urlsafe(32)
assert re.fullmatch(r'[0-9a-f]{64}', hex_token)
assert re.fullmatch(r'[A-Za-z0-9_-]{43}', url_token)
assert len(bytes.fromhex(hex_token)) == 32
padding = '=' * (-len(url_token) % 4)
assert len(base64.urlsafe_b64decode(url_token + padding)) == 32
print('Python token formats passed')
```

The hex and URL-safe values come from separate calls. They should be tested independently. If a comparison requires exactly the same bytes, call `secrets.token_bytes` once and encode that result in each desired representation.

## Make the application's size policy explicit

I keep a size constant near the function that creates the receiving record. Omitting the argument delegates the choice to a library default, which makes the application contract less visible during review. Passing a byte count also makes a migration easier to test when an existing field has a fixed text width.

For example, a column accepting at most 64 characters has enough space for a 32-byte hex value. Adding a prefix consumes more characters. The [length guide](/guides/random-token-bytes-vs-characters/) lists the corresponding sizes for common encodings. Schema checks should include any prefix or other fixed part of the stored representation.

## Keep text and byte values distinct

A function expecting bytes can reject a string even when its text looks correct. I identify the boundary where encoding or decoding occurs and perform it exactly once. The following fixture demonstrates the difference without introducing a live credential.

```python
import base64

fixture = bytes([251, 255, 239])
text = base64.urlsafe_b64encode(fixture).rstrip(b'=').decode('ascii')
assert text == '-__v'
assert text.encode('ascii') != fixture
assert base64.urlsafe_b64decode(text + '=' * (-len(text) % 4)) == fixture
print('Python representation fixture passed')
```

In a signing workflow, `text.encode('ascii')` and the decoded fixture are different key material. In an opaque-token workflow, the application may deliberately use the text unchanged. The expected receiving format determines which interpretation is appropriate.

## Test the complete application workflow

Successful generation is the first stage. A reset link also needs a receiving record, an expiration policy and a single-use operation. An API key needs ownership, permitted scopes and a revocation path. I keep those application tests separate from the format assertions so each failure identifies a specific boundary.

When comparing a submitted value with an expected value, Python provides `secrets.compare_digest` for supported same-type inputs. Application code still needs to validate the request, load the appropriate record, and decide whether that record is active. An equality helper does not implement these policy checks.

The standard-library documentation identifies `secrets` as the module intended for security-sensitive random values. The examples here were run with an explicit size and synthetic fixtures. A copied value should be handled according to the same policies as the application operation it represents. [Python secrets reference](https://docs.python.org/3/library/secrets.html)

Use the [browser generator](/tools/token-generator/) to compare visible output lengths, and the [reset-token walkthrough](/guides/password-reset-token-storage/) to inspect digest storage and consumption.
