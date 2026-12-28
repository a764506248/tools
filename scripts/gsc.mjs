import { readFileSync } from "node:fs";
import { formatterGuides } from "../src/formatter-guides.js";
import { secondary, targets } from "../src/topics.js";
import Papa from "papaparse";

function parseQueries(file) {
  const { data, errors } = Papa.parse(
    readFileSync(file, "utf8").replace(/^\uFEFF/, ""),
    { skipEmptyLines: true },
  );
  const header = data.shift().map((s) => s.trim().toLowerCase());
  const col = (...aliases) => {
    const index = header.findIndex((h) => aliases.includes(h));
    if (index < 0)
      throw Error("Expected Queries.csv with column " + aliases[0]);
    return index;
  };
  const q = col(
    "top queries",
    "query",
    "热门查询",
    "查询",
    "热门查询字词",
    "热门搜索查询",
    "上位のクエリ",
  );
  const c = col("clicks", "点击次数", "点击量", "クリック数");
  const i = col("impressions", "展示", "展示次数", "曝光次数", "表示回数");
  const p = col("position", "average position", "排名", "平均排名", "掲載順位");
  if (errors.length) throw Error(errors[0].message);
  const numeric = (value) => Number(value?.trim().replaceAll(",", "") || NaN);
  const rows = new Map();
  for (const row of data) {
    const query = row[q].toLowerCase().trim();
    if (rows.has(query))
      throw Error("Expected a single period with one row per query.");
    const position = numeric(row[p]),
      impressions = numeric(row[i]),
      clicks = numeric(row[c]);
    if ([impressions, clicks].some((v) => !Number.isFinite(v) || v < 0))
      throw Error("Invalid counts");
    rows.set(query, {
      impressions,
      clicks,
      position:
        Number.isFinite(position) && position > 0 && impressions
          ? position
          : null,
    });
  }
  return rows;
}
const [current, previous] = process.argv.slice(2);
if (!current)
  throw Error("npm run seo:gsc -- current/Queries.csv [previous/Queries.csv]");
const now = parseQueries(current),
  before = previous ? parseQueries(previous) : new Map();
const watch = [
  "url-encoder-decoder",
  "json-formatter",
  ...secondary,
  "json-validator",
  "m3u8-player",
];
const queries = watch.map((slug) => {
  const key =
    slug === "url-encoder-decoder" ? "url encoder" : targets[slug].terms[0];
  return [key, "/tools/" + slug + "/"];
});
for (const slug of ["json-formatter", "json-validator"])
  for (const term of targets[slug].terms.slice(1))
    queries.push([term, "/tools/" + slug + "/"]);
for (const guide of formatterGuides)
  for (const term of guide.terms)
    queries.push([term, "/guides/" + guide.slug + "/"]);
const stats = queries.map(([key, landingPage]) => {
  const data = now.get(key),
    prior = before.get(key);
  return {
    query: key,
    impressions: data?.impressions ?? null,
    previous: prior?.impressions ?? null,
    clicks: data?.clicks ?? null,
    position: data?.position ?? null,
    previousPosition: prior?.position ?? null,
    landingPage,
  };
});
console.table(stats);
const ranked = stats.filter(
  (x) =>
    secondary.some((s) => x.landingPage === "/tools/" + s + "/") &&
    x.position != null,
);
console.log(
  "Six long-tail queries | observed",
  ranked.length,
  "| top 20",
  ranked.filter((x) => x.position <= 20).length,
  "| top 10",
  ranked.filter((x) => x.position <= 10).length,
);
console.log(
  "Null means unavailable. Landing pages are targets. Confirm actual pages under the query filter in Search Console.",
);
