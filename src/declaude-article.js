import { jsonLd, publisherOrganization } from "./structured-data.js";

const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

export function declaudeArticle(article, guides, base, origin) {
  const url = `${origin}guides/${article.slug}/`;
  const publisher = publisherOrganization("https://binorytools.com");
  const schema = jsonLd({
    "@graph": [
      {
        "@type": "Article",
        "@id": url + "#article",
        headline: article.title,
        description: article.description,
        url,
        mainEntityOfPage: url,
        datePublished: article.date,
        inLanguage: "en",
        isPartOf: { "@id": origin + "#website" },
        author: publisher,
        publisher,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Declaude", item: origin },
          { "@type": "ListItem", position: 2, name: article.title, item: url },
        ],
      },
    ],
  });
  // Markdown is compiled from the repository. Keep local previews within the subsite.
  const body = article.html.replaceAll(
    'href="/guides/',
    `href="${base}/guides/`,
  );
  return `<!doctype html><html lang="en"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${esc(article.title)} | Declaude</title><meta name="description" content="${esc(article.description)}">
    <link rel="canonical" href="${url}"><link rel="icon" href="/favicon-32.png"><link rel="stylesheet" href="/declaude.css">
    <meta property="og:type" content="article"><meta property="og:site_name" content="Declaude">
    <meta property="og:title" content="${esc(article.title)}"><meta property="og:description" content="${esc(article.description)}"><meta property="og:url" content="${url}">
    <meta name="twitter:card" content="summary"><meta name="twitter:title" content="${esc(article.title)}"><meta name="twitter:description" content="${esc(article.description)}">
    ${schema}
  </head><body><div class="page guide-page">
    <header><a class="wordmark" href="${base}/" aria-label="Declaude home">declaude<span>↗</span></a><a class="back-link" href="${base}/#guides">All guides ↗</a></header>
    <main>
      <nav class="breadcrumb" aria-label="Breadcrumb"><a href="${base}/">Declaude</a><span aria-hidden="true">/</span><span>Guide</span></nav>
      <div class="article-heading"><p class="eyebrow">Time to declaude</p>
      <h1>${esc(article.title)}</h1>
      <p class="article-summary">${esc(article.description)}</p>
      <p class="article-meta">Published <time datetime="${article.date}">${article.date}</time>. Public sources reviewed on the same date.</p></div>
      <div class="article-layout"><article class="article-content">${body}<p class="source-note">Platform instructions follow the linked official help pages. Check the current account status and provider instructions when completing these steps.</p></article>
      <aside><nav class="article-toc" aria-label="On this page"><h2>On this page</h2>${article.headings.map((heading) => `<a href="#${esc(heading.id)}">${esc(heading.text)}</a>`).join("")}</nav><a class="discussion-link" href="${base}/#comments">Share your experience ↗</a></aside></div>
      <section class="guide-section"><h2>Continue with Declaude</h2><div class="instruction-grid related-guides">${guides
        .filter((guide) => guide.slug !== article.slug)
        .map(
          (guide) =>
            `<article class="alternative"><h3><a href="${base}/guides/${guide.slug}/">${esc(guide.title)} ↗</a></h3><p>${esc(guide.description)}</p></article>`,
        )
        .join("")}</div></section>
    </main>
    <footer><p>Independent Declaude guides and community discussion.</p><a class="owner" href="https://binorytools.com/">by binorytools</a></footer>
  </div></body></html>`;
}
