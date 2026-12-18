Required and nullable describe different properties of JSON data. I test an absent field, a present null and a present value separately before deciding which schema matches an API contract. Treating all three as "empty" can make a validation rule accept incomplete requests or reject a legitimate explicit null.

## Build a three-case fixture

Use this schema in JSON Schema Validator:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "properties": {"age": {"type": ["integer", "null"]}},
  "required": ["age"],
  "additionalProperties": false
}
```

Now run the following inputs independently:

| Input | Expected result | Reason |
|---|---|---|
| `{}` | Fails | The age property is absent |
| `{"age":null}` | Passes | Age exists and null is an allowed type |
| `{"age":3}` | Passes | Age exists and is an integer |
| `{"age":"3"}` | Fails | A string is not an integer or null |

The automated suite checks these results and verifies that a failing string value remains a string. The tool does not coerce it into a number to make validation succeed.

## Understand what properties does

Listing age under properties describes how that value is validated when present. It does not itself require the property to appear. The required array supplies the existence rule at that object level.

If I remove required from the schema above, an empty object becomes acceptable. If I remove null from the type array while keeping required, age must exist and contain an integer. These are independent changes, and each can be tested with the same small fixture.

The word required in prose also needs a precise contract. An application may require a nonempty string, a nonzero quantity or an ID that exists in a database. The JSON Schema required keyword only requires a property name to be present. Other constraints or application checks supply the remaining conditions.

## Apply rules at each nested level

A nested object needs its own properties and required rules. Requiring profile at the top level does not automatically require profile.name. Conversely, a nested required list does not make the parent property mandatory unless the parent object's rule requires it.

I first validate each level with an intentionally missing property, then test the combined object. This avoids a large schema where an apparently strict inner definition is never applied because the parent field is optional or has another allowed type.

## Keep update semantics separate

In a PATCH-style API, omission can mean "leave this field unchanged," while null can mean "clear this field." Another API may reject null entirely. These are application semantics that should influence the schema selected for that endpoint.

Do not reuse a full-create schema for partial updates without considering required fields. Likewise, a database column allowing SQL NULL does not automatically imply that an API's JSON property permits the JSON null value. Map each boundary deliberately.

## Verify the validator configuration

The workbench supports draft 2020-12 and draft-07, keeps values unchanged and reports all collected validation errors. Format values are annotations here, and remote references are not fetched. Use self-contained local definitions when sharing the example.

I keep duplicate-name and unsafe-integer checks before schema validation so that ordinary parsing cannot silently remove evidence or round an identifier. New IDs that may exceed a consumer's safe range should use a string contract.

A clear JSON Schema required vs null rule can be explained with the four cases above. Keeping those cases beside the schema makes a later API change reviewable and helps callers understand whether to omit a field, send null or send a typed value.

[JSON Schema required](https://json-schema.org/understanding-json-schema/reference/object#required) · [JSON Schema null](https://json-schema.org/understanding-json-schema/reference/null)
