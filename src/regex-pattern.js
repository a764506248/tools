export function patternFromExamples(source, digits = false) {
  const examples = [...new Set(source.split(/\r?\n/).filter(Boolean))];
  if (
    !examples.length ||
    examples.length > 30 ||
    examples.some((value) => value.length > 80)
  )
    throw Error("Enter 1–30 examples, each up to 80 characters.");
  const escape = (value) => value.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  const patterns = examples.map((value) =>
    digits
      ? value
          .split(/([0-9]+)/)
          .map((part, index) =>
            index % 2 ? "[0-9]{" + part.length + "}" : escape(part),
          )
          .join("")
      : escape(value),
  );
  return "^(?:" + [...new Set(patterns)].join("|") + ")(?![\\s\\S])";
}

export function regexMatches(pattern, flags, text) {
  const regex = new RegExp(pattern, flags);
  const matches = regex.global
    ? text.matchAll(regex)
    : [regex.exec(text)].filter(Boolean);
  const output = [];
  for (const match of matches) {
    output.push({
      index: match.index,
      match: match[0],
      captures: match.slice(1),
      groups: match.groups,
    });
    if (output.length === 1000) break;
  }
  return output;
}
