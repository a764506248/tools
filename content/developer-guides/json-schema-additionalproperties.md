I use additionalProperties to make an API's unknown-field policy visible. A schema that validates known properties can still allow unexpected fields unless it says otherwise. This matters for mistyped names, generated model output and custom-field systems where some boundaries should remain open while others are deliberately closed.

## Reject one extra top-level field

Run JSON Schema Validator with this schema and the two example objects. The first passes. The second fails because debug is not a listed property.

```json
{
  "type": "object",
  "properties": {"age": {"type": "integer"}},
  "required": ["age"],
  "additionalProperties": false
}
```

```json
{"age":3}
```

```json
{"age":3,"debug":true}
```

The site's automated test covers the extra-property failure. The workbench reports it and retains the original data. It does not delete debug silently and present the remaining object as if the producer sent that smaller value.

## Close the level you intend to close

An additionalProperties rule applies to the object described by that schema. It does not automatically close every nested object. If profile contains its own fields, give the profile schema an explicit policy as well.

```json
{
  "type": "object",
  "properties": {
    "profile": {
      "type": "object",
      "properties": {"name": {"type": "string"}},
      "additionalProperties": false
    }
  },
  "additionalProperties": false
}
```

Here a top-level unexpected field and an unexpected property inside profile are both rejected. Profile itself is optional because it is not in a required array. Add that rule separately if the API requires it.

## Consider intentional extension points

A custom_fields object may deliberately accept user-defined keys while a surrounding envelope rejects unknown fields. Closing the envelope does not mean every object must be closed. Define which names, value types and size limits are permitted at the extension point.

For a JSONB-backed API, the server must still enforce authorization and any field-level policy. A database accepting a JSON object does not establish that arbitrary client fields are permitted. The companion Java/PostgreSQL guide keeps validation and parameterized persistence as separate stages.

## Be careful when composing schemas

An additionalProperties rule and properties defined in another schema branch can interact in ways that surprise authors. Test composed allOf, anyOf or reference-based schemas with the specific draft and validator configuration being used. Draft 2020-12 also provides unevaluatedProperties for rules based on which properties were evaluated through composition.

I do not fix a composition failure by turning off strict validation globally. I reduce it to a fixture with one expected field and one extension, then determine which branch evaluated each property. Keep that result with the schema version so another runtime can reproduce the same contract.

## Decide how to handle unknown input

An API can reject unknown fields, preserve them in an explicit extension object or transform them in a separately documented stage. Silent deletion is a different policy from validation. The workbench intentionally leaves the data unchanged so the reported error remains inspectable.

For LLM-generated JSON, an extra property might indicate a prompt mismatch rather than malicious input. Rejection still makes the contract explicit. Correct the producer or retry according to the application's policy instead of assuming a valid JSON object already matches the expected schema.

A useful `json schema additionalproperties false` test therefore includes a passing object, an extra top-level field, a nested extra field and an omitted optional object. These small cases show exactly which boundary is closed and prevent a seemingly strict schema from leaving an unintended level open.

[JSON Schema additional properties](https://json-schema.org/understanding-json-schema/reference/object#additionalproperties) · [Draft 2020-12 unevaluated vocabulary](https://json-schema.org/draft/2020-12/json-schema-core)
