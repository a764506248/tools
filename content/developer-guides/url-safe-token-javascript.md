For a browser-based prototype, I generate a random token from Web Crypto and then encode the resulting bytes as Base64URL. I keep the byte count explicit and test the generated text inside a real URL object. This makes it possible to check the output's representation without submitting a token to a remote validator.

The binorytools workbench performs this operation locally. Select Base64URL, choose a whole byte count, and press Generate tokens. The default 32-byte setting gives a 43-character unpadded value. The output changes each time the action requests fresh random bytes.

## Generate and check a browser value

This example works with the browser's `crypto`, `btoa`, `atob` and `URL` APIs. It creates one value, checks its alphabet, decodes it, and constructs a URL under the reserved `example.test` domain. No request is made to that address.

```js
const bytes = crypto.getRandomValues(new Uint8Array(32));
const encoded = btoa(String.fromCharCode(...bytes))
  .replaceAll('+', '-')
  .replaceAll('/', '_')
  .replace(/=+$/, '');
if (!/^[A-Za-z0-9_-]{43}$/.test(encoded)) {
  throw new Error('Unexpected token representation');
}
const standard = encoded.replaceAll('-', '+').replaceAll('_', '/');
const padded = standard.padEnd(Math.ceil(standard.length / 4) * 4, '=');
const restored = Uint8Array.from(atob(padded), c => c.charCodeAt(0));
if (restored.length !== 32 || restored.some((b, i) => b !== bytes[i])) {
  throw new Error('Round trip failed');
}
const url = new URL('https://example.test/confirm');
url.searchParams.set('token', encoded);
if (url.searchParams.get('token') !== encoded) throw new Error('URL mismatch');
console.log('Browser token round trip passed');
```

The assertions describe the expected result. They intentionally avoid logging the generated token. An application should decide where a token belongs before exposing it through a URL, because URLs can be copied into history, logs and monitoring systems.

## Keep generation bounds visible

`getRandomValues` fills an integer typed array. A single call has a 65,536-byte limit. This generator's much smaller limit of 1024 bytes per token keeps interactive output manageable. Its batch control generates up to 100 separate values, drawing bytes separately for each token. An invalid byte count produces validation feedback instead of a silently adjusted setting. [Web Crypto API reference](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues)

I use a literal 32-byte array in the worked example so the behavior is easy to inspect. A reusable application function should validate caller-supplied sizes before constructing its array. Browser support failures should surface as errors, allowing the user to retry in a supported environment.

## Separate creation from acceptance

A generated string becomes an application token only after the service associates it with an intended operation. The browser alone cannot decide which account it belongs to, when it expires, or whether it has already been used. Those decisions require an authoritative record on the receiving system.

For an email-confirmation prototype, I test the generator independently from the server's create-and-consume workflow. The representation test above can pass while a server rejects an expired or already consumed value. Keeping these checks separate makes a failure easier to locate.

## Inspect the value's journey

In the workbench, editing the encoding, size or quantity clears the old result and disables copying until new output is generated. That prevents a value created under previous settings from appearing to match a newly selected configuration. Clear removes the displayed result and its output metadata.

Copying places a value on the system clipboard. Downloading creates a text file. Both actions create copies outside the page's output field, so clearing the page does not remove those copies. I use synthetic values while checking the UI and generate operational credentials in the environment responsible for storing them.

For a server-side implementation, see the [Node.js randomBytes workflow](/guides/nodejs-random-token/). For URL parameter encoding more generally, use the [URL encoder](/tools/url-encoder-decoder/) with public example data.
