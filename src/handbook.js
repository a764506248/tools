import { toolQA } from "./tool-qa.js";

// The three rows following each header are English, Chinese and Japanese.
export function readHandbook(text, tools) {
  const ids = new Set(tools.map(([id]) => id));
  const book = new Map();
  for (const block of text.trim().split(/\r?\n\s*\r?\n/)) {
    const [header, ...translations] = block.split(/\r?\n/);
    const [id, next, ...example] = header.split("|");
    if (
      !ids.has(id) ||
      !ids.has(next) ||
      next === id ||
      !example.length ||
      book.has(id) ||
      translations.length !== 3
    )
      throw Error("Invalid example or related tool: " + header);
    const localized = translations.map((row) => {
      const fields = row.split("|");
      if (fields.length < 8 || fields.length % 2 !== 0 || fields.some((s) => !s.trim()))
        throw Error(
          "Check handbook fields for " + id + " (" + fields.length + ")",
        );
      const [intro, a, b, c, ...answers] = fields;
      const faq = [];
      for (let i = 0; i < answers.length; i += 2)
        faq.push([answers[i], answers[i + 1]]);
      return {
        intro,
        steps: [a, b, c],
        example: example.join("|").replaceAll("↵", "\n"),
        faq,
      };
    });
    book.set(id, { next, localized });
  }
  for (const id of ids)
    if (!book.has(id)) throw Error("Missing handbook entry for " + id);
  return book;
}

export function handbook({
  entry,
  item,
  l,
  icon,
  esc,
  next,
  root,
  extra,
  links,
}) {
  const how = l(
    "How to use " + item.title,
    item.title + "怎么用",
    item.title + "の使い方",
  );
  const qa = l("Frequently asked questions", "常见问题", "よくある質問");
  const related = l("Related tools", "相关工具", "関連ツール");
  const community = toolQA[item.slug];
  const answers = community
    ? [...entry.faq, [...l(...community.localized), community.source]]
    : entry.faq;
  return `<div class="reading">
    <article class="manual">
      <section id="faq"><h2>${qa}</h2>${answers.map(([q, a, source], index) => {
        let link = "";
        if (source) {
          const [site, url] = source;
          const label = l(`Original discussion on ${site}`, `${site} 原帖`, `${site} の元の投稿`);
          link = `<p><a href="${esc(url)}">${esc(label)}</a></p>`;
        }
        return `<div id="faq-${index + 1}" class="answer"><h3>${esc(q)}</h3><p>${esc(a)}</p>${link}</div>`;
      }).join("")}</section>
      <section id="how">
        <h2>${esc(how)}</h2>
        <p>${esc(entry.intro)}</p>
        <ol>${entry.steps.map((step) => `<li>${esc(step)}</li>`).join("")}</ol>
        <figure><figcaption>${icon("Code", 17)}${l("Worked example", "示例", "具体例")}</figcaption><pre><code>${esc(entry.example)}</code></pre></figure>
        <a class="next-tool" href="${root + next.path}">${l("Continue with", "接着使用", "次に使うツール")} ${esc(next.title)} ${icon("ArrowRight", 16)}</a>
      </section>
      ${entry.story ? `<section class="notes"><h2>${esc(entry.story.heading)}</h2><p>${esc(entry.story.first)}</p><p>${esc(entry.story.second)}</p></section>` : extra}
    </article>
    <aside><div class="reader-links">
      <section><h2>${l("On this page", "本页目录", "このページの内容")}</h2>
      <a href="#work">${icon(item.icon, 17)}${esc(item.title)}</a>
      <a href="#faq">${icon("MessageCircleQuestion", 17)}${qa}</a>
      <a href="#how">${icon("BookOpen", 17)}${l("Instructions & example", "用法与示例", "使い方と例")}</a></section>
      ${links ? `<section><h2>${related}</h2>${links}</section>` : ""}
    </div></aside>
  </div>`;
}
