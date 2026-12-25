When comparing Claude alternatives for a JSON workflow, begin with a record your application can verify. A useful migration check preserves the input, expected values and schema in one place. That makes each model's response comparable and keeps the receiving application's requirements visible.

The example below uses a synthetic invoice task. I checked its valid and invalid records against the same JSON Schema. You can use those checks as an acceptance test while evaluating a provider. Record model observations from your own runs alongside the provider and settings used.

## Define the task before selecting a model

Use this short source sentence as the extraction input.

```text
Invoice 0007 totals USD 19.50.
```

The expected application record is deliberately small.

```json
{"invoice_id":"0007","amount":19.5,"currency":"USD"}
```

The identifier is a string so its leading zeros survive. The amount is a JSON number, and the currency uses the application's chosen code. Put these expectations in the task notes so a visually plausible answer can be checked field by field.

## Validate a fixed JSON Schema

Paste the expected record into the [JSON Schema Validator](/tools/json-schema-validator/#work) and paste this schema into the JSON Schema field.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "properties": {
    "invoice_id": {"type":"string","pattern":"^[0-9]{4}$"},
    "amount": {"type":"number","minimum":0},
    "currency": {"type":"string","enum":["USD"]}
  },
  "required": ["invoice_id","amount","currency"],
  "additionalProperties": false
}
```

The record above passes. Now run the following cases against the same schema.

| Change to the record | Expected result | Requirement being checked |
| --- | --- | --- |
| Set amount to the string `"19.50"` | Fails | Numeric field type |
| Remove currency | Fails | Required property |
| Set invoice_id to `"7"` | Fails | Four-digit identifier format |
| Add a field named explanation | Fails | Accepted property set |
| Keep the original record | Passes | Baseline contract |

These results are schema checks on synthetic records. When a provider returns an answer, inspect its values as well. A schema can accept the wrong four-digit invoice identifier, so compare it with the source sentence and expected record. [Compare the records with JSON Diff](/tools/json-diff/).

## Check the documented output feature

OpenAI documents Structured Outputs with a supplied JSON Schema and describes handling incomplete responses, refusals and API errors. Evaluate those response paths along with a completed record. [OpenAI structured output documentation](https://developers.openai.com/api/docs/guides/structured-outputs).

Gemini documents schema-based structured output and SDK integration. Check the schema features used by your application and the format returned by the SDK you select. [Gemini structured output documentation](https://aistudio.google.com/docs/structured-output).

Ollama documents structured output for local use, including passing a schema in the format field. Test the selected local model with the same source input and acceptance conditions. [Ollama structured output documentation](https://docs.ollama.com/capabilities/structured-outputs).

The documentation establishes which feature to investigate. Run results should identify the exact model, API or local runtime, prompt, schema and settings. Keep source-document dates with that record so future comparisons can be reproduced.

## Record failures alongside successful records

Add inputs with an absent amount, a different currency and an ambiguous identifier. Define the application's intended error handling before evaluating those cases. A migration can require explicit handling for incomplete source data as well as a schema for completed records.

Track observed response time, failures and actual usage for each run. Keep the raw response and the validated application record as separate fields in your experiment notes. This makes a retry, schema error or value correction visible when you review the comparison later.

For fenced output or malformed syntax, follow the existing [JSON repair and schema validation guide](/guides/json-repair-vs-schema-validation/). For the wider event, read the [Declaude overview](https://declaude.binorytools.com/guides/declaude/). The [community discussion](https://declaude.binorytools.com/#comments) can hold a reproducible task and the observed result from your own comparison.

For a saved Claude Messages API response, begin with its stop reason before comparing extracted records. The [Claude JSON Output Checker](/tools/claude-json-output-checker/#work) checks that boundary locally. Follow the [schema_enforcement_failed troubleshooting guide](/guides/claude-schema-enforcement-failed/) for a failed response, a truncated result and a syntactically valid record with the wrong field type.
