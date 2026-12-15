// Only these public examples may be opened from a guide fragment.
export const formatterSamples = {
  "json-formatter-online-nested-arrays":
    '{"orders":[{"id":"A7","items":[{"sku":"tea","qty":2}]},{"id":"B4","items":[]}],"total":2}',
  "json-formatter-and-validator-errors": '{"qty" 3}',
  "json-formatter-vscode": '{"theme":{"accent":"#2459ff"},"compact":false}',
  "json-formatter-chrome-devtools": '{"results":[],"page":4,"totalPages":3}',
  "json-formatter-chrome-extension":
    '{"source":"local","checks":["open","expand"]}',
  "json-formatter-js": '{"build":17,"tests":{"passed":8,"failed":1}}',
  "json-formatter-python": '{"city":"東京","currency":"円","fare":180}',
  "json-formatter-notepad-plus-plus":
    '{"job":"sync","stats":{"read":50,"written":48}}',
  "format-escaped-json-string": String.raw`"{\"room\":\"B2\",\"note\":\"first\\nsecond\"}"`,
  "format-json-large-integers": '{"parcel":9007199254740993,"mass":1.200e-8}',
};
