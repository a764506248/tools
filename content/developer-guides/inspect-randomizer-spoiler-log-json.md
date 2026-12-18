If I receive an OOT / Majora's Mask combo randomizer spoiler log JSON file, I first preserve the original file and identify its generator and version. The task here is local data inspection: finding sections, following a path and checking the representation. A JSON viewer does not generate a seed, prove that a run is beatable or establish compatibility with a particular game build.

## Confirm the actual file format

A .json extension is a useful hint, but the contents decide whether the file is JSON. Open a copy in JSON Viewer and inspect the root value. A plain-text spoiler document or an HTML download page will not become JSON merely by renaming its extension.

Look for version, settings, seed and location-related information according to the generating project's documentation. The OoTMM project has its own spoiler-log documentation; formats from another randomizer should not be assumed interchangeable. Those names and their nesting can change between versions. Do not replace the original file with a converted representation until you know whether another tool expects the exact source format.

## Practice on a clearly synthetic log

The following example is invented to demonstrate navigation. It is not a claimed schema for a particular randomizer release and contains no real game spoiler locations.

```json
{
  "generator": {"name":"demo-randomizer","version":"test-1"},
  "seed": "demo-seed",
  "locations": {
    "demo.region": {"reward":"demo-item","reachable":true}
  }
}
```

In JSON Viewer, expand generator and locations. Search for demo-item and compare the displayed path with the raw key. The region name deliberately contains a dot, so selecting it with JSONPath requires a literal-name step.

```text
$.locations['demo.region'].reward
```

Run that expression in JSONPath Tester with the synthetic input. The expected result is an array containing demo-item. For a real log, derive the path from the actual file rather than assuming these demonstration field names exist.

## Keep seed inspection and game logic separate

A displayed reachable flag in a log is a claim made by the generator or exporter. A generic viewer cannot independently check the game's logic rules, settings, item placement or patch compatibility. Use the generating project's own version-matched validation tools for those tasks.

Likewise, knowing a seed string may not be enough to reproduce a build without the exact version and settings. Record those alongside any exported log. A readable object is evidence that the JSON parsed; it is not a guarantee that a separate game tool will accept or interpret it correctly.

## Check raw-source ambiguity

Use Duplicate Key Checker if the file contains repeated object names or if two parsers appear to disagree about a value. Ordinary JSON.parse keeps the last value in a duplicate-name example, which can hide earlier text. Keep the raw input so you can compare what the producer actually wrote.

For large numeric-looking identifiers, compare the source digits or retain the string representation provided by the exporter. A value used as a seed or identifier does not need to become a floating-point number merely because its characters are digits.

## Respect the workbench's limits

Start with a small section when a log is too large for convenient browser rendering. The dedicated developer tools accept up to 5 MB; interactive tree performance also depends on structure and device memory. The large-fixture and JSONL guides explain how to make a representative test without claiming that the browser workbench streams arbitrary gigabyte files.

For a useful support report I include generator version, relevant settings, the exact failing path and a minimal synthetic or appropriately shared excerpt. This makes a spoiler-log JSON inspection reproducible while leaving game-specific generation and validation with the project that defines them.

[JSONPath name selectors](https://www.rfc-editor.org/rfc/rfc9535.html) · [JSON syntax and interoperability](https://www.rfc-editor.org/rfc/rfc8259.html)

[OoTMM spoiler-log documentation](https://ootmm.wiki.gg/wiki/Spoiler_Log) · [OoTMM project FAQ](https://ootmm.com/faq)
