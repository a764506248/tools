I treat malformed LLM output as a sequence of decisions: identify the intended JSON value, repair only the structure I can review, validate the result against the expected schema, and decide whether the application can use it. A JSON repair tool can remove code fences or infer missing punctuation. It cannot prove that a generated product price, citation or account identifier is correct.

## Repair a visible structural error

Run JSON Repair with its public sample. It contains a Markdown fence, an unquoted key, single-quoted strings and trailing commas. The output is valid JSON with the same intended name and tags. The tool returns the repaired text so that you can compare it with the original input.

~~~~text
```json
{name: 'Ada', tags: ['api',],}
```
~~~~

The expected data is an object with name Ada and a one-element tags array. The automated test parses the repaired result and checks those exact values. This is stronger evidence than checking that the output merely starts with an opening brace.

I use the maintained jsonrepair implementation, with the installed version pinned in the site's lockfile. When updating it, I rerun cases with fences, quotes, trailing commas and incomplete structures. Different repair libraries and versions may make different choices for ambiguous input.

## Classify the failure before choosing a repair

| Input condition | What I do next |
|---|---|
| Extra Markdown around one complete JSON value | Extract or repair, then compare the value |
| Missing punctuation with unambiguous intended structure | Repair and inspect the exact change |
| Text cut off inside a value | Consider retrying; inferred closure may omit information |
| Valid JSON with a missing required field | Validate the schema and reject or retry |
| Valid JSON with an incorrect factual value | Check the source or application rule |

These categories can overlap. An output may need a structural repair and still fail schema validation afterward. Preserve the original response so that you can see which properties were present before the repair.

## Revalidate every repaired result

Copy the repaired JSON into JSON Schema Validator and supply the schema required by the consuming application. For example, a schema can require name and tags and restrict tags to an array of strings. A repaired object with an absent tags property should fail that contract even if its syntax is now valid.

```json
{
  "type": "object",
  "properties": {
    "name": {"type": "string"},
    "tags": {"type": "array", "items": {"type": "string"}}
  },
  "required": ["name", "tags"],
  "additionalProperties": false
}
```

This schema checks shape and types. It does not establish whether a tag was supported by the source material. Add the application's semantic checks after structural validation.

## Handle truncation explicitly

If the model output stops after the start of a string, no parser can know the missing characters with certainty. A repair library may produce a syntactically complete value from what remains. That is useful for inspection, but it is a different outcome from recovering the exact intended response.

For important data I record whether the original response finished normally, inspect the generation limit and retry with an appropriate output contract. If partial output is an intended product feature, document which fields can be absent and how callers learn that the result is partial. Do not let repaired punctuation silently imply complete information.

## Improve the next request

JSON Prompt Generator builds a task-and-schema prompt locally. It does not call a model. Give the model an explicit required-field policy and a representation for unknown values, then validate its response independently. If the provider supports a structured-output mechanism, evaluate that documented feature as part of the integration rather than relying on prompt wording alone.

The browser repair workbench accepts up to 5 MB of input and runs processing in a worker with a timeout. It is useful for reproducible small cases. For a large production pipeline, evaluate streaming, retry limits and observability in the service that owns the data. Keep syntax repair, schema validation and business acceptance as separate recorded stages.

[jsonrepair maintenance and API](https://github.com/josdejong/jsonrepair) · [JSON Schema validation](https://json-schema.org/draft/2020-12/json-schema-validation)
