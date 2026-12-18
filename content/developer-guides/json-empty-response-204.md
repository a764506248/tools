An empty response and a truncated JSON document can both lead to `Unexpected end of JSON input`. I distinguish them by preserving the status and the endpoint contract before parsing. A successful delete operation that intentionally returns no content needs different client behavior from a response that was supposed to contain a complete JSON object.

## Begin with a body that is truly empty

Paste the following into HTTP JSON Response Inspector. There is a blank line after the status line, and no body after it. The result explains that this status normally has no JSON body. It does not invent an empty object.

```http
HTTP/1.1 204 No Content

```

JSON.parse accepts a JSON value, and an empty string is not one. Neither is a body containing only spaces. A literal `null`, by contrast, is valid JSON and is a real value chosen by the sender. I keep these three cases separate in client tests.

## Set a clear client return policy

A wrapper around Fetch should decide what callers receive for a documented no-content success. The choice can be null, undefined or a tagged response, but it should be visible in the function contract. Calling response.json() unconditionally makes that decision accidentally through an exception.

```js
async function deleteRecord(url, fetchImpl = fetch) {
  const response = await fetchImpl(url, { method: 'DELETE' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  if (response.status === 204) return { deleted: true, body: null };
  return { deleted: true, body: await response.json() };
}
```

This helper assumes that other successful statuses from this endpoint return JSON. Adapt that assumption to the API specification. A successful HEAD request also has response-body rules of its own, and a 304 concerns conditional retrieval rather than a generic create/update success.

## Compare truncation with no content

Now inspect a response whose status and headers promise JSON but whose body ends inside a structure. A string such as `{"items":[{"id":1}` is different from an intentionally empty response. The sender, stream handling or application may have stopped before completing the value.

I compare the original body with the server's serialized output and the request's network record. If a streaming API is still delivering chunks, the client may simply have tried to parse too early. For JSON Lines, parse complete physical records according to that format instead of trying to parse an arbitrary partial chunk as one document.

## Do not replace every failure with an empty object

Catching all parse errors and returning `{}` discards the distinction between an expected empty success, an HTML login page and a broken data response. It can push the failure into another part of the application where a required property unexpectedly disappears.

Return the documented no-content result for the documented case. For a malformed body, preserve an error that includes the status and a safe diagnostic identifier. Keep sensitive response contents out of shared logs. For LLM output that is truncated, follow a separate repair-or-retry policy and verify that no required data was inferred incorrectly.

## Add boundary cases to the endpoint test

I test 204 with no body, 200 with a valid JSON object, 200 with literal null, 200 with an empty body and a truncated JSON structure. I also keep an HTML response case because the fix belongs to routing or authentication, not to empty-body handling.

The local inspector analyzes a pasted response only. Use DevTools or the server's own trace to confirm redirects and transfer details. Combining that evidence with an explicit client return policy makes a 204 response JSON error reproducible and keeps a legitimate no-content response from being treated as corrupted data.

[RFC 9110 status 204](https://www.rfc-editor.org/rfc/rfc9110.html#name-204-no-content) · [MDN Response.json](https://developer.mozilla.org/en-US/docs/Web/API/Response/json)
