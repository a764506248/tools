import { developerGuides } from "./developer-guides.js";
import { jwtGuides } from "./jwt-guides.js";
import { jwtSample } from "./jwt-samples.js";
export function jwtArticle(item, esc, icon) {
  const a = JSON.parse(item.example);
  const inline = (text) => esc(text).replace(/`([^`]+)`/g, "<code>$1</code>");
  const fig = (title, code) =>
    `<figure><figcaption>${icon("Code", 17)}${esc(title)}</figcaption><pre><code>${esc(code)}</code></pre></figure>`;
  return `<div class="reading lesson"><article class="manual">
    <h1>${esc(a.title)}</h1>
    <div class="byline"><a href="/about/">binorytools</a> · <time datetime="2026-12-16">2026-12-16</time>${a.updated ? ` · Updated <time datetime="${a.updated}">${a.updated}</time>` : ""}</div>
    <p>${inline(a.lead)}</p>
    ${fig("Synthetic JWT with a demo signature", jwtSample)}
    <a class="next-tool" href="/tools/jwt-decoder/#jwt-example=${a.slug}">Try this example in JWT Decoder ${icon("ArrowRight", 16)}</a>
    ${a.sections.map((s) => `<section><h2>${esc(s.heading)}</h2>${s.paragraphs.map((p) => `<p>${inline(p)}</p>`).join("")}${s.code ? fig("Worked example", s.code) : ""}</section>`).join("")}
    <div class="references">References ${a.sources.map(([name, href]) => `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(name)} ${icon("ArrowUpRight", 14)}</a>`).join("")}</div>
    </article><aside><div class="reader-links"><section><h2>Tools for this guide</h2>
    <a class="next-tool" href="/tools/jwt-decoder/">JWT Decoder ${icon("ArrowRight", 16)}</a>
    <a class="next-tool" href="/tools/${a.companion}/">${esc(
      a.companion
        .split("-")
        .map((x) => (x === "jwt" ? "JWT" : x === "json" ? "JSON" : x))
        .join(" "),
    )} ${icon("ArrowRight", 16)}</a></section>
    <a class="next-tool" href="/tools/jwt-verifier/">Signature & claims verifier ${icon("ArrowRight", 16)}</a>
    <section><h2>Related JWT guides</h2>${a.related
      .map((id) => {
        const g = [...jwtGuides, ...developerGuides].find((g) => g.slug === id);
        return `<a class="next-tool" href="/guides/${id}/">${esc(g.title)}</a>`;
      })
      .join("")}</section></div></aside></div>`;
}
