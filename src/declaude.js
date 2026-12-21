export const declaudeHost = "declaude.binorytools.com";
const canonical = `https://${declaudeHost}/`;
const cookieName = "declaude-voter";
const cookiePattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export const declaudeSchema = [
  "CREATE TABLE IF NOT EXISTS declaude_votes (voter TEXT PRIMARY KEY, created INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS declaude_total (id INTEGER PRIMARY KEY CHECK(id=1), total INTEGER NOT NULL DEFAULT 0)",
  "INSERT OR IGNORE INTO declaude_total (id,total) SELECT 1,count(*) FROM declaude_votes",
  `CREATE TRIGGER IF NOT EXISTS declaude_vote_added AFTER INSERT ON declaude_votes
    BEGIN UPDATE declaude_total SET total=total+1 WHERE id=1; END`,
];

const snapshotSql = `SELECT total, EXISTS(SELECT 1 FROM declaude_votes WHERE voter=?) AS voted
  FROM declaude_total WHERE id=1`;

function page(total, voted, base) {
  const command = (text) =>
    `<div class="command"><pre><code>${text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</code></pre><button class="copy-command" data-copy-command type="button">Copy command</button></div>`;
  const title = "Time to Declaude — Pledge to Stop Using Claude";
  const description =
    "Choosing to stop using Claude? Add your anonymous pledge to the Declaude community counter. Read the background and find official cancellation instructions.";
  const schema = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: title,
    description,
    url: canonical,
    inLanguage: "en",
    publisher: {
      "@type": "Organization",
      name: "binorytools",
      url: "https://binorytools.com/",
    },
  });
  return `<!doctype html><html lang="en"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${title}</title><meta name="description" content="${description}">
    <link rel="canonical" href="${canonical}"><link rel="icon" href="/favicon-32.png">
    <meta property="og:type" content="website"><meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}"><meta property="og:url" content="${canonical}">
    <meta name="twitter:card" content="summary"><link rel="stylesheet" href="/declaude.css">
    <script type="application/ld+json">${schema}</script><script type="module" src="/declaude.js"></script>
  </head><body><div class="page">
    <header><a class="wordmark" href="${base}/" aria-label="Declaude home">declaude<span>↗</span></a><a class="owner" href="https://binorytools.com/">by binorytools</a></header>
    <main>
      <p class="eyebrow">An independent community pledge</p>
      <h1>Time to<br><em>declaude.</em></h1>
      <p class="intro">Choosing to stop using Claude?<br>Add your pledge to the community counter.</p>
      <section class="pledge" aria-label="Community pledge counter">
        <p class="counter" id="pledge-count" aria-live="polite">${Number(total).toLocaleString("en-US")}</p>
        <p class="counter-label" id="pledge-label">${total === 1 ? "pledge" : "pledges"} to stop using Claude</p>
        <button id="pledge-button" data-endpoint="${base}/api/vote" ${voted ? "disabled" : ""}>${voted ? "Your pledge is recorded ✓" : "I refuse to use Claude"}<span aria-hidden="true">↗</span></button>
        <p class="status" id="pledge-status" role="status">${voted ? "Thanks. Your browser has already added one pledge." : "One anonymous pledge per browser."}</p>
      </section>
      <nav class="read-more" aria-label="Leaving Claude"><a href="#cancel">Cancel subscription <span aria-hidden="true">↓</span></a><a href="#uninstall">Uninstall Claude <span aria-hidden="true">↓</span></a><a href="https://binorytools.com/guides/declaude/">What is Declaude? <span aria-hidden="true">↗</span></a></nav>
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
      <section class="context"><h2>What does Declaude mean?</h2><p>Declaude is being used as a call to leave Claude and move to other tools. The December 2026 discussion followed Anthropic's announcement about restricting LLM pretraining assistance in its next Opus model. Read the <a href="https://binorytools.com/guides/declaude/">background, sources and cancellation guide</a>.</p></section>
    </main>
    <footer><details><summary>How voting works</summary><p>These are self-reported pledges. A random browser cookie prevents repeat clicks. Changing browsers or clearing cookies can allow another pledge. The total counts browser pledges, and personal identities are unverified. This page is independently operated by binorytools.</p></details></footer>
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
      `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${canonical}</loc></url></urlset>`,
      200,
      "application/xml",
    );
  if (!["/", "/api/vote"].includes(path))
    return respond({ error: "Page not found." }, 404);
  if (path === "/api/vote") headers["X-Robots-Tag"] = "noindex, nofollow";
  const write = path === "/api/vote" && req.method === "POST";
  if (!write && !["GET", "HEAD"].includes(req.method)) {
    headers.Allow = path === "/api/vote" ? "GET, HEAD, POST" : "GET, HEAD";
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
      return respond({ error: "Open this page to add a pledge." }, 403);
    if (!known)
      return respond(
        { error: "Reload the page before adding your pledge." },
        409,
      );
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
    if (path === "/")
      return respond(page(state.total, !!state.voted, base), 200, "text/html");
    return respond(
      { total: state.total, voted: !!state.voted, counted },
      counted ? 201 : 200,
    );
  } catch {
    headers["Retry-After"] = "10";
    return respond(
      path === "/"
        ? "Voting is temporarily unavailable. Please try again shortly."
        : {
            error:
              "Voting is temporarily unavailable. Please try again shortly.",
          },
      503,
      path === "/" ? "text/plain" : "application/json",
    );
  }
}
