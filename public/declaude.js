const button = document.querySelector("#pledge-button");
const count = document.querySelector("#pledge-count");
const label = document.querySelector("#pledge-label");
const status = document.querySelector("#pledge-status");

button.addEventListener("click", async () => {
  button.disabled = true;
  status.textContent = "Recording your pledge…";
  try {
    const response = await fetch(button.dataset.endpoint, {
      method: "POST",
      credentials: "same-origin",
    });
    const result = await response.json();
    if (!response.ok)
      throw new Error(result.error || "Please try again shortly.");
    count.textContent = Number(result.total).toLocaleString("en-US");
    label.textContent = `${result.total === 1 ? "pledge" : "pledges"} to stop using Claude`;
    button.textContent = "Your pledge is recorded ✓";
    status.textContent = result.counted
      ? "Your pledge has been added. Thanks for making your choice count."
      : "Thanks. Your browser has already added one pledge.";
  } catch (error) {
    button.disabled = false;
    status.textContent = error.message;
  }
});

document.querySelectorAll("[data-copy-command]").forEach((copy) => {
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(
        copy.closest(".command").querySelector("code").textContent,
      );
      copy.textContent = "Copied ✓";
    } catch {
      copy.textContent = "Select the command to copy";
    }
  });
});

const commentForm = document.querySelector("#comment-form");
const commentBody = document.querySelector("#comment-body");
const commentStatus = document.querySelector("#comment-status");
const commentList = document.querySelector("#comment-list");
const commentsMore = document.querySelector("#comments-more");
let submissionId = crypto.randomUUID();

commentBody.addEventListener("input", () => {
  submissionId = crypto.randomUUID();
});

function showComments(result, replace) {
  if (replace) commentList.replaceChildren();
  for (const comment of result.comments) {
    const article = document.createElement("article");
    article.className = "community-comment";
    article.id = `comment-${comment.id}`;
    const heading = document.createElement("div");
    const author = document.createElement("strong");
    author.textContent = "Anonymous";
    const time = document.createElement("time");
    time.dateTime = new Date(comment.created).toISOString();
    time.textContent =
      new Date(comment.created).toLocaleString("en-US", {
        timeZone: "UTC",
        dateStyle: "medium",
        timeStyle: "short",
      }) + " UTC";
    const text = document.createElement("p");
    text.textContent = comment.body;
    heading.append(author, time);
    article.append(heading, text);
    commentList.append(article);
  }
  document.querySelector("#comments-empty").hidden =
    commentList.children.length > 0;
  commentsMore.dataset.before = result.nextBefore ?? "";
  commentsMore.hidden = !result.nextBefore;
}

async function refreshComments(before) {
  const url = new URL(commentForm.dataset.endpoint, location.origin);
  if (before) url.searchParams.set("before", before);
  const response = await fetch(url, { credentials: "same-origin" });
  const result = await response.json();
  if (!response.ok)
    throw new Error(result.error || "Comments could not be loaded.");
  showComments(result, !before);
}

commentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submit = commentForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  commentBody.disabled = true;
  commentStatus.textContent = "Posting your comment…";
  try {
    const response = await fetch(commentForm.dataset.endpoint, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        body: commentBody.value,
        requestId: submissionId,
      }),
    });
    const result = await response.json();
    if (!response.ok)
      throw new Error(result.error || "Your comment could not be posted.");
    commentBody.value = "";
    submissionId = crypto.randomUUID();
    commentStatus.textContent = "Your anonymous comment is published.";
    try {
      await refreshComments();
    } catch {
      commentStatus.textContent =
        "Your comment is published. Reload the page to see the updated discussion.";
    }
  } catch (error) {
    commentStatus.textContent = error.message;
  } finally {
    submit.disabled = false;
    commentBody.disabled = false;
  }
});

commentsMore.addEventListener("click", async () => {
  commentsMore.disabled = true;
  try {
    await refreshComments(commentsMore.dataset.before);
    commentStatus.textContent = "Older comments loaded.";
  } catch (error) {
    commentStatus.textContent = error.message;
  } finally {
    commentsMore.disabled = false;
  }
});
