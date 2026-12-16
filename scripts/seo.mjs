import { jwtGuides } from "../src/jwt-guides.js";
import { formatterGuides } from "../src/formatter-guides.js";
import fs from "node:fs";
import { XMLParser } from "fast-xml-parser";
import { execFileSync } from "node:child_process";

const cli = process.env.CLAUDE_SEO_BIN || "claude-seo";
const check = (...args) =>
  JSON.parse(execFileSync(cli, ["run", ...args], { encoding: "utf8" }));
const origin = new URL(process.argv[2] || "http://localhost:8787").origin;
const sitemap = await fetch(origin + "/sitemap-en-tools.xml");
if (!sitemap.ok)
  throw Error("Missing English tools sitemap: " + sitemap.status);
const published = new XMLParser()
  .parse(await sitemap.text())
  .urlset.url.map(({ loc }) => new URL(loc).pathname);
const pages = [
  "/",
  "/tools/",
  "/roadmap/",
  ...published,
  "/guides/",
  ...jwtGuides.map((g) => "/guides/" + g.slug + "/"),
  ...formatterGuides.map((g) => "/guides/" + g.slug + "/"),
  "/guides/fix-json-syntax/",
  "/guides/url-encode-special-characters/",
];
const dest = "generated/seo/";
fs.mkdirSync(dest, { recursive: true });
const lines = [
  "# SEO page checks",
  "",
  origin,
  "",
  "| Page | Title characters | Description characters | Words | Links | Findings |",
  "| --- | ---: | ---: | ---: | ---: | --- |",
];
for (const path of pages) {
  const url = origin + path;
  const response = await fetch(url, { redirect: "manual" });
  if (response.status !== 200) throw Error(url + " " + response.status);
  const base = dest + path.replaceAll("/", "_");
  const headers = base + ".headers.json",
    file = base + ".html";
  fs.writeFileSync(
    headers,
    JSON.stringify(Object.fromEntries(response.headers)),
  );
  fs.writeFileSync(file, await response.text());
  const result = check(
    "page_checks.py",
    "--file",
    file,
    "--base-url",
    url,
    "--headers-json",
    headers,
  );
  const {
    title,
    title_length,
    meta_description,
    meta_description_length,
    word_count,
    links,
  } = result.facts;
  result.template = check(
    "metadata_template.py",
    "--title",
    title,
    "--description",
    meta_description,
    "--json",
  );
  const findings = result.findings.map((x) => x.id);
  if (result.template.templated_count) findings.push("metadata-template");
  if (result.not_checked?.length) findings.push("incomplete");
  console.log(path, findings);
  lines.push(
    "| " +
      [
        path,
        title_length,
        meta_description_length,
        word_count,
        links.total,
        findings.join(", ") || "—",
      ].join(" | ") +
      " |",
  );
  fs.writeFileSync(base + ".json", JSON.stringify(result, null, 2));
}
fs.writeFileSync(dest + "report.md", lines.join("\n") + "\n");
