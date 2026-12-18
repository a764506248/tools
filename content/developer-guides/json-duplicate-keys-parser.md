A repeated JSON property can disappear before a debugger displays the parsed object. I inspect the raw source when investigating a disagreement about roles, prices or configuration values. The site's duplicate-key checker reports repeated names within each object and keeps their original offsets, so I can see the evidence before a normal object parser chooses one value.

## Reproduce a last-value result

```js
JSON.parse('{"role":"reader","role":"admin"}');
// { role: 'admin' }
```

That is the behavior of JavaScript JSON.parse for this example. Other systems can reject duplicates or handle them differently. JSON interoperability guidance recommends unique member names because applications cannot safely assume one universal duplicate policy.

Run the checker with the original two-role text. It reports the `/role` path with the first and duplicate name offsets. The offsets refer to zero-based UTF-16 positions in the original input, not byte offsets in a UTF-8 file. The input remains unchanged.

## Compare decoded names, not only source spelling

These two source spellings identify the same name after JSON string escaping is decoded:

```json
{"a":1,"\u0061":2}
```

The checker reports `/a` as a duplicate. Searching the text for the literal sequence `"a"` alone would miss the second spelling. A parser-aware checker must read property names according to JSON string rules while retaining the original text location.

The regression suite also checks separate object scopes. In `{"a":1,"nested":{"a":2}}`, the two names belong to different objects and are not duplicates. Likewise, the same field in different array records is normal repeated structure.

## Keep paths unambiguous

Reports use JSON Pointer escaping. A property named x/y appears as `/x~1y`; a property named tilde is escaped with `~0`. This lets a report identify a literal punctuation-containing key without accidentally describing another nested path.

The checker traverses parsed syntax nodes to locate names. It does not stringify the object and search the normalized result, which would already have lost earlier duplicate values. This is why checking the raw document before ordinary parsing is useful.

## Define the receiving application's policy

For authentication and authorization data, ambiguity between parsers can be particularly consequential. The site's new JWT verifier rejects duplicate header or payload names before attempting verification. The Schema Validator also rejects duplicates before JSON.parse discards them.

The lossless JSON formatter follows a different task: it formats source while preserving original numeric tokens, member order and duplicate names. A formatter preserving a duplicate does not mean the application should accept it. I run the checker separately when the acceptance policy requires uniqueness.

## Preserve evidence during a repair

If two values differ, do not delete one solely because a parser happened to keep the other. Return to the producer or the source contract and establish which value was intended. A general JSON repair tool can fix malformed syntax but cannot resolve conflicting business facts with certainty.

For a bug report I save a minimal raw fixture, the parser name and version, its observed parsed result and the duplicate checker's paths. That allows a backend and frontend team to compare policies without sharing an entire live document.

## Test boundaries before deployment

Useful tests include repeated literal names, escaped equivalents, nested scopes, array records and punctuation-containing names. Keep malformed JSON tests as well, because a duplicate report is only meaningful after the source has been parsed as a complete JSON document.

This workflow gives `json parser duplicate keys last value` a concrete interpretation. The last-value example explains one parser's result, while the raw-source report provides the evidence needed to choose an explicit policy across systems.

[RFC 8259 object member uniqueness](https://www.rfc-editor.org/rfc/rfc8259.html#section-4) · [JSON Pointer](https://www.rfc-editor.org/rfc/rfc6901.html)
