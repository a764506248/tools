When a JSONPath filter is not working, I first identify the collection being filtered and the implementation evaluating the expression. A filter written for an array of records can return nothing when applied one level too deep to an object. Different JSONPath engines also support different syntax and extensions, so a successful expression on one website is not a universal compatibility test.

## Start with a small array of objects

Use JSONPath Tester with the following input and expression. The data contains one active record and one inactive record. The expected result contains only Ada's object.

```json
{
  "users": [
    {"name":"Ada","active":true,"score":12},
    {"name":"Lin","active":false,"score":7}
  ]
}
```

```text
$.users[?(@.active == true)]
```

Both JSONPath Tester and the JSON Formatter query mode use jsonpath-js for RFC 9535 queries. Filtering runs in a worker and does not evaluate arbitrary JavaScript. Record the route and installed engine version when comparing an expression with another product. The example above uses a standard comparison predicate.

## Filter the records before projecting fields

To return names instead of complete records, append the property selection after the filter:

```text
$.users[?(@.score >= 10)].name
```

The result is an array containing the string Ada. If the data has another nested level, include that level inside the predicate or change the collection path. For example, filtering `$.users[*].profile` is a different operation from filtering the users array by a property inside each profile.

I verify the unfiltered path first. If `$.users` does not return the expected array, the predicate is not yet the relevant problem. This check catches root arrays, wrapper objects and spelling differences before I modify operators.

## Compare values and their types

A JSON number and a quoted numeric string are different values. If one data source sends score as 12 and another sends it as `"12"`, record that mismatch explicitly. Do not rely on an engine's coercion behavior as an API data contract.

Also separate an absent property from a present false or null value. A test for property existence does not necessarily select the same records as a comparison with true. Create a fixture containing each case and inspect the actual engine's output instead of guessing from the visual appearance of a tree.

## Check syntax portability

Implementation-specific functions, regular-expression operators and script expressions can make a query convenient in one environment and invalid in another. Pin the library version in a reproducible test. If a query came from another product, translate it according to both engines' documentation and preserve the original expression in the report.

For a literal property name containing a dot, use bracket notation. A path that reads `.profile.name` traverses two properties; it does not select a single key named profile.name. The companion dotted-key guide demonstrates that boundary separately.

## Report the smallest failing case

I keep the input wrapper, the collection, the expression, expected values and actual result. A useful report may be only two records long. Include whether the tool returned an empty array, raised a parser error or timed out, because these outcomes point to different stages.

The online tester processes the supplied text locally. It is not a database query optimizer or a guarantee that a query works in another product. Once the small fixture succeeds, test it with the application library and representative data, including missing fields and mixed types. That provides a defensible JSONPath filter array of objects example instead of a formula copied without its execution context.

[JSONPath RFC 9535](https://www.rfc-editor.org/rfc/rfc9535.html) · [jsonpath-js implementation](https://github.com/ashphy/jsonpath-js)
