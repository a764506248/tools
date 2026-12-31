import { indexNowKey, indexNowKeyPath, indexNowOrigin } from "../src/indexnow.js";

const inputs = process.argv.slice(2);
if (inputs.length === 0 || inputs.length > 10_000) {
  throw Error("Provide 1–10,000 changed page URLs or paths for binorytools.com.");
}

const pageURLs = inputs.map((input) => {
  const url = new URL(input, indexNowOrigin);
  if (
    url.origin !== indexNowOrigin ||
    url.username || url.password || url.search || url.hash
  ) {
    throw Error("Use a canonical binorytools.com URL without parameters: " + input);
  }
  return url.href;
});
const urlList = [...new Set(pageURLs)];

const keyLocation = indexNowOrigin + indexNowKeyPath;
const verification = await fetch(keyLocation, {
  redirect: "error",
  signal: AbortSignal.timeout(15_000),
});
if (!verification.ok || (await verification.text()).trim() !== indexNowKey)
  throw Error("IndexNow verification file is not available on the live site.");

const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: new URL(indexNowOrigin).hostname,
    key: indexNowKey,
    keyLocation,
    urlList,
  }),
  signal: AbortSignal.timeout(20_000),
});
if (response.status !== 200 && response.status !== 202)
  throw Error(`IndexNow returned HTTP ${response.status}: ${(await response.text()).slice(0, 500)}`);
console.log(`IndexNow received ${urlList.length} URL(s): HTTP ${response.status}.`);
