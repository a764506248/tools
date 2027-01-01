// Work with arrays so numeric header names and leading zeros stay in file order.
export function repeatRows(parser, source, options, t) {
  const { data, errors } = parser.parse(source, { skipEmptyLines: true });
  const error = errors.find((e) => e.type !== "Delimiter");
  if (error) throw Error(error.message);
  const [headers, ...rows] = data;
  if (
    !headers?.length ||
    headers.some((h) => !h.trim()) ||
    new Set(headers).size !== headers.length
  )
    throw Error(
      t(
        "Use distinct, nonempty headers.",
        "请使用非空且不重名的表头。",
        "空欄や重複のない列名を使ってください。",
      ),
    );

  const candidates = headers.filter((h) =>
    /^(qty|quantity|count|units|数量|個数|件数)$/i.test(h.trim()),
  );
  // A pasted table can have multiple quantity-like columns. Never carry the
  // sample selection into a different header layout.
  const previous = options.previousHeaders;
  const sameLayout =
    !previous ||
    (previous.length === headers.length &&
      previous.every((name, i) => name === headers[i]));
  const quantity =
    sameLayout && headers.includes(options.quantity)
      ? options.quantity
      : candidates.length === 1
        ? candidates[0]
        : "";
  options.onColumns?.(headers, quantity);
  if (!quantity)
    throw Error(
      t(
        "Choose a quantity column.",
        "请选择数量列。",
        "数量の列を選択してください。",
      ),
    );
  const index = headers.indexOf(quantity);
  const json = options.mode === "repeat-json";
  const csvLine = (cells) => parser.unparse([cells], { escapeFormulae: true });
  const lines = json ? [] : [csvLine(headers)];
  let count = 0,
    skipped = 0,
    size = lines[0]?.length || 0;
  for (const [i, cells] of rows.entries()) {
    const label = t("Record ", "数据记录 ", "データ行 ") + (i + 1) + " · ";
    if (cells.length !== headers.length)
      throw Error(
        label +
          t(
            "Column count differs from the header.",
            "列数和表头不一致。",
            "列数が見出しと異なります。",
          ),
      );
    const value = cells[index].trim();
    if (!/^\d+$/.test(value))
      throw Error(
        label +
          quantity +
          t(
            " must be a whole number ≥ 0.",
            " 必须是非负整数。",
            " は 0 以上の整数にしてください。",
          ),
      );
    const n = Number(value);
    if (!n) {
      skipped++;
      continue;
    }
    count += n;
    if (count > 10000)
      throw Error(
        t(
          "Limit the output to 10,000 rows.",
          "展开后最多 10,000 行。",
          "展開後の上限は 10,000 行です。",
        ),
      );
    cells[index] = "1";
    const line = json
      ? JSON.stringify(Object.fromEntries(headers.map((h, j) => [h, cells[j]])))
      : csvLine(cells);
    size += (line.length + 4) * n;
    if (size > 5000000)
      throw Error(
        t(
          "Output too large. Split the input.",
          "输出过大，请分批处理。",
          "出力が大きすぎます。分割してください。",
        ),
      );
    for (let j = 0; j < n; j++) lines.push(line);
  }
  options.onSummary?.(
    rows.length +
      " → " +
      count +
      t(" rows", " 行", " 行") +
      (skipped
        ? t(
            " · Skipped zero quantities: ",
            " · 跳过零数量记录 ",
            " · 数量ゼロを除外 ",
          ) + skipped
        : ""),
  );
  return json
    ? lines.length
      ? "[\n  " + lines.join(",\n  ") + "\n]"
      : "[]"
    : lines.join("\r\n");
}
