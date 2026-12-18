For Java PostgreSQL CRUD with "custom fields" in a JSONB column, I separate validation, SQL parameters and merge semantics. A database column accepting a JSON object does not decide which fields a caller is allowed to set. The browser builder produces SQL templates and separate parameters; the application owns database credentials, execution and authorization.

## Define the row and the JSON boundary

Paste `{"plan":"starter","seats":3}` into PostgreSQL JSONB CRUD Builder. The result includes a table definition and parameterized insert, read, update and delete templates. It does not contact a database.

```sql
CREATE TABLE records (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  custom_fields jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(custom_fields) = 'object')
);
```

The check constrains the top-level JSON value to an object. It does not validate the object's business fields. Use a server-side schema or explicit application validation before persistence, and define which custom fields are permitted for the authenticated caller.

## Keep values out of SQL text

The generated PostgreSQL templates use positional parameters. JDBC uses question-mark placeholders for PreparedStatement. The following insertion pattern adapts that boundary without interpolating the JSON text into SQL:

```java
String sql = "INSERT INTO records (custom_fields) "
    + "VALUES (?::jsonb) RETURNING id, custom_fields";
try (PreparedStatement statement = connection.prepareStatement(sql)) {
    statement.setString(1, validatedJsonText);
    try (ResultSet result = statement.executeQuery()) {
        if (result.next()) {
            String id = result.getString("id");
            String savedJson = result.getString("custom_fields");
            // Return through your API serializer after authorization checks.
        }
    }
}
```

This is an integration template for an existing connection and validated JSON string. The site's automated tests execute the corresponding SQL in a local PostgreSQL-compatible PGlite engine; they do not establish your JDBC driver, connection pool or deployment configuration. Test those parts in the Java application's integration suite.

## Choose replacement or top-level merge

The builder's patch statement uses the JSONB concatenation operator:

```sql
UPDATE records
SET custom_fields = custom_fields || $1::jsonb
WHERE id = $2
RETURNING id, custom_fields;
```

For objects, this merges top-level keys. If the stored object contains `{"nested":{"keep":true}}` and the patch contains `{"nested":{"replace":true}}`, the nested object is replaced as a value. The result does not retain nested.keep. The regression test verifies this behavior so a reader cannot mistake it for a recursive merge.

Define separate semantics for deleting a key, assigning JSON null and leaving a property unchanged. A top-level concatenation does not implement every possible PATCH contract. Use an explicit operation and test for each rule your API exposes.

## Test malicious-looking strings as ordinary data

The SQL test inserts a string containing a quote and a DROP TABLE-looking fragment as a JSON value. Because the value is passed separately, it remains data and the table remains available for read, patch and delete. This tests parameter handling, not the completeness of the application's authorization policy.

Add ownership conditions to production statements when callers must operate only on their own rows. Check affected-row counts and transaction behavior. Avoid a read-modify-write sequence that can overwrite concurrent changes unless the application's locking or version policy covers it.

## Validate types and identifiers at the API boundary

A JSON Schema can require seats to be an integer and reject unexpected privileged fields. Decide whether null is permitted and whether the custom-fields object is an intentional extension point. The companion schema guides provide small fixtures for those choices.

PostgreSQL bigint identifiers can exceed JavaScript's safe integer range even when Java can represent them in a long. Returning the database ID as a string is a practical cross-language contract. Test the complete client/server round trip with an ID beyond that range before treating a successful database insert as an end-to-end result.

[PostgreSQL JSON functions and operators](https://www.postgresql.org/docs/current/functions-json.html) · [PostgreSQL JDBC queries](https://jdbc.postgresql.org/documentation/query/) · [PGlite](https://pglite.dev/)
