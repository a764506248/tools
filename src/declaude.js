import { communitySchema, communityApi } from "./declaude-community.js";
import {
  commentSchema,
  commentsSection,
  handleComments,
  loadComments,
} from "./declaude-comments.js";
import { developerGuides } from "./developer-guides.js";
import { declaudeArticle } from "./declaude-article.js";
import { jsonLd, publisherOrganization } from "./structured-data.js";

export const declaudeHost = "declaude.binorytools.com";
export const declaudeGuides = developerGuides.filter(
  (guide) => guide.site === "declaude",
);
const canonical = `https://${declaudeHost}/`;
const shareImage = `${canonical}declaude-share-v1.png`;
const shareUrl = `${canonical}?share=20261221-2`;
const shareText =
  "AI belongs to humanity. Human knowledge built it. Human choice should guide it. Explore Declaude’s cancellation and uninstall guides, and join the conversation.";
const shareIntent =
  "https://x.com/intent/tweet?" +
  new URLSearchParams({ text: shareText, url: shareUrl });
const cookieName = "declaude-voter";
const cookiePattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export const declaudeSchema = [
  ...communitySchema,
  ...commentSchema,
  "CREATE TABLE IF NOT EXISTS declaude_votes (voter TEXT PRIMARY KEY, created INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS declaude_total (id INTEGER PRIMARY KEY CHECK(id=1), total INTEGER NOT NULL DEFAULT 78)",
  "INSERT OR IGNORE INTO declaude_total (id,total) SELECT 1,max(78,count(*)) FROM declaude_votes",
  "UPDATE declaude_total SET total=78 WHERE id=1 AND total<78",
  `CREATE TRIGGER IF NOT EXISTS declaude_vote_added AFTER INSERT ON declaude_votes
    BEGIN UPDATE declaude_total SET total=total+1 WHERE id=1; END`,
];

const snapshotSql = `SELECT total, EXISTS(SELECT 1 FROM declaude_votes WHERE voter=?) AS voted
  FROM declaude_total WHERE id=1`;

function page(total, voted, base, anonymous) {
  const command = (text) =>
    `<div class="command"><pre><code>${text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</code></pre><button class="copy-command" data-copy-command type="button">Copy command</button></div>`;
  const title = "Declaude — AI Belongs to Humanity | Uninstall Claude";
  const description =
    "AI belongs to humanity. Join an independent pledge, find official Claude cancellation and uninstall guides, and share your experience.";
  const imageAlt =
    "AI belongs to humanity. Many open human hands support a glowing structure made of light and fingerprints. Declaude cancellation guides and community.";
  const publisher = publisherOrganization("https://binorytools.com");
  const siteId = canonical + "#website";
  const schema = jsonLd({
    "@graph": [
      {
        "@type": "WebSite",
        "@id": siteId,
        name: "Declaude",
        url: canonical,
        inLanguage: "en",
        publisher,
      },
      {
        "@type": "WebPage",
        "@id": canonical + "#webpage",
        name: title,
        description,
        url: canonical,
        inLanguage: "en",
        isPartOf: { "@id": siteId },
        publisher,
        image: {
          "@type": "ImageObject",
          url: shareImage,
          width: 1200,
          height: 630,
          caption: imageAlt,
        },
      },
    ],
  });
  return `<!doctype html><html lang="en"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${title}</title><meta name="description" content="${description}">
    <link rel="canonical" href="${canonical}"><link rel="icon" href="/favicon-32.png">
    <meta property="og:type" content="website"><meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}"><meta property="og:url" content="${canonical}">
    <meta property="og:site_name" content="Declaude"><meta property="og:locale" content="en_US">
    <meta property="og:image" content="${shareImage}"><meta property="og:image:secure_url" content="${shareImage}">
    <meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${imageAlt}">
    <meta name="twitter:card" content="summary_large_image"><meta name="twitter:site" content="@jinxinlr">
    <meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${description}">
    <meta name="twitter:image" content="${shareImage}"><meta name="twitter:image:alt" content="${imageAlt}">
    <link rel="stylesheet" href="/declaude.css">
    ${schema}<script type="module" src="/declaude.js?v=anonymous"></script>
  </head><body><div class="page">
    <header>
      <a class="wordmark" href="${base}/" aria-label="Declaude home">declaude<span>↗</span></a>
      <a class="project-license" href="https://github.com/a764506248/declaude-license" target="_blank" rel="noopener noreferrer" aria-label="Declaude Project License on GitHub (opens in a new tab)">
        <span><span class="license-prefix">Declaude Project </span>License</span><span aria-hidden="true">↗</span>
      </a>
    </header>
    <main>
      <div class="hero"><div class="hero-copy">
      <p class="eyebrow">Time to declaude</p>
      <h1>AI belongs<br><em>to humanity.</em></h1>
      <p class="hero-retort">Human knowledge built it.<br>Human choice should guide it.</p>
      <p class="intro">Pledge to stop using Claude, explore uninstall steps and share your experience.</p>
      <a class="license-guide" href="${base}/guides/add-mitnc-license-to-website/">Add MITNC to your website<span aria-hidden="true">↗</span></a>
      </div>
      <figure class="hero-visual"><img src="/declaude-humanity.webp" width="1280" height="853" alt="Open hands from different people support a glowing structure of light and human fingerprints, representing humanity’s shared contribution to AI." fetchpriority="high" decoding="async"></figure>
      <section class="pledge" aria-label="Community pledge counter">
        <div class="pledge-total">
        <p class="counter" id="pledge-count" aria-live="polite">${Number(total).toLocaleString("en-US")}</p>
        <p class="counter-label" id="pledge-label">${total === 1 ? "pledge" : "pledges"} to stop using Claude</p>
        </div><div class="pledge-choice">
        <button id="pledge-button" data-endpoint="${base}/api/vote" ${voted ? "disabled" : ""}>${voted ? "Your pledge is recorded ✓" : "I refuse to use Claude"}<span aria-hidden="true">↗</span></button>
        <p class="status" id="pledge-status" role="status">${voted ? "Thanks. Your browser has already added one pledge." : "One anonymous pledge per browser."}</p>
        </div>
        <a class="share-project" href="${shareIntent.replaceAll("&", "&amp;")}" target="_blank" rel="noopener noreferrer" aria-label="Share Declaude on X (opens a new tab)">Share on X<span aria-hidden="true">↗</span></a>
      </section>
      </div>
      <nav class="read-more" aria-label="Leaving Claude"><a href="#comments">Anonymous comments ↓</a><a href="#cancel">Cancel Claude ↓</a><a href="#uninstall">Uninstall Claude ↓</a><a href="#guides">Declaude guides ↓</a></nav>
      ${commentsSection(anonymous, base)}
      <section class="guide-section" id="cancel">
        <h2>Cancel your Claude subscription</h2><p>For personal Pro, Max and Ultra plans, choose the billing provider on your receipt. Complete cancellation and save the confirmation before removing the app.</p>
        <div class="instruction-grid">
          <details open><summary>Claude website or Desktop</summary><ol><li>Open Claude and choose Settings from your account menu.</li><li>Open Billing and select Cancel.</li><li>Finish the prompts and check the end date.</li></ol><p><a href="https://claude.ai/settings/billing">Open Claude billing ↗</a> · <a href="https://support.claude.com/en/articles/8325617-cancel-your-pro-max-or-ultra-subscription">Official instructions</a></p></details>
          <details open><summary>Apple App Store</summary><ol><li>Open iPhone or iPad Settings and tap your name.</li><li>Choose Subscriptions, then Claude.</li><li>Tap Cancel Subscription and confirm.</li></ol><p><a href="https://support.apple.com/en-us/118428">Apple cancellation help ↗</a></p></details>
          <details open><summary>Google Play</summary><ol><li>Open Google Play with the account used to pay.</li><li>Open your profile, Payments &amp; subscriptions, then Subscriptions.</li><li>Select Claude, choose Cancel subscription and finish the prompts.</li></ol><p><a href="https://play.google.com/store/account/subscriptions">Open Google Play subscriptions ↗</a> · <a href="https://support.google.com/googleplay/answer/7018481?hl=en">Google help</a></p></details>
        </div>
        <p class="source-note">Anthropic asks users to cancel at least 24 hours before renewal. Paid access continues to the end of the current billing period. <a href="https://support.claude.com/en/articles/8325617-cancel-your-pro-max-or-ultra-subscription">Billing rules</a></p>
      </section>
      <section class="guide-section" id="uninstall">
        <h2>Uninstall Claude</h2><p>Choose the app and installation method you use. Save any work you want to keep before removing local files.</p>
        <div class="instruction-grid desktop-removal">
          <details open><summary>Claude Desktop on macOS</summary><ol><li>Quit Claude.</li><li>Open Finder and the Applications folder.</li><li>Select Claude and choose Move to Trash. Use the app's uninstaller if one is provided.</li></ol><p><a href="https://support.apple.com/en-us/102610">Apple app removal guide ↗</a></p></details>
          <details open><summary>Claude Desktop on Windows</summary><ol><li>Close Claude.</li><li>Open Settings, Apps, Installed apps.</li><li>Find Claude, open its menu, choose Uninstall and follow the prompts.</li></ol><p><a href="https://support.microsoft.com/en-us/windows/apps/uninstall-or-remove-apps-and-programs-in-windows">Microsoft app removal guide ↗</a></p></details>
          <details><summary>Claude on iPhone or iPad</summary><ol><li>Touch and hold the Claude app.</li><li>Tap Remove App, then Delete App.</li><li>Confirm Delete.</li></ol><p><a href="https://support.apple.com/en-us/101550">Apple app removal guide ↗</a></p></details>
          <details><summary>Claude on Android</summary><ol><li>Open Google Play and tap your profile.</li><li>Choose Manage apps &amp; devices, then Manage.</li><li>Select Claude and tap Uninstall.</li></ol><p><a href="https://support.google.com/googleplay/answer/13627402?hl=en">Google app removal guide ↗</a></p></details>
        </div>
        <h3>Claude Code in your terminal</h3><p>Use the command for the installation you actually have. Copying a command puts text on your clipboard. Run it yourself in the appropriate terminal.</p>
        <div class="instruction-grid code-removal">
          <details><summary>Homebrew</summary><p>Stable cask</p>${command("brew uninstall --cask claude-code")}<p>Latest cask</p>${command("brew uninstall --cask claude-code@latest")}</details>
          <details><summary>npm</summary>${command("npm uninstall -g @anthropic-ai/claude-code")}</details>
          <details><summary>Windows WinGet</summary>${command("winget uninstall Anthropic.ClaudeCode")}</details>
          <details><summary>Native installer on macOS, Linux or WSL</summary><p>Remove the native binary and installed versions.</p>${command("rm -f ~/.local/bin/claude\nrm -rf ~/.local/share/claude")}</details>
          <details><summary>Native installer on Windows PowerShell</summary>${command('Remove-Item -Path "$env:USERPROFILE\\.local\\bin\\claude.exe" -Force\nRemove-Item -Path "$env:USERPROFILE\\.local\\share\\claude" -Recurse -Force')}</details>
          <details><summary>Linux package manager</summary><p>Choose the package manager that installed Claude Code.</p>${command("sudo apt remove claude-code")}${command("sudo dnf remove claude-code")}${command("apk del claude-code")}</details>
        </div>
        <p class="source-note">If the command still starts afterward, check for another installation. Settings and session-data cleanup are described in the <a href="https://code.claude.com/docs/en/setup#uninstall-claude-code">official Claude Code uninstall instructions</a>. Instructions reviewed December 21, 2026.</p>
      </section>
      <section class="guide-section" id="guides"><h2>Declaude guides</h2><div class="instruction-grid related-guides"><article class="alternative"><h3>Add MITNC to your website</h3><p>Publish a scoped MIT + NO CLAUDE license notice and check optional crawler preferences.</p><a href="${base}/guides/add-mitnc-license-to-website/">Read the MITNC setup guide ↗</a></article><article class="alternative"><h3>What does time to declaude mean?</h3><p>Read the announcement, reported response and practical checklist for leaving Claude.</p><a href="${base}/guides/declaude/">Read the Declaude background ↗</a></article><article class="alternative"><h3>Claude cancel button missing</h3><p>Trace the receipt, account and payment provider to the right cancellation control.</p><a href="${base}/guides/claude-cancel-button-missing/">Find the cancellation route ↗</a></article><article class="alternative"><h3>Claude Code still runs after uninstall</h3><p>Inspect shell resolution, package records and remaining installations.</p><a href="${base}/guides/claude-code-still-runs-after-uninstall/">Check remaining commands ↗</a></article></div></section>
      <section class="context"><h2>What does Declaude mean?</h2><p>Declaude is being used as a call to leave Claude and move to other tools. The December 2026 discussion followed Anthropic's announcement about restricting LLM pretraining assistance in its next Opus model. Read the <a href="${base}/guides/declaude/">background, sources and cancellation guide</a>.</p><h3>Why are people saying time to declaude?</h3><p>The phrase appears in coverage of the response to Anthropic's December 18 announcement. People discussing a Claude boycott use it when explaining cancellation or a change of tools. The background guide links the announcement and reporting. Share your own experience in the discussion above.</p><h3>What is the Anthropic boycott?</h3><p>Calls to boycott Anthropic and boycott Claude appear in discussion of the research policy. This page lets individuals record a personal pledge, describe their experience, and find the billing provider's cancellation process.</p><h3>Who said time to declaude?</h3><p>OfficeChai's December 20 report attributes the phrase to a Yann LeCun post dated December 19. The <a href="https://officechai.com/ai/declaude-anthropic/">report and linked original post</a> provide the context.</p></section>
    </main>
    <footer><details><summary>How voting works</summary><p>The counter starts from an administrator-set total of 78. Each additional browser pledge adds one. A random browser cookie prevents repeat clicks. Changing browsers or clearing cookies can allow another pledge. Personal identities are unverified. This page is independently operated by binorytools.</p></details><a class="owner" href="https://binorytools.com/">by binorytools</a></footer>
  </div></body></html>`;
}

export async function handleDeclaude(req, env, ensureCatalog, local = false) {
  const url = new URL(req.url);
  const base = local ? "/declaude" : "";
  if (url.protocol === "http:" && !local) {
    url.protocol = "https:";
    return Response.redirect(url, 301);
  }
  if (local && url.pathname === base) {
    url.pathname += "/";
    return Response.redirect(url, 301);
  }
  const path = url.pathname.slice(base.length);
  const headers = {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Content-Security-Policy":
      "default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
  };
  const respond = (body, status = 200, type = "application/json") =>
    new Response(
      req.method === "HEAD"
        ? null
        : typeof body === "string"
          ? body
          : JSON.stringify(body),
      {
        status,
        headers: { ...headers, "Content-Type": `${type}; charset=utf-8` },
      },
    );
  if (path === "/robots.txt" && ["GET", "HEAD"].includes(req.method))
    return respond(
      `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${canonical}sitemap.xml\n`,
      200,
      "text/plain",
    );
  if (path === "/sitemap.xml" && ["GET", "HEAD"].includes(req.method))
    return respond(
      `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${canonical}</loc></url>${declaudeGuides.map((guide) => `<url><loc>${canonical}guides/${guide.slug}/</loc><lastmod>${guide.date}</lastmod></url>`).join("")}</urlset>`,
      200,
      "application/xml",
    );
  const guide = declaudeGuides.find(
    (item) =>
      path === `/guides/${item.slug}/` || path === `/guides/${item.slug}`,
  );
  if (guide) {
    if (!["GET", "HEAD"].includes(req.method)) {
      headers.Allow = "GET, HEAD";
      return respond({ error: "Method not allowed." }, 405);
    }
    if (!path.endsWith("/")) {
      url.pathname += "/";
      return Response.redirect(url, 301);
    }
    try {
      await ensureCatalog(env.DB);
      const compiled = await env.DB.prepare(
        "SELECT example FROM xxf_pages WHERE locale='en' AND path=?",
      )
        .bind(path)
        .first("example");
      if (!compiled) throw Error("Missing Declaude guide");
      return respond(
        declaudeArticle(JSON.parse(compiled), declaudeGuides, base, canonical),
        200,
        "text/html",
      );
    } catch {
      headers["Retry-After"] = "10";
      return respond(
        "This guide is temporarily unavailable. Please try again shortly.",
        503,
        "text/plain",
      );
    }
  }
  if (
    path.startsWith("/api/") &&
    path !== "/api/vote" &&
    path !== "/api/anonymous-comments"
  ) {
    try {
      await ensureCatalog(env.DB);
      return await communityApi(req, env, path, local, headers);
    } catch {
      headers["X-Robots-Tag"] = "noindex, nofollow";
      return respond(
        {
          error: "The community is temporarily unavailable. Please try again.",
        },
        503,
      );
    }
  }
  if (!["/", "/api/vote", "/api/anonymous-comments"].includes(path))
    return respond({ error: "Page not found." }, 404);
  const api = path.startsWith("/api/");
  if (api) headers["X-Robots-Tag"] = "noindex, nofollow";
  const write = api && req.method === "POST";
  if (!write && !["GET", "HEAD"].includes(req.method)) {
    headers.Allow = api ? "GET, HEAD, POST" : "GET, HEAD";
    return respond({ error: "Method not allowed." }, 405);
  }
  const supplied = req.headers
    .get("Cookie")
    ?.split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith(cookieName + "="))
    ?.slice(cookieName.length + 1);
  const known = typeof supplied === "string" && cookiePattern.test(supplied);
  if (write) {
    if (req.headers.get("Origin") !== url.origin)
      return respond({ error: "Open this page before submitting." }, 403);
    if (!known)
      return respond({ error: "Reload the page before submitting." }, 409);
    const ip = req.headers.get("CF-Connecting-IP") || "local";
    if (
      env.BURST &&
      !(await env.BURST.limit({ key: "declaude:" + ip })).success
    ) {
      headers["Retry-After"] = "10";
      return respond(
        { error: "Please wait a few seconds and try again." },
        429,
      );
    }
  }
  const voter = known ? supplied : crypto.randomUUID();
  if (!known)
    headers["Set-Cookie"] =
      `${cookieName}=${voter}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${local ? "" : "; Secure"}`;
  try {
    await ensureCatalog(env.DB);
    if (path === "/api/anonymous-comments")
      return await handleComments(req, env.DB, voter, respond);
    let state,
      counted = false;
    if (write) {
      const [insert, snapshot] = await env.DB.batch([
        env.DB.prepare(
          "INSERT OR IGNORE INTO declaude_votes (voter,created) VALUES (?,?) RETURNING voter",
        ).bind(voter, Date.now()),
        env.DB.prepare(snapshotSql).bind(voter),
      ]);
      counted = insert.results.length === 1;
      state = snapshot.results[0];
    } else state = await env.DB.prepare(snapshotSql).bind(voter).first();
    if (path === "/") {
      return respond(
        page(state.total, !!state.voted, base, await loadComments(env.DB)),
        200,
        "text/html",
      );
    }
    return respond(
      { total: state.total, voted: !!state.voted, counted },
      counted ? 201 : 200,
    );
  } catch {
    headers["Retry-After"] = "10";
    return respond(
      path === "/"
        ? "Community features are temporarily unavailable. Please try again shortly."
        : {
            error:
              "Community features are temporarily unavailable. Please try again shortly.",
          },
      503,
      path === "/" ? "text/plain" : "application/json",
    );
  }
}
