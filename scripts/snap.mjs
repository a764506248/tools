import { chromium } from "playwright-core";
const b = await chromium.launch({ channel: "chrome", headless: true });
for (const width of [1360, 390]) {
  const p = await b.newPage({ viewport: { width, height: 980 } });
  p.on("pageerror", console.error);
  await p.goto("http://localhost:8787/", { waitUntil: "networkidle" });
  await p.screenshot({ path: "/tmp/browser-tools" + width + ".png" });
}
await b.close();
