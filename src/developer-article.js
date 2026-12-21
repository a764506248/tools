export function developerArticle(item, rows, esc, icon) {
  const article = JSON.parse(item.example);
  const reference = article.family === "reference";
  const exampleHash =
    article.family === "media" || reference ? "#work" : `#case=${article.slug}`;
  const toolLink = (id) => {
    const tool = rows.find((row) => row.kind === "tools" && row.slug === id);
    return tool
      ? `<a class="next-tool" href="/tools/${id}/${id === article.tool ? exampleHash : ""}">${esc(tool.title)} ${icon("ArrowRight", 16)}</a>`
      : "";
  };
  return `<div class="reading lesson"><article class="manual">
    <h1>${esc(article.title)}</h1><div class="byline"><a href="/about/">binorytools</a> · <time datetime="${article.date}">${article.date}</time></div>
    <nav class="guide-toc" aria-label="On this page">${article.headings.map((heading) => `<a href="#${heading.id}">${esc(heading.text)}</a>`).join("")}</nav>
    ${article.html}
    ${reference ? `<p class="note">Public sources reviewed on ${article.date}. Platform instructions follow the linked official help pages.</p>` : article.family === "media" ? `<p class="note">Browser measurements recorded on ${article.date} with the downloadable synthetic PNGs in this article. Encoder and fixture checks are available in the <a href="https://github.com/a764506248/tools/blob/main/tests/png-compression.test.mjs">PNG regression tests</a>. Browser-dependent export sizes can vary.</p>` : article.family === "mcp-jsonl" ? `<p class="note">Examples and file-reading boundaries checked on ${article.date} with synthetic inputs. See the <a href="https://github.com/a764506248/tools/blob/main/tests/mcp-jsonl.test.mjs">MCP and JSONL regression tests</a>. MCP checks cover configuration structure. JSONL file limits and diagnostics appear in the tool.</p>` : article.family === "token" ? `<p class="note">Generator and worked examples checked on ${article.date}. Synthetic encoding fixtures and runnable examples are covered in the <a href="https://github.com/a764506248/tools/blob/main/tests/token.test.mjs">token regression tests</a>. Generated values vary on each run.</p>` : `<p class="note">Worked examples checked on ${article.date} with Node.js 26.5.0 and Chrome 159. Synthetic fixtures and regression checks are available in the <a href="https://github.com/a764506248/tools/blob/main/tests/developer-tools.test.mjs">test source</a>. ${article.tool === "jsonb-query-builder" ? "PostgreSQL statements use a local PGlite test engine. JDBC integration depends on the receiving Java application." : ""}</p>`}

    ${article.tool ? `<section><h2>${reference ? "Try the related tool" : "Try the worked example"}</h2>${toolLink(article.tool)}</section>` : ""}
    </article><aside><div class="reader-links">${article.tool || article.tools.length ? `<section><h2>Tools for this guide</h2>${[article.tool, ...article.tools].map(toolLink).join("")}</section>` : ""}
    <section><h2>Related guides</h2>${article.related
      .map((id) => {
        const guide = rows.find(
          (row) => row.kind === "guides" && row.slug === id,
        );
        return guide
          ? `<a class="next-tool" href="${guide.path}">${esc(guide.title)}</a>`
          : "";
      })
      .join("")}</section></div></aside></div>`;
}
