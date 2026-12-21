import { readBody } from "./share-api.js";

export const commentSchema = [
  `CREATE TABLE IF NOT EXISTS declaude_anonymous_comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT, request_id TEXT NOT NULL UNIQUE,
    browser TEXT NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL)`,
  "CREATE INDEX IF NOT EXISTS declaude_anonymous_comments_browser ON declaude_anonymous_comments(browser,created)",
];

const fields = "id,body,created";
const pageSize = 30;
const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

export async function loadComments(db, before = Number.MAX_SAFE_INTEGER) {
  const { results } = await db
    .prepare(
      `SELECT ${fields} FROM declaude_anonymous_comments WHERE id<? ORDER BY id DESC LIMIT 31`,
    )
    .bind(before)
    .all();
  const comments = results.slice(0, pageSize);
  return {
    comments,
    nextBefore: results.length > pageSize ? comments.at(-1).id : null,
  };
}

export function commentsSection(state, base) {
  const entries = state.comments
    .map((comment) => {
      const date = new Date(comment.created).toISOString();
      return `<article class="community-comment" id="comment-${comment.id}"><div><strong>Anonymous</strong><time datetime="${date}">${escape(new Date(comment.created).toLocaleString("en-US", { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" }))} UTC</time></div><p>${escape(comment.body)}</p></article>`;
    })
    .join("");
  return `<section class="guide-section community" id="comments">
    <h2>Anonymous comments</h2>
    <article class="developer-roadmap" id="developer-roadmap" aria-labelledby="roadmap-title">
      <div class="roadmap-byline">
        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="m15 3 6 6-3 1-4 5v4l-9-9h4l5-4zM3 21l6.5-6.5"/></svg>
        Pinned by Declaude
      </div>
      <h3 id="roadmap-title">Developer roadmap</h3>
      <p>We published the <a href="https://github.com/a764506248/declaude-license/blob/v1.0.0/DPL-1.0.md">Declaude Project License 1.0</a>. Which of these five ideas should we build first?</p>
      <dl>
        <dt>License Generator</dt>
        <dd>Generate license terms online to restrict Claude in your project.</dd>
        <dt>GitHub Badge</dt>
        <dd>Create a “No Claude” badge for your repository’s README.</dd>
        <dt>Repository Directory</dt>
        <dd>Browse GitHub projects that have adopted the license.</dd>
        <dt>Claude Blocker</dt>
        <dd>Generate access rules for your site to block known Claude crawlers.</dd>
        <dt>Developer Pledge</dt>
        <dd>Sign the boycott pledge publicly with your developer name.</dd>
      </dl>
    </article>
    <p>What changed your mind about Claude? Share your experience or the workflow you are moving to.</p>
    <form id="comment-form" data-endpoint="${base}/api/anonymous-comments">
      <label for="comment-body">Your anonymous comment</label>
      <textarea id="comment-body" name="body" rows="4" minlength="2" maxlength="2000" required placeholder="Share your experience. Keep personal details private."></textarea>
      <p class="comment-privacy">Your message and posting time will be public. This form asks for no name, email or account. Please leave out identifying details. Up to 2,000 characters, one comment per minute.</p>
      <details class="comment-data"><summary>How comment privacy works</summary><p>The application stores your message, posting time, a submission ID and a random browser identifier to prevent duplicate submissions and limit abuse. This form requests no name or email. IP addresses are not saved as a field in anonymous comment records. Cloudflare processes connection data to deliver and protect the site. The browser identifier is also used by the pledge counter. Review your text before publishing.</p></details>
      <button type="submit">Post anonymously</button>
      <p class="status" id="comment-status" role="status" aria-live="polite"></p>
    </form>
    <div id="comment-list" aria-label="Community comments">${entries}</div>
    <p id="comments-empty" ${entries ? "hidden" : ""}>No comments yet. You can start the conversation.</p>
    <button type="button" id="comments-more" data-before="${state.nextBefore ?? ""}" ${state.nextBefore ? "" : "hidden"}>Load older comments</button>
  </section>`;
}

export async function handleComments(req, db, browser, respond) {
  if (req.method !== "POST") {
    const raw = new URL(req.url).searchParams.get("before");
    const before = raw === null ? Number.MAX_SAFE_INTEGER : Number(raw);
    if (!Number.isSafeInteger(before) || before < 1)
      return respond({ error: "Invalid comment cursor." }, 400);
    return respond(await loadComments(db, before));
  }
  if (!req.headers.get("Content-Type")?.startsWith("application/json"))
    return respond({ error: "Send the comment as JSON." }, 415);
  const bytes = await readBody(req, 16_384);
  if (!bytes)
    return respond({ error: "The comment request is too large." }, 413);
  let input;
  try {
    input = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    return respond({ error: "The comment request is invalid." }, 400);
  }
  const body = typeof input?.body === "string" ? input.body.trim() : "";
  const requestId = input?.requestId;
  if (
    body.length < 2 ||
    body.length > 2000 ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(body)
  )
    return respond({ error: "Write between 2 and 2,000 characters." }, 400);
  if (
    typeof requestId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(
      requestId,
    )
  )
    return respond({ error: "Reload the page before posting." }, 400);
  const now = Date.now();
  const [insert, existing] = await db.batch([
    db
      .prepare(
        `INSERT INTO declaude_anonymous_comments (request_id,browser,body,created)
      SELECT ?,?,?,? WHERE NOT EXISTS (
        SELECT 1 FROM declaude_anonymous_comments WHERE browser=? AND created>?
      ) ON CONFLICT(request_id) DO NOTHING RETURNING ${fields}`,
      )
      .bind(requestId, browser, body, now, browser, now - 60_000),
    db
      .prepare(
        `SELECT ${fields} FROM declaude_anonymous_comments WHERE request_id=? AND browser=?`,
      )
      .bind(requestId, browser),
  ]);
  const comment = existing.results[0];
  if (!comment)
    return respond({ error: "Please wait one minute between comments." }, 429);
  if (comment.body !== body)
    return respond(
      {
        error:
          "This submission was already used. Reload before posting a new message.",
      },
      409,
    );
  return respond({ comment }, insert.results.length ? 201 : 200);
}
