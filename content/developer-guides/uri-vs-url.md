A **URI** identifies a resource. A **URL** identifies it by giving a way to locate it. In the terminology of RFC 3986, URLs are a subset of URIs. A web address such as `https://example.org/docs` is both. A URN can name a resource without saying where to fetch it.

## Compare three examples

| Value | What it identifies | Where to use it |
| --- | --- | --- |
| `https://example.org/docs?lang=en#setup` | A web URL with a host, path, query and fragment | An absolute HTTP(S) link |
| `urn:isbn:9780140328721` | A book identified by ISBN | An identifier field that permits URNs |
| `../docs?lang=en#setup` | A relative URI reference | A link that will be resolved against a known base URL |

Paste the first example into the [URL Parser](/tools/url-parser/#work). Read `example.org` as the host, `/docs` as the path, `en` as the value of `lang`, and `setup` as the fragment. A fragment is handled by the client and is omitted from the HTTP request.

## Resolve a relative address before sending it

Open a browser console and compare these results:

```js
const base = "https://example.org/help/intro/";
const url = new URL("../docs?lang=en#setup", base);

console.log(url.href);
// https://example.org/help/docs?lang=en#setup
console.log(url.searchParams.get("lang"));
// en
```

The trailing slash matters. With `https://example.org/help/intro` as the base, the same reference resolves to `https://example.org/docs?lang=en#setup`. Use the actual base of the document or the base configured by your app. Once resolved, paste the absolute address into the parser to check the path and parameters.

## Check whether a character is a separator or part of a value

Suppose a filter value is `tea&milk`. In `?q=tea&milk`, the ampersand starts a second query parameter named `milk`. In `?q=tea%26milk`, it stays inside the value for `q`. Paste both URLs into the parser and compare the number of parameters and their values. When assembling the address in JavaScript, use `url.searchParams.set("q", "tea&milk")` to encode the value while preserving the URL's structure. See the [URL encoding guide](/guides/url-encode-special-characters/) for more examples.

## Match the input to the field's contract

- **Webhook or API endpoint** usually expects an absolute address with an allowed scheme such as HTTPS. Parsing a value checks its structure. Your application still has to check the schemes and destinations it permits.
- **An identifier field** can accept a URN if its contract supports that scheme. Preserve the identifier when you pass it on.
- **A link in an HTML page** can be relative because the browser has a base URL. Resolve it before saving it in a system that expects an absolute address.

The JavaScript constructor can parse schemes beyond HTTP(S). If a field is specifically for web links, check `url.protocol` after parsing. For terminology and resolution rules, see [RFC 3986](https://www.rfc-editor.org/rfc/rfc3986#section-1.1.3). For browser behavior, see [the URL constructor on MDN](https://developer.mozilla.org/en-US/docs/Web/API/URL/URL).
