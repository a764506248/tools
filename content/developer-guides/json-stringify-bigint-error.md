I reproduce `Do not know how to serialize a BigInt` with a one-property object before changing a formatter or an API schema. BigInt is a JavaScript value type. JSON numbers and JSON strings follow a different interchange model, so an application needs an explicit representation for an integer that must remain exact across languages and parsers.

## Trigger the serialization error

```js
const record = { id: 9007199254740993n };
JSON.stringify(record); // throws a TypeError
```

The exact message varies by engine. The important observation is that ordinary JSON.stringify does not automatically choose a JSON representation for a BigInt. This is different from invalid JSON syntax in an existing text document.

My first fix is to decide whether id is an identifier or a number used for arithmetic. An account ID, order number or database key usually needs exact identity rather than floating-point math. A string contract is often the most portable choice for such a field.

## Serialize identifiers as strings

```js
const record = { id: 9007199254740993n, active: true };
const text = JSON.stringify(record, (_key, value) =>
  typeof value === 'bigint' ? value.toString() : value
);
// {"id":"9007199254740993","active":true}
```

This replacer changes every BigInt it encounters into a decimal string. Consumers need to know that those fields are strings. It does not preserve a distinction between an original numeric-looking string and a converted BigInt without an additional schema or field-specific convention.

For an API with known fields, converting those fields explicitly before serialization can make the contract easier to review. Avoid converting arbitrary strings back to BigInt just because they contain digits: a postal code or an identifier with leading zeros may have a different meaning.

## Recognize precision loss before serialization

```js
const raw = '{"id":9007199254740993}';
const parsed = JSON.parse(raw);
String(parsed.id); // "9007199254740992"
```

The loss occurs during ordinary parsing into a JavaScript Number. Calling BigInt on parsed.id afterward cannot recover the digit that was lost. A stringify replacer also cannot repair that earlier change, because the in-memory value is already different from the source token.

The site's JSON Formatter retains the original numeric tokens while formatting, so the raw literal remains visible. The JSONL converter likewise preserves lexemes during text conversion. The Schema Validator rejects unsafe integer literals instead of validating a silently rounded value. These tools perform different tasks and deliberately report their boundaries.

## Choose a numeric interchange policy deliberately

Some applications need JSON numeric literals containing integers beyond the safe Number range. That workflow requires suitable parsers and serializers on both ends, or a documented modern API such as raw JSON support where available. Check runtime support and preserve the contract across storage, HTTP clients and analytics systems.

Do not remove quotes from a serialized JSON string with a regular expression to manufacture a numeric value. That can alter unrelated strings or produce invalid JSON. A field-aware serializer or lossless library provides a reviewable boundary.

## Verify the whole round trip

Test a value just below the safe limit, a value just above it, a negative value, a string with leading zeros and a nested BigInt. Compare the original identifier with the received identifier as text. A test that only checks typeof or a successful parse can miss an altered last digit.

The fixture generator uses string IDs beginning above the safe integer range, so it can create realistic tests without making the IDs vulnerable to an ordinary Number round trip. The accompanying existing large-integer formatting guide focuses on preserving source text; this article focuses on the serialization exception and the API representation decision.

[MDN BigInt serialization error](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Errors/BigInt_not_serializable) · [RFC 8259 numbers](https://www.rfc-editor.org/rfc/rfc8259.html#section-6)
