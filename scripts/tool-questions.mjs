// A block starts with the tool slug. Each question has one row per locale
// in the same en, zh, ja order as the handbook. Only the build reads this file.
export function addToolQuestions(book, text) {
  const seen = new Set();
  for (const block of text.trim().split(/\r?\n\s*\r?\n/)) {
    const [slug, ...rows] = block.split(/\r?\n/);
    const entry = book.get(slug);
    if (!entry || seen.has(slug) || !rows.length || rows.length % 3)
      throw Error("Invalid question block for " + slug);
    seen.add(slug);
    entry.localized.forEach((page, i) => {
      const pairs = [];
      for (let j = i; j < rows.length; j += 3) {
        const fields = rows[j].split("|").map((field) => field.trim());
        if (fields.length !== 2 || !fields[1] || !/[?？]$/.test(fields[0]))
          throw Error(
            "Invalid question or answer for " + slug + ": " + rows[j],
          );
        pairs.push(fields);
      }
      page.faq.unshift(...pairs);
      for (const index of [0, 1]) {
        const values = new Set(page.faq.map((pair) => pair[index]));
        if (values.size !== page.faq.length || values.size < 3)
          throw Error("Need three distinct questions and answers for " + slug);
      }
    });
  }
  for (const slug of book.keys())
    if (!seen.has(slug)) throw Error("Missing questions for " + slug);
}
