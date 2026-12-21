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

const community = document.querySelector("#discussion");

async function communityRequest(path, method = "GET", data) {
  const response = await fetch(community.dataset.api + path, {
    method,
    credentials: "same-origin",
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
  });
  const result = await response.json();
  if (!response.ok)
    throw new Error(result.error || "Please try again shortly.");
  return result;
}

community.addEventListener("submit", async (event) => {
  const form = event.target;
  event.preventDefault();
  const message = form.querySelector('[role="status"]');
  const submitter = event.submitter;
  const controls = form.querySelectorAll("button");
  controls.forEach((control) => {
    control.disabled = true;
  });
  message.textContent = "Saving…";
  try {
    if (form.id === "community-account") {
      const action = submitter?.value || "login";
      await communityRequest("/account/" + action, "POST", {
        username: form.elements.username.value,
        password: form.elements.password.value,
      });
      form.elements.password.value = "";
      location.hash = "discussion";
    } else {
      form.dataset.requestId ||= crypto.randomUUID();
      const result = await communityRequest("/comments", "POST", {
        body: form.elements.body.value,
        parent: form.dataset.parent || null,
        requestId: form.dataset.requestId,
      });
      location.hash = "comment-" + (result.parent || result.id);
    }
    location.reload();
  } catch (error) {
    message.textContent = error.message;
    controls.forEach((control) => {
      control.disabled = false;
    });
  }
});

community.addEventListener("click", async (event) => {
  const action = event.target.closest("button");
  if (!action || action.type === "submit") return;
  const feedback = document.querySelector("#community-status");
  if (action.dataset.reply) {
    const form = action.closest(".community-post").querySelector(".reply-form");
    form.hidden = false;
    form.elements.body.focus();
    return;
  }
  if (action.hasAttribute("data-close-reply")) {
    action.closest("form").hidden = true;
    return;
  }
  action.disabled = true;
  try {
    if (action.id === "community-logout") {
      await communityRequest("/account/logout", "POST");
      location.hash = "discussion";
      location.reload();
    } else if (action.dataset.delete) {
      await communityRequest("/comments/" + action.dataset.delete, "DELETE");
      location.reload();
    } else if (action.id === "more-messages" || action.dataset.moreReplies) {
      const parent = action.dataset.moreReplies;
      const params = new URLSearchParams({ before: action.dataset.cursor });
      if (parent) params.set("parent", parent);
      const result = await communityRequest("/comments?" + params);
      const target = parent
        ? action.closest(".community-post").querySelector(".replies")
        : document.querySelector("#community-comments");
      target.insertAdjacentHTML("beforeend", result.html);
      if (result.next) action.dataset.cursor = result.next;
      else action.remove();
      feedback.textContent = "More comments loaded.";
    }
  } catch (error) {
    feedback.textContent = error.message;
  } finally {
    action.disabled = false;
  }
});
