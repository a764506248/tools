When a Claude response fails JSON parsing, I first inspect the complete API message. That preserves the stop reason and the content blocks, which helps me decide whether there is a completed answer to validate. A neatly formatted object alone can hide an interrupted turn.

This walkthrough uses synthetic saved responses. You can reproduce each result in the [Claude JSON Output Checker](/tools/claude-json-output-checker/#work). The checks run locally in your browser with a schema you supply. They work without an API key or a paid model call.

## Check the stop reason before parsing JSON

Anthropic documents `schema_enforcement_failed` for models later than Claude 5.5. A response can have HTTP 200, missing or incomplete content, and a billable response. Its SDK does not automatically retry this stop reason. The documented recovery begins by discarding that response and reviewing possible server-tool side effects before retrying. These details were reviewed on December 25, 2026. [Official troubleshooting documentation](https://platform.claude.com/docs/en/build-with-claude/structured-outputs/troubleshooting#the-stop-reason-is-schema_enforcement_failed)

Open the checker, select **Messages API response**, and click **Use sample**. It loads this deliberately incomplete example and an invoice schema.

```json
{
  "type": "message",
  "role": "assistant",
  "stop_reason": "schema_enforcement_failed",
  "content": [
    {"type": "text", "text": "{\"invoice_id\":\"0007\",\"amount\":"}
  ]
}
```

The report returns `usable: false`, preserves the stop reason, and leaves `jsonValid` and `schemaValid` as `null`. Those nulls mean the checks have not run. This response stopped before the checker could treat its text as a completed JSON answer.

This distinction matters when the partial text happens to parse. For example, an early object may be valid JSON even though a later stage of the response failed. Changing its stop reason in a saved file changes the evidence. Keep the original response when investigating an incident.

## Diagnose a Claude incomplete JSON response

Change the synthetic response's stop reason to `max_tokens` and run it again. The report continues to block consumption, with advice to review the output budget. The token allowance and generated text require investigation together. Anthropic's documentation says thinking and some unreturned output can contribute to the allowance. [Output-limit troubleshooting](https://platform.claude.com/docs/en/build-with-claude/structured-outputs/troubleshooting#the-json-is-cut-off)

Record the configured limit, usage fields, prompt and schema in your private diagnostic record. Compare the expected record size with the result. An amount cut off after a decimal point cannot be recovered by adding a closing brace. Obtain the complete value from the source or a fresh completed response.

For an exported stream, first reconstruct the final message using the SDK's stream handling. This checker accepts a complete non-streaming Messages API message. Pasting individual SSE events into the message field produces an input error. OpenAI-compatible response envelopes and Bedrock error wrappers also need their platform-specific handling before this workflow applies.

## Validate Claude JSON output against your schema

Select **JSON value**, then click **Use sample**. The sample invoice contains an amount represented as a string.

```json
{"invoice_id":"0007","amount":"19.50","currency":"USD"}
```

Use this schema in the second field.

```json
{
  "type": "object",
  "properties": {
    "invoice_id": {"type": "string"},
    "amount": {"type": "number"},
    "currency": {"type": "string", "enum": ["USD"]}
  },
  "required": ["invoice_id", "amount", "currency"],
  "additionalProperties": false
}
```

The expected result is `jsonValid: true`, `schemaValid: false`, and an error at `/amount`. Change the amount to the number `19.5` and rerun. That passes the local checks. The identifier stays a string so the leading zeros survive.

| Synthetic change | Expected report |
| --- | --- |
| Remove `currency` | Required-property error |
| Add `debug: true` | Additional-property error |
| Change currency to `EUR` | Enum error |
| Repeat the `amount` key | Invalid JSON diagnostic for duplicate keys |
| Clear the schema field | `schema-needed`, with `usable: false` |

A passing schema still needs a source comparison. The wrong invoice identifier could satisfy every rule in this schema. Compare each accepted value with your input document before saving it to your application. Use the general [JSON Schema Validator](/tools/json-schema-validator/#work) for standalone records and further schema experiments.

## Handle refusals and tool turns explicitly

With `refusal`, the checker returns guidance to review the request. With `tool_use`, it directs you to your application's tool handler. Each tool needs its own input schema and execution policy. After the tool loop completes, check the final text response against the answer schema.

For `end_turn`, the checker inspects the last text block. Earlier text may accompany a server-tool step. Missing final text, invalid JSON and schema mismatch each produce a separate report. A Markdown fence is reported as invalid JSON, preserving the pasted content for your review.

## Bound retries and preserve evidence

In an application, set a retry limit, a time budget and a usage budget before issuing another model request. Record each attempt with the model identifier and stop reason. Check whether an external operation has already completed before repeating it. Keep the original failure available for debugging, with credentials and personal data removed from any public example.

The [JSON Repair tool](/tools/json-repair/#work) can help inspect malformed syntax. Review any inferred structure against the original source before accepting its output. The [repair versus schema validation guide](/guides/json-repair-vs-schema-validation/) explains the next checks. For a provider change, use the fixed acceptance record in [Claude alternatives for JSON workflows](/guides/claude-alternatives-json-workflows/).

The examples here verify local response handling. Observed model failure rates, latency and actual charges require your own API run records. Keep those measurements with their date and settings when deciding whether to retry, adjust the task or test a migration.
