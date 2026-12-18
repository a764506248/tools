When I reproduce `Unexpected token < in JSON at position 0`, I inspect the HTTP response before changing the JSON parser. The opening angle bracket often belongs to an HTML document: a login page, a server error page or a single-page application's index file. A successful HTTP status can still accompany the wrong response format.

## Reproduce successful HTML

Open HTTP JSON Response Inspector and run its sample. The pasted response has status 200, Content-Type text/html and a short sign-in document. The result reports invalid JSON and identifies an HTML/XML-looking body. No network request is made by the inspector; it analyzes exactly the response you pasted.

```http
HTTP/1.1 200 OK
Content-Type: text/html

<!DOCTYPE html><title>Sign in</title>
```

In a JavaScript reproduction, calling JSON.parse on that body throws immediately. Depending on the engine, the message may be `Unexpected token '<', "<!DOCTYPE "... is not valid JSON` instead of the older position-0 wording. Both describe the same first-character mismatch in this fixture. The correct repair belongs to the request/response contract.

## Read the response once

A Fetch response body is a stream. Once it has been consumed by text(), calling json() on the same response will not reread it. For a diagnostic request I read text once, inspect a small redacted preview, and parse that same string only after checking status and type.

```js
async function readApiJson(response) {
  if (response.status === 204) return null;
  const text = await response.text();
  const type = response.headers.get('content-type') || '';
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const media = type.split(';', 1)[0].trim().toLowerCase();
  if (media !== 'application/json' && !media.endsWith('+json')) {
    throw new Error(`Expected JSON, received ${media || 'unknown type'}`);
  }
  return JSON.parse(text);
}
```

The null policy for status 204 is an explicit choice for this helper. An application may prefer an undefined result or a separate response type. Do not generalize that choice to an endpoint that promises a JSON object on every successful request. The helper also does not retry requests or log response bodies automatically.

## Trace the URL that actually answered

If fetch returns HTML instead of JSON, compare the requested URL with the final response URL in the browser Network panel. Check the redirect chain. A session redirect may end at a login page, while a typo in an API prefix may be routed to the frontend's HTML fallback.

A 200 index page is especially confusing: response.ok is true, yet the content is unsuitable for response.json(). A Content-Type check makes the mismatch explicit. It still cannot prove that the response object has the fields or values your application requires; schema validation is the next stage.

| Response observed | Where I look |
|---|---|
| 404 with an HTML body | API path, base URL and deployment routing |
| 302 followed by login HTML | Authentication state and redirect contract |
| 200 with frontend index.html | Proxy rules and SPA fallback configuration |
| 500 with an HTML template | Server logs and error-response formatting |

A pasted 302 response can show Location in the local inspector. It cannot reveal the responses that occurred before or after that one snapshot. The browser's network trace supplies that missing timeline.

## Keep syntax repair out of this diagnosis

An HTML page is not a damaged JSON object that should be repaired into a plausible result. Find why the application received it. For an actually JSON-shaped body with a trailing comma or missing quote, use the validator and repair workflow after preserving the original response.

I retain status, media type, requested path, final path and a redacted body preview in the test report. The automated suite distinguishes successful HTML, redirects, empty no-content responses and a valid JSON body. These cases make an unexpected token in JSON at position 0 actionable without depending on one browser's exact error wording.

[MDN Response.text](https://developer.mozilla.org/en-US/docs/Web/API/Response/text) · [MDN Response.json](https://developer.mozilla.org/en-US/docs/Web/API/Response/json) · [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110.html)
